import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Play, Loader2, Check, Radio, Trash2, Download, CircleAlert,
  Edit, Copy, Share2, Upload, Image as ImageIcon
} from 'lucide-react';
import { api } from '../api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useModal } from '../context/ModalContext.jsx';

function fmtDur(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function ProjectDetail() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [downloading, setDownloading] = useState({});
  const [zipping, setZipping] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();
  const { confirm } = useModal();

  useEffect(() => {
    let alive = true;
    const load = () =>
      api.get(`/projects/${id}`)
        .then(p => { if (alive) setProject(p); })
        .catch(() => {});
    load();
    const t = setInterval(load, 1800);
    return () => { alive = false; clearInterval(t); };
  }, [id]);

  const del = async () => {
    const yes = await confirm({
      title: 'Delete this project?',
      message: 'This action cannot be undone. All rendered clips will be removed from disk.',
      confirmText: 'Delete project'
    });
    if (!yes) return;
    await api.del(`/projects/${id}`);
    toast.ok('Deleted');
    navigate('/app/projects');
  };

  const downloadClip = async clip => {
    if (!clip.file) return toast.err('Clip has not been rendered yet');
    setDownloading(d => ({ ...d, [clip.id]: true }));
    toast.info('Downloading clip…');
    try {
      const res = await fetch(api.downloadUrl(`/projects/${id}/clips/${clip.id}/download`), {
        headers: { Authorization: `Bearer ${localStorage.getItem('jc_token')}` }
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Download failed (${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${clip.title.replace(/[^\w\-]+/g, '_').slice(0, 60)}.mp4`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.ok('Downloaded');
    } catch (e) {
      toast.err(e.message);
    } finally {
      setDownloading(d => {
        const copy = { ...d };
        delete copy[clip.id];
        return copy;
      });
    }
  };

  const downloadAll = async () => {
    if (!project.clips || project.clips.length === 0) return toast.err('No clips available');
    setZipping(true);
    toast.info('Preparing ZIP file...');
    try {
      const res = await fetch(api.downloadUrl(`/projects/${id}/download-all`), {
        headers: { Authorization: `Bearer ${localStorage.getItem('jc_token')}` }
      });
      if (!res.ok) throw new Error('Failed to generate ZIP');
      
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `josh-clips-${project.title.slice(0, 20).replace(/[^\w\-]+/g, '_')}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.ok('Downloaded ZIP');
    } catch (err) {
      toast.err(err.message);
    } finally {
      setZipping(false);
    }
  };

  if (!project) {
    return (
      <div className="empty">
        <div className="eico"><Loader2 className="ic spin" /></div>
        <h4>Loading project…</h4>
      </div>
    );
  }

  const s = project.settings || {};
  const isDone = project.status === 'completed';
  const isFailed = project.status === 'failed';

  return (
    <div className="clip-detail-page">
      {/* Top Navigation */}
      <div className="clip-top-nav">
        <Link to="/app/projects" className="link-btn" style={{ color: '#888' }}>
          My projects / <strong style={{ color: '#fff' }}>{project.title}</strong>
        </Link>
      </div>

      {/* Header Bar */}
      <div className="clip-header-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div className="icon-btn active" style={{ background: '#1e1e1e' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
          </div>
          <h2 style={{ fontSize: 16 }}>Original clips <span style={{ color: '#888', fontWeight: 500 }}>({project.clips?.length || 0})</span></h2>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <button 
            className="btn btn-ghost sm" 
            onClick={downloadAll} 
            disabled={zipping || !project.clips || project.clips.length === 0}
          >
            {zipping ? <Loader2 className="ic spin" /> : <Download className="ic" />} 
            {zipping ? 'Zipping...' : 'Download all (.zip)'}
          </button>
        </div>
      </div>

      {isFailed && project.error && (
        <div className="err" style={{ marginTop: 14 }}>
          <CircleAlert className="ic" style={{ width: 15, height: 15, display: 'inline', marginRight: 6 }} />
          {project.error}
        </div>
      )}

      {/* Clips List */}
      <div className="clip-list">
        {project.clips?.length === 0 && project.status === 'processing' && (
          <div className="empty" style={{ background: '#111' }}>
            <div className="eico"><Loader2 className="ic spin" /></div>
            <h4>Rendering clips…</h4>
            <p>{project.statusText || 'Processing your video.'}</p>
          </div>
        )}

        {project.clips?.map((clip, index) => (
          <div key={clip.id} className="clip-row">
            {/* Left: Video Player */}
            <div className="clip-video-wrap">
              <span className="clip-score">{clip.score}</span>
              {clip.file ? (
                <video 
                  src={clip.file} 
                  controls 
                  playsInline
                  className="clip-video"
                />
              ) : (
                <div className="clip-video-placeholder">
                  <Play className="ic" />
                </div>
              )}
              <span className="clip-duration">{fmtDur(clip.duration)}</span>
            </div>

            {/* Middle: Info */}
            <div className="clip-info-wrap">
              <div className="clip-title-row">
                <h3>{clip.title}</h3>
                <span className="viral-badge"><div className="green-dot"></div> Viral potential</span>
              </div>
              
              <div className="scene-analysis">
                <div className="scene-tabs">
                  <span>Scene analysis</span>
                  <span className="muted">Transcript only</span>
                </div>
                <p className="scene-text">
                  {clip.caption || 'No description available for this clip.'}
                </p>
              </div>
            </div>

            {/* Right: Actions */}
            <div className="clip-actions-col">
              <button 
                className="btn btn-outline" 
                onClick={() => downloadClip(clip)}
                disabled={!!downloading[clip.id]}
              >
                <Download className="ic" /> {downloading[clip.id] ? 'Downloading…' : 'Download HD'}
              </button>
              <button className="btn btn-outline">
                <Upload className="ic" /> Publish
              </button>
              <button className="btn btn-outline">
                <ImageIcon className="ic" /> Adjust frame
              </button>
              
              <button 
                className="btn btn-outline" 
                onClick={() => toast.info(`Edit clip "${clip.title}" coming soon.`)}
              >
                <Edit className="ic" /> Edit clip
              </button>
              
              <button className="btn btn-outline">
                <Copy className="ic" /> Duplicate
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}