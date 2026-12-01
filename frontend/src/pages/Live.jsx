import { useEffect, useState } from 'react';
import { Radio, Play, Trash2, Clock, Loader2 } from 'lucide-react';
import { api } from '../api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useModal } from '../context/ModalContext.jsx';

const LAYOUTS = ['9:16', '16:9', '1:1', '4:5'];
const FILLS = ['fill', 'fit', 'split', 'screen', 'gameplay'];

function detect(url) {
  const u = (url || '').toLowerCase();
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'youtube';
  if (u.includes('twitch.tv')) return 'twitch';
  if (u.includes('tiktok.com')) return 'tiktok';
  return 'link';
}

function countdown(nextAt) {
  const t = Math.max(0, Math.ceil((nextAt - Date.now()) / 1000));
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

export default function Live() {
  const [url, setUrl] = useState('');
  const [intervalMin, setIntervalMin] = useState(5);
  const [clipsPerInterval, setClipsPerInterval] = useState(5);
  const [layout, setLayout] = useState('9:16');
  const [fill, setFill] = useState('fill');
  const [sessions, setSessions] = useState([]);
  const [busy, setBusy] = useState(false);
  const [, force] = useState(0);
  const toast = useToast();
  const { confirm } = useModal();

  const load = () => api.get('/live').then(setSessions).catch(() => {});

  useEffect(() => {
    load();
    const t = setInterval(load, 3000);
    const tick = setInterval(() => force(n => n + 1), 1000);
    return () => { clearInterval(t); clearInterval(tick); };
  }, []);

  const start = async () => {
    if (!url.trim()) return toast.err('Paste a live stream link.');
    setBusy(true);
    try {
      await api.post('/live', {
        source: { type: detect(url), url, name: url },
        settings: {
          layout, fill, start: 0, end: 60, output: 'shorts',
          clipLength: 'auto', captions: 'word-cut', hook: 'classic',
          clips: clipsPerInterval
        },
        intervalMin,
        clipsPerInterval
      });
      toast.ok(`Live session started · every ${intervalMin} min`);
      setUrl('');
      load();
    } catch (e) {
      toast.err(e.message);
    } finally {
      setBusy(false);
    }
  };

  const stop = async id => {
    await api.post(`/live/${id}/stop`, {});
    toast.ok('Session stopped');
    load();
  };

  const remove = async id => {
    const yes = await confirm({
      title: 'Delete session?',
      message: 'Are you sure you want to delete this live session? The stream capture will be permanently stopped.',
      confirmText: 'Delete'
    });
    if (!yes) return;
    await api.del(`/live/${id}`);
    load();
  };

  return (
    <div className="stack">
      <section className="card flat">
        <div className="card-head" style={{ padding: '0 0 16px 0' }}>
          <div>
            <h2>Start a live clipping session</h2>
            <p>Josh Clips captures the stream with yt-dlp and drops a fresh batch of clips on your schedule.</p>
          </div>
          <span className="chip brand"><Radio className="ic" /> Live</span>
        </div>

        <input
          className="input lg"
          placeholder="Paste a YouTube / Twitch / TikTok live link…"
          value={url}
          onChange={e => setUrl(e.target.value)}
        />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginTop: 18 }}>
          <div>
            <label className="lbl">Every (minutes)</label>
            <input className="input" type="number" min={1} max={60} value={intervalMin}
                   onChange={e => setIntervalMin(Number(e.target.value) || 1)} />
          </div>
          <div>
            <label className="lbl">Clips per interval</label>
            <input className="input" type="number" min={1} max={20} value={clipsPerInterval}
                   onChange={e => setClipsPerInterval(Number(e.target.value) || 1)} />
          </div>
          <div>
            <label className="lbl">Aspect ratio</label>
            <select className="input" value={layout} onChange={e => setLayout(e.target.value)}>
              {LAYOUTS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="lbl">Frame mode</label>
            <select className="input" value={fill} onChange={e => setFill(e.target.value)}>
              {FILLS.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
        </div>

        <button className="btn btn-primary lg" style={{ marginTop: 18 }} onClick={start} disabled={busy}>
          {busy ? <Loader2 className="ic spin" /> : <Play className="ic" />}
          {busy ? 'Starting yt-dlp capture…' : 'Start live clipping'}
        </button>
      </section>

      <section className="card flat">
        <div className="card-head" style={{ padding: '0 0 16px 0' }}>
          <div><h2>Sessions</h2><p>Live clipping jobs running for you.</p></div>
        </div>
        {sessions.length === 0 ? (
          <div className="empty">
            <div className="eico"><Radio className="ic" /></div>
            <h4>No live sessions</h4>
            <p>Start one above to begin clipping in real-time.</p>
          </div>
        ) : (
          <div className="stack" style={{ gap: 12 }}>
            {sessions.map(s => (
              <div key={s.id} className="prov">
                <div className="pv-ico"><Radio className="ic" /></div>
                <div className="pv-main">
                  <h5 style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {s.source?.url?.slice(0, 80) || 'Live stream'}
                  </h5>
                  <p>
                    {s.status === 'running' ? (
                      <>Next batch in <b>{countdown(s.nextAt)}</b> · {s.clipsPerInterval} clips · every {s.intervalMin} min · batch #{s.ticks}</>
                    ) : (
                      <>Stopped · {s.ticks} batches · started {new Date(s.startedAt).toLocaleString()}</>
                    )}
                  </p>
                </div>
                <div className="pv-actions">
                  {s.status === 'running' && (
                    <span className="chip ok"><Clock className="ic" /> {countdown(s.nextAt)}</span>
                  )}
                  {s.status === 'running' ? (
                    <button className="btn btn-outline sm" onClick={() => stop(s.id)}>Stop</button>
                  ) : (
                    <button className="btn btn-ghost sm" onClick={() => remove(s.id)}><Trash2 className="ic" /></button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}