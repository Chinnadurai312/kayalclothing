import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { environment } from '../../environments/environment';

interface PageSeo {
  title: string;
  description?: string;
  image?: string;
  path?: string;
  type?: 'website' | 'product';
  noindex?: boolean;
}

const DEFAULT_DESC = 'Kayal Clothing: homegrown women\'s ethnic wear from Tamil Nadu. Salwar suits, kurta sets, co-ords and festive silks. Free shipping above ₹999, COD available.';

/** Title, meta description, Open Graph tags, canonical URL and JSON-LD. */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private title = inject(Title);
  private meta = inject(Meta);
  private doc = inject(DOCUMENT);

  set(page: PageSeo) {
    const fullTitle = page.title.includes('Kayal') ? page.title : `${page.title} | Kayal Clothing`;
    const desc = page.description ?? DEFAULT_DESC;
    const url = environment.siteUrl + (page.path ?? this.doc.location.pathname);
    const image = page.image ? (page.image.startsWith('http') ? page.image : environment.siteUrl + page.image) : `${environment.siteUrl}/og-image.png`;
    this.title.setTitle(fullTitle);
    this.meta.updateTag({ name: 'description', content: desc });
    this.meta.updateTag({ name: 'robots', content: page.noindex ? 'noindex, nofollow' : 'index, follow' });
    this.meta.updateTag({ property: 'og:title', content: fullTitle });
    this.meta.updateTag({ property: 'og:description', content: desc });
    this.meta.updateTag({ property: 'og:type', content: page.type ?? 'website' });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:image', content: image });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.setCanonical(url);
    // Drop structured data from the previous page (the site-wide organisation block stays).
    this.doc.querySelectorAll('script[id^="ld-"]').forEach((s) => s.id !== 'ld-org' && s.remove());
  }

  /** Adds or replaces a JSON-LD block identified by key. Pass null to remove it. */
  setJsonLd(key: string, data: object | null) {
    const id = `ld-${key}`;
    this.doc.getElementById(id)?.remove();
    if (!data) return;
    const script = this.doc.createElement('script');
    script.type = 'application/ld+json';
    script.id = id;
    script.text = JSON.stringify(data);
    this.doc.head.appendChild(script);
  }

  clearJsonLd(...keys: string[]) {
    keys.forEach((k) => this.doc.getElementById(`ld-${k}`)?.remove());
  }

  breadcrumb(items: { name: string; path: string }[]) {
    this.setJsonLd('breadcrumb', {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: environment.siteUrl + it.path })),
    });
  }

  private setCanonical(url: string) {
    let link = this.doc.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.doc.createElement('link');
      link.rel = 'canonical';
      this.doc.head.appendChild(link);
    }
    link.href = url;
  }
}
