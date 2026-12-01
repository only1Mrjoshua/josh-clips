import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bell, Menu, Moon, Sun, Scissors } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api.js';

const TITLES = {
  '/app': ['Home', 'Clip long videos in seconds'],
  '/app/projects': ['My Projects', 'Every project you have ever created'],
  '/app/live': ['Live Clipping', 'Clip a stream while it is happening'],
  '/app/brand': ['Brand Style', 'Your visual identity'],
  '/app/assets': ['Assets Library', 'Logos and overlays'],
  '/app/help': ['Help Center', 'Everything you need to know'],
  '/app/agents': ['Connect AI Agents', 'Bring your own agents'],
  '/app/test-ai': ['Test My AI Setup', 'Verify every service'],
  '/app/admin': ['Settings & Live Log', 'System control room'],
  '/app/configure': ['Configure clips', 'Tell the AI exactly what you want']
};

export default function Topbar({ onMenu }) {
  const { theme, toggle } = useTheme();
  const { email } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState([]);
  const ref = useRef(null);

  const title = TITLES[location.pathname] || ['Dashboard', ''];
  const unread = notes.filter(n => !n.read).length;

  useEffect(() => {
    const load = () => api.get('/notifications').then(setNotes).catch(() => {});
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const handler = e => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const markAll = async () => {
    await api.post('/notifications/read-all', {});
    setNotes(list => list.map(n => ({ ...n, read: true })));
  };

  return (
    <header className="topbar">
      <button className="icon-btn only-mobile" onClick={onMenu}>
        <Menu className="ic" />
      </button>
      <div className="topbar-title">
        <h1>{title[0]}</h1>
        <p>{title[1]}</p>
      </div>
      <div className="topbar-actions">
        <div className="notif-wrap" ref={ref}>
          <button className="icon-btn" onClick={() => setOpen(o => !o)} title="Notifications">
            <Bell className="ic" />
            {unread > 0 && <span className="dot">{unread}</span>}
          </button>
          {open && (
            <div className="notif-panel">
              <div className="notif-head">
                <h5>Notifications</h5>
                <button className="btn btn-ghost sm" onClick={markAll}>Mark all read</button>
              </div>
              <div className="notif-list">
                {notes.length === 0 ? (
                  <div className="empty" style={{ border: 0, background: 'transparent', padding: '30px 16px' }}>
                    <div className="eico"><Bell className="ic" /></div>
                    <h4>No notifications</h4>
                    <p>You are all caught up.</p>
                  </div>
                ) : (
                  notes.map(n => (
                    <div key={n.id} className={`notif-item ${n.read ? '' : 'unread'}`}>
                      <div className="ni"><Scissors className="ic" /></div>
                      <div>
                        <h6>{n.title}</h6>
                        <p>{n.body}</p>
                        <time>{new Date(n.t).toLocaleString()}</time>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
        <button className="icon-btn" onClick={toggle} title="Toggle theme">
          {theme === 'dark' ? <Sun className="ic" /> : <Moon className="ic" />}
        </button>
        <div className="avatar" title={email}>{email?.[0]?.toUpperCase() || '?'}</div>
      </div>
    </header>
  );
}