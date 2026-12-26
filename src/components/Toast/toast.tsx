import {
  createContext,
  FC,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';

import './toast.scss';

export type ToastType = 'success' | 'error';

interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
  duration: number;
}

interface ToastContextValue {
  success: (message: string, duration?: number) => void;
  error: (message: string, duration?: number) => void;
}

const DEFAULT_DURATION = 3000;
const EXIT_DURATION = 250;

const ToastContext = createContext<ToastContextValue | null>(null);

const ToastIcon: FC<{ type: ToastType }> = ({ type }) => (
  <svg
    viewBox='0 0 24 24'
    width='18'
    height='18'
    fill='none'
    stroke='currentColor'
    strokeWidth='2.5'
    strokeLinecap='round'
    strokeLinejoin='round'
    aria-hidden='true'
  >
    {type === 'success' ? <path d='M20 6 9 17l-5-5' /> : <path d='M18 6 6 18M6 6l12 12' />}
  </svg>
);

const ToastItemView: FC<{ toast: ToastItem; onRemove: (id: number) => void }> = ({
  toast,
  onRemove,
}) => {
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    const closeTimer = window.setTimeout(() => setClosing(true), toast.duration);
    return () => window.clearTimeout(closeTimer);
  }, [toast.duration]);

  useEffect(() => {
    if (!closing) return;
    const removeTimer = window.setTimeout(() => onRemove(toast.id), EXIT_DURATION);
    return () => window.clearTimeout(removeTimer);
  }, [closing, onRemove, toast.id]);

  return (
    <div
      className={`app-toast app-toast--${toast.type}${closing ? ' app-toast--closing' : ''}`}
      role={toast.type === 'error' ? 'alert' : 'status'}
    >
      <span className='app-toast__icon'>
        <ToastIcon type={toast.type} />
      </span>
      <span className='app-toast__text'>{toast.message}</span>
    </div>
  );
};

export const ToastProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(0);

  const removeToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback((type: ToastType, message: string, duration?: number) => {
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    setToasts((current) => [
      ...current,
      { id, type, message, duration: duration ?? DEFAULT_DURATION },
    ]);
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      success: (message, duration) => pushToast('success', message, duration),
      error: (message, duration) => pushToast('error', message, duration),
    }),
    [pushToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {typeof document !== 'undefined'
        ? createPortal(
            <div className='app-toast-container'>
              {toasts.map((toast) => (
                <ToastItemView key={toast.id} toast={toast} onRemove={removeToast} />
              ))}
            </div>,
            document.body
          )
        : null}
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextValue => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
