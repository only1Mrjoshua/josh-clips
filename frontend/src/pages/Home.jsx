import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Link2, Scissors, Upload, Youtube, Twitch, Music, Video, HardDrive,
  ArrowRight, BookOpen, LifeBuoy, Star, Lightbulb, Sparkles, Wand2, ExternalLink, AlertTriangle, Loader2
} from 'lucide-react';
import { api } from '../api.js';
import ProjectCard from '../components/ProjectCard.jsx';
import { useToast } from '../context/ToastContext.jsx';

function detectSource(url) {
  const u = (url || '').toLowerCase();
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'youtube';
  if (u.includes('twitch.tv')) return 'twitch';
  if (u.includes('tiktok.com')) return 'tiktok';
  if (u.includes('rumble.com')) return 'rumble';
  if (u.includes('drive.google.com')) return 'drive';
  return 'link';
}

const MODALS = {
  support:    { title: 'Get help', desc: 'Describe your issue and we will respond within 24 hours.', field: 'text' },
  review:     { title: 'Leave a review', desc: 'How is Josh Clips working for you?', field: 'stars' },
  suggestion: { title: 'Suggestion box', desc: 'Tell us what to build next.', field: 'text' }
};

export default function Home() {
  const [activeTab, setActiveTab] = useState('clip');
  const [link, setLink] = useState('');
  const [projects, setProjects] = useState([]);
  const [health, setHealth] = useState(null);
  const [modal, setModal] = useState(null);
  const [modalText, setModalText] = useState('');
  const [stars, setStars] = useState(5);
  const [uploadPct, setUploadPct] = useState(null);
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const fileRef = useRef(null);
  const navigate = useNavigate();
  const toast = useToast();

  const load = () => api.get('/projects').then(setProjects).catch(() => {});
  const loadHealth = () => api.get('/system/health').then(setHealth).catch(() => {});
  
  useEffect(() => {
    load();
    loadHealth();
    const t = setInterval(load, 2500);
    return () => clearInterval(t);
  }, []);

  const getClips = async () => {
    const v = link.trim();
    if (!v) return toast.err('Paste a link first.');
    
    setFetchingMeta(true);
    try {
      const type = detectSource(v);
      // Fetch metadata for remote URLs
      if (type !== 'upload') {
        const meta = await api.post('/projects/metadata', { url: v });
        navigate('/app/configure', { 
          state: { 
            source: { type, url: v, name: meta.title },
            metadata: meta
          } 
        });
      }
    } catch (err) {
      toast.err(err.message);
    } finally {
      setFetchingMeta(false);
    }
  };

  const onFile = async e => {
    const f = e.target.files?.[0];
    if (!f) return;
    e.target.value = '';
    setUploadPct(0);
    const form = new FormData();
    form.append('video', f);
    try {
      const res = await api.upload('/projects/upload', form, p => setUploadPct(p));
      setUploadPct(null);
      // No metadata for uploads, so we mock the duration
      navigate('/app/configure', { 
        state: { 
          source: { type: 'upload', fileId: res.fileId, name: res.name },
          metadata: { title: res.name, duration: 0, thumbnail: '' }
        } 
      });
    } catch (err) {
      setUploadPct(null);
      toast.err(err.message);
    }
  };

  const closeModal = () => { setModal(null); setModalText(''); setStars(5); };
  const submitModal = () => {
    if (modal === 'review') toast.ok(`Thanks for the ${stars}★ review!`);
    else toast.ok('Submitted — thank you!');
    closeModal();
  };

  const showSystemWarning = health && (!health.video_tool.ok || !health.link_import.ok);

  return (
    <div className="stack">
      {showSystemWarning && (
        <div className="alert-banner">
          <AlertTriangle className="ic" style={{ color: '#f87171' }} />
          <div>
            <strong>Missing System Tools</strong>
            <p>Josh Clips requires FFmpeg and yt-dlp to be installed on this computer. Rendering and link downloads will fail until they are installed.</p>
            <p style={{ marginTop: 4, fontSize: 11 }}>Open a terminal and run: <code>winget install Gyan.FFmpeg yt-dlp.yt-dlp</code></p>
          </div>
        </div>
      )}

      <div className="tabs-header">
        <button className={`tab-btn ${activeTab === 'clip' ? 'active' : ''}`} onClick={() => setActiveTab('clip')}>
          <Scissors className="ic" /> Clip long video
        </button>
        <button className={`tab-btn ${activeTab === 'auto' ? 'active' : ''}`} onClick={() => setActiveTab('auto')}>
          <Wand2 className="ic" /> Auto-edit footage
        </button>
        <button className="tab-btn right" onClick={() => toast.info('Open editor clicked')}>
          <ExternalLink className="ic" /> Open editor
        </button>
      </div>

      {activeTab === 'clip' && (
        <section className="card flat">
          <div className="hero-input">
            <Link2 className="ic" style={{ color: 'var(--muted)' }} />
            <input
              placeholder="Drop a YouTube, Vimeo or Twitch link"
              value={link}
              onChange={e => setLink(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') getClips(); }}
              disabled={uploadPct !== null || fetchingMeta}
            />
            <button className="btn btn-primary" onClick={getClips} disabled={uploadPct !== null || fetchingMeta}>
              {fetchingMeta ? <Loader2 className="ic spin" /> : 'Get clips in 1 click'}
            </button>
          </div>
          
          {uploadPct !== null && (
            <div className="progress" style={{ marginTop: 16 }}>
              <span style={{ width: `${uploadPct * 100}%` }} />
            </div>
          )}

          <div className="hero-links">
            <button className="link-btn" onClick={() => fileRef.current?.click()} disabled={uploadPct !== null}>
              <Upload className="ic" /> Upload
            </button>
            <input ref={fileRef} type="file" accept="video/*" hidden onChange={onFile} />
            <button className="link-btn" onClick={() => toast.info('Google Drive import coming soon')}>
              <HardDrive className="ic" /> Google Drive
            </button>
            <button className="link-btn" onClick={() => navigate('/app/live')}>
              <Video className="ic" /> Live stream
            </button>
          </div>
        </section>
      )}

      <section className="card flat">
        <div className="card-head" style={{ padding: '0 0 16px 0', borderBottom: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h2 style={{ fontSize: 18 }}>Recent projects</h2>
            <button className="link-btn" onClick={() => navigate('/app/projects')}>
              View all <ArrowRight className="ic" style={{ width: 14, height: 14 }} />
            </button>
          </div>
        </div>
        
        {projects.length === 0 ? (
          <div className="empty">
            <div className="eico"><Scissors className="ic" /></div>
            <h4>No projects yet</h4>
            <p>Paste a video link above and hit "Get clips" to create your first one.</p>
          </div>
        ) : (
          <div className="grid-projects">
            {projects.slice(0, 4).map(p => <ProjectCard key={p.id} project={p} onRefresh={load} />)}
          </div>
        )}
      </section>

      <section className="card flat">
        <div className="card-head" style={{ padding: '0 0 16px 0', borderBottom: 'none' }}>
          <h2 style={{ fontSize: 18 }}>Setup &amp; help</h2>
        </div>
        <div className="tiles">
          <button className="tile" onClick={() => navigate('/app/help')}>
            <div className="ti"><BookOpen className="ic" /></div>
            <div><h4>Help guide</h4><p>Learn how every part of Josh Clips works.</p></div>
          </button>
          <button className="tile" onClick={() => setModal('support')}>
            <div className="ti"><LifeBuoy className="ic" /></div>
            <div><h4>Get help</h4><p>Contact support and get a response in 24h.</p></div>
          </button>
          <button className="tile" onClick={() => setModal('review')}>
            <div className="ti"><Star className="ic" /></div>
            <div><h4>Leave a review</h4><p>Tell us how Josh Clips is working for you.</p></div>
          </button>
          <button className="tile" onClick={() => setModal('suggestion')}>
            <div className="ti"><Lightbulb className="ic" /></div>
            <div><h4>Suggestion box</h4><p>Got an idea? Drop it here.</p></div>
          </button>
        </div>
        <div className="foot">Developed by <b>Mr. Joshua</b> ♥ · Josh Clips © {new Date().getFullYear()}</div>
      </section>

      {modal && (
        <div className="modal-scrim" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>{MODALS[modal].title}</h3>
            <p className="mdesc">{MODALS[modal].desc}</p>
            {MODALS[modal].field === 'stars' ? (
              <div className="stars">
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} onClick={() => setStars(n)} className={n <= stars ? 'on' : ''} type="button">
                    <Star className="ic" />
                  </button>
                ))}
              </div>
            ) : (
              <textarea className="input" value={modalText}
                        onChange={e => setModalText(e.target.value)} placeholder="Type here…" />
            )}
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={submitModal}>Submit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}