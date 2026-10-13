import React from 'react';
import { RefreshCw, AlertCircle, BookOpen } from 'lucide-react';

/**
 * PortalErrorBoundary
 * ──────────────────────────────────────────────────────────────────────
 * Class-based React Error Boundary (class components are required for
 * componentDidCatch — hooks cannot replicate this).
 *
 * What it does:
 *  • Catches any uncaught JS error that bubbles up during rendering or
 *    lifecycle methods of its child tree.
 *  • Prevents the dreaded "white screen" crash that would otherwise
 *    wipe out the entire portal UI.
 *  • Shows a professional, branded recovery UI that matches the
 *    Harrington House admin portal aesthetic.
 *  • Preserves any localStorage drafts so the user can reload and
 *    continue from where they left off.
 * ──────────────────────────────────────────────────────────────────────
 */
export default class PortalErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    // Log in development; in production this could forward to a monitoring
    // service (Sentry, Datadog, etc.).
    if (import.meta.env.DEV) {
      console.error('[PortalErrorBoundary] Caught an error:', error, info.componentStack);
    }
  }

  handleReload() {
    // Full reload restores the React tree; localStorage drafts survive.
    window.location.reload();
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div style={{
        minHeight: '100vh',
        background: 'var(--cream, #f5f1ea)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Cairo','Segoe UI',sans-serif",
        direction: 'rtl',
        padding: '2rem',
      }}>
        {/* Gold accent bar */}
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, height: 5,
          background: 'linear-gradient(90deg, #c4952a 0%, #e8b84b 50%, #c4952a 100%)',
        }} />

        <div style={{
          maxWidth: 480,
          width: '100%',
          background: 'var(--white, #fff)',
          border: '1px solid var(--border, #e5e0d8)',
          borderRadius: 16,
          padding: '2.5rem 2rem',
          boxShadow: '0 8px 40px rgba(0,19,38,0.09)',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1.25rem',
        }}>
          {/* Icon */}
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            background: 'rgba(239,68,68,0.08)',
            border: '2px solid rgba(239,68,68,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <AlertCircle size={32} color="#ef4444" />
          </div>

          {/* Brand mark */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--navy, #001326)' }}>
            <BookOpen size={18} color="#c4952a" />
            <span style={{ fontWeight: 800, fontSize: '0.85rem', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
              Harrington House Portal
            </span>
          </div>

          <div>
            <h1 style={{
              margin: '0 0 0.5rem',
              fontSize: '1.25rem',
              fontWeight: 800,
              color: 'var(--navy, #001326)',
            }}>
              حدث خطأ غير متوقع
            </h1>
            <p style={{
              margin: 0,
              fontSize: '0.9rem',
              color: 'var(--ink-muted, #6b7280)',
              lineHeight: 1.6,
            }}>
              واجهت البوابة مشكلة تقنية مفاجئة. لا تقلق — أي مسودات محفوظة تلقائياً على جهازك ستبقى سليمة عند إعادة التحميل.
            </p>
          </div>

          {/* Error detail (dev only) */}
          {import.meta.env.DEV && this.state.error && (
            <div style={{
              width: '100%',
              background: 'rgba(239,68,68,0.05)',
              border: '1px solid rgba(239,68,68,0.2)',
              borderRadius: 8,
              padding: '0.65rem 0.85rem',
              textAlign: 'left',
              direction: 'ltr',
            }}>
              <code style={{
                fontSize: '0.72rem',
                color: '#b91c1c',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-all',
                display: 'block',
              }}>
                {this.state.error?.message || String(this.state.error)}
              </code>
            </div>
          )}

          {/* Gold divider */}
          <div style={{ height: 1, background: 'var(--border, #e5e0d8)', width: '100%' }} />

          {/* Reload button */}
          <button
            onClick={this.handleReload}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              width: '100%',
              padding: '0.8rem 1.5rem',
              background: 'var(--navy, #001326)',
              border: 'none',
              borderRadius: 10,
              color: '#fff',
              fontSize: '0.9rem',
              fontWeight: 700,
              fontFamily: 'inherit',
              cursor: 'pointer',
              transition: 'background 0.2s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#c4952a'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'var(--navy, #001326)'; }}
          >
            <RefreshCw size={16} />
            إعادة تحميل البوابة
          </button>

          <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--ink-light, #9ca3af)' }}>
            إذا استمرت المشكلة، تواصل مع مسؤول النظام.
          </p>
        </div>
      </div>
    );
  }
}
