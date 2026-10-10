import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Bell, Search, Globe, ChevronDown, Check } from 'lucide-react';

const PAGE_TITLES = {
  '/portal/dashboard': { ar: 'لوحة التحكم الرئيسية', en: 'Dashboard Overview', fr: 'Vue d\'ensemble' },
  '/portal/students': { ar: 'إدارة الطلاب', en: 'Student Management', fr: 'Gestion des étudiants' },
  '/portal/placement': { ar: 'اختبارات القبول', en: 'Placement Exams', fr: 'Tests de niveau' },
  '/portal/courses': { ar: 'إدارة الكورسات والمجموعات', en: 'Course & Group Management', fr: 'Gestion des cours et groupes' },
  '/portal/teachers': { ar: 'إدارة المعلمين', en: 'Teacher Management', fr: 'Gestion des enseignants' },
  '/portal/finance': { ar: 'إدارة الماليات', en: 'Finance & Accounts', fr: 'Finances & Comptabilité' },
  '/portal/scheduling': { ar: 'الجدول والحصص', en: 'Schedule & Timetable', fr: 'Planning & Séances' },
  '/portal/virtual-rooms': { ar: 'الغرف الافتراضية', en: 'Virtual Rooms', fr: 'Salles virtuelles' },
};

function getNow(lang) {
  const now = new Date();
  const localeMap = { ar: 'ar-DZ', en: 'en-US', fr: 'fr-FR' };
  return now.toLocaleDateString(localeMap[lang] || 'ar-DZ', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: lang === 'en',
    timeZone: 'Africa/Algiers',
  });
}

export default function Topbar({ onOpenSearch }) {
  const { profile } = useAuth();
  const { language, setLanguage, t, isRtl } = useLanguage();
  const location = useLocation();
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target)) {
        setLangMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Find best matching title
  const pathKey = Object.keys(PAGE_TITLES)
    .sort((a, b) => b.length - a.length)
    .find(key => location.pathname.startsWith(key));
  const titleObj = PAGE_TITLES[pathKey] || { ar: 'البوابة الإدارية', en: 'Admin Portal', fr: 'Portail Admin' };
  const pageTitle = titleObj[language] || titleObj.ar;

  const languages = [
    { code: 'ar', label: 'العربية', flag: '🇩🇿' },
    { code: 'en', label: 'English', flag: '🇬🇧' },
    { code: 'fr', label: 'Français', flag: '🇫🇷' },
  ];

  const currentLang = languages.find(l => l.code === language) || languages[0];

  return (
    <header style={{
      height: 66,
      background: 'var(--white)',
      borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center',
      padding: '0 1.5rem',
      justifyContent: 'space-between',
      direction: isRtl ? 'rtl' : 'ltr',
      gap: '1rem',
      fontFamily: "'Cairo', 'Segoe UI', sans-serif",
      flexShrink: 0,
      zIndex: 50,
    }}>
      {/* Page title */}
      <div>
        <h2 style={{ color: 'var(--navy)', margin: 0, fontWeight: 700, fontSize: '1.25rem', letterSpacing: '-0.01em', fontFamily: 'var(--font-display)' }}>
          {pageTitle}
        </h2>
        <p style={{ color: 'var(--ink-muted)', margin: 0, fontSize: '0.75rem', marginTop: 1, fontFamily: 'var(--font-body)' }}>
          {getNow(language)}
        </p>
      </div>

      {/* Right side: search + language switcher + notifications + profile */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {/* Quick search pill */}
        <div
          onClick={onOpenSearch}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'var(--cream)', border: '1px solid var(--border)',
            borderRadius: 100, padding: '0.4rem 0.9rem', cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--navy)'}
          onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
        >
          <Search size={14} color="var(--ink-light)" />
          <span style={{ color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
            {t('portal.quick_search') || 'بحث سريع...'}
          </span>
          <kbd style={{
            background: 'var(--white)',
            border: '1px solid var(--border)',
            borderRadius: 4,
            padding: '1px 6px',
            fontSize: '0.7rem',
            fontWeight: 700,
            color: 'var(--ink-muted)',
            fontFamily: 'monospace',
            boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
          }}>
            Ctrl K
          </kbd>
        </div>

        {/* Language Switcher Dropdown */}
        <div style={{ position: 'relative' }} ref={langMenuRef}>
          <button
            onClick={() => setLangMenuOpen(!langMenuOpen)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'var(--cream)', border: '1px solid var(--border)',
              borderRadius: 100, padding: '0.4rem 0.85rem', cursor: 'pointer',
              color: 'var(--navy)', fontSize: '0.825rem', fontWeight: 600,
              transition: 'all 0.2s', fontFamily: 'inherit',
            }}
            title="تغيير اللغة / Switch Language"
          >
            <Globe size={15} color="var(--gold)" />
            <span>{currentLang.flag} {currentLang.label}</span>
            <ChevronDown size={14} color="var(--ink-muted)" style={{ transform: langMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
          </button>

          {langMenuOpen && (
            <div style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              right: isRtl ? 0 : 'auto',
              left: isRtl ? 'auto' : 0,
              width: 140,
              background: 'var(--white)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.05)',
              padding: '4px',
              zIndex: 100,
              direction: isRtl ? 'rtl' : 'ltr',
            }}>
              {languages.map(l => (
                <button
                  key={l.code}
                  onClick={() => {
                    setLanguage(l.code);
                    setLangMenuOpen(false);
                  }}
                  style={{
                    width: '100%',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '8px 12px',
                    border: 'none',
                    borderRadius: 8,
                    background: language === l.code ? 'rgba(196,149,42,0.1)' : 'transparent',
                    color: language === l.code ? 'var(--gold-dark)' : 'var(--ink)',
                    fontWeight: language === l.code ? 700 : 500,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    transition: 'background 0.15s',
                    textAlign: isRtl ? 'right' : 'left',
                    fontFamily: 'inherit',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span>{l.flag}</span>
                    <span>{l.label}</span>
                  </span>
                  {language === l.code && <Check size={14} color="var(--gold)" />}
                </button>
              ))}
            </div>
          )}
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

