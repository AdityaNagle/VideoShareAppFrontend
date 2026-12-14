import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { VideoCardComponent } from '../../components/video-card/video-card.component';
import { VideoDto } from '../../models/api.models';
import { VideoService } from '../../services/video.service';

@Component({
  selector: 'app-feed-page',
  standalone: true,
  imports: [VideoCardComponent, FormsModule, RouterLink],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <!-- Top Header & Controls -->
      <div class="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-white sm:text-3xl">Explore Videos</h1>
          <p class="mt-1 text-sm text-zinc-400">
            Stream creator films, demos, and reels powered by Cloudinary &amp; .NET 8.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="relative flex-1 sm:w-64 sm:flex-none">
            <input
              type="search"
              [(ngModel)]="searchInput"
              (keyup.enter)="applyFilters()"
              placeholder="Filter by title or tag..."
              class="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-3.5 pr-9 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-rose-500"
            />
            <button
              type="button"
              (click)="applyFilters()"
              aria-label="Filter videos"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
            >
              <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z" />
              </svg>
            </button>
          </div>

          <div class="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1">
            <button
              type="button"
              (click)="setSort('latest')"
              [class.bg-zinc-800]="sort() === 'latest'"
              [class.text-white]="sort() === 'latest'"
              class="rounded-lg px-3 py-1.5 text-xs font-semibold text-zinc-400 transition hover:text-white"
            >
              Latest
            </button>
            <button
              type="button"
              (click)="setSort('popular')"
              [class.bg-zinc-800]="sort() === 'popular'"
              [class.text-white]="sort() === 'popular'"
              class="rounded-lg px-3 py-1.5 text-xs font-semibold text-zinc-400 transition hover:text-white"
            >
              Most Viewed
            </button>
          </div>
        </div>
      </div>

      <!-- Topic Pills -->
      <div class="mb-7 flex flex-wrap items-center gap-2">
        @for (topic of topics; track topic.value) {
          <button
            type="button"
            (click)="selectTag(topic.value)"
            [class.bg-rose-600]="activeTag() === topic.value"
            [class.text-white]="activeTag() === topic.value"
            [class.border-rose-500]="activeTag() === topic.value"
            [class.bg-zinc-900]="activeTag() !== topic.value"
            [class.text-zinc-300]="activeTag() !== topic.value"
            [class.border-zinc-800]="activeTag() !== topic.value"
            class="rounded-full border px-3.5 py-1.5 text-xs font-medium transition hover:border-zinc-600 hover:text-white"
          >
            {{ topic.label }}
          </button>
        }
      </div>

      <!-- Loading Skeleton -->
      @if (loading()) {
        <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          @for (item of [1, 2, 3, 4]; track item) {
            <div class="animate-pulse overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/50">
              <div class="aspect-video bg-zinc-800"></div>
              <div class="space-y-3 p-4">
                <div class="h-4 w-3/4 rounded bg-zinc-800"></div>
                <div class="h-3 w-1/2 rounded bg-zinc-800"></div>
              </div>
            </div>
          }
        </div>
      } @else if (errorMessage()) {
        <div class="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center">
          <p class="text-sm font-medium text-red-300">{{ errorMessage() }}</p>
          <button
            type="button"
            (click)="loadVideos()"
            class="mt-4 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-500"
          >
            Retry
          </button>
        </div>
      } @else if (videos().length === 0) {
        <div class="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-12 text-center">
          <p class="text-base font-semibold text-zinc-200">No videos matched your filters</p>
          <p class="mt-1 text-sm text-zinc-500">Try clearing your search or upload a new video.</p>
          <div class="mt-5 flex justify-center gap-3">
            <button
              type="button"
              (click)="resetFilters()"
              class="rounded-lg border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-800"
            >
              Reset filters
            </button>
            <a
              routerLink="/upload"
              class="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500"
            >
              Upload video
            </a>
          </div>
        </div>
      } @else {
        <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          @for (video of videos(); track video.id) {
            <app-video-card [video]="video" />
          }
        </div>
      }
    </div>
  `,
})
export class FeedPageComponent implements OnInit {
  private readonly videoService = inject(VideoService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly videos = signal<VideoDto[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly sort = signal<'latest' | 'popular'>('latest');
  readonly activeTag = signal<string>('');
  searchInput = '';

  readonly topics = [
    { label: 'All', value: '' },
    { label: 'Animation', value: 'animation' },
    { label: 'Sci-Fi', value: 'sci-fi' },
    { label: 'VFX', value: 'vfx' },
    { label: 'Cinematography', value: 'cinematography' },
    { label: 'Short Film', value: 'short-film' },
  ];

  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        this.searchInput = params.get('search') ?? '';
        this.activeTag.set(params.get('tag') ?? '');
        this.loadVideos();
      });
  }

  loadVideos(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.videoService
      .getVideos({
        search: this.searchInput,
        tag: this.activeTag(),
        sort: this.sort(),
        page: 1,
        pageSize: 24,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.videos.set(response.items);
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set('Could not load videos. Ensure the ASP.NET Core API is running on port 5011.');
          this.loading.set(false);
        },
      });
  }

  setSort(value: 'latest' | 'popular'): void {
    this.sort.set(value);
    this.loadVideos();
  }

  selectTag(tag: string): void {
    this.activeTag.set(tag);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        search: this.searchInput.trim() || null,
        tag: tag || null,
      },
      queryParamsHandling: 'merge',
    });
  }

  applyFilters(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        search: this.searchInput.trim() || null,
        tag: this.activeTag() || null,
      },
    });
  }

  resetFilters(): void {
    this.searchInput = '';
    this.activeTag.set('');
    this.sort.set('latest');
    this.router.navigate(['/']);
  }
}
