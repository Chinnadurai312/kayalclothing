// Generates on-brand SVG placeholder art so the store looks complete before
// real product photography is uploaded. Replace image URLs in the admin panel.

function shade(hex: string, amount: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amount);
  const g = clamp(((n >> 8) & 0xff) + amount);
  const b = clamp((n & 0xff) + amount);
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** A kurta-set silhouette in the product colour. view 1 = front, 2 = back/detail. */
export function productSvg(colour: string, label: string, view = 1): string {
  const c = /^#[0-9a-f]{6}$/i.test(colour) ? colour : '#0F5257';
  const dark = shade(c, -40);
  const light = shade(c, 50);
  const bg = view === 1 ? '#F3ECE0' : '#EDE3D3';
  const dupatta =
    view === 1
      ? `<path d="M232 170 C 200 300, 330 420, 380 640 L 410 640 C 370 420, 250 290, 262 170 Z" fill="#C9A227" opacity="0.55"/>`
      : `<g opacity="0.5">${Array.from({ length: 6 }, (_, i) => `<circle cx="${250 + (i % 3) * 50}" cy="${380 + Math.floor(i / 3) * 70}" r="9" fill="#C9A227"/>`).join('')}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" role="img" aria-label="${esc(label)}">
  <rect width="600" height="800" fill="${bg}"/>
  <path d="M0 720 Q 150 690 300 720 T 600 720 V800 H0Z" fill="${shade(bg, -12)}"/>
  <path d="M255 110 Q300 140 345 110 L 420 150 L 470 330 L 430 345 L 400 250 L 420 600 Q 300 625 180 600 L 200 250 L 170 345 L 130 330 L 180 150 Z" fill="${c}"/>
  <path d="M255 110 Q300 175 345 110 L 330 108 Q300 140 270 108 Z" fill="${dark}"/>
  <path d="M200 560 Q300 585 400 560 L 420 600 Q 300 625 180 600 Z" fill="${light}" opacity="0.7"/>
  <path d="M300 140 L300 330" stroke="#C9A227" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round"/>
  <path d="M230 600 L 225 700 L 285 700 L 295 610 M 305 610 L 315 700 L 375 700 L 370 600" fill="${dark}"/>
  ${dupatta}
  <text x="300" y="770" text-anchor="middle" font-family="Georgia, serif" font-size="22" letter-spacing="8" fill="#0F5257" opacity="0.7">K A Y A L</text>
</svg>`;
}

/** Wide banner art for the hero carousel and collection headers. */
export function bannerSvg(title: string, colour: string, w = 1600, h = 640): string {
  const c = /^#[0-9a-f]{6}$/i.test(colour) ? colour : '#0F5257';
  const waves = Array.from({ length: 5 }, (_, i) => {
    const y = h * 0.55 + i * 26;
    return `<path d="M0 ${y} Q ${w / 4} ${y - 30} ${w / 2} ${y} T ${w} ${y}" fill="none" stroke="#C9A227" stroke-width="2" opacity="${0.5 - i * 0.08}"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(title)}">
  <defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, -45)}"/></linearGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#g)"/>
  ${waves}
  <g transform="translate(${w * 0.78} ${h * 0.32})" opacity="0.35">
    <path d="M-90 0 Q0 -70 90 0 Q0 70 -90 0Z" fill="none" stroke="#FAF6EF" stroke-width="4"/>
    <circle r="22" fill="#C9A227"/>
  </g>
</svg>`;
}

/** Square tile art used for categories, testimonials and the Instagram grid. */
export function tileSvg(label: string, colour: string): string {
  const c = /^#[0-9a-f]{6}$/i.test(colour) ? colour : '#0F5257';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img" aria-label="${esc(label)}">
  <rect width="600" height="600" fill="${shade(c, 70)}"/>
  <path d="M215 120 Q300 160 385 120 L 450 170 L 490 330 L 450 340 L 420 260 L 440 520 Q 300 545 160 520 L 180 260 L 150 340 L 110 330 L 150 170 Z" fill="${c}"/>
  <path d="M215 120 Q300 190 385 120 L 360 118 Q300 160 240 118 Z" fill="${shade(c, -40)}"/>
  <path d="M0 560 Q 150 530 300 560 T 600 560 V600 H0Z" fill="#C9A227" opacity="0.35"/>
</svg>`;
}
