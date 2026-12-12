import { SignJWT, jwtVerify } from 'jose';
import { db } from './db';
import { HttpError } from './http';

export interface SessionUser {
  id: string;
  role: 'CUSTOMER' | 'ADMIN';
  name: string | null;
  email: string | null;
  phone: string | null;
}

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 16) throw new Error('JWT_SECRET must be set to a long random string.');
  return new TextEncoder().encode(s);
}

export async function signToken(userId: string, role: string): Promise<string> {
  return new SignJWT({ role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secret());
}

/** Returns the signed-in user, or null for guests. Tokens arrive as "Authorization: Bearer <jwt>". */
export async function getUser(req: Request): Promise<SessionUser | null> {
  const header = req.headers.get('authorization');
  if (!header?.startsWith('Bearer ')) return null;
  try {
    const { payload } = await jwtVerify(header.slice(7), secret());
    if (!payload.sub) return null;
    const user = await db.user.findUnique({ where: { id: payload.sub } });
    if (!user) return null;
    return { id: user.id, role: user.role as SessionUser['role'], name: user.name, email: user.email, phone: user.phone };
  } catch {
    return null;
  }
}

export async function requireUser(req: Request): Promise<SessionUser> {
  const user = await getUser(req);
  if (!user) throw new HttpError(401, 'Please log in to continue.');
  return user;
}

export async function requireAdmin(req: Request): Promise<SessionUser> {
  const user = await requireUser(req);
  if (user.role !== 'ADMIN') throw new HttpError(403, 'Admins only.');
  return user;
}

export function publicUser(u: { id: string; name: string | null; email: string | null; phone: string | null; role: string }) {
  return { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role };
}
