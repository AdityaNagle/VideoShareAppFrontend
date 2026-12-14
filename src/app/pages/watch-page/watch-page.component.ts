import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CommentDto, VideoDto } from '../../models/api.models';
import { AuthService } from '../../services/auth.service';
import { VideoService } from '../../services/video.service';
import { formatCompactCount, formatDuration, formatRelativeDate } from '../../utils/format.utils';

@Component({
  selector: 'app-watch-page',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      @if (loading()) {
        <div class="grid gap-8 lg:grid-cols-3">
          <div class="lg:col-span-2">
            <div class="aspect-video animate-pulse rounded-2xl bg-zinc-900"></div>
            <div class="mt-4 h-7 w-2/3 animate-pulse rounded bg-zinc-900"></div>
          </div>
          <div class="space-y-4">
            <div class="h-24 animate-pulse rounded-xl bg-zinc-900"></div>
            <div class="h-24 animate-pulse rounded-xl bg-zinc-900"></div>
          </div>
        </div>
      } @else if (errorMessage()) {
        <div class="rounded-2xl border border-red-500/30 bg-red-500/10 p-8 text-center">
          <p class="text-base font-semibold text-red-300">{{ errorMessage() }}</p>
          <a routerLink="/" class="mt-4 inline-block rounded-lg bg-zinc-800 px-4 py-2 text-xs font-semibold text-white">
            Back to Feed
          </a>
        </div>
      } @else {
        @if (video(); as current) {
        <div class="grid gap-8 lg:grid-cols-3">
          <!-- Primary Player + Details + Comments -->
          <div class="lg:col-span-2">
            <div class="overflow-hidden rounded-2xl border border-zinc-800 bg-black shadow-2xl">
              <video
                [src]="current.videoUrl"
                [poster]="current.thumbnailUrl ?? ''"
                controls
                autoplay
                playsinline
                (play)="recordViewOnce(current.id)"
                class="aspect-video w-full bg-black"
              ></video>
            </div>

            <!-- Title & Actions -->
            <div class="mt-5">
              <h1 class="text-xl font-bold text-white sm:text-2xl">{{ current.title }}</h1>

              <div class="mt-4 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/90 pb-5">
                <div class="flex items-center gap-3">
                  <img
                    [src]="current.author.avatarUrl || 'https://api.dicebear.com/9.x/avataaars/svg?seed=' + current.author.username"
                    [alt]="current.author.username"
                    class="h-11 w-11 rounded-full border border-zinc-700 bg-zinc-800 object-cover"
                  />
                  <div>
                    <p class="text-sm font-semibold text-white">{{ current.author.username }}</p>
                    <p class="text-xs text-zinc-400">
                      {{ formatCompactCount(current.viewsCount) }} views · {{ formatRelativeDate(current.createdAt) }}
                    </p>
                  </div>
                </div>

                <div class="flex items-center gap-2.5">
                  <button
                    type="button"
                    (click)="toggleLike()"
                    [disabled]="likePending()"
                    [class.bg-rose-600]="current.isLikedByCurrentUser"
                    [class.border-rose-500]="current.isLikedByCurrentUser"
                    [class.text-white]="current.isLikedByCurrentUser"
                    [class.bg-zinc-900]="!current.isLikedByCurrentUser"
                    [class.border-zinc-700]="!current.isLikedByCurrentUser"
                    [class.text-zinc-200]="!current.isLikedByCurrentUser"
                    class="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition hover:border-rose-500"
                  >
                    <svg
                      class="h-4 w-4"
                      [attr.fill]="current.isLikedByCurrentUser ? 'currentColor' : 'none'"
                      stroke="currentColor"
                      stroke-width="2"
                      viewBox="0 0 24 24"
                    >
                      <path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                    <span>{{ formatCompactCount(current.likesCount) }}</span>
                  </button>

                  @if (authService.currentUser()?.id === current.author.id) {
                    <button
                      type="button"
                      (click)="deleteCurrentVideo(current.id)"
                      class="rounded-full border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-300 transition hover:border-red-500 hover:text-red-400"
                    >
                      Delete
                    </button>
                  }
                </div>
              </div>

              <!-- Description & Tags -->
              <div class="mt-4 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4">
                <p class="whitespace-pre-line text-sm leading-relaxed text-zinc-300">
                  {{ current.description || 'No description provided.' }}
                </p>
                @if (current.tags.length > 0) {
                  <div class="mt-3 flex flex-wrap gap-2">
                    @for (tag of current.tags; track tag) {
                      <a
                        [routerLink]="['/']"
                        [queryParams]="{ tag }"
                        class="rounded-full bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:bg-zinc-700 hover:text-white"
                      >
                        #{{ tag }}
                      </a>
                    }
                  </div>
                }
              </div>

              <!-- Comments Section -->
              <section class="mt-8">
                <h2 class="mb-4 text-lg font-bold text-white">
                  Comments ({{ comments().length }})
                </h2>

                @if (authService.isAuthenticated()) {
                  <form (ngSubmit)="submitComment()" class="mb-6 flex gap-3">
                    <img
                      [src]="authService.currentUser()?.avatarUrl || 'https://api.dicebear.com/9.x/avataaars/svg?seed=' + authService.currentUser()?.username"
                      alt="Your avatar"
                      class="h-9 w-9 shrink-0 rounded-full border border-zinc-800 bg-zinc-800 object-cover"
                    />
                    <div class="flex-1">
                      <textarea
                        rows="2"
                        [(ngModel)]="newComment"
                        name="newComment"
                        placeholder="Add a comment..."
                        class="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-rose-500"
                      ></textarea>
                      <div class="mt-2 flex justify-end">
                        <button
                          type="submit"
                          [disabled]="!newComment.trim() || commentPending()"
                          class="rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
                        >
                          {{ commentPending() ? 'Posting...' : 'Comment' }}
                        </button>
                      </div>
                    </div>
                  </form>
                } @else {
                  <div class="mb-6 flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-3 text-sm text-zinc-400">
                    <span>Sign in to like this video or join the discussion.</span>
                    <a
                      routerLink="/login"
                      [queryParams]="{ returnUrl: '/watch/' + current.id }"
                      class="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-700"
                    >
                      Sign in
                    </a>
                  </div>
                }

                <div class="space-y-4">
                  @for (comment of comments(); track comment.id) {
                    <div class="flex gap-3 rounded-xl border border-zinc-800/60 bg-zinc-900/30 p-3.5">
                      <img
                        [src]="comment.author.avatarUrl || 'https://api.dicebear.com/9.x/avataaars/svg?seed=' + comment.author.username"
                        [alt]="comment.author.username"
                        class="h-9 w-9 shrink-0 rounded-full border border-zinc-800 bg-zinc-800 object-cover"
                      />
                      <div class="min-w-0 flex-1">
                        <div class="flex items-center justify-between gap-2">
                          <div class="flex items-center gap-2">
                            <span class="text-xs font-semibold text-zinc-200">{{ comment.author.username }}</span>
                            <span class="text-xs text-zinc-500">{{ formatRelativeDate(comment.createdAt) }}</span>
                          </div>
                          @if (authService.currentUser()?.id === comment.author.id) {
                            <button
                              type="button"
                              (click)="removeComment(comment.id)"
                              class="text-xs text-zinc-500 transition hover:text-red-400"
                            >
                              Delete
                            </button>
                          }
                        </div>
                        <p class="mt-1 whitespace-pre-line text-sm text-zinc-300">{{ comment.content }}</p>
                      </div>
                    </div>
                  } @empty {
                    <p class="text-sm text-zinc-500">No comments yet. Be the first to share your thoughts.</p>
                  }
                </div>
              </section>
            </div>
          </div>

          <!-- Up Next Sidebar -->
          <aside class="space-y-4">
            <h2 class="text-sm font-bold uppercase tracking-wider text-zinc-400">Up Next</h2>
            <div class="space-y-3">
              @for (item of relatedVideos(); track item.id) {
                <a
                  [routerLink]="['/watch', item.id]"
                  class="group flex gap-3 rounded-xl border border-zinc-800/70 bg-zinc-900/40 p-2 transition hover:border-zinc-700 hover:bg-zinc-900"
                >
                  <div class="relative aspect-video w-36 shrink-0 overflow-hidden rounded-lg bg-zinc-950">
                    @if (item.thumbnailUrl) {
                      <img
                        [src]="item.thumbnailUrl"
                        [alt]="item.title"
                        (error)="$any($event.target).style.display='none'"
                        class="h-full w-full object-cover transition group-hover:scale-105"
                      />
                    }
                    <span class="absolute bottom-1 right-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {{ formatDuration(item.durationSeconds) }}
                    </span>
                  </div>
                  <div class="min-w-0 flex-1">
                    <h3 class="line-clamp-2 text-xs font-semibold leading-snug text-zinc-100 group-hover:text-rose-400">
                      {{ item.title }}
                    </h3>
                    <p class="mt-1 text-xs text-zinc-400">{{ item.author.username }}</p>
                    <p class="mt-0.5 text-[11px] text-zinc-500">
                      {{ formatCompactCount(item.viewsCount) }} views
                    </p>
                  </div>
                </a>
              }
            </div>
          </aside>
        </div>
        }
      }
    </div>
  `,
})
export class WatchPageComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly videoService = inject(VideoService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly video = signal<VideoDto | null>(null);
  readonly comments = signal<CommentDto[]>([]);
  readonly relatedVideos = signal<VideoDto[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly likePending = signal(false);
  readonly commentPending = signal(false);

  newComment = '';
  private viewedVideoIds = new Set<string>();

  protected readonly formatCompactCount = formatCompactCount;
  protected readonly formatDuration = formatDuration;
  protected readonly formatRelativeDate = formatRelativeDate;

  ngOnInit(): void {
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const id = params.get('id');
        if (id) {
          this.loadWatchData(id);
        }
      });
  }

  loadWatchData(videoId: string): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      video: this.videoService.getVideo(videoId),
      comments: this.videoService.getComments(videoId),
      feed: this.videoService.getVideos({ page: 1, pageSize: 10 }),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ video, comments, feed }) => {
          this.video.set(video);
          this.comments.set(comments);
          this.relatedVideos.set(feed.items.filter((v) => v.id !== video.id).slice(0, 6));
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set('Video not found or API unavailable.');
          this.loading.set(false);
        },
      });
  }

  recordViewOnce(videoId: string): void {
    if (this.viewedVideoIds.has(videoId)) {
      return;
    }
    this.viewedVideoIds.add(videoId);

    this.videoService
      .incrementViews(videoId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.video.update((current) =>
            current && current.id === res.videoId ? { ...current, viewsCount: res.viewsCount } : current
          );
        },
      });
  }

  toggleLike(): void {
    const current = this.video();
    if (!current || this.likePending()) {
      return;
    }
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: `/watch/${current.id}` } });
      return;
    }

    this.likePending.set(true);
    const request$ = current.isLikedByCurrentUser
      ? this.videoService.unlikeVideo(current.id)
      : this.videoService.likeVideo(current.id);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        this.video.update((v) =>
          v
            ? {
                ...v,
                likesCount: res.likesCount,
                isLikedByCurrentUser: res.isLikedByCurrentUser,
              }
            : null
        );
        this.likePending.set(false);
      },
      error: () => {
        this.likePending.set(false);
      },
    });
  }

  submitComment(): void {
    const current = this.video();
    const content = this.newComment.trim();
    if (!current || !content || this.commentPending()) {
      return;
    }

    this.commentPending.set(true);
    this.videoService
      .addComment(current.id, { content })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.comments.update((list) => [created, ...list]);
          this.newComment = '';
          this.commentPending.set(false);
        },
        error: () => {
          this.commentPending.set(false);
        },
      });
  }

  removeComment(commentId: string): void {
    const current = this.video();
    if (!current) {
      return;
    }

    this.videoService
      .deleteComment(current.id, commentId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.comments.update((list) => list.filter((c) => c.id !== commentId));
        },
      });
  }

  deleteCurrentVideo(videoId: string): void {
    this.videoService
      .deleteVideo(videoId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.router.navigate(['/']);
        },
      });
  }
}
