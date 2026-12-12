import { redis } from './redis';

export const DEFAULTS = {
  company: {
    name: 'ADOLAK INTERNATIONAL HOTEL NIG LTD',
    line1: 'GBONGAN-OSOGBO EXPRESS ROAD, OPP. OLD GOVERNOR’S OFFICE, BEHIND ADOLAK FILLING STATION, OSOGBO, OSUN STATE.',
    line2: 'OPP. TOTAL FILLING STATION, ALONG LAGOS/BENNI EXPRESS WAY, ORE, ONDO STATE.',
    tel: 'TEL.:+234(0)7079094846, +234(0)8075888855',
    rc: 'RC:9260343',
  },
  vatRate: 7.5,
  svcRate: 7.5,
  bank: { accountName: 'Adolak Marketing Limited', accountNumber: '1220209202', bankName: 'Access Bank' },
  signatory: { name: 'Sanusi Aderonke', title: 'For Adolak Hotel' },
  greeting: 'Dear Sir,',
  closing: 'Best Regards',
  footer: 'Thank you for Choosing Adolak International Hotel…',
  start: { proforma: 7000, invoice: 8000 },
  catalog: [
    { name: 'Royal Room', rate: 60000, vat: true, svc: false },
    { name: 'Luxury', rate: 75000, vat: true, svc: false },
    { name: 'Hall', rate: 400000, vat: true, svc: true },
    { name: 'AM Tea Break', rate: 10000, vat: true, svc: true },
    { name: 'Lunch (3 Course Meal)', rate: 30000, vat: true, svc: true },
  ],
  extraFields: [], // [{ key, label }]
};

export async function getSettings() {
  const s = (await redis.get('settings')) || {};
  return {
    ...DEFAULTS, ...s,
    company: { ...DEFAULTS.company, ...s.company },
    bank: { ...DEFAULTS.bank, ...s.bank },
    signatory: { ...DEFAULTS.signatory, ...s.signatory },
    start: { ...DEFAULTS.start, ...s.start },
  };
}
export const getImages = async () => ({
  signature: (await redis.get('img:signature')) || null,
  logo: (await redis.get('img:logo')) || null,
});
export async function nextNumbers() {
  const s = await getSettings();
  const out = {};
  for (const t of ['proforma', 'invoice']) {
    const seq = await redis.get(`seq:${t}`);
    out[t] = seq == null ? +s.start[t] : +seq + 1;
  }
  return out;
}
