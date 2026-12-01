import { useState } from 'react';
import { Mic, KeyRound, Bot, Film, CheckCircle2, CircleAlert, Loader2 } from 'lucide-react';
import { api } from '../api.js';

const TESTS = [
  { kind: 'stt',      title: 'Speech to text',     Icon: Mic,       desc: 'Calls Groq Whisper live to confirm the key works.' },
  { kind: 'ai',       title: 'AI model answer',    Icon: Bot,       desc: 'Pings Gemini / Groq to confirm the key works.' },
  { kind: 'video',    title: 'Video tool',         Icon: Film,      desc: 'Runs ffmpeg -version on this machine.' },
  { kind: 'captions', title: 'Bounding captions',  Icon: KeyRound,  desc: 'Confirms ffmpeg filters are available.' }
];

export default function TestAI() {
  const [results, setResults] = useState({});
  const [busy, setBusy] = useState({});

  const run = async kind => {
    setBusy(b => ({ ...b, [kind]: true }));
    setResults(r => ({ ...r, [kind]: null }));
    try {
      const r = await api.post('/system/test', { kind });
      setResults(prev => ({ ...prev, [kind]: r }));
    } catch (e) {
      setResults(prev => ({ ...prev, [kind]: { ok: false, message: e.message } }));
    } finally {
      setBusy(b => ({ ...b, [kind]: false }));
    }
  };

  return (
    <div className="stack">
      <section className="card flat">
        <div className="card-head" style={{ padding: '0 0 16px 0' }}>
          <div><h2>Test each service</h2><p>Real checks — no simulation.</p></div>
        </div>
        <div className="tiles">
          {TESTS.map(t => {
            const r = results[t.kind];
            const b = busy[t.kind];
            return (
              <div key={t.kind} className="tile" style={{ cursor: 'default' }}>
                <div className="ti"><t.Icon className="ic" /></div>
                <div style={{ flex: 1 }}>
                  <h4>{t.title}</h4>
                  <p>{t.desc}</p>
                  <div style={{ display: 'flex', gap: 8, marginTop: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <button className="btn btn-outline sm" onClick={() => run(t.kind)} disabled={b}>
                      {b ? <Loader2 className="ic spin" /> : <Film className="ic" />} {b ? 'Testing…' : 'Run test'}
                    </button>
                    {r && (
                      <span className={`chip ${r.ok ? 'ok' : 'bad'}`}>
                        {r.ok ? <CheckCircle2 className="ic" /> : <CircleAlert className="ic" />}
                        {r.message}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}