import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, FormsModule],
  template: `
    <header class="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
      <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a routerLink="/" class="flex items-center gap-2.5 text-white transition hover:opacity-90">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 shadow-lg shadow-rose-500/20">
            <svg class="h-5 w-5 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5.14v14l11-7-11-7z" />
            </svg>
          </span>
          <span class="text-lg font-bold tracking-tight">VideoShare</span>
        </a>

        <form (ngSubmit)="onSearch()" class="hidden flex-1 max-w-md md:flex">
          <div class="relative w-full">
            <input
              type="search"
              [(ngModel)]="searchTerm"
              name="searchTerm"
              placeholder="Search videos, tags, creators..."
              class="w-full rounded-full border border-zinc-800 bg-zinc-900/90 py-2 pl-4 pr-11 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-rose-500/70 focus:ring-2 focus:ring-rose-500/20"
            />
            <button
              type="submit"
              aria-label="Search"
              class="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
            >
              <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z" />
              </svg>
            </button>
          </div>
        </form>

        <nav class="flex items-center gap-3">
          <a
            routerLink="/"
            routerLinkActive="text-white bg-zinc-800/80"
            [routerLinkActiveOptions]="{ exact: true }"
            class="rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-900 hover:text-white"
          >
            Feed
          </a>

          <a
            routerLink="/upload"
            routerLinkActive="ring-2 ring-rose-400/50"
            class="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm shadow-rose-600/25 transition hover:bg-rose-500"
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 16V4m0 0l-4 4m4-4l4 4M4 20h16" />
            </svg>
            Upload
          </a>

          @if (authService.currentUser(); as user) {
            <div class="flex items-center gap-2.5 pl-1">
              <div class="flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900 py-1 pl-1.5 pr-3">
                <img
                  [src]="user.avatarUrl || 'https://api.dicebear.com/9.x/avataaars/svg?seed=' + user.username"
                  [alt]="user.username"
                  class="h-6 w-6 rounded-full bg-zinc-800 object-cover"
                />
                <span class="hidden text-xs font-medium text-zinc-200 sm:inline">{{ user.username }}</span>
              </div>
              <button
                type="button"
                (click)="logout()"
                class="rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900 hover:text-white"
              >
                Sign out
              </button>
            </div>
          } @else {
            <a
              routerLink="/login"
              class="rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-1.5 text-sm font-medium text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800"
            >
              Sign in
            </a>
          }
        </nav>
      </div>
    </header>
  `,
})
export class NavbarComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  searchTerm = signal('');

  onSearch(): void {
    const query = this.searchTerm().trim();
    this.router.navigate(['/'], {
      queryParams: query ? { search: query } : {},
    });
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
