import { redis } from '@/lib/redis';
import { roleForPassword, makeSession } from '@/lib/auth';

export async function POST(req) {
  const ip = (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim();
  const k = `rl:${ip}`;
  const tries = await redis.incr(k);
  if (tries === 1) await redis.expire(k, 900);
  if (tries > 10) return Response.json({ error: 'Too many attempts. Try again in 15 minutes.' }, { status: 429 });
  const { password } = await req.json().catch(() => ({}));
  const role = roleForPassword(password);
  if (!role || !process.env.SESSION_SECRET) return Response.json({ error: 'Wrong password' }, { status: 401 });
  await redis.del(k);
  const res = Response.json({ role });
  res.headers.append('Set-Cookie', `sess=${makeSession(role)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=43200`);
  return res;
}
