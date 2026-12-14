import { Component } from '@angular/core';
import { VideoUploadComponent } from '../../components/video-upload/video-upload.component';

@Component({
  selector: 'app-upload-page',
  standalone: true,
  imports: [VideoUploadComponent],
  template: `
    <div class="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div class="mb-6">
        <h1 class="text-2xl font-bold tracking-tight text-white">Creator Studio</h1>
        <p class="mt-1 text-sm text-zinc-400">
          Your browser requests a short-lived signature from <code class="text-rose-400">POST /api/uploads/signature</code> and streams the video directly to Cloudinary.
        </p>
      </div>
      <app-video-upload />
    </div>
  `,
})
export class UploadPageComponent {}
