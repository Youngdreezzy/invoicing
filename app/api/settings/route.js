import { redis } from '@/lib/redis';
import { need, deny } from '@/lib/auth';
import { getSettings, getImages, nextNumbers } from '@/lib/settings';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await need('staff'))) return deny();
  const imgs = await getImages();
  return Response.json({ settings: await getSettings(), next: await nextNumbers(), hasSignature: !!imgs.signature, hasLogo: !!imgs.logo });
}

export async function PUT(req) {
  if (!(await need('admin'))) return deny();
  const { settings, next, signature, logo } = await req.json();
  const cur = await getSettings();
  const num = (v, d) => (Number.isFinite(+v) && +v >= 0 ? +v : d);
  const str = (v, d) => (typeof v === 'string' ? v.slice(0, 300) : d);
  const merged = {
    ...cur,
    company: Object.fromEntries(Object.keys(cur.company).map((k) => [k, str(settings.company?.[k], cur.company[k])])),
    bank: Object.fromEntries(Object.keys(cur.bank).map((k) => [k, str(settings.bank?.[k], cur.bank[k])])),
    signatory: Object.fromEntries(Object.keys(cur.signatory).map((k) => [k, str(settings.signatory?.[k], cur.signatory[k])])),
    vatRate: num(settings.vatRate, cur.vatRate),
    svcRate: num(settings.svcRate, cur.svcRate),
    greeting: str(settings.greeting, cur.greeting),
    closing: str(settings.closing, cur.closing),
    footer: str(settings.footer, cur.footer),
    start: { proforma: num(settings.start?.proforma, cur.start.proforma), invoice: num(settings.start?.invoice, cur.start.invoice) },
    catalog: (settings.catalog || []).slice(0, 100).map((i) => ({ name: str(i.name, ''), rate: num(i.rate, 0), vat: !!i.vat, svc: !!i.svc })).filter((i) => i.name),
    extraFields: (settings.extraFields || []).slice(0, 10).map((f) => ({ key: str(f.key, '').replace(/[^a-z0-9_]/gi, '').slice(0, 30) || 'f' + Math.random().toString(36).slice(2, 6), label: str(f.label, '') })).filter((f) => f.label),
  };
  await redis.set('settings', merged);
  if (next) for (const t of ['proforma', 'invoice']) if (Number.isInteger(+next[t]) && +next[t] > 0) await redis.set(`seq:${t}`, +next[t] - 1);
  for (const [k, v] of [['signature', signature], ['logo', logo]]) {
    if (v === null) await redis.del(`img:${k}`);
    else if (typeof v === 'string' && /^data:image\/(png|jpeg);base64,/.test(v) && v.length < 700000) await redis.set(`img:${k}`, v);
  }
  return Response.json({ ok: true });
}
