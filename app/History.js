'use client';
import { useEffect, useState } from 'react';
import { api } from './api';

export default function History({ onOpen }) {
  const [q, setQ] = useState(''); const [docs, setDocs] = useState([]);
  useEffect(() => { const t = setTimeout(() => api('/api/docs?q=' + encodeURIComponent(q)).then((j) => setDocs(j.docs)), 250); return () => clearTimeout(t); }, [q]);
  return (
    <div className="card">
      <h2>History</h2>
      <input placeholder="Search by number or client…" value={q} onChange={(e) => setQ(e.target.value)} />
      <table>
        <thead><tr><th>No.</th><th>Type</th><th>Client</th><th>Date</th><th></th></tr></thead>
        <tbody>{docs.map((d) => (
          <tr key={d.id}>
            <td><b>{d.number}</b></td><td><span className="tag">{d.type}</span></td><td>{d.clientName}</td><td>{d.date}</td>
            <td><button className="btn alt" onClick={() => onOpen(d.id)}>Open</button>{' '}
              <a href={`/api/docs/${d.id}/pdf`}><button className="btn alt">PDF</button></a></td>
          </tr>))}
        </tbody>
      </table>
      {!docs.length && <p className="small">No documents found.</p>}
    </div>
  );
}
