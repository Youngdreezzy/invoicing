import { redis } from '@/lib/redis';
import { need, deny } from '@/lib/auth';
import { nextNumber, sanitize } from '@/lib/docs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  if (!(await need('staff'))) return deny();
  const q = (new URL(req.url).searchParams.get('q') || '').toLowerCase().trim();
  const ids = await redis.zrange('docs', 0, 299, { rev: true });
  const docs = ids.length ? (await redis.mget(...ids.map((i) => `doc:${i}`))).filter(Boolean) : [];
  const list = docs.map((d) => ({ id: d.id, type: d.type, number: d.number, date: d.date, clientName: d.clientName, updatedAt: d.updatedAt }))
    .filter((d) => !q || String(d.number).includes(q) || d.clientName.toLowerCase().includes(q));
  return Response.json({ docs: list });
}

export async function POST(req) {
  const role = await need('staff');
  if (!role) return deny();
  const body = await req.json();
  const type = body.type === 'invoice' ? 'invoice' : 'proforma';
  const number = await nextNumber(type);
  const now = Date.now();
  const doc = { ...sanitize(body), id: `${type}-${number}`, type, number, createdBy: role, createdAt: now, updatedAt: now };
  await redis.set(`doc:${doc.id}`, doc);
  await redis.zadd('docs', { score: now, member: doc.id });
  return Response.json({ doc });
}
