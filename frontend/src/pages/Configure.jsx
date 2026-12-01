import { useState, useEffect, useRef } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  Scissors, Smartphone, ChevronDown, Crosshair, Plus, Captions, Wand2, Loader2, Play,
  Settings2, Languages, Mic, Bell
} from 'lucide-react';
import { api } from '../api.js';
import { useToast } from '../context/ToastContext.jsx';

function fmtDuration(seconds) {
  if (!seconds) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function Configure() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  
  const source = location.state?.source;
  const meta = location.state?.metadata || { title: 'Unknown Video', duration: 60, thumbnail: '' };

  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(meta.duration || 60);
  const [layout, setLayout] = useState('9:16');
  const [output, setOutput] = useState('shorts');
  const [busy, setBusy] = useState(false);
  
  // Simplified toggles
  const [captionOn, setCaptionOn] = useState(true);
  const [hookOn, setHookOn] = useState(true);

  const [showLayoutMenu, setShowLayoutMenu] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowLayoutMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!source) return <Navigate to="/app" replace />;

  const submit = async () => {
    if (end <= start) return toast.err('End time must be greater than start time.');
    setBusy(true);
    try {
      await api.post('/projects', {
        source: { 
          ...source, 
          thumbnail: meta.thumbnail, 
          title: meta.title 
        },
        settings: { 
          start, end, layout, fill: 'fit', output, 
          captions: captionOn ? 'default' : 'off', 
          hook: hookOn ? 'default' : 'off', 
          clips: 5 
        }
      });
      toast.ok('Clipping started — running in background');
      navigate('/app/projects');
    } catch (e) {
      toast.err(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStartChange = (val) => {
    const num = parseInt(val) || 0;
    setStart(Math.max(0, Math.min(num, end - 1)));
  };

  const handleEndChange = (val) => {
    const num = parseInt(val) || 0;
    setEnd(Math.max(start + 1, Math.min(num, meta.duration)));
  };

  return (
    <div className="cfg-layout-wrapper">
      {/* Header */}
      <div className="cfg-top-header">
        <button className="link-btn" onClick={() => navigate('/app')}>
          <ChevronDown className="ic" style={{ transform: 'rotate(90deg)' }} /> Back
        </button>
        <h2>{meta.title}</h2>
        <div className="cfg-header-actions">
          <button className="icon-btn"><Settings2 className="ic" /></button>
          <button className="icon-btn"><Bell className="ic" /></button>
        </div>
      </div>

      <div className="cfg-main-grid">
        {/* Column 1: Video Preview */}
        <div className="cfg-col-left">
          <div className="video-preview-box">
            {meta.thumbnail ? (
              <img src={meta.thumbnail} alt="Video thumbnail" />
            ) : (
              <div className="vp-placeholder"><Play className="ic" style={{ width: 40, height: 40 }} /></div>
            )}
            <div className="vp-top-bar">
              <span className="badge">1080p</span>
            </div>
            <div className="vp-bottom-bar">
              <span className="lang-badge"><Languages className="ic" /> English <ChevronDown className="ic" /></span>
            </div>
          </div>
        </div>

        {/* Column 2: Settings */}
        <div className="cfg-col-middle">
          
          {/* Adjust Range Section */}
          <div className="cfg-section">
            <div className="cfg-section-head">
              <h3>Adjust range <span className="info">ⓘ</span></h3>
              <span className="credit">Credit saver</span>
            </div>
            <div className="timeline-box">
              <div className="filmstrip">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="frame" style={{ backgroundImage: `url(${meta.thumbnail || 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&q=80&w=100'})` }} />
                ))}
              </div>
              
              <div className="time-inputs-editable">
                <input 
                  type="text" 
                  value={fmtDuration(start)} 
                  onChange={(e) => {
                    const parts = e.target.value.split(':').map(Number);
                    let sec = 0;
                    if (parts.length === 3) sec = parts[0]*3600 + parts[1]*60 + parts[2];
                    else if (parts.length === 2) sec = parts[0]*60 + parts[1];
                    else sec = parts[0];
                    if (!isNaN(sec)) handleStartChange(sec);
                  }} 
                />
                <span className="duration">Total: {fmtDuration(meta.duration)}</span>
                <input 
                  type="text" 
                  value={fmtDuration(end)} 
                  onChange={(e) => {
                    const parts = e.target.value.split(':').map(Number);
                    let sec = 0;
                    if (parts.length === 3) sec = parts[0]*3600 + parts[1]*60 + parts[2];
                    else if (parts.length === 2) sec = parts[0]*60 + parts[1];
                    else sec = parts[0];
                    if (!isNaN(sec)) handleEndChange(sec);
                  }} 
                />
              </div>

              <div className="range-sliders">
                <input 
                  type="range" min={0} max={meta.duration} value={start} 
                  onChange={(e) => handleStartChange(e.target.value)} className="range-input"
                />
                <input 
                  type="range" min={0} max={meta.duration} value={end} 
                  onChange={(e) => handleEndChange(e.target.value)} className="range-input"
                />
              </div>
            </div>
          </div>

          {/* Layout Dropdown */}
          <div className="cfg-row-flex">
            <div className="layout-dropdown-container" ref={menuRef}>
              <div className="dropdown-btn" onClick={() => setShowLayoutMenu(!showLayoutMenu)}>
                <Smartphone className="ic" /> <span>{layout} (Fit & Blurred)</span> <ChevronDown className="ic" />
              </div>
              
              {showLayoutMenu && (
                <div className="dropdown-menu" style={{ width: 200 }}>
                  <div className="menu-section">
                    <h5>Aspect Ratio</h5>
                    <div className="menu-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                      {['9:16', '16:9', '1:1', '4:5'].map(l => (
                        <button key={l} className={`menu-item ${layout === l ? 'active' : ''}`} onClick={() => { setLayout(l); setShowLayoutMenu(false); }}>
                          {l}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <button className="link-btn"><Plus className="ic" /> Upload SRT</button>
          </div>

          <div className="focus-card">
            <div className="focus-icon"><Crosshair className="ic" /></div>
            <div className="focus-text">
              <h4>Focus area</h4>
              <p>Choose which faces, screen or chart to keep</p>
            </div>
            <button className="btn btn-outline">Choose</button>
          </div>

          <div className="focus-card">
            <div className="focus-icon"><Plus className="ic" /></div>
            <div className="focus-text">
              <h4>Intro & outro</h4>
              <p>Your own video or picture before and after every clip</p>
            </div>
            <button className="btn btn-outline">Add</button>
          </div>

          <div className="cfg-section" style={{ marginTop: 24 }}>
            <h3 className="section-title">What do you want to make?</h3>
            <div className="output-options">
              <div className={`output-card ${output === 'shorts' ? 'active' : ''}`} onClick={() => setOutput('shorts')}>
                <div className="oc-icon"><Scissors className="ic" /></div>
                <div>
                  <h4>Clip into shorts</h4>
                  <p>Several short clips from the best moments</p>
                </div>
                <div className="radio-circle" />
              </div>
              <div className={`output-card ${output === 'single' ? 'active' : ''}`} onClick={() => setOutput('single')}>
                <div className="oc-icon"><Play className="ic" /></div>
                <div>
                  <h4>Shorten into one video</h4>
                  <p>One short version of the whole video</p>
                </div>
                <div className="radio-circle" />
              </div>
              <div className={`output-card ${output === 'split' ? 'active' : ''}`} onClick={() => setOutput('split')}>
                <div className="oc-icon"><LayoutGridIcon /></div>
                <div>
                  <h4>Split into parts</h4>
                  <p>Part 1, Part 2, Part 3... as a series</p>
                </div>
                <div className="radio-circle" />
              </div>
            </div>
          </div>

          <div className="divider"></div>

          <h3 className="section-title">Essentials</h3>
          
          {/* Simplified Captions Toggle */}
          <div className="toggle-row" style={{ marginBottom: 24 }}>
            <div className="toggle-label"><Captions className="ic" /> Captions</div>
            <div className={`toggle ${captionOn ? 'on' : ''}`} onClick={() => setCaptionOn(!captionOn)}>
              <div className="knob"></div>
            </div>
          </div>

          {/* Simplified Hook Toggle */}
          <div className="toggle-row" style={{ marginBottom: 24 }}>
            <div className="toggle-label">
              <Wand2 className="ic" /> Auto hook
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <div className={`toggle ${hookOn ? 'on' : ''}`} onClick={() => setHookOn(!hookOn)}>
                <div className="knob"></div>
              </div>
            </div>
          </div>

        </div>

        {/* Column 3: Summary */}
        <div className="cfg-col-right">
          <div className="summary-card">
            <h3>Summary</h3>
            <div className="sum-row"><span>Clipping</span><b>Free</b></div>
            <div className="sum-row"><span>Style</span><b>Fit & Blurred</b></div>
            <div className="sum-row"><span>Captions</span><b>{captionOn ? 'On' : 'Off'}</b></div>
            <div className="sum-row"><span>Hooks</span><b>{hookOn ? 'On' : 'Off'}</b></div>
            
            <button className="btn btn-primary block lg" style={{ marginTop: 24 }} onClick={submit} disabled={busy}>
              {busy ? <Loader2 className="ic spin" /> : 'Create clips'}
            </button>
            <p className="legal-text">By continuing, you confirm you have rights to use this video.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

const LayoutGridIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
);