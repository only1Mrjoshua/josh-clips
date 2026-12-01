import { createContext, useContext, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';

const ModalContext = createContext(null);

export function ModalProvider({ children }) {
  const [config, setConfig] = useState(null);

  const confirm = (options) => {
    return new Promise((resolve) => {
      setConfig({
        ...options,
        onConfirm: () => { setConfig(null); resolve(true); },
        onCancel: () => { setConfig(null); resolve(false); }
      });
    });
  };

  return (
    <ModalContext.Provider value={{ confirm }}>
      {children}
      {config && (
        <div className="modal-scrim" onClick={config.onCancel}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h3>{config.title || 'Are you sure?'}</h3>
              <button className="icon-btn" onClick={config.onCancel}><X className="ic" /></button>
            </div>
            <p className="mdesc">{config.message}</p>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={config.onCancel}>Cancel</button>
              <button className="btn btn-danger" onClick={config.onConfirm}>
                {config.confirmText || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ModalContext.Provider>
  );
}

export const useModal = () => useContext(ModalContext);