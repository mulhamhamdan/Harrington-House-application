import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useLanguage } from './LanguageContext';

const ToastContext = createContext();

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const { isRtl } = useLanguage();

  const showToast = useCallback((message, type = 'success', duration = 3500) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);

    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Floating Toast Container */}
      <div
        style={{
          position: 'fixed',
          top: 24,
          right: isRtl ? 'auto' : 24,
          left: isRtl ? 24 : 'auto',
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          pointerEvents: 'none',
          maxWidth: 380,
          width: 'calc(100vw - 48px)',
        }}
      >
        {toasts.map(toast => {
          let bg = 'var(--navy)';
          let border = 'rgba(196,149,42,0.3)';
          let color = '#fff';
          let Icon = CheckCircle2;

          if (toast.type === 'success') {
            bg = '#0f382c';
            border = '#22c55e';
            color = '#4ade80';
            Icon = CheckCircle2;
          } else if (toast.type === 'error') {
            bg = '#3b1212';
            border = '#ef4444';
            color = '#f87171';
            Icon = AlertCircle;
          } else if (toast.type === 'warning') {
            bg = '#3a270a';
            border = '#f59e0b';
            color = '#fbbf24';
            Icon = AlertTriangle;
          } else if (toast.type === 'info') {
            bg = '#0c243c';
            border = '#3b82f6';
            color = '#60a5fa';
            Icon = Info;
          }

          return (
            <div
              key={toast.id}
              style={{
                pointerEvents: 'auto',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '0.85rem 1.15rem',
                background: bg,
                border: `1px solid ${border}`,
                borderRadius: 12,
                color: '#fff',
                boxShadow: '0 10px 25px -5px rgba(0,0,0,0.3)',
                fontFamily: "'Cairo', 'Segoe UI', sans-serif",
                fontSize: '0.88rem',
                fontWeight: 600,
                direction: isRtl ? 'rtl' : 'ltr',
                animation: 'toastIn 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <Icon size={18} style={{ color, flexShrink: 0 }} />
              <span style={{ flex: 1, lineHeight: 1.4 }}>{toast.message}</span>
              <button
                onClick={() => removeToast(toast.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'rgba(255,255,255,0.6)',
                  cursor: 'pointer',
                  padding: 2,
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
      <style>{`
        @keyframes toastIn {
          from { opacity: 0; transform: translateY(-12px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
