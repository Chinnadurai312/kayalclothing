import { bannerSvg, productSvg, tileSvg } from '@/lib/placeholder';

// GET /api/img/product?c=%23B23A48&l=Label&v=2  (also: banner, tile)
export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const url = new URL(req.url);
  const colour = url.searchParams.get('c') ?? '#0F5257';
  const label = (url.searchParams.get('l') ?? 'Kayal Clothing').slice(0, 120);
  const view = Number(url.searchParams.get('v') ?? '1');
  const svg = kind === 'banner' ? bannerSvg(label, colour) : kind === 'tile' ? tileSvg(label, colour) : productSvg(colour, label, view);
  return new Response(svg, {
    headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400, immutable' },
  });
}
