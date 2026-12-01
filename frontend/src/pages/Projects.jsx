import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../api.js';
import ProjectCard from '../components/ProjectCard.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useModal } from '../context/ModalContext.jsx';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const navigate = useNavigate();
  const toast = useToast();
  const { confirm } = useModal();

  const load = () => api.get('/projects').then(setProjects).catch(() => {});
  useEffect(() => {
    load();
    const t = setInterval(load, 2500);
    return () => clearInterval(t);
  }, []);

  const delAll = async () => {
    const yes = await confirm({
      title: 'Delete all projects?',
      message: 'This will permanently remove every project and rendered clip from your workspace.',
      confirmText: 'Delete all'
    });
    if (!yes) return;
    await api.del('/projects');
    toast.ok('All projects deleted');
    load();
  };

  return (
    <div className="stack">
      <section className="card flat">
        <div className="card-head" style={{ padding: '0 0 16px 0' }}>
          <div>
            <h2>All projects</h2>
            <p>{projects.length} project{projects.length === 1 ? '' : 's'} in your workspace.</p>
          </div>
          <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap' }}>
            <button className="btn btn-outline sm" onClick={() => navigate('/app')}>
              <Plus className="ic" /> New clip
            </button>
            {projects.length > 0 && (
              <button className="btn btn-danger sm" onClick={delAll}>
                <Trash2 className="ic" /> Delete all
              </button>
            )}
          </div>
        </div>

        {projects.length === 0 ? (
          <div className="empty">
            <div className="eico"><Plus className="ic" /></div>
            <h4>No projects yet</h4>
            <p>Go to Home and paste a link to get started.</p>
          </div>
        ) : (
          <div className="grid-projects">
            {projects.map(p => <ProjectCard key={p.id} project={p} onRefresh={load} />)}
          </div>
        )}
      </section>
    </div>
  );
}