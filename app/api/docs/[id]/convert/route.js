import { redis } from '@/lib/redis';
import { need, deny } from '@/lib/auth';
import { nextNumber } from '@/lib/docs';

export async function POST(_, { params }) {
  const role = await need('staff');
  if (!role) return deny();
  const { id } = await params;
  const src = /^proforma-\d+$/.test(id) && (await redis.get(`doc:${id}`));
  if (!src) return Response.json({ error: 'Proforma not found' }, { status: 404 });
  const number = await nextNumber('invoice');
  const now = Date.now();
  const doc = { ...src, id: `invoice-${number}`, type: 'invoice', number, refText: `Ref: Proforma ${src.number}`, showBank: false,
    date: new Date().toISOString().slice(0, 10), createdBy: role, createdAt: now, updatedAt: now };
  await redis.set(`doc:${doc.id}`, doc);
  await redis.zadd('docs', { score: now, member: doc.id });
  return Response.json({ doc });
}
