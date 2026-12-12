import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { ApiService, errorMessage } from '../core/api.service';
import { SiteService } from '../core/site.service';
import { ToastService } from '../core/toast.service';
import type { SiteData } from '../core/models';

type FieldType = 'text' | 'textarea' | 'number' | 'checkbox' | 'image';
interface Field {
  key: string;
  label: string;
  type: FieldType;
}

const RESOURCES: Record<string, { title: string; fields: Field[]; summary: (x: Record<string, unknown>) => string }> = {
  banners: {
    title: 'Hero banners',
    summary: (x) => String(x['title']),
    fields: [
      { key: 'title', label: 'Headline', type: 'text' },
      { key: 'subtitle', label: 'Subtitle', type: 'text' },
      { key: 'ctaLabel', label: 'Button label', type: 'text' },
      { key: 'ctaLink', label: 'Button link (e.g. /collections/co-ords)', type: 'text' },
      { key: 'image', label: 'Image', type: 'image' },
      { key: 'position', label: 'Order', type: 'number' },
      { key: 'active', label: 'Show on home page', type: 'checkbox' },
    ],
  },
  testimonials: {
    title: 'Testimonials',
    summary: (x) => `${x['name']}: “${String(x['quote']).slice(0, 60)}…”`,
    fields: [
      { key: 'name', label: 'Customer name', type: 'text' },
      { key: 'location', label: 'City', type: 'text' },
      { key: 'tag', label: 'What they bought', type: 'text' },
      { key: 'quote', label: 'Quote', type: 'textarea' },
      { key: 'rating', label: 'Rating (1–5)', type: 'number' },
      { key: 'photo', label: 'Photo', type: 'image' },
      { key: 'position', label: 'Order', type: 'number' },
      { key: 'active', label: 'Show', type: 'checkbox' },
    ],
  },
  reels: {
    title: 'Watch & Shop reels',
    summary: (x) => `${x['title']} → ${x['productSlug']}`,
    fields: [
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'videoUrl', label: 'Video URL (MP4, vertical). Leave empty to show the poster only', type: 'text' },
      { key: 'poster', label: 'Poster image', type: 'image' },
      { key: 'productSlug', label: 'Product URL slug', type: 'text' },
      { key: 'position', label: 'Order', type: 'number' },
      { key: 'active', label: 'Show', type: 'checkbox' },
    ],
  },
  collections: {
    title: 'Collections',
    summary: (x) => `${x['title']} (/collections/${x['slug']})${x['ruleTag'] ? ' · auto: tag “' + x['ruleTag'] + '”' : ''}`,
    fields: [
      { key: 'slug', label: 'URL slug', type: 'text' },
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'image', label: 'Tile image', type: 'image' },
      { key: 'ruleTag', label: 'Automatic: include every product with this tag (optional)', type: 'text' },
      { key: 'sortOrder', label: 'Order', type: 'number' },
      { key: 'showInNav', label: 'Show in Shop menu', type: 'checkbox' },
      { key: 'isCategory', label: 'Show in “Shop by Category”', type: 'checkbox' },
    ],
  },
};

/** List + edit form for one storefront resource. */
@Component({
  selector: 'k-resource-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <div class="row g-3 pt-3">
      <div class="col-lg-6">
        @for (item of items(); track item['id']) {
          <div class="k-card p-2 mb-2 d-flex justify-content-between align-items-center gap-2">
            <span class="small">{{ cfg().summary(item) }} @if (item['active'] === false) { <span class="k-muted">(hidden)</span> }</span>
            <span class="text-nowrap"><button type="button" class="btn btn-sm btn-link" (click)="edit(item)">Edit</button><button type="button" class="btn btn-sm btn-link text-danger" (click)="remove(item)">Delete</button></span>
          </div>
        } @empty { <p class="k-muted">Nothing yet.</p> }
      </div>
      <div class="col-lg-6">
        <form class="k-card p-3" (ngSubmit)="save()">
          <h3 class="h6">{{ editingId() ? 'Edit' : 'Add new' }}</h3>
          @for (f of cfg().fields; track f.key) {
            @switch (f.type) {
              @case ('checkbox') { <label class="d-block mb-2"><input type="checkbox" [(ngModel)]="draft[f.key]" [name]="f.key" /> {{ f.label }}</label> }
              @case ('textarea') { <label class="form-label" [for]="'f-' + f.key">{{ f.label }}</label><textarea class="form-control mb-2" rows="3" [id]="'f-' + f.key" [(ngModel)]="draft[f.key]" [name]="f.key"></textarea> }
              @case ('number') { <label class="form-label" [for]="'f-' + f.key">{{ f.label }}</label><input type="number" class="form-control mb-2" [id]="'f-' + f.key" [(ngModel)]="draft[f.key]" [name]="f.key" /> }
              @case ('image') {
                <label class="form-label" [for]="'f-' + f.key">{{ f.label }}</label>
                <div class="d-flex gap-2 mb-2 align-items-center">
                  @if (draft[f.key]) { <img [src]="draft[f.key]" alt="" style="width:48px;height:48px;object-fit:cover;border-radius:3px" /> }
                  <input class="form-control" [id]="'f-' + f.key" [(ngModel)]="draft[f.key]" [name]="f.key" placeholder="Image URL" />
                  <label class="btn btn-sm btn-outline-primary mb-0 text-nowrap">Upload<input type="file" hidden accept="image/jpeg,image/png,image/webp" (change)="upload($event, f.key)" /></label>
                </div>
              }
              @default { <label class="form-label" [for]="'f-' + f.key">{{ f.label }}</label><input class="form-control mb-2" [id]="'f-' + f.key" [(ngModel)]="draft[f.key]" [name]="f.key" /> }
            }
          }
          @if (error()) { <p class="text-danger small" role="alert">{{ error() }}</p> }
          <button type="submit" class="btn btn-primary btn-sm">Save</button>
          @if (editingId()) { <button type="button" class="btn btn-link btn-sm" (click)="reset()">Cancel</button> }
        </form>
      </div>
    </div>
  `,
})
export class ResourceEditorComponent {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private site = inject(SiteService);
  readonly resource = input.required<string>();
  readonly cfg = computed(() => RESOURCES[this.resource()]);
  readonly items = signal<Record<string, unknown>[]>([]);
  readonly editingId = signal<string | null>(null);
  readonly error = signal('');
  draft: Record<string, unknown> = {};

  constructor() {
    effect(() => {
      this.resource();
      untracked(() => {
        this.reset();
        void this.load();
      });
    });
  }

  async load() {
    this.items.set((await this.api.get<{ items: Record<string, unknown>[] }>(`/admin/content/${this.resource()}`)).items);
  }

  edit(item: Record<string, unknown>) {
    this.editingId.set(item['id'] as string);
    this.draft = { ...item };
  }

  reset() {
    this.editingId.set(null);
    this.draft = { active: true, position: 0, sortOrder: 0, rating: 5, showInNav: true, isCategory: true };
  }

  async upload(ev: Event, key: string) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const { url } = await this.api.upload(file);
      this.draft = { ...this.draft, [key]: url };
      // draft is a plain object, so nudge a signal the template reads to re-render (zoneless).
      this.items.set([...this.items()]);
    } catch (e) {
      this.toast.error(errorMessage(e));
    }
    input.value = '';
  }

  async save() {
    this.error.set('');
    const body: Record<string, unknown> = {};
    for (const f of this.cfg().fields) {
      const v = this.draft[f.key];
      if (f.type === 'number') body[f.key] = Number(v ?? 0);
      else if (f.type === 'checkbox') body[f.key] = Boolean(v);
      else body[f.key] = f.key === 'ruleTag' ? (v ? String(v) : null) : String(v ?? '');
    }
    try {
      if (this.editingId()) await this.api.put(`/admin/content/${this.resource()}/${this.editingId()}`, body);
      else await this.api.post(`/admin/content/${this.resource()}`, body);
      this.toast.ok('Saved');
      this.reset();
      await this.load();
      if (this.resource() === 'collections') void this.site.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    }
  }

  async remove(item: Record<string, unknown>) {
    if (!confirm('Delete this item?')) return;
    await this.api.delete(`/admin/content/${this.resource()}/${item['id']}`);
    await this.load();
  }
}

@Component({
  selector: 'k-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatTabsModule, FormsModule, ResourceEditorComponent],
  template: `
    <h1 class="h2">Storefront content</h1>
    <mat-tab-group animationDuration="100ms">
      <mat-tab label="Announcement & contact">
        @if (settings(); as s) {
          <form class="pt-3" style="max-width:720px" (ngSubmit)="saveSettings()">
            <h2 class="h5">Announcement bar</h2>
            <p class="small k-muted">One message per line; they rotate every few seconds.</p>
            <textarea class="form-control mb-3" rows="4" [(ngModel)]="announcementText" name="ann" aria-label="Announcement messages"></textarea>
            <h2 class="h5">Contact details</h2>
            <div class="row g-2">
              @for (k of contactKeys; track k) {
                <div class="col-md-6"><label class="form-label small" [for]="'ct-' + k">{{ k }}</label><input class="form-control" [id]="'ct-' + k" [(ngModel)]="s.contact[k]" [name]="k" /></div>
              }
            </div>
            <h2 class="h5 mt-3">Home page rating</h2>
            <div class="row g-2">
              <div class="col-6"><label class="form-label small" for="st-avg">Average rating</label><input id="st-avg" type="number" step="0.1" min="0" max="5" class="form-control" [(ngModel)]="s.stats.ratingAvg" name="ravg" /></div>
              <div class="col-6"><label class="form-label small" for="st-cnt">Number of reviews</label><input id="st-cnt" type="number" min="0" class="form-control" [(ngModel)]="s.stats.ratingCount" name="rcnt" /></div>
            </div>
            @if (error()) { <p class="text-danger small mt-2" role="alert">{{ error() }}</p> }
            <button type="submit" class="btn btn-primary mt-3">Save settings</button>
          </form>
        }
      </mat-tab>
      <mat-tab label="Hero banners"><ng-template matTabContent><k-resource-editor resource="banners" /></ng-template></mat-tab>
      <mat-tab label="Testimonials"><ng-template matTabContent><k-resource-editor resource="testimonials" /></ng-template></mat-tab>
      <mat-tab label="Reels"><ng-template matTabContent><k-resource-editor resource="reels" /></ng-template></mat-tab>
      <mat-tab label="Collections"><ng-template matTabContent><k-resource-editor resource="collections" /></ng-template></mat-tab>
    </mat-tab-group>
  `,
})
export class ContentPage {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private site = inject(SiteService);
  readonly settings = signal<Omit<SiteData, 'collections' | 'rules'> | null>(null);
  readonly error = signal('');
  readonly contactKeys = ['email', 'phone', 'whatsapp', 'address', 'hours', 'instagram', 'facebook', 'youtube'] as const;
  announcementText = '';

  constructor() {
    void this.api.get<Omit<SiteData, 'collections' | 'rules'>>('/admin/settings').then((s) => {
      this.announcementText = s.announcements.join('\n');
      this.settings.set(s);
    });
  }

  async saveSettings() {
    const s = this.settings();
    if (!s) return;
    this.error.set('');
    try {
      await this.api.put('/admin/settings', {
        announcements: this.announcementText.split('\n').map((l) => l.trim()).filter(Boolean),
        contact: s.contact,
        stats: { ratingAvg: Number(s.stats.ratingAvg), ratingCount: Number(s.stats.ratingCount) },
      });
      this.toast.ok('Settings saved');
      void this.site.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    }
  }
}
