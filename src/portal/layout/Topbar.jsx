import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Bell, Search } from 'lucide-react';

const PAGE_TITLES = {
  '/portal/dashboard': { ar: 'لوحة التحكم الرئيسية', en: 'Dashboard' },
  '/portal/students': { ar: 'إدارة الطلاب', en: 'Student Management' },
  '/portal/placement': { ar: 'اختبارات القبول', en: 'Placement Exams' },
  '/portal/teachers': { ar: 'إدارة المعلمين', en: 'Teacher Management' },
  '/portal/finance': { ar: 'إدارة الماليات', en: 'Finance' },
  '/portal/scheduling': { ar: 'الجدول والحصص', en: 'Scheduling' },
  '/portal/virtual-rooms': { ar: 'الغرف الافتراضية', en: 'Virtual Rooms' },
};

function getNow() {
  const now = new Date();
  return now.toLocaleDateString('ar-DZ', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
    timeZone: 'Africa/Algiers',
  });
}

export default function Topbar() {
  const { profile, role } = useAuth();
  const location = useLocation();

  // Find best matching title
  const pathKey = Object.keys(PAGE_TITLES)
    .sort((a, b) => b.length - a.length)
    .find(key => location.pathname.startsWith(key));
  const title = PAGE_TITLES[pathKey] || { ar: 'البوابة الإدارية', en: 'Admin Portal' };

  return (
    <header style={{
      height: 66,
      background: 'var(--white)',
      borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center',
      padding: '0 1.5rem',
      justifyContent: 'space-between',
      direction: 'rtl',
      gap: '1rem',
      fontFamily: "'Cairo', 'Segoe UI', sans-serif",
      flexShrink: 0,
      zIndex: 50,
    }}>
      {/* Page title */}
      <div>
        <h2 style={{ color: 'var(--navy)', margin: 0, fontWeight: 700, fontSize: '1.25rem', letterSpacing: '-0.01em', fontFamily: 'var(--font-display)' }}>
          {title.ar}
        </h2>
        <p style={{ color: 'var(--ink-muted)', margin: 0, fontSize: '0.75rem', marginTop: 1, fontFamily: 'var(--font-body)' }}>
          {getNow()}
        </p>
      </div>

      {/* Right side: search + notifications + profile */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {/* Quick search pill */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: 'var(--cream)', border: '1px solid var(--border)',
          borderRadius: 100, padding: '0.4rem 1rem', cursor: 'text',
        }}>
          <Search size={14} color="var(--ink-light)" />
          <span style={{ color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
            بحث سريع...
          </span>
        </div>

        {/* Notifications bell */}
        <button style={{
          width: 38, height: 38, borderRadius: '50%',
          background: 'var(--cream)', border: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', color: 'var(--ink-muted)', position: 'relative',
          transition: 'all 0.2s',
        }} onMouseEnter={e => e.currentTarget.style.color = 'var(--gold)'} onMouseLeave={e => e.currentTarget.style.color = 'var(--ink-muted)'}>
          <Bell size={16} />
          {/* Notification dot */}
          <span style={{
            position: 'absolute', top: 8, right: 8,
            width: 8, height: 8, borderRadius: '50%',
            background: 'var(--gold)', border: '1.5px solid var(--cream)',
          }} />
        </button>

        {/* User avatar */}
        {profile && (
          <div style={{
            width: 38, height: 38, borderRadius: '50%',
            background: 'var(--navy)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--white)', fontWeight: 700, fontSize: '0.9rem', flexShrink: 0,
            border: '2px solid var(--gold)',
            cursor: 'pointer',
          }}
          title={profile.full_name}
          >
            {profile.full_name?.[0]?.toUpperCase() || '?'}
          </div>
        )}
      </div>
    </header>
  );
}
