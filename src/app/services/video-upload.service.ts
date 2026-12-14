import { HttpClient, HttpErrorResponse, HttpEvent, HttpEventType, HttpRequest } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, concat, filter, map, Observable, of, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  CloudinaryUploadResponse,
  CreateVideoRequest,
  UploadProgressState,
  UploadSignatureRequest,
  UploadSignatureResponse,
} from '../models/api.models';
import { VideoService } from './video.service';

export interface VideoUploadMetadata {
  title: string;
  description?: string | null;
  durationSeconds: number;
  tags: string[];
  folder?: string;
}

@Injectable({ providedIn: 'root' })
export class VideoUploadService {
  private readonly http = inject(HttpClient);
  private readonly videoService = inject(VideoService);
  private readonly uploadsUrl = `${environment.apiBaseUrl}/uploads`;

  requestUploadSignature(request: UploadSignatureRequest = {}): Observable<UploadSignatureResponse> {
    return this.http.post<UploadSignatureResponse>(`${this.uploadsUrl}/signature`, request);
  }

  /**
   * Performs a signed direct-to-Cloudinary upload with progress tracking,
   * then persists the resulting video metadata in the backend database.
   */
  uploadAndPublishVideo(file: File, metadata: VideoUploadMetadata): Observable<UploadProgressState> {
    const initialSigningState: UploadProgressState = {
      phase: 'signing',
      progressPercent: 0,
      loadedBytes: 0,
      totalBytes: file.size,
    };

    const workflow$ = this.requestUploadSignature({ folder: metadata.folder }).pipe(
      switchMap((sig) => this.uploadDirectToCloudinary(file, sig, metadata)),
      catchError((error: unknown) => of(this.toErrorState(error, file.size)))
    );

    return concat(of(initialSigningState), workflow$);
  }

  private uploadDirectToCloudinary(
    file: File,
    sig: UploadSignatureResponse,
    metadata: VideoUploadMetadata
  ): Observable<UploadProgressState> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', sig.apiKey);
    formData.append('timestamp', String(sig.timestamp));
    formData.append('signature', sig.signature);
    formData.append('folder', sig.folder);
    if (sig.publicId) {
      formData.append('public_id', sig.publicId);
    }

    const uploadReq = new HttpRequest('POST', sig.uploadUrl, formData, {
      reportProgress: true,
    });

    return this.http.request<CloudinaryUploadResponse>(uploadReq).pipe(
      filter(
        (event: HttpEvent<CloudinaryUploadResponse>) =>
          event.type === HttpEventType.UploadProgress || event.type === HttpEventType.Response
      ),
      switchMap((event) => {
        if (event.type === HttpEventType.UploadProgress) {
          const total = event.total ?? file.size;
          const percent = total > 0 ? Math.min(99, Math.round((event.loaded / total) * 100)) : 0;
          return of<UploadProgressState>({
            phase: 'uploading',
            progressPercent: percent,
            loadedBytes: event.loaded,
            totalBytes: total,
          });
        }

        if (event.type !== HttpEventType.Response) {
          return of<UploadProgressState>({
            phase: 'uploading',
            progressPercent: 0,
            loadedBytes: 0,
            totalBytes: file.size,
          });
        }

        const cloudBody = event.body;
        if (!cloudBody?.secure_url || !cloudBody?.public_id) {
          throw new Error('Cloudinary upload succeeded without returning public_id and secure_url.');
        }

        const createPayload: CreateVideoRequest = {
          title: metadata.title,
          description: metadata.description ?? null,
          cloudinaryPublicId: cloudBody.public_id,
          videoUrl: cloudBody.secure_url,
          thumbnailUrl: this.buildCloudinaryThumbnailUrl(sig.cloudName, cloudBody.public_id),
          durationSeconds: Math.round(cloudBody.duration ?? metadata.durationSeconds),
          tags: metadata.tags,
        };

        const savingState: UploadProgressState = {
          phase: 'saving',
          progressPercent: 100,
          loadedBytes: file.size,
          totalBytes: file.size,
        };

        const save$ = this.videoService.createVideo(createPayload).pipe(
          map(
            (savedVideo): UploadProgressState => ({
              phase: 'done',
              progressPercent: 100,
              loadedBytes: file.size,
              totalBytes: file.size,
              video: savedVideo,
            })
          )
        );

        return concat(of(savingState), save$);
      })
    );
  }

  private buildCloudinaryThumbnailUrl(cloudName: string, publicId: string): string {
    return `https://res.cloudinary.com/${cloudName}/video/upload/so_2,w_720,c_fill/${publicId}.jpg`;
  }

  private toErrorState(error: unknown, totalBytes: number): UploadProgressState {
    let message = 'Upload failed. Please try again.';
    if (error instanceof HttpErrorResponse) {
      message =
        error.error?.message ||
        error.error?.error?.message ||
        error.message ||
        `HTTP ${error.status} error during upload.`;
    } else if (error instanceof Error) {
      message = error.message;
    }

    return {
      phase: 'error',
      progressPercent: 0,
      loadedBytes: 0,
      totalBytes,
      errorMessage: message,
    };
  }
}
