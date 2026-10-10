import React from 'react';
import { SearchX, Plus } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export default function EmptyState({
  title,
  description,
  icon: Icon = SearchX,
  actionLabel,
  onAction,
}) {
  const { isRtl } = useLanguage();

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '3.5rem 2rem',
        textAlign: 'center',
        background: 'var(--white)',
        border: '1px dashed var(--border)',
        borderRadius: 16,
        margin: '1.5rem 0',
        direction: isRtl ? 'rtl' : 'ltr',
      }}
    >
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: '50%',
          background: 'rgba(196,149,42,0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--gold)',
          marginBottom: '1.25rem',
        }}
      >
        <Icon size={32} />
      </div>

      <h3
        style={{
          margin: '0 0 0.5rem',
          fontSize: '1.1rem',
          fontWeight: 700,
          color: 'var(--navy)',
          fontFamily: 'var(--font-display)',
        }}
      >
        {title}
      </h3>

      {description && (
        <p
          style={{
            margin: '0 0 1.5rem',
            color: 'var(--ink-muted)',
            fontSize: '0.875rem',
            maxWidth: 420,
            lineHeight: 1.6,
          }}
        >
          {description}
        </p>
      )}

      {actionLabel && onAction && (
        <button
          onClick={onAction}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '0.65rem 1.4rem',
            background: 'var(--navy)',
            color: '#fff',
            border: 'none',
            borderRadius: 10,
            fontWeight: 700,
            fontSize: '0.88rem',
            cursor: 'pointer',
            fontFamily: 'inherit',
            boxShadow: 'var(--shadow-sm)',
            transition: 'transform 0.15s, background 0.15s',
          }}
        >
          <Plus size={16} />
          {actionLabel}
        </button>
      )}
    </div>
  );
}
