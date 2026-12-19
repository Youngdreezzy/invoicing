export const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
export const fmt = (n) => r2(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function compute(doc, s) {
  const items = (doc.items || []).map((i) => ({ ...i, total: r2((+i.rate || 0) * (+i.qty || 0) * (+i.days || 0)) }));
  const sub = r2(items.reduce((a, i) => a + i.total, 0));
  let discount = 0;
  const dv = +doc.discountValue || 0;
  if (doc.discountType === 'percent') discount = r2((sub * dv) / 100);
  else if (doc.discountType === 'fixed') discount = r2(Math.min(sub, dv));
  const f = sub > 0 ? (sub - discount) / sub : 0;
  const base = (k) => items.filter((i) => i[k]).reduce((a, i) => a + i.total, 0) * f;
  const vat = doc.applyTax ? r2((base('vat') * (+s.vatRate || 0)) / 100) : 0;
  const svc = doc.applyTax ? r2((base('svc') * (+s.svcRate || 0)) / 100) : 0;
  const total = r2(sub - discount + vat + svc);
  const deposit = r2(Math.min(Math.max(+doc.deposit || 0, 0), total));
  return { items, sub, discount, vat, svc, total, deposit, balance: r2(total - deposit) };
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const below100 = (n) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''));
const below1000 = (n) => {
  const h = Math.floor(n / 100), r = n % 100;
  return [h ? ONES[h] + ' Hundred' : '', r ? (h ? 'and ' : '') + below100(r) : ''].filter(Boolean).join(' ');
};
export function amountInWords(amount) {
  const total = r2(amount);
  let naira = Math.floor(total);
  const kobo = Math.round((total - naira) * 100);
  const scales = ['', 'Thousand', 'Million', 'Billion', 'Trillion'];
  const parts = [];
  for (let i = 0; naira > 0; i++, naira = Math.floor(naira / 1000)) {
    const g = naira % 1000;
    if (!g) continue;
    const higher = naira >= 1000;
    parts.unshift(i === 0 && g < 100 && higher ? 'and ' + below100(g) : below1000(g) + (scales[i] ? ' ' + scales[i] : ''));
  }
  const words = parts.length ? parts.join(' ') : 'Zero';
  return `${words} Naira${kobo ? ` and ${below100(kobo)} Kobo` : ''} Only.`;
}
