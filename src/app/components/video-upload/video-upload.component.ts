import { Component, DestroyRef, inject, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { UploadProgressState, VideoDto } from '../../models/api.models';
import { VideoUploadService } from '../../services/video-upload.service';
import { formatBytes, formatDuration } from '../../utils/format.utils';

@Component({
  selector: 'app-video-upload',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 shadow-xl sm:p-8">
      <div class="mb-6 flex items-start justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-white">Upload Video</h2>
          <p class="mt-1 text-sm text-zinc-400">
            Direct signed upload to Cloudinary with real-time progress tracking.
          </p>
        </div>
        @if (uploadState().phase === 'uploading' || uploadState().phase === 'signing') {
          <button
            type="button"
            (click)="cancelUpload()"
            class="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-rose-500/60 hover:text-rose-400"
          >
            Cancel upload
          </button>
        }
      </div>

      <!-- Dropzone / Selected Video Preview -->
      <div
        (dragover)="onDragOver($event)"
        (dragleave)="isDragging.set(false)"
        (drop)="onDrop($event)"
        [class]="
          'relative mb-6 rounded-xl border-2 border-dashed p-6 text-center transition ' +
          (isDragging() ? 'border-rose-500 bg-rose-500/5' : 'border-zinc-700/80 bg-zinc-950/60')
        "
      >
        @if (!selectedFile()) {
          <input
            #fileInput
            type="file"
            accept="video/*"
            (change)="onFileSelected($event)"
            class="hidden"
          />
          <div class="mx-auto flex max-w-sm flex-col items-center">
            <div class="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-zinc-800 text-rose-400">
              <svg class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <p class="text-sm font-medium text-zinc-200">Drag and drop your video file here</p>
            <p class="mt-1 text-xs text-zinc-500">MP4, WebM, MOV supported</p>
            <button
              type="button"
              (click)="fileInput.click()"
              class="mt-4 rounded-lg bg-zinc-800 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-700"
            >
              Choose video file
            </button>
          </div>
        } @else {
          <div class="flex flex-col items-center gap-4 sm:flex-row sm:text-left">
            @if (previewUrl()) {
              <video
                [src]="previewUrl()!"
                (loadedmetadata)="onVideoMetadataLoaded($event)"
                controls
                muted
                class="aspect-video w-full max-w-xs rounded-lg border border-zinc-800 bg-black object-cover"
              ></video>
            }
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-semibold text-white">{{ selectedFile()!.name }}</p>
              <p class="mt-1 text-xs text-zinc-400">
                {{ formatBytes(selectedFile()!.size) }}
                @if (detectedDuration() > 0) {
                  · {{ formatDuration(detectedDuration()) }}
                }
              </p>
              @if (!isUploading()) {
                <button
                  type="button"
                  (click)="clearFile()"
                  class="mt-3 rounded-lg border border-zinc-700 px-3 py-1 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
                >
                  Choose another file
                </button>
              }
            </div>
          </div>
        }
      </div>

      <!-- Metadata Form -->
      <form [formGroup]="form" (ngSubmit)="submitUpload()" class="space-y-5">
        <div>
          <label for="title" class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Title <span class="text-rose-500">*</span>
          </label>
          <input
            id="title"
            type="text"
            formControlName="title"
            placeholder="Give your video a descriptive title"
            class="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
          />
          @if (form.controls.title.touched && form.controls.title.invalid) {
            <p class="mt-1 text-xs text-rose-400">Title is required (2–140 characters).</p>
          }
        </div>

        <div>
          <label for="description" class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Description
          </label>
          <textarea
            id="description"
            rows="3"
            formControlName="description"
            placeholder="Tell viewers about this video..."
            class="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
          ></textarea>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="tags" class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Tags (comma-separated)
            </label>
            <input
              id="tags"
              type="text"
              formControlName="tags"
              placeholder="animation, tutorial, 4k"
              class="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
            />
          </div>

          <div>
            <label for="folder" class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Cloudinary Folder
            </label>
            <input
              id="folder"
              type="text"
              formControlName="folder"
              placeholder="videoshare/videos"
              class="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
            />
          </div>
        </div>

        <!-- Progress Tracker -->
        @if (uploadState().phase !== 'idle') {
          <div class="rounded-xl border border-zinc-800 bg-zinc-950/90 p-4">
            <div class="mb-2 flex items-center justify-between text-xs font-medium">
              <span class="text-zinc-200">{{ phaseLabel() }}</span>
              <span class="font-semibold text-rose-400">{{ uploadState().progressPercent }}%</span>
            </div>

            <div class="h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                class="h-full rounded-full transition-all duration-200"
                [class.bg-rose-500]="uploadState().phase !== 'done' && uploadState().phase !== 'error'"
                [class.bg-emerald-500]="uploadState().phase === 'done'"
                [class.bg-red-500]="uploadState().phase === 'error'"
                [style.width.%]="uploadState().progressPercent"
              ></div>
            </div>

            @if (uploadState().phase === 'uploading') {
              <p class="mt-2 text-xs text-zinc-400">
                {{ formatBytes(uploadState().loadedBytes) }} / {{ formatBytes(uploadState().totalBytes) }} uploaded
              </p>
            }

            @if (uploadState().phase === 'error') {
              <p class="mt-2 text-xs text-red-400">{{ uploadState().errorMessage }}</p>
            }

            @if (uploadState().phase === 'done' && uploadState().video; as published) {
              <div class="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                <span>Published "{{ published.title }}" successfully.</span>
                <a
                  [routerLink]="['/watch', published.id]"
                  class="rounded-md bg-emerald-600 px-3 py-1 font-semibold text-white transition hover:bg-emerald-500"
                >
                  Watch video
                </a>
              </div>
            }
          </div>
        }

        <div class="flex justify-end">
          <button
            type="submit"
            [disabled]="!selectedFile() || form.invalid || isUploading()"
            class="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-600/20 transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            @if (isUploading()) {
              <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"></span>
              Uploading...
            } @else {
              Publish Video
            }
          </button>
        </div>
      </form>
    </div>
  `,
})
export class VideoUploadComponent {
  private readonly fb = inject(FormBuilder);
  private readonly uploadService = inject(VideoUploadService);
  private readonly destroyRef = inject(DestroyRef);

  readonly uploaded = output<VideoDto>();

  readonly selectedFile = signal<File | null>(null);
  readonly previewUrl = signal<string | null>(null);
  readonly detectedDuration = signal<number>(0);
  readonly isDragging = signal(false);
  readonly uploadState = signal<UploadProgressState>({
    phase: 'idle',
    progressPercent: 0,
    loadedBytes: 0,
    totalBytes: 0,
  });

  private activeUploadSub: Subscription | null = null;

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(140)]],
    description: ['', [Validators.maxLength(4000)]],
    tags: [''],
    folder: ['videoshare/videos'],
  });

  protected readonly formatBytes = formatBytes;
  protected readonly formatDuration = formatDuration;

  isUploading(): boolean {
    const phase = this.uploadState().phase;
    return phase === 'signing' || phase === 'uploading' || phase === 'saving';
  }

  phaseLabel(): string {
    switch (this.uploadState().phase) {
      case 'signing':
        return 'Requesting Cloudinary upload signature...';
      case 'uploading':
        return 'Uploading directly to Cloudinary...';
      case 'saving':
        return 'Saving video metadata...';
      case 'done':
        return 'Upload complete!';
      case 'error':
        return 'Upload failed';
      default:
        return '';
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('video/')) {
      this.setFile(file);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.setFile(file);
    }
  }

  onVideoMetadataLoaded(event: Event): void {
    const videoEl = event.target as HTMLVideoElement;
    if (Number.isFinite(videoEl.duration)) {
      this.detectedDuration.set(Math.round(videoEl.duration));
    }
  }

  clearFile(): void {
    const currentPreview = this.previewUrl();
    if (currentPreview) {
      URL.revokeObjectURL(currentPreview);
    }
    this.selectedFile.set(null);
    this.previewUrl.set(null);
    this.detectedDuration.set(0);
    this.uploadState.set({ phase: 'idle', progressPercent: 0, loadedBytes: 0, totalBytes: 0 });
  }

  submitUpload(): void {
    const file = this.selectedFile();
    if (!file || this.form.invalid || this.isUploading()) {
      return;
    }

    const { title, description, tags, folder } = this.form.getRawValue();
    const parsedTags = tags
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    this.activeUploadSub?.unsubscribe();
    this.activeUploadSub = this.uploadService
      .uploadAndPublishVideo(file, {
        title: title.trim(),
        description: description.trim() || null,
        durationSeconds: this.detectedDuration(),
        tags: parsedTags,
        folder: folder.trim() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((state) => {
        this.uploadState.set(state);
        if (state.phase === 'done' && state.video) {
          this.uploaded.emit(state.video);
        }
      });
  }

  cancelUpload(): void {
    this.activeUploadSub?.unsubscribe();
    this.activeUploadSub = null;
    this.uploadState.set({
      phase: 'idle',
      progressPercent: 0,
      loadedBytes: 0,
      totalBytes: 0,
    });
  }

  private setFile(file: File): void {
    const previousUrl = this.previewUrl();
    if (previousUrl) {
      URL.revokeObjectURL(previousUrl);
    }
    this.selectedFile.set(file);
    this.previewUrl.set(URL.createObjectURL(file));
    this.detectedDuration.set(0);
    if (!this.form.controls.title.value.trim()) {
      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
      this.form.controls.title.setValue(baseName);
    }
  }
}
