import { redis } from '@/lib/redis';
import { need, deny } from '@/lib/auth';
import { sanitize } from '@/lib/docs';
export const dynamic = 'force-dynamic';
const ok = (id) => /^(proforma|invoice)-\d+$/.test(id);

export async function GET(_, { params }) {
  if (!(await need('staff'))) return deny();
  const { id } = await params;
  const doc = ok(id) && (await redis.get(`doc:${id}`));
  return doc ? Response.json({ doc }) : Response.json({ error: 'Not found' }, { status: 404 });
}
export async function PUT(req, { params }) {
  if (!(await need('staff'))) return deny();
  const { id } = await params;
  const cur = ok(id) && (await redis.get(`doc:${id}`));
  if (!cur) return Response.json({ error: 'Not found' }, { status: 404 });
  const doc = { ...cur, ...sanitize(await req.json()), updatedAt: Date.now() };
  await redis.set(`doc:${id}`, doc);
  await redis.zadd('docs', { score: doc.updatedAt, member: id });
  return Response.json({ doc });
}
