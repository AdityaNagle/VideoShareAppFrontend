import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  CommentDto,
  CreateCommentRequest,
  CreateVideoRequest,
  PagedVideosResponse,
  VideoDto,
  VideoLikeResponse,
  VideoViewResponse,
} from '../models/api.models';

export interface VideoQueryParams {
  search?: string;
  tag?: string;
  sort?: 'latest' | 'popular';
  page?: number;
  pageSize?: number;
}

@Injectable({ providedIn: 'root' })
export class VideoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/videos`;

  getVideos(query: VideoQueryParams = {}): Observable<PagedVideosResponse> {
    let params = new HttpParams();
    if (query.search?.trim()) {
      params = params.set('search', query.search.trim());
    }
    if (query.tag?.trim()) {
      params = params.set('tag', query.tag.trim());
    }
    if (query.sort) {
      params = params.set('sort', query.sort);
    }
    if (query.page) {
      params = params.set('page', query.page);
    }
    if (query.pageSize) {
      params = params.set('pageSize', query.pageSize);
    }

    return this.http.get<PagedVideosResponse>(this.apiUrl, { params });
  }

  getVideo(id: string): Observable<VideoDto> {
    return this.http.get<VideoDto>(`${this.apiUrl}/${id}`);
  }

  createVideo(request: CreateVideoRequest): Observable<VideoDto> {
    return this.http.post<VideoDto>(this.apiUrl, request);
  }

  deleteVideo(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  incrementViews(id: string): Observable<VideoViewResponse> {
    return this.http.post<VideoViewResponse>(`${this.apiUrl}/${id}/views`, {});
  }

  likeVideo(id: string): Observable<VideoLikeResponse> {
    return this.http.post<VideoLikeResponse>(`${this.apiUrl}/${id}/likes`, {});
  }

  unlikeVideo(id: string): Observable<VideoLikeResponse> {
    return this.http.delete<VideoLikeResponse>(`${this.apiUrl}/${id}/likes`);
  }

  getComments(id: string): Observable<CommentDto[]> {
    return this.http.get<CommentDto[]>(`${this.apiUrl}/${id}/comments`);
  }

  addComment(id: string, request: CreateCommentRequest): Observable<CommentDto> {
    return this.http.post<CommentDto>(`${this.apiUrl}/${id}/comments`, request);
  }

  deleteComment(id: string, commentId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/comments/${commentId}`);
  }
}
