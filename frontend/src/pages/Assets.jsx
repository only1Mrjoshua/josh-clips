import { useEffect, useRef, useState } from 'react';
import { Upload, Trash2, ArrowUp, ArrowDown, Image as ImageIcon } from 'lucide-react';
import { api } from '../api.js';
import { useToast } from '../context/ToastContext.jsx';

export default function Assets() {
  const [assets, setAssets] = useState({});
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const toast = useToast();

  const load = () => api.get('/assets').then(setAssets).catch(() => {});
  useEffect(() => { load(); }, []);

  const onFile = async e => {
    const f = e.target.files?.[0];
    if (!f) return;
    const form = new FormData();
    form.append('logo', f);
    setBusy(true);
    try {
      const res = await api.upload('/assets/logo', form);
      setAssets(res);
      toast.ok('Logo uploaded');
    } catch (err) {
      toast.err(err.message);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const setPosition = async position => {
    const res = await api.put('/assets/position', { position });
    setAssets(res);
  };

  const removeLogo = async () => {
    const res = await api.del('/assets/logo');
    setAssets(res);
    toast.ok('Logo removed');
  };

  return (
    <div className="stack">
      <section className="card flat">
        <div className="card-head" style={{ padding: '0 0 16px 0' }}>
          <div>
            <h2>Your logo</h2>
            <p>Upload a PNG or SVG. It will be stamped on every clip Josh Clips renders.</p>
          </div>
          <span className="chip brand"><ImageIcon className="ic" /> Overlay</span>
        </div>

        <div className="dropzone">
          {assets.logo ? (
            <img src={assets.logo} alt="Your logo" style={{ maxHeight: 110, maxWidth: '70%', objectFit: 'contain' }} />
          ) : (
            <>
              <div className="dz-icon"><ImageIcon className="ic" /></div>
              <p className="muted small">No logo uploaded yet.</p>
            </>
          )}
          <div className="dz-row">
            <button className="btn btn-primary lg" onClick={() => fileRef.current?.click()} disabled={busy}>
              <Upload className="ic" /> {assets.logo ? 'Replace logo' : 'Upload logo'}
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
            {assets.logo && (
              <button className="btn btn-danger lg" onClick={removeLogo}>
                <Trash2 className="ic" /> Remove
              </button>
            )}
          </div>
        </div>
      </section>

      {assets.logo && (
        <section className="card flat">
          <div className="card-head" style={{ padding: '0 0 16px 0' }}>
            <div><h2>Overlay position</h2><p>Where the logo shows on every clip.</p></div>
          </div>
          <div className="opt-grid four">
            <button className={`opt ${assets.position === 'top' ? 'active' : ''}`} onClick={() => setPosition('top')}>
              <ArrowUp className="ic" /><span>Top</span>
            </button>
            <button className={`opt ${assets.position === 'bottom' ? 'active' : ''}`} onClick={() => setPosition('bottom')}>
              <ArrowDown className="ic" /><span>Bottom</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}