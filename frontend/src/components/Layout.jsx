import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';

export default function Layout() {
  const [open, setOpen] = useState(false);
  return (
    <div className={`shell ${open ? 'sidebar-open' : ''}`}>
      <div className="scrim" onClick={() => setOpen(false)} />
      <Sidebar onNavigate={() => setOpen(false)} />
      <main className="main">
        <Topbar onMenu={() => setOpen(true)} />
        <div className="content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}