import { useEffect, useMemo, useState } from 'react';
import {
  Activity, KeyRound, Cpu, MonitorSmartphone, FolderOpen, Server, Zap,
  CheckCircle2, CircleAlert, Loader2, Trash2, Plus
} from 'lucide-react';
import { api } from '../api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useModal } from '../context/ModalContext.jsx';

const PROVIDERS = [
  { id: 'groq',       name: 'Groq',          kind: 'Speech to Text', models: 'Whisper large-v3' },
  { id: 'openrouter', name: 'OpenRouter',    kind: 'AI Service',     models: 'Free models' },
  { id: 'gemini',     name: 'Google Gemini', kind: 'AI Service',     models: 'Gemini 2.0 Flash' },
  { id: 'canary',     name: 'Canary',        kind: 'AI Service',     models: '104 models' },
  { id: 'nvidia',     name: 'Nvidia',        kind: 'AI Service',     models: '30 models' },
  { id: 'cohere',     name: 'Cohere',        kind: 'AI Service',     models: '37 models' },
  { id: 'mistral',    name: 'Mistral',       kind: 'AI Service',     models: 'Optional' },
  { id: 'deepgram',   name: 'Deepgram',      kind: 'Speech to Text', models: 'Nova-3' },
  { id: 'assemblyai', name: 'AssemblyAI',    kind: 'Speech to Text', models: 'Universal-2' },
  { id: 'gladia',     name: 'Gladia',        kind: 'Speech to Text', models: 'Whisper + Solaria' },
  { id: 'elevenlabs', name: 'ElevenLabs',    kind: 'Speech to Text', models: 'Scribe v1' },
  { id: 'cloudflare', name: 'Cloudflare',    kind: 'AI Service',     models: 'Workers AI' }
];

const TABS = [
  { id: 'overview',  label: 'Overview',       icon: Activity },
  { id: 'ai-setup',  label: 'AI Setup',       icon: KeyRound },
  { id: 'usage',     label: 'Usage',          icon: Zap },
  { id: 'rendering', label: 'Rendering',      icon: MonitorSmartphone },
  { id: 'my-pc',     label: 'My PC',          icon: Cpu },
  { id: 'projects',  label: 'Projects',       icon: FolderOpen },
  { id: 'saved-keys', label: 'Saved Keys',    icon: Server },
  { id: 'live-log',  label: 'Live Log',       icon: Activity }
];

export default function Admin() {
  const [tab, setTab] = useState('overview');
  const [health, setHealth] = useState(null);
  const [pc, setPc] = useState(null);
  const [logs, setLogs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [keys, setKeys] = useState({});
  const [drafts, setDrafts] = useState({});
  const toast = useToast();
  const { confirm } = useModal();

  const loadAll = () => {
    api.get('/system/health').then(setHealth).catch(() => {});
    api.get('/system/pc').then(setPc).catch(() => {});
    api.get('/logs').then(setLogs).catch(() => {});
    api.get('/projects').then(setProjects).catch(() => {});
    api.get('/keys').then(setKeys).catch(() => {});
  };

  useEffect(() => {
    loadAll();
    const t = setInterval(loadAll, 4000);
    return () => clearInterval(t);
  }, []);

  const stats = useMemo(() => ({
    processing: projects.filter(p => p.status === 'processing').length,
    failed: projects.filter(p => p.status === 'failed').length,
    stored: projects.length
  }), [projects]);

  const saveKey = async id => {
    const v = drafts[id]?.trim();
    if (!v) return toast.err('Enter a key first.');
    await api.put(`/keys/${id}`, { value: v });
    toast.ok(`${PROVIDERS.find(p => p.id === id)?.name} key saved`);
    setDrafts(d => ({ ...d, [id]: '' }));
    loadAll();
  };

  const removeKey = async id => {
    const yes = await confirm({
      title: 'Remove API key?',
      message: 'This will permanently remove the saved key. You can add it again later.',
      confirmText: 'Remove key'
    });
    if (!yes) return;
    await api.put(`/keys/${id}`, { value: '' });
    toast.ok('Key removed');
    loadAll();
  };

  const delAllProjects = async () => {
    const yes = await confirm({
      title: 'Delete all projects?',
      message: 'This will permanently remove every project and rendered clip from the system.',
      confirmText: 'Delete all'
    });
    if (!yes) return;
    await api.del('/projects');
    toast.ok('All projects deleted');
    loadAll();
  };

  const savedCount = Object.keys(keys).length;

  return (
    <div className="stack">
      <div className="tabs">
        {TABS.map(t => (
          <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            <t.icon className="ic" style={{ width: 14, height: 14, display: 'inline', marginRight: 6 }} />
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="stack">
          <section className="card flat">
            <div className="card-head" style={{ padding: '0 0 16px 0' }}>
              <div><h2>Health</h2><p>Status of every subsystem.</p></div>
            </div>
            <div className="health">
              {health && Object.entries(health).map(([k, v]) => (
                <div key={k} className="h-card">
                  <div className={`hi ${v.ok ? 'ok' : 'bad'}`}>
                    {v.ok ? <CheckCircle2 className="ic" /> : <CircleAlert className="ic" />}
                  </div>
                  <div>
                    <h5>{k.replace(/_/g, ' ')}</h5>
                    <p>{v.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="card flat">
            <div className="card-head" style={{ padding: '0 0 16px 0' }}>
              <div><h2>Status</h2><p>Current workload.</p></div>
            </div>
            <div className="stats">
              <div className="stat"><b>{stats.processing}</b><span>PROCESSING NOW</span></div>
              <div className="stat"><b>{stats.stored}</b><span>PROJECTS STORED</span></div>
              <div className="stat"><b>{stats.failed}</b><span>PROJECTS FAILED</span></div>
              <div className="stat"><b>{savedCount}</b><span>SAVED KEYS</span></div>
            </div>
          </section>

          <section className="card flat">
            <div className="card-head" style={{ padding: '0 0 16px 0' }}>
              <div><h2>Latest AI requests</h2><p>Last few AI calls.</p></div>
            </div>
            <table className="tbl">
              <thead><tr><th>Time</th><th>Type</th><th>Message</th></tr></thead>
              <tbody>
                {logs.filter(l => l.type === 'ai' || l.type === 'ok').slice(0, 6).map((l, i) => (
                  <tr key={i}>
                    <td className="mono">{new Date(l.t).toLocaleTimeString()}</td>
                    <td><span className="chip">{l.type}</span></td>
                    <td>{l.message}</td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr><td colSpan={3} className="muted">No requests yet.</td></tr>
                )}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {tab === 'ai-setup' && (
        <section className="card flat">
          <div className="card-head" style={{ padding: '0 0 16px 0' }}>
            <div><h2>Add your AI keys</h2><p>Keys are stored locally on your machine only.</p></div>
            <span className="chip brand">{savedCount} saved</span>
          </div>
          {PROVIDERS.map(p => {
            const set = !!keys[p.id];
            return (
              <div key={p.id} className="prov">
                <div className="pv-ico">{p.name.slice(0, 2).toUpperCase()}</div>
                <div className="pv-main">
                  <h5>{p.name}</h5>
                  <p>{p.kind} · {p.models} {set && <span className="chip ok" style={{ marginLeft: 8 }}><CheckCircle2 className="ic" /> Connected ····{keys[p.id].last4}</span>}</p>
                </div>
                <div className="pv-actions">
                  {set ? (
                    <button className="btn btn-danger sm" onClick={() => removeKey(p.id)}>
                      <Trash2 className="ic" /> Remove
                    </button>
                  ) : (
                    <div className="keyrow">
                      <input
                        className="input"
                        placeholder={`${p.name} API key`}
                        value={drafts[p.id] || ''}
                        onChange={e => setDrafts(d => ({ ...d, [p.id]: e.target.value }))}
                      />
                      <button className="btn btn-primary sm" onClick={() => saveKey(p.id)}>
                        <Plus className="ic" /> Save
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {tab === 'usage' && (
        <section className="card flat">
          <div className="card-head" style={{ padding: '0 0 16px 0' }}>
            <div><h2>Connected AIs</h2><p>All the providers you can plug into Josh Clips.</p></div>
          </div>
          <div className="tiles">
            {PROVIDERS.map(p => {
              const set = !!keys[p.id];
              return (
                <div key={p.id} className="tile" style={{ cursor: 'default' }}>
                  <div className="ti" style={set ? { background: 'rgba(34,197,94,.15)', color: '#34d399' } : {}}>
                    {set ? <CheckCircle2 className="ic" /> : <CircleAlert className="ic" />}
                  </div>
                  <div>
                    <h4>{p.name}</h4>
                    <p>{set ? `Connected · ····${keys[p.id].last4}` : 'Not connected'}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {tab === 'rendering' && (
        <section className="card flat">
          <div className="card-head" style={{ padding: '0 0 16px 0' }}>
            <div><h2>Rendering</h2><p>Export quality.</p></div>
          </div>
          <div className="opt-grid four">
            <button className="opt active"><span>1080p</span><em>Full HD</em></button>
            <button className="opt"><span>720p</span><em>Faster</em></button>
          </div>
        </section>
      )}

      {tab === 'my-pc' && (
        <section className="card flat">
          <div className="card-head" style={{ padding: '0 0 16px 0' }}>
            <div><h2>My PC</h2><p>Josh Clips uses your own computer and internet to cut, caption and render clips.</p></div>
          </div>
          {pc ? (
            <>
              <div className="stats" style={{ marginBottom: 16 }}>
                <div className="stat"><b>{pc.cores}</b><span>CPU CORES</span></div>
                <div className="stat"><b>{pc.ramGb} GB</b><span>RAM</span></div>
                <div className="stat"><b>{pc.freeGb} GB</b><span>FREE RAM</span></div>
                <div className="stat"><b>{pc.ffmpeg ? 'Yes' : 'No'}</b><span>FFMPEG</span></div>
              </div>
              <div className="kv"><span>CPU</span><b>{pc.cpu}</b></div>
              <div className="kv"><span>Platform</span><b>{pc.platform} / {pc.arch}</b></div>
              <div className="kv"><span>Hostname</span><b>{pc.hostname}</b></div>
              <div className="kv"><span>Verdict</span><b style={{ color: pc.ready ? '#34d399' : '#fbbf24' }}>{pc.verdict}</b></div>
            </>
          ) : (
            <div className="empty"><div className="eico"><Loader2 className="ic spin" /></div><h4>Loading specs…</h4></div>
          )}
        </section>
      )}

      {tab === 'projects' && (
        <section className="card flat">
          <div className="card-head" style={{ padding: '0 0 16px 0' }}>
            <div><h2>Projects</h2><p>{projects.length} project{projects.length === 1 ? '' : 's'} on disk.</p></div>
            {projects.length > 0 && (
              <button className="btn btn-danger sm" onClick={delAllProjects}>
                <Trash2 className="ic" /> Delete all
              </button>
            )}
          </div>
          {projects.length === 0 ? (
            <div className="empty"><div className="eico"><FolderOpen className="ic" /></div><h4>No projects</h4></div>
          ) : (
            <table className="tbl">
              <thead><tr><th>Title</th><th>Status</th><th>Clips</th><th>Created</th></tr></thead>
              <tbody>
                {projects.slice(0, 12).map(p => (
                  <tr key={p.id}>
                    <td>{p.title}</td>
                    <td><span className={`chip ${p.status === 'completed' ? 'ok' : p.status === 'processing' ? 'warn' : 'brand'}`}>{p.status}</span></td>
                    <td>{p.clips?.length || 0}</td>
                    <td className="mono">{new Date(p.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {tab === 'saved-keys' && (
        <section className="card flat">
          <div className="card-head" style={{ padding: '0 0 16px 0' }}>
            <div><h2>Saved keys</h2><p>Add or remove API keys per provider.</p></div>
          </div>
          {PROVIDERS.map(p => {
            const set = !!keys[p.id];
            return (
              <div key={p.id} className="prov">
                <div className="pv-ico" style={set ? { background: 'rgba(34,197,94,.15)', color: '#34d399' } : {}}>
                  {set ? <CheckCircle2 className="ic" /> : <CircleAlert className="ic" />}
                </div>
                <div className="pv-main">
                  <h5>{p.name}</h5>
                  <p>{set ? `Key saved · ····${keys[p.id].last4}` : 'Not set'}</p>
                </div>
                <div className="pv-actions">
                  {set ? (
                    <button className="btn btn-danger sm" onClick={() => removeKey(p.id)}>
                      <Trash2 className="ic" /> Remove {p.name} key
                    </button>
                  ) : (
                    <div className="keyrow">
                      <input className="input" placeholder={`${p.name} key`}
                             value={drafts[p.id] || ''}
                             onChange={e => setDrafts(d => ({ ...d, [p.id]: e.target.value }))} />
                      <button className="btn btn-primary sm" onClick={() => saveKey(p.id)}>
                        <Plus className="ic" /> Save
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {tab === 'live-log' && (
        <section className="card flat">
          <div className="card-head" style={{ padding: '0 0 16px 0' }}>
            <div><h2>Live log</h2><p>Real-time feed from this workspace.</p></div>
          </div>
          <div className="logbox">
            {logs.length === 0 ? (
              <div className="muted">No events yet.</div>
            ) : logs.map((l, i) => (
              <div key={i} className={`logline ${l.type === 'ok' ? 'ok' : l.type === 'err' ? 'err' : l.type === 'ai' ? 'ai' : l.type === 'live' ? 'warn' : ''}`}>
                <span className="lt">{new Date(l.t).toLocaleTimeString()}</span>
                <span className="lm">[{l.type}] {l.message}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}