import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-auth-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4 py-12">
      <div class="w-full rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6 shadow-2xl sm:p-8">
        <div class="mb-6 flex rounded-xl border border-zinc-800 bg-zinc-950 p-1">
          <button
            type="button"
            (click)="mode.set('login'); errorMessage.set(null)"
            [class.bg-zinc-800]="mode() === 'login'"
            [class.text-white]="mode() === 'login'"
            class="flex-1 rounded-lg py-2 text-sm font-semibold text-zinc-400 transition hover:text-white"
          >
            Sign in
          </button>
          <button
            type="button"
            (click)="mode.set('register'); errorMessage.set(null)"
            [class.bg-zinc-800]="mode() === 'register'"
            [class.text-white]="mode() === 'register'"
            class="flex-1 rounded-lg py-2 text-sm font-semibold text-zinc-400 transition hover:text-white"
          >
            Create account
          </button>
        </div>

        @if (errorMessage()) {
          <div class="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
            {{ errorMessage() }}
          </div>
        }

        @if (mode() === 'login') {
          <form [formGroup]="loginForm" (ngSubmit)="submitLogin()" class="space-y-4">
            <div>
              <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Email or Username
              </label>
              <input
                type="text"
                formControlName="emailOrUsername"
                placeholder="alex@videoshare.dev"
                class="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white outline-none transition focus:border-rose-500"
              />
            </div>

            <div>
              <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Password
              </label>
              <input
                type="password"
                formControlName="password"
                placeholder="••••••••"
                class="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white outline-none transition focus:border-rose-500"
              />
            </div>

            <button
              type="submit"
              [disabled]="loginForm.invalid || pending()"
              class="w-full rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
            >
              {{ pending() ? 'Signing in...' : 'Sign in' }}
            </button>

            <button
              type="button"
              (click)="fillDemoUser()"
              class="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-500 hover:text-white"
            >
              Fill seeded creator (alex_studio)
            </button>
          </form>
        } @else {
          <form [formGroup]="registerForm" (ngSubmit)="submitRegister()" class="space-y-4">
            <div>
              <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Username
              </label>
              <input
                type="text"
                formControlName="username"
                placeholder="creator_handle"
                class="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white outline-none transition focus:border-rose-500"
              />
            </div>

            <div>
              <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Email
              </label>
              <input
                type="email"
                formControlName="email"
                placeholder="you@example.com"
                class="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white outline-none transition focus:border-rose-500"
              />
            </div>

            <div>
              <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Password
              </label>
              <input
                type="password"
                formControlName="password"
                placeholder="Min 6 characters"
                class="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white outline-none transition focus:border-rose-500"
              />
            </div>

            <button
              type="submit"
              [disabled]="registerForm.invalid || pending()"
              class="w-full rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
            >
              {{ pending() ? 'Creating account...' : 'Create account' }}
            </button>
          </form>
        }
      </div>
    </div>
  `,
})
export class AuthPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly mode = signal<'login' | 'register'>('login');
  readonly pending = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly loginForm = this.fb.nonNullable.group({
    emailOrUsername: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });

  readonly registerForm = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  fillDemoUser(): void {
    this.loginForm.setValue({
      emailOrUsername: 'alex@videoshare.dev',
      password: 'Demo@1234',
    });
  }

  submitLogin(): void {
    if (this.loginForm.invalid || this.pending()) {
      return;
    }

    this.pending.set(true);
    this.errorMessage.set(null);

    this.authService
      .login(this.loginForm.getRawValue())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.navigateAfterAuth(),
        error: (err: HttpErrorResponse) => {
          this.errorMessage.set(err.error?.message ?? 'Invalid credentials.');
          this.pending.set(false);
        },
      });
  }

  submitRegister(): void {
    if (this.registerForm.invalid || this.pending()) {
      return;
    }

    this.pending.set(true);
    this.errorMessage.set(null);

    this.authService
      .register(this.registerForm.getRawValue())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.navigateAfterAuth(),
        error: (err: HttpErrorResponse) => {
          this.errorMessage.set(err.error?.message ?? 'Could not create account.');
          this.pending.set(false);
        },
      });
  }

  private navigateAfterAuth(): void {
    this.pending.set(false);
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/';
    this.router.navigateByUrl(returnUrl);
  }
}
