import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthResponse, LoginRequest, RegisterRequest, UserDto } from '../models/api.models';

const TOKEN_STORAGE_KEY = 'videoshare_jwt_token';
const EXPIRES_STORAGE_KEY = 'videoshare_jwt_expires';
const USER_STORAGE_KEY = 'videoshare_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/auth`;

  private readonly _currentUser = signal<UserDto | null>(this.loadStoredUser());

  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this._currentUser() !== null && this.hasValidToken());

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, request).pipe(
      tap((response) => this.persistSession(response))
    );
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, request).pipe(
      tap((response) => this.persistSession(response))
    );
  }

  fetchCurrentUser(): Observable<UserDto> {
    return this.http.get<UserDto>(`${this.apiUrl}/me`).pipe(
      tap((user) => {
        this._currentUser.set(user);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      })
    );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(EXPIRES_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    this._currentUser.set(null);
  }

  getToken(): string | null {
    if (!this.hasValidToken()) {
      return null;
    }
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  }

  private hasValidToken(): boolean {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const expiresAt = localStorage.getItem(EXPIRES_STORAGE_KEY);
    if (!token || !expiresAt) {
      return false;
    }
    const expiryMs = Date.parse(expiresAt);
    if (Number.isNaN(expiryMs) || expiryMs <= Date.now()) {
      this.logout();
      return false;
    }
    return true;
  }

  private persistSession(response: AuthResponse): void {
    localStorage.setItem(TOKEN_STORAGE_KEY, response.token);
    localStorage.setItem(EXPIRES_STORAGE_KEY, response.expiresAt);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response.user));
    this._currentUser.set(response.user);
  }

  private loadStoredUser(): UserDto | null {
    if (!this.hasValidToken()) {
      return null;
    }
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as UserDto;
    } catch {
      return null;
    }
  }
}
