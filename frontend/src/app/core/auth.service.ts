import { HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { tap } from 'rxjs';
import { ApiService } from './api.service';
import { environment } from '../../environments/environment';
import type { User } from './models';

const TOKEN_KEY = 'kayal.token';
const USER_KEY = 'kayal.user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(ApiService);
  private router = inject(Router);

  readonly token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  readonly user = signal<User | null>(readJson<User>(USER_KEY));
  readonly isLoggedIn = computed(() => !!this.token());
  readonly isAdmin = computed(() => this.user()?.role === 'ADMIN');

  /** Callbacks run after login (wishlist merge etc.), registered by other services. */
  private loginHooks: (() => void)[] = [];
  onLogin(fn: () => void) {
    this.loginHooks.push(fn);
  }

  async requestOtp(phone: string) {
    return this.api.post<{ sent: boolean; devCode?: string }>('/auth/otp/request', { phone });
  }

  async verifyOtp(phone: string, code: string, name?: string) {
    const res = await this.api.post<{ token: string; user: User }>('/auth/otp/verify', { phone, code, name });
    this.setSession(res.token, res.user);
  }

  async login(email: string, password: string) {
    const res = await this.api.post<{ token: string; user: User }>('/auth/login', { email, password });
    this.setSession(res.token, res.user);
  }

  async register(name: string, email: string, password: string) {
    const res = await this.api.post<{ token: string; user: User }>('/auth/register', { name, email, password });
    this.setSession(res.token, res.user);
  }

  async refreshUser() {
    if (!this.token()) return;
    try {
      const res = await this.api.get<{ user: User }>('/auth/me');
      this.user.set(res.user);
      localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    } catch {
      /* interceptor logs out on 401 */
    }
  }

  async updateProfile(data: Partial<Pick<User, 'name' | 'email' | 'phone'>>) {
    const res = await this.api.patch<{ user: User }>('/auth/me', data);
    this.user.set(res.user);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
  }

  logout(redirect = true) {
    this.token.set(null);
    this.user.set(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    if (redirect) void this.router.navigateByUrl('/');
  }

  private setSession(token: string, user: User) {
    this.token.set(token);
    this.user.set(user);
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.loginHooks.forEach((fn) => fn());
  }
}

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/** Adds the bearer token to API calls and signs out when the token is rejected. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  if (!token || !req.url.startsWith(environment.apiBase)) return next(req);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    tap({
      error: (err) => {
        if (err?.status === 401) auth.logout(false);
      },
    }),
  );
};

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.isLoggedIn()) return true;
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.isAdmin()) return true;
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url, admin: 1 } });
};
