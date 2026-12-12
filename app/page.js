'use client';
import { useEffect, useState } from 'react';
import Editor from './Editor';
import History from './History';
import Admin from './Admin';
import { api } from './api';

export default function Home() {
  const [role, setRole] = useState(undefined);
  const [view, setView] = useState('new');
  const [editId, setEditId] = useState(null);
  const [settings, setSettings] = useState(null);

  const loadSettings = () => api('/api/settings').then((j) => setSettings(j));
  useEffect(() => { api('/api/me').then((j) => setRole(j.role)).catch(() => setRole(null)); }, []);
  useEffect(() => { if (role) loadSettings(); }, [role]);

  if (role === undefined) return null;
  if (!role) return <Login onDone={setRole} />;

  const open = (id) => { setEditId(id); setView('new'); };
  return (
    <>
      <div className="top">
        <div className="brand"><b>A|H</b>Invoicing</div>
        <nav>
          <button className={view === 'new' ? 'on' : ''} onClick={() => { setEditId(null); setView('new'); }}>New document</button>
          <button className={view === 'history' ? 'on' : ''} onClick={() => setView('history')}>History</button>
          {role === 'admin' && <button className={view === 'admin' ? 'on' : ''} onClick={() => setView('admin')}>Admin</button>}
        </nav>
        <button onClick={async () => { await api('/api/logout', { method: 'POST' }); setRole(null); }}>Sign out</button>
      </div>
      <main>
        {!settings ? <p>Loading…</p> : <>
          {view === 'new' && <Editor key={editId || 'new'} id={editId} settings={settings} onOpen={open} />}
          {view === 'history' && <History onOpen={open} />}
          {view === 'admin' && role === 'admin' && <Admin data={settings} onSaved={loadSettings} />}
        </>}
      </main>
    </>
  );
}

function Login({ onDone }) {
  const [pw, setPw] = useState(''); const [err, setErr] = useState('');
  const go = async (e) => {
    e?.preventDefault?.(); setErr('');
    try { onDone((await api('/api/login', { method: 'POST', body: { password: pw } })).role); } catch (x) { setErr(x.message); }
  };
  return (
    <div className="login card">
      <h1><span style={{ color: 'var(--red)' }}>A|H</span> Invoicing</h1>
      <label>Password</label>
      <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} autoFocus />
      {err && <div className="msg err">{err}</div>}
      <p><button className="btn" onClick={go}>Sign in</button></p>
    </div>
  );
}
