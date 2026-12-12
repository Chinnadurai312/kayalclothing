import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import type { ProductCard } from './models';

const KEY = 'kayal.wishlist';

/** Wishlist of product slugs. Guests keep it in the browser; it merges into the account on login. */
@Injectable({ providedIn: 'root' })
export class WishlistService {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  readonly slugs = signal<string[]>(read());
  readonly count = computed(() => this.slugs().length);

  constructor() {
    this.auth.onLogin(() => void this.syncAfterLogin());
    if (this.auth.isLoggedIn()) void this.loadFromServer();
  }

  has(slug: string) {
    return this.slugs().includes(slug);
  }

  async toggle(slug: string): Promise<boolean> {
    const adding = !this.has(slug);
    this.set(adding ? [slug, ...this.slugs()] : this.slugs().filter((s) => s !== slug));
    if (this.auth.isLoggedIn()) {
      try {
        if (adding) await this.api.post('/wishlist', { slugs: [slug] });
        else await this.api.delete(`/wishlist/${encodeURIComponent(slug)}`);
      } catch {
        /* keep local state; it syncs next login */
      }
    }
    return adding;
  }

  async products(): Promise<ProductCard[]> {
    if (!this.slugs().length) return [];
    const res = await this.api.get<{ items: ProductCard[] }>('/products', { slugs: this.slugs().join(',') });
    return res.items;
  }

  private async syncAfterLogin() {
    const local = this.slugs();
    if (local.length) await this.api.post('/wishlist', { slugs: local }).catch(() => undefined);
    await this.loadFromServer();
  }

  private async loadFromServer() {
    try {
      const res = await this.api.get<{ items: ProductCard[] }>('/wishlist');
      this.set(res.items.map((p) => p.slug));
    } catch {
      /* offline or logged out */
    }
  }

  private set(slugs: string[]) {
    this.slugs.set(slugs);
    localStorage.setItem(KEY, JSON.stringify(slugs));
  }
}

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((s) => typeof s === 'string') : [];
  } catch {
    return [];
  }
}
