import { redis } from './redis';
import { getSettings } from './settings';

export async function nextNumber(type) {
  const s = await getSettings();
  const key = `seq:${type}`;
  await redis.setnx(key, +s.start[type] - 1);
  for (;;) {
    const n = await redis.incr(key);
    if (!(await redis.exists(`doc:${type}-${n}`))) return n;
  }
}
export function sanitize(d) {
  const num = (v) => (Number.isFinite(+v) ? +v : 0);
  return {
    date: String(d.date || new Date().toISOString().slice(0, 10)).slice(0, 10),
    clientName: String(d.clientName || '').slice(0, 200),
    clientAddress: String(d.clientAddress || '').slice(0, 400),
    greeting: String(d.greeting || '').slice(0, 100),
    intro: String(d.intro || '').slice(0, 1200),
    items: (Array.isArray(d.items) ? d.items : []).slice(0, 60).map((i) => ({
      dateText: String(i.dateText || '').slice(0, 80),
      desc: String(i.desc || '').slice(0, 160),
      rate: num(i.rate), qty: num(i.qty), days: num(i.days),
      vat: !!i.vat, svc: !!i.svc,
      guest: String(i.guest || '').slice(0, 100),
    })),
    discountType: ['percent', 'fixed'].includes(d.discountType) ? d.discountType : 'none',
    discountValue: num(d.discountValue),
    applyTax: !!d.applyTax,
    deposit: num(d.deposit),
    showBank: !!d.showBank,
    note: String(d.note || '').slice(0, 300),
    refText: String(d.refText || '').slice(0, 100),
    extras: Object.fromEntries(Object.entries(d.extras || {}).slice(0, 20).map(([k, v]) => [String(k).slice(0, 40), String(v).slice(0, 100)])),
  };
}
