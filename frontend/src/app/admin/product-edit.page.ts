import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { FormArray, FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';
import { ToastService } from '../core/toast.service';
import { FABRICS, OCCASIONS, SET_TYPES, SIZES, type CollectionInfo } from '../core/models';

interface ProductForm {
  slug: string;
  title: string;
  description: string;
  category: string;
  fabric: string;
  occasion: string;
  setType: string;
  sleeve: string;
  neck: string;
  tags: string[];
  mrp: number;
  price: number;
  careInfo: string;
  setContents: string;
  fitNotes: string;
  videoUrl: string | null;
  isBestseller: boolean;
  featuredRank: number;
  seoTitle: string | null;
  seoDescription: string | null;
  active: boolean;
  images: { url: string; alt: string; colour: string | null }[];
  variants: { colour: string; colourHex: string; size: string; sku: string; stock: number }[];
  collectionSlugs: string[];
}

@Component({
  selector: 'k-product-edit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  styles: `
    .panel { background: #fff; border: 1px solid var(--k-sand); border-radius: var(--k-radius); padding: 1.1rem; margin-bottom: 1rem; }
    .panel h2 { font-size: 1.1rem; font-family: var(--k-font-body); font-weight: 700; }
    .img-row img { width: 48px; height: 64px; object-fit: cover; border-radius: 3px; background: #f3ece0; }
    .k-table td { padding: .3rem .4rem; }
    .k-table input, .k-table select { padding: .25rem .4rem; font-size: .85rem; }
  `,
  template: `
    <a routerLink="/admin/products" class="small">← Products</a>
    <h1 class="h2 mt-1">{{ id() ? 'Edit product' : 'Add product' }}</h1>
    <form [formGroup]="form" (ngSubmit)="save()">
      <div class="row g-3">
        <div class="col-xl-8">
          <section class="panel">
            <h2>Details</h2>
            <div class="row g-3">
              <div class="col-md-8"><label class="form-label" for="pe-title">Title</label><input id="pe-title" class="form-control" formControlName="title" /></div>
              <div class="col-md-4"><label class="form-label" for="pe-slug">URL slug</label><input id="pe-slug" class="form-control" formControlName="slug" placeholder="auto from title" /></div>
              <div class="col-12"><label class="form-label" for="pe-desc">Description</label><textarea id="pe-desc" class="form-control" rows="4" formControlName="description"></textarea></div>
              <div class="col-md-4"><label class="form-label" for="pe-cat">Main category</label>
                <select id="pe-cat" class="form-select" formControlName="category">@for (c of collections(); track c.slug) { <option [value]="c.slug">{{ c.title }}</option> }</select></div>
              <div class="col-md-4"><label class="form-label" for="pe-fab">Fabric</label>
                <select id="pe-fab" class="form-select" formControlName="fabric">@for (f of fabrics; track f) { <option [value]="f">{{ f }}</option> }</select></div>
              <div class="col-md-4"><label class="form-label" for="pe-occ">Occasion</label>
                <select id="pe-occ" class="form-select" formControlName="occasion">@for (o of occasions; track o) { <option [value]="o">{{ o }}</option> }</select></div>
              <div class="col-md-4"><label class="form-label" for="pe-set">Set type</label>
                <select id="pe-set" class="form-select" formControlName="setType">@for (s of setTypes; track s) { <option [value]="s">{{ s }}</option> }</select></div>
              <div class="col-md-4"><label class="form-label" for="pe-sleeve">Sleeve</label><input id="pe-sleeve" class="form-control" formControlName="sleeve" /></div>
              <div class="col-md-4"><label class="form-label" for="pe-neck">Neck</label><input id="pe-neck" class="form-control" formControlName="neck" /></div>
              <div class="col-12"><label class="form-label" for="pe-tags">Tags (comma separated)</label><input id="pe-tags" class="form-control" [value]="tagsText()" (change)="setTags($any($event.target).value)" /></div>
              <div class="col-md-4"><label class="form-label" for="pe-care">Fabric &amp; care</label><textarea id="pe-care" class="form-control" rows="3" formControlName="careInfo"></textarea></div>
              <div class="col-md-4"><label class="form-label" for="pe-sc">What's in the set</label><textarea id="pe-sc" class="form-control" rows="3" formControlName="setContents"></textarea></div>
              <div class="col-md-4"><label class="form-label" for="pe-fit">Fit notes</label><textarea id="pe-fit" class="form-control" rows="3" formControlName="fitNotes"></textarea></div>
            </div>
          </section>

          <section class="panel">
            <h2>Images</h2>
            <p class="small k-muted">The first image is the main one. Tag an image with a colour to show it when that colour is chosen.</p>
            <div formArrayName="images">
              @for (g of images.controls; track g; let i = $index) {
                <div class="img-row d-flex gap-2 align-items-center mb-2" [formGroupName]="i">
                  <img [src]="g.value.url" alt="" />
                  <input class="form-control form-control-sm" formControlName="url" placeholder="Image URL" [attr.aria-label]="'Image ' + (i + 1) + ' URL'" />
                  <input class="form-control form-control-sm" formControlName="alt" placeholder="Alt text" [attr.aria-label]="'Image ' + (i + 1) + ' alt text'" />
                  <select class="form-select form-select-sm" style="max-width:140px" formControlName="colour" [attr.aria-label]="'Image ' + (i + 1) + ' colour'">
                    <option [ngValue]="null">Any colour</option>@for (c of colourNames(); track c) { <option [value]="c">{{ c }}</option> }
                  </select>
                  <button type="button" class="btn btn-sm btn-link text-danger" (click)="images.removeAt(i)" [attr.aria-label]="'Remove image ' + (i + 1)">✕</button>
                </div>
              }
            </div>
            <div class="d-flex gap-2 flex-wrap">
              <button type="button" class="btn btn-sm btn-outline-primary" (click)="addImage()">+ Image URL</button>
              <label class="btn btn-sm btn-outline-primary mb-0">Upload image<input type="file" hidden accept="image/jpeg,image/png,image/webp" (change)="upload($event)" /></label>
            </div>
          </section>

          <section class="panel">
            <h2>Variants (colour × size)</h2>
            <div class="row g-2 align-items-end mb-3">
              <div class="col-md-3"><label class="form-label small" for="g-col">Colour name</label><input id="g-col" class="form-control form-control-sm" #gc placeholder="Teal" /></div>
              <div class="col-md-2"><label class="form-label small" for="g-hex">Colour</label><input id="g-hex" type="color" class="form-control form-control-sm form-control-color w-100" #gh value="#0F5257" /></div>
              <div class="col-md-2"><label class="form-label small" for="g-stock">Stock each</label><input id="g-stock" type="number" min="0" class="form-control form-control-sm" #gs value="10" /></div>
              <div class="col-md-5">
                <span class="form-label small d-block">Sizes</span>
                <div class="d-flex flex-wrap gap-1">
                  @for (s of sizes; track s) {
                    <label class="small"><input type="checkbox" [checked]="genSizes().includes(s)" (change)="toggleGenSize(s)" /> {{ s }}</label>
                  }
                </div>
              </div>
              <div class="col-12"><button type="button" class="btn btn-sm btn-primary" (click)="generate(gc.value, gh.value, +gs.value); gc.value = ''">Add colour in these sizes</button></div>
            </div>
            <div class="table-responsive">
              <table class="k-table">
                <thead><tr><th>Colour</th><th>Hex</th><th>Size</th><th>SKU</th><th>Stock</th><th></th></tr></thead>
                <tbody formArrayName="variants">
                  @for (g of variants.controls; track g; let i = $index) {
                    <tr [formGroupName]="i">
                      <td><input class="form-control" formControlName="colour" aria-label="Colour" /></td>
                      <td><input type="color" class="form-control form-control-color" formControlName="colourHex" aria-label="Colour hex" /></td>
                      <td><select class="form-select" formControlName="size" aria-label="Size">@for (s of sizes; track s) { <option [value]="s">{{ s }}</option> }</select></td>
                      <td><input class="form-control" formControlName="sku" aria-label="SKU" /></td>
                      <td><input type="number" min="0" class="form-control" style="width:80px" formControlName="stock" aria-label="Stock" /></td>
                      <td><button type="button" class="btn btn-sm btn-link text-danger" (click)="variants.removeAt(i)" aria-label="Remove variant">✕</button></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div class="col-xl-4">
          <section class="panel">
            <h2>Pricing</h2>
            <div class="row g-2">
              <div class="col-6"><label class="form-label" for="pe-mrp">MRP (₹)</label><input id="pe-mrp" type="number" min="1" class="form-control" formControlName="mrp" /></div>
              <div class="col-6"><label class="form-label" for="pe-price">Selling price (₹)</label><input id="pe-price" type="number" min="1" class="form-control" formControlName="price" /></div>
            </div>
            @if (form.value.mrp && form.value.price && form.value.price! > form.value.mrp!) { <p class="text-danger small mt-2 mb-0">Selling price cannot be above MRP.</p> }
          </section>
          <section class="panel">
            <h2>Visibility</h2>
            <label class="d-block mb-2"><input type="checkbox" formControlName="active" /> Live on the store</label>
            <label class="d-block mb-2"><input type="checkbox" formControlName="isBestseller" /> Bestseller badge</label>
            <label class="form-label" for="pe-rank">Featured order (lower shows first)</label>
            <input id="pe-rank" type="number" class="form-control mb-3" formControlName="featuredRank" />
            <span class="form-label d-block">Also show in collections</span>
            @for (c of collections(); track c.slug) {
              <label class="d-block small"><input type="checkbox" [checked]="form.value.collectionSlugs?.includes(c.slug)" (change)="toggleCollection(c.slug)" /> {{ c.title }}</label>
            }
          </section>
          <section class="panel">
            <h2>SEO</h2>
            <label class="form-label" for="pe-st">Page title</label><input id="pe-st" class="form-control mb-2" formControlName="seoTitle" maxlength="70" />
            <label class="form-label" for="pe-sd">Meta description</label><textarea id="pe-sd" class="form-control mb-2" rows="3" formControlName="seoDescription" maxlength="170"></textarea>
            <label class="form-label" for="pe-vid">Video URL (optional, MP4)</label><input id="pe-vid" class="form-control" formControlName="videoUrl" />
          </section>
          @if (error()) { <p class="text-danger" role="alert">{{ error() }}</p> }
          <div class="d-grid gap-2">
            <button type="submit" class="btn btn-primary" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save product' }}</button>
            @if (savedSlug()) { <a [routerLink]="['/products', savedSlug()]" target="_blank" class="btn btn-outline-primary">View on store</a> }
          </div>
        </div>
      </div>
    </form>
  `,
})
export class ProductEditPage {
  private fb = inject(NonNullableFormBuilder);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private router = inject(Router);

  readonly id = input<string>('');
  readonly fabrics = FABRICS;
  readonly occasions = OCCASIONS;
  readonly setTypes = SET_TYPES;
  readonly sizes = SIZES;
  readonly collections = signal<(CollectionInfo & { id: string })[]>([]);
  readonly genSizes = signal<string[]>(['S', 'M', 'L', 'XL', 'XXL']);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly savedSlug = signal('');
  readonly tagsText = signal('');
  readonly colourNames = signal<string[]>([]);

  readonly form = this.fb.group({
    slug: [''],
    title: ['', [Validators.required, Validators.minLength(3)]],
    description: [''],
    category: ['', Validators.required],
    fabric: ['Cotton'],
    occasion: ['Daily'],
    setType: ['3-piece with dupatta'],
    sleeve: [''],
    neck: [''],
    tags: [[] as string[]],
    mrp: [0, [Validators.required, Validators.min(1)]],
    price: [0, [Validators.required, Validators.min(1)]],
    careInfo: [''],
    setContents: [''],
    fitNotes: [''],
    videoUrl: [null as string | null],
    isBestseller: [false],
    featuredRank: [100],
    seoTitle: [null as string | null],
    seoDescription: [null as string | null],
    active: [true],
    images: this.fb.array<FormGroup>([]),
    variants: this.fb.array<FormGroup>([]),
    collectionSlugs: [[] as string[]],
  });

  get images() {
    return this.form.controls.images as FormArray<FormGroup>;
  }
  get variants() {
    return this.form.controls.variants as FormArray<FormGroup>;
  }

  constructor() {
    void this.api.get<{ items: (CollectionInfo & { id: string })[] }>('/admin/content/collections').then((r) => {
      this.collections.set(r.items);
      if (!this.form.value.category && r.items[0]) this.form.controls.category.setValue(r.items[0].slug);
    });
    this.variants.valueChanges.subscribe((vs: { colour: string }[]) => this.colourNames.set([...new Set(vs.map((v) => v.colour).filter(Boolean))]));
    effect(() => {
      const id = this.id();
      if (id) untracked(() => void this.load(id));
    });
  }

  private async load(id: string) {
    const { product } = await this.api.get<{ product: ProductForm }>(`/admin/products/${id}`);
    this.images.clear();
    this.variants.clear();
    product.images.forEach((i) => this.images.push(this.imageGroup(i)));
    product.variants.forEach((v) => this.variants.push(this.variantGroup(v)));
    this.form.patchValue({ ...product });
    this.tagsText.set(product.tags.join(', '));
    this.savedSlug.set(product.slug);
  }

  private imageGroup(i: { url: string; alt: string; colour: string | null }) {
    return this.fb.group({ url: [i.url, Validators.required], alt: [i.alt], colour: [i.colour as string | null] });
  }

  private variantGroup(v: { colour: string; colourHex: string; size: string; sku: string; stock: number }) {
    return this.fb.group({
      colour: [v.colour, Validators.required],
      colourHex: [v.colourHex, Validators.required],
      size: [v.size, Validators.required],
      sku: [v.sku, Validators.required],
      stock: [v.stock, [Validators.required, Validators.min(0)]],
    });
  }

  addImage() {
    this.images.push(this.imageGroup({ url: '', alt: this.form.value.title ?? '', colour: null }));
  }

  async upload(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const { url } = await this.api.upload(file);
      this.images.push(this.imageGroup({ url, alt: this.form.value.title ?? '', colour: null }));
    } catch (e) {
      this.toast.error(errorMessage(e));
    }
    input.value = '';
  }

  toggleGenSize(s: string) {
    this.genSizes.update((l) => (l.includes(s) ? l.filter((x) => x !== s) : [...l, s]));
  }

  generate(colour: string, hex: string, stock: number) {
    colour = colour.trim();
    if (!colour) {
      this.toast.error('Enter a colour name first.');
      return;
    }
    const base = (this.form.value.slug || this.form.value.title || 'KY').toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 20);
    const code = colour.replace(/\s+/g, '').slice(0, 4).toUpperCase();
    for (const size of SIZES.filter((s) => this.genSizes().includes(s))) {
      const sku = `${base}-${code}-${size}`;
      if (!this.variants.value.some((v: { sku: string }) => v.sku === sku)) {
        this.variants.push(this.variantGroup({ colour, colourHex: hex.toUpperCase(), size, sku, stock: Number.isFinite(stock) ? stock : 0 }));
      }
    }
    if (!this.images.length) {
      const label = encodeURIComponent(`${this.form.value.title ?? 'Product'} in ${colour}`);
      this.images.push(this.imageGroup({ url: `/api/img/product?c=${encodeURIComponent(hex)}&l=${label}&v=1`, alt: `${this.form.value.title} in ${colour}`, colour }));
    }
  }

  setTags(text: string) {
    this.tagsText.set(text);
    this.form.controls.tags.setValue(text.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean));
  }

  toggleCollection(slug: string) {
    const list = this.form.controls.collectionSlugs.value;
    this.form.controls.collectionSlugs.setValue(list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug]);
  }

  async save() {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Please fill in the title, category, MRP and price.');
      return;
    }
    const v = this.form.getRawValue();
    const body = {
      ...v,
      slug: v.slug || undefined,
      mrp: Number(v.mrp),
      price: Number(v.price),
      featuredRank: Number(v.featuredRank),
      videoUrl: v.videoUrl || null,
      seoTitle: v.seoTitle || null,
      seoDescription: v.seoDescription || null,
      variants: v.variants.map((x) => ({ ...x, stock: Number(x['stock']) })),
      images: v.images.map((x) => ({ ...x, colour: x['colour'] || null })),
    };
    this.saving.set(true);
    try {
      const res = this.id() ? await this.api.put<{ id: string; slug: string }>(`/admin/products/${this.id()}`, body) : await this.api.post<{ id: string; slug: string }>('/admin/products', body);
      this.toast.ok('Product saved');
      this.savedSlug.set(res.slug);
      if (!this.id()) void this.router.navigate(['/admin/products', res.id], { replaceUrl: true });
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.saving.set(false);
    }
  }
}
