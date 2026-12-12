import crypto from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { HttpError, ok, route, clientIp } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
const MAX_BYTES = 3 * 1024 * 1024;

function sniff(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'webp';
  return null;
}

// POST /api/uploads (multipart, field "file") — review / return photos and admin images.
// Saves to ./uploads for local development. In production use Cloudinary or S3:
// serverless hosts such as Vercel do not keep files written to disk.
export const POST = route(async (req) => {
  await requireUser(req);
  rateLimit(`upload:${clientIp(req)}`, 30, 60 * 60_000);
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) throw new HttpError(400, 'Choose an image to upload.');
  if (file.size > MAX_BYTES) throw new HttpError(413, 'Images must be 3 MB or smaller.');
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf);
  if (!ext) throw new HttpError(415, 'Please upload a JPG, PNG or WebP image.');
  const name = `${crypto.randomUUID()}.${ext}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), buf);
  return ok({ url: `/api/uploads/${name}` }, { status: 201 });
});
