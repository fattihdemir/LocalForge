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
        <div
          key={toast.id}
          className={`toast ${toast.type}`}
          onClick={() => {
            if (toast.onAction && !toast.actionLabel) {
              toast.onAction();
              removeToast(toast.id);
            }
          }}
          style={toast.onAction && !toast.actionLabel ? { cursor: 'pointer' } : undefined}
        >
          {ICONS[toast.type] || ICONS.info}
          <span style={{ flex: 1 }}>{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              className="btn btn-primary btn-sm"
              onClick={(e) => {
                e.stopPropagation();
                toast.onAction();
                removeToast(toast.id);
              }}
            >
              {toast.actionLabel}
            </button>
          )}
          <button
            className="btn btn-ghost btn-icon-sm"
            onClick={(e) => {
              e.stopPropagation();
              removeToast(toast.id);
            }}
            style={{ padding: 4 }}
          >
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  );
}
