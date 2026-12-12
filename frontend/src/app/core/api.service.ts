import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

type Params = Record<string, string | number | boolean | undefined | null>;

/** Thin promise-based wrapper over HttpClient for the Kayal API. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = environment.apiBase;

  get<T>(path: string, params?: Params): Promise<T> {
    return firstValueFrom(this.http.get<T>(this.base + path, { params: toParams(params) }));
  }
  post<T>(path: string, body?: unknown): Promise<T> {
    return firstValueFrom(this.http.post<T>(this.base + path, body ?? {}));
  }
  put<T>(path: string, body: unknown): Promise<T> {
    return firstValueFrom(this.http.put<T>(this.base + path, body));
  }
  patch<T>(path: string, body: unknown): Promise<T> {
    return firstValueFrom(this.http.patch<T>(this.base + path, body));
  }
  delete<T>(path: string): Promise<T> {
    return firstValueFrom(this.http.delete<T>(this.base + path));
  }
  upload(file: File): Promise<{ url: string }> {
    const form = new FormData();
    form.append('file', file);
    return firstValueFrom(this.http.post<{ url: string }>(this.base + '/uploads', form));
  }
}

function toParams(params?: Params): HttpParams | undefined {
  if (!params) return undefined;
  let p = new HttpParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') p = p.set(k, String(v));
  return p;
}

/** Turns any API failure into a sentence a shopper can read. */
export function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'We could not reach the store. Please check your connection and try again.';
    const msg = (err.error as { error?: string } | null)?.error;
    if (msg) return msg;
    if (err.status === 404) return 'We could not find that.';
    return 'Something went wrong. Please try again.';
  }
  return err instanceof Error ? err.message : 'Something went wrong. Please try again.';
}
