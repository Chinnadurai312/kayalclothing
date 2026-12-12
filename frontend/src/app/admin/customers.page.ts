import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { InrPipe } from '../shared/pipes';

interface Customer {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: string;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
}

@Component({
  selector: 'k-customers',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, DatePipe, InrPipe],
  template: `
    <h1 class="h2">Customers</h1>
    <label for="cq" class="visually-hidden">Search customers</label>
    <input id="cq" class="form-control mb-3" style="max-width:360px" placeholder="Search name, email or phone" [(ngModel)]="q" (input)="load()" />
    <div class="table-responsive">
      <table class="k-table">
        <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th>Orders</th><th>Total spent</th></tr></thead>
        <tbody>
          @for (c of rows(); track c.id) {
            <tr><td>{{ c.name ?? '—' }} @if (c.role === 'ADMIN') { <span class="k-badge k-badge-new">Admin</span> }</td><td>{{ c.email ?? '—' }}</td><td>{{ c.phone ?? '—' }}</td>
              <td>{{ c.createdAt | date: 'd MMM y' }}</td><td>{{ c.orderCount }}</td><td>{{ c.totalSpent | inr }}</td></tr>
          } @empty { <tr><td colspan="6" class="k-muted">No customers found.</td></tr> }
        </tbody>
      </table>
    </div>
  `,
})
export class CustomersPage {
  private api = inject(ApiService);
  readonly rows = signal<Customer[]>([]);
  q = '';
  constructor() {
    void this.load();
  }
  async load() {
    this.rows.set((await this.api.get<{ items: Customer[] }>('/admin/customers', { q: this.q })).items);
  }
}
