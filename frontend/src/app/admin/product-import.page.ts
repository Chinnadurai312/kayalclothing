import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';

const SAMPLE = `slug,title,category,fabric,occasion,setType,mrp,price,colour,colourHex,sizes,stock,image,description,tags
lotus-cotton-kurta-set,Lotus Cotton Kurta Set,cotton-salwars,Cotton,Daily,3-piece with dupatta,1899,1499,Pink,#E58FA5,S|M|L|XL,8,/api/img/product?c=%23E58FA5&l=Lotus,Soft cotton with lotus block print.,cotton|everyday
lotus-cotton-kurta-set,Lotus Cotton Kurta Set,cotton-salwars,Cotton,Daily,3-piece with dupatta,1899,1499,Indigo,#2E3A87,S|M|L|XL,5,/api/img/product?c=%232E3A87&l=Lotus,Soft cotton with lotus block print.,cotton|everyday`;

interface Result {
  results: { slug: string; status: string; message?: string }[];
  created: number;
  updated: number;
  errors: number;
}

@Component({
  selector: 'k-product-import',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink],
  template: `
    <a routerLink="/admin/products" class="small">← Products</a>
    <h1 class="h2 mt-1">Import products from CSV</h1>
    <div class="k-card p-3 mb-3">
      <p class="mb-2">One row per colour. Rows with the same <code>slug</code> become one product with colour variants. <code>sizes</code> is separated by <code>|</code>, and <code>stock</code> applies to each size. Existing slugs are updated.</p>
      <p class="small k-muted mb-2">Columns: {{ columns }}</p>
      <button type="button" class="btn btn-sm btn-outline-primary" (click)="csv.set(sample)">Load sample</button>
      <label class="btn btn-sm btn-outline-primary mb-0 ms-2">Choose CSV file<input type="file" accept=".csv,text/csv" hidden (change)="readFile($event)" /></label>
    </div>
    <label for="csv" class="form-label">CSV</label>
    <textarea id="csv" class="form-control font-monospace small" rows="10" [ngModel]="csv()" (ngModelChange)="csv.set($event)"></textarea>
    <button type="button" class="btn btn-primary mt-3" (click)="run()" [disabled]="!csv().trim() || busy()">{{ busy() ? 'Importing…' : 'Import' }}</button>
    @if (error()) { <p class="text-danger mt-2" role="alert">{{ error() }}</p> }
    @if (result(); as r) {
      <div class="k-card p-3 mt-3" role="status">
        <p><strong>{{ r.created }}</strong> created · <strong>{{ r.updated }}</strong> updated · <strong [class.text-danger]="r.errors">{{ r.errors }}</strong> errors</p>
        <table class="k-table"><thead><tr><th>Slug</th><th>Result</th><th>Message</th></tr></thead>
          <tbody>@for (x of r.results; track x.slug) { <tr><td>{{ x.slug }}</td><td>{{ x.status }}</td><td class="small">{{ x.message }}</td></tr> }</tbody></table>
      </div>
    }
  `,
})
export class ProductImportPage {
  private api = inject(ApiService);
  readonly sample = SAMPLE;
  readonly columns = SAMPLE.split('\n')[0].replace(/,/g, ', ');
  readonly csv = signal('');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly result = signal<Result | null>(null);

  async readFile(ev: Event) {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (file) this.csv.set(await file.text());
  }

  async run() {
    this.busy.set(true);
    this.error.set('');
    try {
      this.result.set(await this.api.post<Result>('/admin/products/import', { csv: this.csv() }));
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
