import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import type { ReviewSummary } from '../core/models';
import { StarRatingComponent } from './star-rating.component';

/** Rating summary, star breakdown, rating filter, photo reviews and the verified-buyer review form. */
@Component({
  selector: 'k-review-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StarRatingComponent, DatePipe, FormsModule, RouterLink],
  styles: `
    .bar { height: 8px; background: var(--k-sand); border-radius: 4px; overflow: hidden; flex: 1; }
    .bar span { display: block; height: 100%; background: var(--k-gold); }
    .row-btn { background: none; border: 0; padding: 2px 4px; display: flex; align-items: center; gap: 8px; width: 100%; font-size: .85rem; border-radius: 4px; }
    .row-btn[aria-pressed="true"] { background: var(--k-teal-tint); }
    .review { border-bottom: 1px solid var(--k-sand); padding: 1rem 0; }
    .photo { width: 72px; height: 72px; object-fit: cover; border-radius: 4px; }
    .verified { color: #1e5b2c; font-size: .8rem; font-weight: 700; }
    .star-input button { background: none; border: 0; font-size: 1.6rem; color: var(--k-gold-dark); padding: 0 2px; }
  `,
  template: `
    <section aria-labelledby="reviews-h">
      <h2 id="reviews-h" class="mb-3">Customer reviews</h2>
      @if (summary(); as s) {
        <div class="row g-4">
          <div class="col-md-4">
            <div class="d-flex align-items-baseline gap-2">
              <span class="display-5 k-display">{{ s.average || '–' }}</span>
              <k-stars [value]="s.average" />
            </div>
            <p class="k-muted small">Based on {{ s.count }} review{{ s.count === 1 ? '' : 's' }}</p>
            @for (b of s.breakdown; track b.stars) {
              <button type="button" class="row-btn" (click)="toggleFilter(b.stars)" [attr.aria-pressed]="filter() === b.stars" [attr.aria-label]="'Show ' + b.stars + '-star reviews (' + b.count + ')'">
                <span style="width:42px">{{ b.stars }} ★</span>
                <span class="bar"><span [style.width.%]="s.count ? (b.count / s.count) * 100 : 0"></span></span>
                <span style="width:28px;text-align:right">{{ b.count }}</span>
              </button>
            }
            <div class="mt-3">
              @if (s.canReview) {
                <button type="button" class="btn btn-outline-primary w-100" (click)="writing.set(!writing())">Write a review</button>
              } @else if (!auth.isLoggedIn()) {
                <p class="small k-muted">Bought this? <a routerLink="/login" [queryParams]="{ returnUrl: '/products/' + slug() }">Log in</a> to review it.</p>
              } @else {
                <p class="small k-muted">Reviews can be written by customers who received this product.</p>
              }
            </div>
          </div>
          <div class="col-md-8">
            @if (writing()) {
              <form class="k-card p-3 mb-3" (ngSubmit)="submit()">
                <fieldset class="star-input mb-2">
                  <legend class="form-label">Your rating</legend>
                  @for (n of [1, 2, 3, 4, 5]; track n) {
                    <button type="button" (click)="rating.set(n)" [attr.aria-label]="n + ' star' + (n > 1 ? 's' : '')" [attr.aria-pressed]="rating() === n">{{ n <= rating() ? '★' : '☆' }}</button>
                  }
                </fieldset>
                <label class="form-label" for="rv-title">Title</label>
                <input id="rv-title" class="form-control mb-2" [(ngModel)]="title" name="title" maxlength="120" />
                <label class="form-label" for="rv-body">Your review</label>
                <textarea id="rv-body" class="form-control mb-2" rows="4" [(ngModel)]="body" name="body" required minlength="10"></textarea>
                <label class="form-label" for="rv-photo">Add photos (optional, up to 4)</label>
                <input id="rv-photo" class="form-control mb-2" type="file" accept="image/jpeg,image/png,image/webp" (change)="upload($event)" [disabled]="photos().length >= 4" />
                <div class="d-flex gap-2 mb-2">@for (p of photos(); track p) { <img [src]="p" class="photo" alt="Your uploaded photo" /> }</div>
                @if (formError()) { <p class="text-danger small" role="alert">{{ formError() }}</p> }
                <button type="submit" class="btn btn-primary" [disabled]="busy()">Submit review</button>
              </form>
            }
            @if (!visible().length) {
              <p class="k-muted">{{ filter() ? 'No ' + filter() + '-star reviews yet.' : 'No reviews yet. Be the first to share how it fits!' }}</p>
            }
            @for (r of visible(); track r.id) {
              <article class="review">
                <div class="d-flex justify-content-between flex-wrap gap-2">
                  <div><k-stars [value]="r.rating" /> <strong class="ms-1">{{ r.title }}</strong></div>
                  <span class="small k-muted">{{ r.createdAt | date: 'd MMM y' }}</span>
                </div>
                <p class="mb-1 mt-1">{{ r.body }}</p>
                @if (r.photos.length) {
                  <div class="d-flex gap-2 mb-1">@for (ph of r.photos; track ph) { <img [src]="ph" class="photo" [alt]="'Photo from ' + r.authorName" loading="lazy" /> }</div>
                }
                <span class="small">{{ r.authorName }}</span>
                @if (r.verified) { <span class="verified ms-2">✓ Verified buyer</span> }
              </article>
            }
          </div>
        </div>
      } @else {
        <div class="k-skeleton" style="height:160px"></div>
      }
    </section>
  `,
})
export class ReviewListComponent {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly slug = input.required<string>();
  readonly summary = signal<ReviewSummary | null>(null);
  readonly filter = signal(0);
  readonly visible = computed(() => (this.summary()?.reviews ?? []).filter((r) => !this.filter() || r.rating === this.filter()));

  readonly writing = signal(false);
  readonly rating = signal(5);
  readonly photos = signal<string[]>([]);
  readonly busy = signal(false);
  readonly formError = signal('');
  title = '';
  body = '';

  constructor() {
    effect(() => void this.load(this.slug()));
  }

  async load(slug: string) {
    this.summary.set(null);
    try {
      this.summary.set(await this.api.get<ReviewSummary>(`/products/${slug}/reviews`));
    } catch {
      this.summary.set({ average: 0, count: 0, breakdown: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: 0 })), canReview: false, reviews: [] });
    }
  }

  toggleFilter(stars: number) {
    this.filter.set(this.filter() === stars ? 0 : stars);
  }

  async upload(ev: Event) {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const { url } = await this.api.upload(file);
      this.photos.update((p) => [...p, url]);
    } catch (e) {
      this.formError.set(errorMessage(e));
    }
    (ev.target as HTMLInputElement).value = '';
  }

  async submit() {
    this.busy.set(true);
    this.formError.set('');
    try {
      const res = await this.api.post<{ message: string }>(`/products/${this.slug()}/reviews`, { rating: this.rating(), title: this.title, body: this.body, photos: this.photos() });
      this.toast.ok(res.message);
      this.writing.set(false);
      await this.load(this.slug());
    } catch (e) {
      this.formError.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
