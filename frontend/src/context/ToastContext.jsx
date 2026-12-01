import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);

  const push = useCallback((message, kind = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setItems(list => [...list, { id, message, kind }]);
    setTimeout(() => setItems(list => list.filter(t => t.id !== id)), 3800);
  }, []);

  const toast = {
    info: m => push(m, 'info'),
    ok: m => push(m, 'ok'),
    err: m => push(m, 'err')
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toasts">
        {items.map(t => {
          const Icon = t.kind === 'ok' ? CheckCircle2 : t.kind === 'err' ? AlertCircle : Info;
          return (
            <div key={t.id} className={`toast ${t.kind}`}>
              <Icon className="ic" />
              <div>{t.message}</div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);