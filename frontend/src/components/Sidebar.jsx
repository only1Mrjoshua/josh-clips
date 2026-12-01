import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home, FolderOpen, Radio, Palette, Image as ImageIcon, HelpCircle,
  Bot, FlaskConical, Settings, LogOut
} from 'lucide-react';
import Logo from './Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const items = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/app/projects', label: 'My Projects', icon: FolderOpen },
  { to: '/app/live', label: 'Live Clipping', icon: Radio },
  { to: '/app/brand', label: 'Brand Style', icon: Palette, tag: 'Soon' },
  { to: '/app/assets', label: 'Assets Library', icon: ImageIcon },
  { to: '/app/help', label: 'Help', icon: HelpCircle },
  { to: '/app/agents', label: 'Connect AI Agents', icon: Bot, tag: 'Soon' },
  { to: '/app/test-ai', label: 'Test My AI Setup', icon: FlaskConical },
  { to: '/app/admin', label: 'Settings & Live Log', icon: Settings }
];

export default function Sidebar({ onNavigate }) {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <aside className="sidebar">
      <div className="side-brand"><Logo size={32} /></div>
      <nav className="side-nav">
        {items.map(it => (
          <NavLink
            key={it.to}
            to={it.to}
            end={it.end}
            onClick={onNavigate}
            className={({ isActive }) => `side-item ${isActive ? 'active' : ''}`}
          >
            <it.icon className="ic" />
            <span>{it.label}</span>
            {it.tag && <span className="tag">{it.tag}</span>}
          </NavLink>
        ))}
        <div className="side-label">Session</div>
        <button
          className="side-item quit"
          onClick={() => { signOut(); navigate('/'); }}
        >
          <LogOut className="ic" />
          <span>Quit Josh Clips</span>
        </button>
      </nav>
      <div className="side-foot">Developed by <b>Mr. Joshua</b></div>
    </aside>
  );
}