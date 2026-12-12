import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { StarRatingComponent } from '../shared/star-rating.component';

interface AdminReview {
  id: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  photos: string[];
  verified: boolean;
  status: string;
  createdAt: string;
  product: { title: string; slug: string };
}

@Component({
  selector: 'k-admin-reviews',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, StarRatingComponent],
  template: `
    <h1 class="h2">Reviews</h1>
    <div class="btn-group btn-group-sm mb-3" role="group" aria-label="Filter by status">
      @for (s of statuses; track s) {
        <button type="button" class="btn" [class.btn-primary]="status() === s" [class.btn-outline-primary]="status() !== s" (click)="setStatus(s)">{{ s === 'ALL' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase() }}</button>
      }
    </div>
    @for (r of rows(); track r.id) {
      <div class="k-card p-3 mb-2">
        <div class="d-flex justify-content-between flex-wrap gap-2">
          <div><k-stars [value]="r.rating" /> <strong>{{ r.title }}</strong> · <a [routerLink]="['/products', r.product.slug]" target="_blank">{{ r.product.title }}</a></div>
          <span class="small k-muted">{{ r.authorName }} · {{ r.createdAt | date: 'd MMM y' }} · <span [class]="'k-status k-status-' + r.status">{{ r.status }}</span></span>
        </div>
        <p class="mb-2 mt-1">{{ r.body }}</p>
        @if (r.photos.length) { <div class="d-flex gap-2 mb-2">@for (p of r.photos; track p) { <img [src]="p" alt="Review photo" style="width:64px;height:64px;object-fit:cover;border-radius:3px" /> }</div> }
        <div class="d-flex gap-2">
          <button type="button" class="btn btn-sm btn-primary" (click)="set(r, 'APPROVED')" [disabled]="r.status === 'APPROVED'">Approve</button>
          <button type="button" class="btn btn-sm btn-outline-primary" (click)="set(r, 'REJECTED')" [disabled]="r.status === 'REJECTED'">Reject</button>
          <button type="button" class="btn btn-sm btn-link text-danger" (click)="remove(r)">Delete</button>
        </div>
      </div>
    } @empty { <p class="k-muted">No reviews here.</p> }
  `,
})
export class ReviewsPage {
  private api = inject(ApiService);
  readonly statuses = ['PENDING', 'APPROVED', 'REJECTED', 'ALL'];
  readonly status = signal('PENDING');
  readonly rows = signal<AdminReview[]>([]);

  constructor() {
    void this.load();
  }

  setStatus(s: string) {
    this.status.set(s);
    void this.load();
  }

  async load() {
    this.rows.set((await this.api.get<{ items: AdminReview[] }>('/admin/reviews', { status: this.status() })).items);
  }

  async set(r: AdminReview, status: string) {
    await this.api.patch(`/admin/reviews/${r.id}`, { status });
    await this.load();
  }

  async remove(r: AdminReview) {
    if (!confirm('Delete this review?')) return;
    await this.api.delete(`/admin/reviews/${r.id}`);
    await this.load();
  }
}
