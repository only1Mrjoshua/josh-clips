import { Link, useNavigate } from 'react-router-dom';
import {
  Loader2, Check, Radio, FolderOpen, Trash2, Link2, Video, FileVideo,
  HardDrive, Music, Youtube, Twitch, Play, AlertCircle, RefreshCw
} from 'lucide-react';
import { api } from '../api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useModal } from '../context/ModalContext.jsx';

const SOURCE_ICON = {
  youtube: Youtube, twitch: Twitch, tiktok: Music,
  rumble: Video, drive: HardDrive, link: Link2, upload: FileVideo
};

function timeAgo(ts) {
  const d = Date.now() - ts, m = Math.floor(d / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const dd = Math.floor(h / 24);
  if (dd < 7) return `${dd}d ago`;
  return new Date(ts).toLocaleDateString();
}

export default function ProjectCard({ project, onDelete, onRefresh }) {
  const SrcIcon = SOURCE_ICON[project.source?.type] || Video;
  const status = project.status;
  const navigate = useNavigate();
  const toast = useToast();
  const { confirm } = useModal();

  const retry = async (e) => {
    e.preventDefault(); e.stopPropagation();
    try {
      await api.post(`/projects/${project.id}/retry`);
      toast.ok('Job restarted');
      if (onRefresh) onRefresh();
    } catch (err) { toast.err(err.message); }
  };

  const showWhy = (e) => {
    e.preventDefault(); e.stopPropagation();
    confirm({
      title: 'Job Failed',
      message: project.error || 'Unknown error occurred during processing.',
      confirmText: 'Close',
      onConfirm: () => {}
    });
  };

  return (
    <article className="proj">
      <Link to={`/app/projects/${project.id}`} className="proj-thumb">
        {/* Show Thumbnail if available */}
        {project.source?.thumbnail ? (
          <img src={project.source.thumbnail} alt={project.title} />
        ) : (
          <div className="pt-ico-bg">
            <SrcIcon className="ic" style={{ width: 28, height: 28 }} />
          </div>
        )}

        {status === 'completed' && (
          <div className="pt-ico"><Play className="ic" /></div>
        )}
        {status === 'failed' && (
          <div className="failed-overlay">
            <AlertCircle className="ic" style={{ color: '#ef4444', marginBottom: 8 }} />
            <div className="failed-row">
              <span>Failed</span>
              <button onClick={retry}>Retry</button>
              <button onClick={showWhy}>Why?</button>
            </div>
          </div>
        )}
        {status === 'processing' && <div className="pt-ico"><Loader2 className="ic spin" /></div>}
        {status === 'live' && <div className="pt-ico"><Radio className="ic" /></div>}
        {project.clips?.length > 0 && <span className="new-badge">New</span>}
      </Link>
      <div className="proj-body">
        <div className="proj-title">{project.title}</div>
        <div className="proj-meta">
          {status === 'processing' ? (
            <span style={{ color: 'var(--brand)' }}>{project.statusText || 'Processing...'}</span>
          ) : (
            <>
              <span>{timeAgo(project.createdAt)}</span>
              {project.clips?.length > 0 && <span>· {project.clips.length} clips</span>}
            </>
          )}
        </div>
      </div>
    </article>
  );
}