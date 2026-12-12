import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';
import { ToastService } from '../core/toast.service';
import type { ProductCard } from '../core/models';
import { InrPipe } from '../shared/pipes';

type Row = ProductCard & { active: boolean; stock: number; salesCount: number; variantCount: number };

@Component({
  selector: 'k-admin-products',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FormsModule, InrPipe],
  template: `
    <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
      <h1 class="h2 mb-0">Products</h1>
      <div class="d-flex gap-2">
        <a routerLink="/admin/products/import" class="btn btn-outline-primary btn-sm">Import CSV</a>
        <a routerLink="/admin/products/new" class="btn btn-primary btn-sm">+ Add product</a>
      </div>
    </div>
    <form class="mb-3" (ngSubmit)="load()" role="search">
      <label for="ps" class="visually-hidden">Search products</label>
      <input id="ps" class="form-control" style="max-width:360px" placeholder="Search by name, URL or SKU" [(ngModel)]="q" name="q" (input)="load()" />
    </form>
    <div class="table-responsive">
      <table class="k-table">
        <thead><tr><th></th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Sold</th><th>Status</th><th></th></tr></thead>
        <tbody>
          @for (p of rows(); track p.id) {
            <tr>
              <td><img [src]="p.images[0]?.url" alt="" style="width:40px;height:52px;object-fit:cover;border-radius:3px" /></td>
              <td><a [routerLink]="[p.id]" class="fw-semibold">{{ p.title }}</a><br /><span class="small k-muted">{{ p.variantCount }} variants · {{ p.fabric }}</span></td>
              <td>{{ p.category }}</td>
              <td>{{ p.price | inr }} @if (p.mrp > p.price) { <span class="k-mrp">{{ p.mrp | inr }}</span> }</td>
              <td><span [class]="'k-status ' + (p.stock === 0 ? 'k-status-CANCELLED' : p.stock <= 3 ? 'k-status-PENDING' : 'k-status-DELIVERED')">{{ p.stock }}</span></td>
              <td>{{ p.salesCount }}</td>
              <td>{{ p.active ? 'Live' : 'Hidden' }}</td>
              <td class="text-nowrap"><a [routerLink]="[p.id]" class="btn btn-sm btn-link">Edit</a><button type="button" class="btn btn-sm btn-link text-danger" (click)="remove(p)">Delete</button></td>
            </tr>
          } @empty { <tr><td colspan="8" class="k-muted">No products found.</td></tr> }
        </tbody>
      </table>
    </div>
  `,
})
export class AdminProductsPage {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  readonly rows = signal<Row[]>([]);
  q = '';

  constructor() {
    void this.load();
  }

  async load() {
    this.rows.set((await this.api.get<{ items: Row[] }>('/admin/products', { q: this.q })).items);
  }

  async remove(p: Row) {
    if (!confirm(`Delete "${p.title}"? Products with orders are hidden instead.`)) return;
    try {
      const r = await this.api.delete<{ message?: string }>(`/admin/products/${p.id}`);
      this.toast.ok(r.message ?? 'Product deleted');
      await this.load();
    } catch (e) {
      this.toast.error(errorMessage(e));
    }
  }
}
