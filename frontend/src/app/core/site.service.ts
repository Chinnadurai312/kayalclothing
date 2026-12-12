import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import type { SiteData } from './models';

const RECENT_KEY = 'kayal.recent';

/** Store-wide data (navigation, contact details, store rules) loaded once. */
@Injectable({ providedIn: 'root' })
export class SiteService {
  private api = inject(ApiService);
  readonly data = signal<SiteData | null>(null);
  readonly navCollections = computed(() => (this.data()?.collections ?? []).filter((c) => c.showInNav));
  readonly freeShippingThreshold = computed(() => this.data()?.rules.freeShippingThreshold ?? 999);
  readonly whatsapp = computed(() => this.data()?.contact.whatsapp ?? '919876543210');

  constructor() {
    void this.load();
  }

  async load() {
    try {
      this.data.set(await this.api.get<SiteData>('/site'));
    } catch {
      /* header falls back to defaults */
    }
  }

  whatsappLink(text: string) {
    return `https://wa.me/${this.whatsapp()}?text=${encodeURIComponent(text)}`;
  }
}

/** Remembers the last products a shopper opened. */
@Injectable({ providedIn: 'root' })
export class RecentlyViewedService {
  readonly slugs = signal<string[]>(readRecent());

  add(slug: string) {
    const next = [slug, ...this.slugs().filter((s) => s !== slug)].slice(0, 12);
    this.slugs.set(next);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  }
}

function readRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((s) => typeof s === 'string') : [];
  } catch {
    return [];
  }
}
