import { useAppStore } from '../../store';
import { CheckCircle, XCircle, Info, X } from 'lucide-react';

const ICONS = {
  success: <CheckCircle size={16} style={{ color: 'var(--success)' }} />,
  error:   <XCircle    size={16} style={{ color: 'var(--danger)'  }} />,
  info:    <Info       size={16} style={{ color: 'var(--accent-3)' }} />,
};

export default function Toast() {
  const { toasts, removeToast } = useAppStore();
  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type}`}>
          {ICONS[toast.type] || ICONS.info}
          <span style={{ flex: 1 }}>{toast.message}</span>
          <button
            className="btn btn-ghost btn-icon-sm"
            onClick={() => removeToast(toast.id)}
            style={{ padding: 4 }}
          >
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  );
}
