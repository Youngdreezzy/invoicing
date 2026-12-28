import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import { compute, amountInWords, fmt } from './calc';

const RED = rgb(0.8, 0.07, 0.1), GREY = rgb(0.925, 0.925, 0.925), BLACK = rgb(0, 0, 0);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const clean = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^\n\x20-\x7E\u00A0-\u00FF\u2018\u2019\u201C\u201D\u2013\u2014\u2026]/g, '?');
const ord = (d) => d + ['th', 'st', 'nd', 'rd'][d % 100 > 10 && d % 100 < 14 ? 0 : d % 10 < 4 ? d % 10 : 0];
export function longDate(iso) {
  const d = new Date((iso || new Date().toISOString().slice(0, 10)) + 'T00:00:00Z');
  return `${MONTHS[d.getUTCMonth()]} ${ord(d.getUTCDate())}, ${d.getUTCFullYear()}.`;
}
function wrap(text, font, size, maxW) {
  const out = [];
  for (const para of clean(text).split('\n')) {
    let line = '';
    for (const w of para.split(' ')) {
      const t = line ? line + ' ' + w : w;
      if (font.widthOfTextAtSize(t, size) <= maxW || !line) line = t;
      else { out.push(line); line = w; }
    }
    out.push(line);
  }
  return out;
}
const embedImg = async (pdf, url) => {
  if (!url) return null;
  try {
    const bytes = Buffer.from(url.split(',')[1] || '', 'base64');
    if (bytes[0] === 0x89 && bytes[1] === 0x50) return await pdf.embedPng(bytes);
    if (bytes[0] === 0xff && bytes[1] === 0xd8) return await pdf.embedJpg(bytes);
  } catch (e) {}
  return null;
};

export async function buildPdf(doc, s, images = {}) {
  const pdf = await PDFDocument.create();
  const helv = await pdf.embedFont(StandardFonts.Helvetica);
  const helvB = await pdf.embedFont(StandardFonts.HelveticaBold);
  const timesB = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const timesBI = await pdf.embedFont(StandardFonts.TimesRomanBoldItalic);
  const logo = await embedImg(pdf, images.logo);
  const sig = await embedImg(pdf, images.signature);
  const c = compute(doc, s);
  const K = c.items.length > 8 ? 0.55 : 1; // tighter spacing for long invoices
  const W = 595.28, H = 841.89, X0 = 46, TW = 493, RIGHT = X0 + TW;
  const isProforma = doc.type === 'proforma';
  let page, y;

  const text = (str, x, yy, { f = helv, size = 9, color = BLACK, align = 'left' } = {}) => {
    const t = clean(str);
    const w = f.widthOfTextAtSize(t, size);
    page.drawText(t, { x: align === 'center' ? x - w / 2 : align === 'right' ? x - w : x, y: yy, font: f, size, color });
  };
  const fit = (str, f, size, maxW) => { while (size > 4 && f.widthOfTextAtSize(clean(str), size) > maxW) size -= 0.25; return size; };

  const header = () => {
    const c0 = s.company;
    if (logo) {
      const sc = Math.min(54 / logo.width, 54 / logo.height);
      const w = logo.width * sc, h = logo.height * sc;
      page.drawImage(logo, { x: 40 + (54 - w) / 2, y: H - 70 + (54 - h) / 2, width: w, height: h });
    } else {
      page.drawRectangle({ x: 66, y: H - 67, width: 31, height: 31, rotate: degrees(45), color: RED });
      text('A|H', 66, H - 49, { f: timesB, size: 12, color: rgb(1, 1, 1), align: 'center' });
    }
    const cx = 330, mw = 450;
    text(c0.name, cx, H - 52, { f: timesB, size: fit(c0.name, timesB, 26, mw), color: RED, align: 'center' });
    text(c0.line1, cx, H - 66, { size: fit(c0.line1, helv, 6.5, mw + 20), align: 'center' });
    text(c0.line2, cx, H - 76, { size: fit(c0.line2, helv, 6.5, mw + 20), align: 'center' });
    text(c0.tel, cx, H - 86, { size: 6.5, align: 'center' });
    text(c0.rc, RIGHT + 10, H - 100, { f: timesBI, size: 12, color: RED, align: 'right' });
  };
  const newPage = () => {
    page = pdf.addPage([W, H]);
    header();
    // page.drawRectangle({ x: 36, y: 36, width: W - 72, height: H - 36 - 118, color: GREY });
    // y = H - 140;
    page.drawRectangle({ x: 36, y: 24, width: W - 72, height: H - 24 - 118, color: GREY });
    y = H - 130;
  };
  const ensure = (h) => { if (y - h < 40) { newPage(); return true; } return false; };

  newPage();

  // Date, client (left) and document numbers (right)
  const top = y;
  text(longDate(doc.date), X0 + 4, y); y -= 13;
  text(doc.clientName || '', X0 + 4, y, { f: helvB }); y -= 12;
  for (const l of wrap(doc.clientAddress || '', helv, 9, 300)) { if (l) { text(l, X0 + 4, y); y -= 12; } }
  let ry = top;
  text(`${isProforma ? 'Proforma' : 'Invoice'} No: ${doc.number}`, RIGHT - 4, ry, { f: helvB, align: 'right' }); ry -= 12;
  if (doc.refText) { text(doc.refText, RIGHT - 4, ry, { align: 'right', size: 8.5 }); ry -= 11; }
  for (const f of s.extraFields || []) {
    const v = doc.extras?.[f.key];
    if (v) { text(`${f.label}: ${v}`, RIGHT - 4, ry, { align: 'right', size: 8.5 }); ry -= 11; }
  }
  y = Math.min(y, ry) - 10;
    text(doc.greeting || '', X0 + 4, y);
  if ((doc.intro || '').trim()) {
    y -= 20;
    for (const l of wrap(doc.intro, helv, 9, TW - 8)) { ensure(14); if (l) text(l, X0 + 4, y); y -= 12; }
    y -= 14;
  } else y -= 34 * K;
  text(isProforma ? 'PROFORMA INVOICE' : 'INVOICE', X0 + TW / 2, y, { f: helvB, size: 10, align: 'center' }); y -= 20 * K;
  // text(doc.greeting || '', X0 + 4, y); y -= 34 * K;
  // text(isProforma ? 'PROFORMA INVOICE' : 'INVOICE', X0 + TW / 2, y, { f: helvB, size: 10, align: 'center' }); y -= 20 * K;

  // // Table
  // const cols = [78, 140, 72, 66, 52, 85];
  // const xs = [X0]; cols.forEach((w) => xs.push(xs[xs.length - 1] + w));
  // const cell = (i, yTop, h, str, { f = helv, size = 9, align = 'center' } = {}) => {
  //   page.drawRectangle({ x: xs[i], y: yTop - h, width: cols[i], height: h, borderColor: BLACK, borderWidth: 0.7 });
  //   const lines = str === '' ? [] : wrap(str, f, size, cols[i] - 8);
  //   const lh = size + 2;
  //   let ty = yTop - (h - lines.length * lh) / 2 - size + 0.5;
  //   for (const l of lines) {
  //     text(l, align === 'center' ? xs[i] + cols[i] / 2 : align === 'right' ? xs[i] + cols[i] - 5 : xs[i] + 4, ty, { f, size, align });
  //     ty -= lh;
  //   }
  // };
  // const tableHead = () => {
  //   ['Date', 'Details', 'Rate', 'Number of Room/PAX', 'Number of Days', 'Total'].forEach((h, i) => cell(i, y, 28, h, { f: helvB }));
  //   y -= 28;
  // };
  // tableHead();
  // for (const it of c.items) {
  //   const n = Math.max(wrap(it.dateText || '', helv, 9, cols[0] - 8).length, wrap(it.desc || '', helv, 9, cols[1] - 8).length);
  //   const h = Math.max(20, n * 11 + 8);
  //   if (ensure(h)) tableHead();
  //   cell(0, y, h, it.dateText || '');
  //   cell(1, y, h, it.desc || '');
  //   cell(2, y, h, fmt(it.rate));
  //   cell(3, y, h, String(+it.qty || 0));
  //   cell(4, y, h, String(+it.days || 0));
  //   cell(5, y, h, fmt(it.total), { align: 'right' });
  //   y -= h;
  // }
  // const row = (label, value, bold) => {
  //   ensure(18);
  //   cell(1, y, 17, label, { f: bold ? helvB : helv });
  //   cell(5, y, 17, fmt(value), { f: bold ? helvB : helv, align: 'right' });
  //   y -= 17;
  // };
  // const showSub = c.discount > 0 || c.vat > 0 || c.svc > 0;
  // if (showSub) row('Sub Total', c.sub, true);
  // if (c.discount > 0) {
  //   const lbl = doc.discountType === 'percent' ? `Discount (${+doc.discountValue}%)` : 'Discount';
  //   row(lbl, c.discount);
  // }
  // if (doc.applyTax && c.vat > 0) row(`VAT (${+s.vatRate}%)`, c.vat);
  // if (doc.applyTax && c.svc > 0) row(`SVC (${+s.svcRate}%)`, c.svc);
  // row('Total', c.total, true);

    // Table
  const hasGuest = c.items.some((it) => it.guest);
  const cols = hasGuest ? [66, 90, 101, 64, 52, 42, 78] : [78, 140, 72, 66, 52, 85];
  const D = hasGuest ? 2 : 1; // index of the Details column
  const last = cols.length - 1;
  const xs = [X0]; cols.forEach((w) => xs.push(xs[xs.length - 1] + w));
  const cell = (i, yTop, h, str, { f = helv, size = 9, align = 'center' } = {}) => {
    page.drawRectangle({ x: xs[i], y: yTop - h, width: cols[i], height: h, borderColor: BLACK, borderWidth: 0.7 });
    const lines = str === '' ? [] : wrap(str, f, size, cols[i] - 8);
    const lh = size + 2;
    let ty = yTop - (h - lines.length * lh) / 2 - size + 0.5;
    for (const l of lines) {
      text(l, align === 'center' ? xs[i] + cols[i] / 2 : align === 'right' ? xs[i] + cols[i] - 5 : xs[i] + 4, ty, { f, size, align });
      ty -= lh;
    }
  };
  const tableHead = () => {
    const heads = hasGuest
      ? ['Date', 'Guest Name', 'Details', 'Rate', 'Number of Room/PAX', 'Number of Days', 'Total']
      : ['Date', 'Details', 'Rate', 'Number of Room/PAX', 'Number of Days', 'Total'];
    heads.forEach((h, i) => cell(i, y, 28, h, { f: helvB }));
    y -= 28;
  };
  tableHead();
  for (const it of c.items) {
    const texts = hasGuest ? [it.dateText || '', it.guest || '', it.desc || ''] : [it.dateText || '', it.desc || ''];
    const lines = Math.max(...texts.map((t, i) => wrap(t, helv, 9, cols[i] - 8).length));
    const h = Math.max(K < 1 ? 16 : 20, lines * 11 + (K < 1 ? 5 : 8));
    if (ensure(h)) tableHead();
    texts.forEach((t, i) => cell(i, y, h, t));
    cell(D + 1, y, h, fmt(it.rate));
    cell(D + 2, y, h, String(+it.qty || 0));
    cell(D + 3, y, h, String(+it.days || 0));
    cell(last, y, h, fmt(it.total), { align: 'right' });
    y -= h;
  }
  const row = (label, value, bold) => {
    ensure(18);
    cell(D, y, 17, label, { f: bold ? helvB : helv });
    cell(last, y, 17, fmt(value), { f: bold ? helvB : helv, align: 'right' });
    y -= 17;
  };
  const showSub = c.discount > 0 || c.vat > 0 || c.svc > 0;
  if (showSub) row('Sub Total', c.sub, true);
  if (c.discount > 0) {
    const lbl = doc.discountType === 'percent' ? `Discount (${+doc.discountValue}%)` : 'Discount';
    row(lbl, c.discount);
  }
  if (doc.applyTax && c.vat > 0) row(`VAT (${+s.vatRate}%)`, c.vat);
  if (doc.applyTax && c.svc > 0) row(`SVC (${+s.svcRate}%)`, c.svc);
  row('Total', c.total, true);
  if (c.deposit > 0) {
    row('Less: Deposit', c.deposit);
    row('Balance Due', c.balance, true);
  }


  ensure(110);
  y -= 22 * K;
  const lab = c.deposit > 0 ? 'Balance Due in Words:' : 'Total Amount in Words:';
  const lw = helvB.widthOfTextAtSize(lab, 9) + 4;
  text(lab, X0 + 4, y, { f: helvB });
  const wl = wrap(amountInWords(c.total), helv, 9, TW - lw - 10);
  wl.forEach((l, i) => { text(l, X0 + 4 + lw, y); y -= 12; if (i === wl.length - 1) y += 12; });
  y -= 18 * K;
  if (doc.note) {
    const nl = wrap(doc.note, helv, 9, TW - 50);
    text('Note:', X0 + 4, y, { f: helvB });
    nl.forEach((l) => { text(l, X0 + 36, y); y -= 12; });
    y -= 6;
  }
  if (doc.showBank) {
    const b = s.bank;
    text('BANKING DETAILS', X0 + 4, y, { f: helvB }); y -= 12;
    [['Account Name :', b.accountName], ['Account Number:', b.accountNumber], ['Bank Name:', b.bankName]].forEach(([k, v]) => {
      text(k, X0 + 4, y); text(v, X0 + 4 + 112, y); y -= 11;
    });
    y -= 8;
  }
  ensure(120);
  text(s.closing, X0 + 4, y); y -= 8;
  if (sig) {
    const sc = Math.min(110 / sig.width, 42 / sig.height);
    page.drawImage(sig, { x: X0 + 4, y: y - sig.height * sc, width: sig.width * sc, height: sig.height * sc });
    y -= sig.height * sc + 8;
  } else y -= 40;
  text(s.signatory.name, X0 + 4, y, { f: helvB }); y -= 11;
  text(s.signatory.title, X0 + 4, y); y -= 28;
  text(s.footer, X0 + TW / 2, y, { align: 'center' });

  return pdf.save();
}
