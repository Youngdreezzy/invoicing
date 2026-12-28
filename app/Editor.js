'use client';
import { useEffect, useState } from 'react';
import { api } from './api';
import { compute, fmt } from '@/lib/calc';

const blankItem = { dateText: '', desc: '', rate: 0, qty: 1, days: 1, vat: false, svc: false };
const today = () => new Date().toISOString().slice(0, 10);

export default function Editor({ id, settings: { settings: S, next }, onOpen }) {
  const [d, setD] = useState(null); const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (id) api('/api/docs/' + id).then((j) => setD(j.doc));
    else setD({ type: 'proforma', date: today(), clientName: '', clientAddress: '', greeting: S.greeting, items: [{ ...blankItem }],
      discountType: 'none', discountValue: 0, applyTax: false, deposit: 0, showBank: true, note: '', refText: '', extras: {} });
  }, [id]);
  if (!d) return <p>Loading…</p>;

  const set = (k, v) => setD((p) => ({ ...p, [k]: v }));
  const setItem = (i, patch) => setD((p) => ({ ...p, items: p.items.map((it, n) => (n === i ? { ...it, ...patch } : it)) }));
  const fromCatalog = (i, name) => { const c = S.catalog.find((x) => x.name === name); if (c) setItem(i, { desc: c.name, rate: c.rate, vat: c.vat, svc: c.svc }); };
  const c = compute(d, S);
  const saved = !!d.id;

  const save = async (download) => {
    setBusy(true); setErr(''); setMsg('');
    try {
      const j = saved ? await api('/api/docs/' + d.id, { method: 'PUT', body: d }) : await api('/api/docs', { method: 'POST', body: d });
      setD(j.doc); setMsg(`Saved as ${j.doc.type === 'invoice' ? 'Invoice' : 'Proforma'} ${j.doc.number}`);
      if (download) window.location.href = `/api/docs/${j.doc.id}/pdf`;
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const convert = async () => {
    setBusy(true); setErr('');
    try { onOpen((await api(`/api/docs/${d.id}/convert`, { method: 'POST' })).doc.id); } catch (e) { setErr(e.message); setBusy(false); }
  };

  return (<>
    <div className="card">
      <h2>{saved ? `${d.type === 'invoice' ? 'Invoice' : 'Proforma Invoice'} ${d.number}` : 'New document'}</h2>
      <div className="grid">
        <div><label>Type</label>
          <select value={d.type} disabled={saved} onChange={(e) => { const t = e.target.value; setD((p) => ({ ...p, type: t, showBank: t === 'proforma' })); }}>
            <option value="proforma">Proforma Invoice</option><option value="invoice">Invoice</option></select>
          {!saved && <div className="small">Next number: {next[d.type]}</div>}</div>
        <div><label>Date</label><input type="date" value={d.date} onChange={(e) => set('date', e.target.value)} /></div>
        <div><label>Client name</label><input value={d.clientName} onChange={(e) => set('clientName', e.target.value)} /></div>
        <div><label>Greeting</label><input value={d.greeting} onChange={(e) => set('greeting', e.target.value)} /></div>
      </div>
      <div style={{ marginTop: '.7rem' }}><label>Client address (optional)</label>
        <textarea rows={2} value={d.clientAddress} onChange={(e) => set('clientAddress', e.target.value)} /></div>
      <div style={{ marginTop: '.7rem' }}><label>Letter text (optional, prints under the greeting)</label>
        <textarea rows={4} maxLength={1200} value={d.intro || ''} placeholder="e.g. We hereby request for the sum of … being expenditure incurred on … Kindly find below the details of the bill." onChange={(e) => set('intro', e.target.value)} /></div>
      {(S.extraFields.length > 0 || d.refText) && <div className="grid" style={{ marginTop: '.7rem' }}>
        {S.extraFields.map((f) => <div key={f.key}><label>{f.label}</label>
          <input value={d.extras[f.key] || ''} onChange={(e) => set('extras', { ...d.extras, [f.key]: e.target.value })} /></div>)}
        {d.refText && <div><label>Reference line</label><input value={d.refText} onChange={(e) => set('refText', e.target.value)} /></div>}
      </div>}
    </div>

    <div className="card">
      <h3>Items</h3>
      <div className="items">
        {d.items.map((it, i) => (
          <div className="item" key={i}>
            <div className="w3"><label>From catalog</label>
              <select value="" onChange={(e) => fromCatalog(i, e.target.value)}><option value="">Choose…</option>
                {S.catalog.map((x) => <option key={x.name}>{x.name}</option>)}</select></div>
            <div className="w3"><label>Dates</label><input value={it.dateText} placeholder="e.g. Dec 13th - Dec 19th, 2026" onChange={(e) => setItem(i, { dateText: e.target.value })} /></div>
            <div className="w3"><label>Guest name (optional)</label><input value={it.guest || ''} placeholder="e.g. Mr. Ade Bello" onChange={(e) => setItem(i, { guest: e.target.value })} /></div>
            <div className="w3"><label>Details</label><input value={it.desc} placeholder="Royal Room (RM 115)" onChange={(e) => setItem(i, { desc: e.target.value })} /></div>
            <div><label>Rate</label><input type="number" value={it.rate} onChange={(e) => setItem(i, { rate: e.target.value })} /></div>
            <div><label>Room/PAX</label><input type="number" value={it.qty} onChange={(e) => setItem(i, { qty: e.target.value })} /></div>
            <div><label>Days</label><input type="number" value={it.days} onChange={(e) => setItem(i, { days: e.target.value })} /></div>
            <div className="row"><label className="chk"><input type="checkbox" checked={it.vat} onChange={(e) => setItem(i, { vat: e.target.checked })} />VAT</label>
              <label className="chk"><input type="checkbox" checked={it.svc} onChange={(e) => setItem(i, { svc: e.target.checked })} />SVC</label></div>
            <div><label>Line total</label><b>{fmt(c.items[i].total)}</b></div>
            <div><button className="btn alt" onClick={() => set('items', d.items.filter((_, n) => n !== i))}>Remove</button></div>
          </div>))}
      </div>
      <p><button className="btn alt" onClick={() => set('items', [...d.items, { ...blankItem }])}>+ Add item</button></p>
    </div>

    <div className="card">
      <div className="grid">
        <div><label>Discount</label>
          <div className="row"><select style={{ flex: 1 }} value={d.discountType} onChange={(e) => set('discountType', e.target.value)}>
            <option value="none">None</option><option value="percent">Percent (%)</option><option value="fixed">Fixed amount</option></select>
            <div><label>Deposit paid (optional)</label><input type="number" value={d.deposit || 0} onChange={(e) => set('deposit', e.target.value)} /></div>
            {d.discountType !== 'none' && <input style={{ flex: 1 }} type="number" value={d.discountValue} onChange={(e) => set('discountValue', e.target.value)} />}</div></div>
        <div><label>Options</label>
          <label className="chk"><input type="checkbox" checked={d.applyTax} onChange={(e) => set('applyTax', e.target.checked)} />Apply VAT / SVC ({S.vatRate}% / {S.svcRate}%)</label>
          <label className="chk"><input type="checkbox" checked={d.showBank} onChange={(e) => set('showBank', e.target.checked)} />Show banking details</label></div>
      </div>
      <div style={{ marginTop: '.7rem' }}><label>Note (one line, optional)</label>
        <input maxLength={300} value={d.note} placeholder="e.g. Projector and sound system available on request" onChange={(e) => set('note', e.target.value)} /></div>
      <div className="tot">
        <div><span>Sub total</span><span>{fmt(c.sub)}</span></div>
        {c.discount > 0 && <div><span>Discount</span><span>- {fmt(c.discount)}</span></div>}
        {d.applyTax && <><div><span>VAT ({S.vatRate}%)</span><span>{fmt(c.vat)}</span></div><div><span>SVC ({S.svcRate}%)</span><span>{fmt(c.svc)}</span></div></>}
        <div className="g"><span>Total</span><span>{fmt(c.total)}</span></div>
        {c.deposit > 0 && <><div><span>Less: Deposit</span><span>- {fmt(c.deposit)}</span></div>
        <div className="g"><span>Balance Due</span><span>{fmt(c.balance)}</span></div></>}
      </div>
    </div>

    {err && <div className="msg err">{err}</div>}{msg && <div className="msg">{msg}</div>}
    <div className="row">
      <button className="btn" disabled={busy} onClick={() => save(true)}>{saved ? 'Save & download PDF' : 'Generate & download PDF'}</button>
      <button className="btn alt" disabled={busy} onClick={() => save(false)}>Save only</button>
      {saved && d.type === 'proforma' && <button className="btn alt" disabled={busy} onClick={convert}>Convert to Invoice</button>}
    </div>
  </>);
}
