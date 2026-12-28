'use client';
import { useState } from 'react';
import { api } from './api';

export default function Admin({ data, onSaved }) {
  const [S, setS] = useState(() => structuredClone(data.settings));``
  const [next, setNext] = useState({ ...data.next });
  const [imgs, setImgs] = useState({});
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const up = (fn) => setS((p) => { const n = structuredClone(p); fn(n); return n; });
  const field = (label, get, put, type = 'text') => (
    <div><label>{label}</label><input type={type} value={get} onChange={(e) => up((n) => put(n, e.target.value))} /></div>);

  const readImg = (k, file) => {
    if (!file) return;
    setErr('');
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const sc = Math.min(1, 900 / img.width);
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * sc);
      cv.height = Math.round(img.height * sc);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      const data = cv.toDataURL('image/png');
      URL.revokeObjectURL(url);
      if (data.length > 650000) return setErr('Image is too detailed. Use a smaller or simpler image.');
      setImgs((p) => ({ ...p, [k]: data }));
    };
    img.onerror = () => setErr('This file could not be read as an image. Use a PNG or JPG.');
    img.src = url;
  };
  
  const save = async () => {
    setErr(''); setMsg('');
    try { await api('/api/settings', { method: 'PUT', body: { settings: S, next, ...imgs } }); setMsg('Settings saved.'); setImgs({}); onSaved(); }
    catch (e) { setErr(e.message); }
  };

  return (<>
    <div className="card"><h2>Numbering</h2>
      <div className="grid">
        <div><label>Next Proforma number</label><input type="number" value={next.proforma} onChange={(e) => setNext({ ...next, proforma: e.target.value })} /></div>
        <div><label>Next Invoice number</label><input type="number" value={next.invoice} onChange={(e) => setNext({ ...next, invoice: e.target.value })} /></div>
      </div>
      <p className="small">Counters continue automatically. Only change these to skip ahead; a number already used is never reissued.</p></div>

    <div className="card"><h2>Taxes</h2>
      <div className="grid">{field('VAT %', S.vatRate, (n, v) => (n.vatRate = v), 'number')}{field('SVC %', S.svcRate, (n, v) => (n.svcRate = v), 'number')}</div></div>

    <div className="card"><h2>Item catalog</h2>
      {S.catalog.map((c, i) => (
        <div className="row" key={i} style={{ marginBottom: '.5rem' }}>
          <div style={{ flex: 2 }}><label>Name</label><input value={c.name} onChange={(e) => up((n) => (n.catalog[i].name = e.target.value))} /></div>
          <div style={{ flex: 1 }}><label>Rate</label><input type="number" value={c.rate} onChange={(e) => up((n) => (n.catalog[i].rate = e.target.value))} /></div>
          <label className="chk"><input type="checkbox" checked={c.vat} onChange={(e) => up((n) => (n.catalog[i].vat = e.target.checked))} />VAT</label>
          <label className="chk"><input type="checkbox" checked={c.svc} onChange={(e) => up((n) => (n.catalog[i].svc = e.target.checked))} />SVC</label>
          <button className="btn alt" onClick={() => up((n) => n.catalog.splice(i, 1))}>×</button>
        </div>))}
      <button className="btn alt" onClick={() => up((n) => n.catalog.push({ name: '', rate: 0, vat: true, svc: false }))}>+ Add item</button></div>

    <div className="card"><h2>Extra fields on the form and PDF</h2>
      <p className="small">Each field appears on the form and prints under the document number when filled (e.g. "PO Number", "Booking Ref").</p>
      {S.extraFields.map((f, i) => (
        <div className="row" key={i} style={{ marginBottom: '.5rem' }}>
          <div style={{ flex: 1 }}><input value={f.label} placeholder="Field label" onChange={(e) => up((n) => (n.extraFields[i].label = e.target.value))} /></div>
          <button className="btn alt" onClick={() => up((n) => n.extraFields.splice(i, 1))}>×</button></div>))}
      <button className="btn alt" onClick={() => up((n) => n.extraFields.push({ key: 'f' + Date.now().toString(36), label: '' }))}>+ Add field</button></div>

    <div className="card"><h2>Bank, signatory and wording</h2>
      <div className="grid">
        {field('Account name', S.bank.accountName, (n, v) => (n.bank.accountName = v))}
        {field('Account number', S.bank.accountNumber, (n, v) => (n.bank.accountNumber = v))}
        {field('Bank name', S.bank.bankName, (n, v) => (n.bank.bankName = v))}
        {field('Signatory name', S.signatory.name, (n, v) => (n.signatory.name = v))}
        {field('Signatory title', S.signatory.title, (n, v) => (n.signatory.title = v))}
        {field('Default greeting', S.greeting, (n, v) => (n.greeting = v))}
        {field('Closing', S.closing, (n, v) => (n.closing = v))}
        {field('Footer message', S.footer, (n, v) => (n.footer = v))}
      </div></div>

    <div className="card"><h2>Header</h2>
      <div className="grid">
        {field('Company name', S.company.name, (n, v) => (n.company.name = v))}
        {field('Address line 1', S.company.line1, (n, v) => (n.company.line1 = v))}
        {field('Address line 2', S.company.line2, (n, v) => (n.company.line2 = v))}
        {field('Phone line', S.company.tel, (n, v) => (n.company.tel = v))}
        {field('RC number', S.company.rc, (n, v) => (n.company.rc = v))}
      </div></div>

    <div className="card"><h2>Signature and logo</h2>
      <div className="grid">
        <div><label>Signature (PNG/JPG) {data.hasSignature && '— one is saved'}</label><input type="file" accept="image/png,image/jpeg" onChange={(e) => readImg('signature', e.target.files[0])} />
          {data.hasSignature && <button className="btn alt" onClick={() => setImgs({ ...imgs, signature: null })}>Remove</button>}</div>
        <div><label>Full header image (optional) {data.hasLogo && '— one is saved'}</label><input type="file" accept="image/png,image/jpeg" onChange={(e) => readImg('logo', e.target.files[0])} />
          {data.hasLogo && <button className="btn alt" onClick={() => setImgs({ ...imgs, logo: null })}>Remove</button>}</div>
      </div>
      <p className="small">A header image replaces the drawn A|H mark, company name and RC line on the PDF. Keep each image under 450 KB.</p></div>

    {err && <div className="msg err">{err}</div>}{msg && <div className="msg">{msg}</div>}
    <button className="btn" onClick={save}>Save all settings</button>
  </>);
}
