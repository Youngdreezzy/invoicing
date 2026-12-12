import { redis } from '@/lib/redis';
import { need, deny } from '@/lib/auth';
import { getSettings, getImages } from '@/lib/settings';
import { buildPdf } from '@/lib/pdf';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_, { params }) {
  try {
    if (!(await need('staff'))) return deny();
    const { id } = await params;
    const doc = /^(proforma|invoice)-\d+$/.test(id) && (await redis.get(`doc:${id}`));
    if (!doc) return Response.json({ error: 'Not found' }, { status: 404 });
    const bytes = await buildPdf(doc, await getSettings(), await getImages());
    const name = `${doc.type === 'invoice' ? 'Invoice' : 'Proforma-Invoice'}-${doc.number}.pdf`;
    return new Response(Buffer.from(bytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${name}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (e) {
    return new Response('PDF error: ' + e.message + '\n' + (e.stack || ''), { status: 500, headers: { 'Content-Type': 'text/plain' } });
  }
}