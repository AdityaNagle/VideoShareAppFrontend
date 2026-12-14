import { Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { VideoDto } from '../../models/api.models';
import { formatCompactCount, formatDuration, formatRelativeDate } from '../../utils/format.utils';

@Component({
  selector: 'app-video-card',
  standalone: true,
  imports: [RouterLink],
  template: `
    <a
      [routerLink]="['/watch', video().id]"
      class="group flex flex-col overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/50 transition duration-200 hover:-translate-y-0.5 hover:border-zinc-700 hover:bg-zinc-900"
    >
      <div class="relative aspect-video w-full overflow-hidden bg-zinc-950">
        @if (video().thumbnailUrl && !thumbnailFailed()) {
          <img
            [src]="video().thumbnailUrl!"
            [alt]="video().title"
            loading="lazy"
            (error)="thumbnailFailed.set(true)"
            class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        } @else {
          <div class="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-900 to-rose-950/40">
            <div class="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-800/90 text-rose-400 shadow-lg">
              <svg class="h-6 w-6 translate-x-0.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5.14v14l11-7-11-7z" />
              </svg>
            </div>
          </div>
        }

        <span class="absolute bottom-2 right-2 rounded-md bg-black/80 px-2 py-0.5 text-xs font-semibold text-white backdrop-blur-sm">
          {{ formatDuration(video().durationSeconds) }}
        </span>
      </div>

      <div class="flex flex-1 gap-3 p-3.5">
        <img
          [src]="video().author.avatarUrl || 'https://api.dicebear.com/9.x/avataaars/svg?seed=' + video().author.username"
          [alt]="video().author.username"
          class="mt-0.5 h-9 w-9 shrink-0 rounded-full border border-zinc-800 bg-zinc-800 object-cover"
        />
        <div class="min-w-0 flex-1">
          <h3 class="line-clamp-2 text-sm font-semibold leading-snug text-zinc-100 transition group-hover:text-rose-400">
            {{ video().title }}
          </h3>
          <p class="mt-1 text-xs font-medium text-zinc-400">
            {{ video().author.username }}
          </p>
          <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500">
            <span>{{ formatCompactCount(video().viewsCount) }} {{ video().viewsCount === 1 ? 'view' : 'views' }}</span>
            <span>·</span>
            <span>{{ formatCompactCount(video().likesCount) }} {{ video().likesCount === 1 ? 'like' : 'likes' }}</span>
            <span>·</span>
            <span>{{ formatRelativeDate(video().createdAt) }}</span>
          </div>
        </div>
      </div>
    </a>
  `,
})
export class VideoCardComponent {
  readonly video = input.required<VideoDto>();
  readonly thumbnailFailed = signal(false);

  protected readonly formatDuration = formatDuration;
  protected readonly formatCompactCount = formatCompactCount;
  protected readonly formatRelativeDate = formatRelativeDate;
}
