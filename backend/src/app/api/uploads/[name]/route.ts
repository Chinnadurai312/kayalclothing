import { readFile } from 'node:fs/promises';
import path from 'node:path';

const TYPES: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  // Only names we generated: uuid.ext — blocks path traversal.
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(name)) return new Response('Not found', { status: 404 });
  try {
    const data = await readFile(path.join(process.cwd(), 'uploads', name));
    return new Response(new Uint8Array(data), {
      headers: { 'Content-Type': TYPES[name.split('.').pop()!], 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
