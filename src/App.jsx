import React, { useState, useEffect } from 'react';
import Welcome from './pages/Welcome.jsx';
import About from './pages/About.jsx';
import Programs from './pages/Programs.jsx';
import Online from './pages/Online.jsx';
import Volunteer from './pages/Volunteer.jsx';
import NewsEvents from './pages/NewsEvents.jsx';
import Enrolment from './pages/Enrolment.jsx';
import PlacementExam from './pages/PlacementExam.jsx';
import { Menu, X, Facebook, Instagram, Linkedin, ChevronDown, Sparkles, Award } from 'lucide-react';
import { LanguageProvider, useLanguage } from './context/LanguageContext.jsx';
import { seoMetadata } from './data/seoMetadata.js';
import { updateSeoHead } from './lib/seoEngine.js';

function AppContent() {
  const [tab, setTabState] = useState(() => {
    const path = window.location.pathname.replace(/^\/|\/$/g, '');
    const validTabs = ['about', 'programs', 'online', 'volunteer', 'news', 'enrol', 'placement'];
    return validTabs.includes(path) ? path : 'welcome';
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileEnrolOpen, setMobileEnrolOpen] = useState(true);
  const { language, setLanguage, t, isRtl } = useLanguage();

  const setTab = (newTab) => {
    setTabState(newTab);
    const path = newTab === 'welcome' ? '/' : `/${newTab}`;
    window.history.pushState(null, '', path + window.location.search);
  };

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.replace(/^\/|\/$/g, '');
      const validTabs = ['about', 'programs', 'online', 'volunteer', 'news', 'enrol', 'placement'];
      setTabState(validTabs.includes(path) ? path : 'welcome');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const meta = seoMetadata[language]?.[tab] || seoMetadata['en'][tab] || seoMetadata['en']['welcome'];
    updateSeoHead({ language, tab, metadata: meta });
  }, [language, tab]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setMenuOpen(false);
    setDropdownOpen(false);
  }, [tab]);

  // Cleaned Main Navigation Array (5 Focused Base Items + Enrolment Dropdown)
  const NAV_ITEMS = [
    { id: 'about', label: t('nav.about') },
    { id: 'programs', label: t('nav.programs') },
    { id: 'online', label: t('nav.online') },
    { id: 'volunteer', label: t('nav.volunteer') },
    { id: 'news', label: t('nav.news') },
  ];

  const pages = { 
    welcome: Welcome, 
    about: About, 
    programs: Programs, 
    online: Online, 
    volunteer: Volunteer, 
    news: NewsEvents, 
    enrol: Enrolment,
    placement: PlacementExam
  };
  
  const Page = pages[tab] || Welcome;

  return (
    <>
      {/* Top utility bar */}
      <div className="topbar-container" style={{ background: '#001530', borderBottom: '1px solid rgba(196,149,42,0.3)', padding: '0.4rem 2rem' }}>
        <div className="topbar-inner" style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
          <span className="topbar-left-text" style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6rem', letterSpacing: '0.05em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)' }}>
            {t('common.location')} &bull; {t('common.partnership')} <a href="https://www.mindots.institute" target="_blank" rel="noopener noreferrer" className="topbar-partner-link">{t('common.mindots')}</a>
          </span>
          <div className="topbar-right-content" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
            {/* Language Switcher */}
            <div className="topbar-lang-switcher" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
              <button
                onClick={() => setLanguage('ar')}
                className={`topbar-lang-btn ${language === 'ar' ? 'active' : ''}`}
                style={{
                  background: 'none',
                  border: 'none',
                  color: language === 'ar' ? 'var(--gold)' : 'rgba(255,255,255,0.5)',
                  fontFamily: 'var(--font-ui)',
                  fontSize: '0.65rem',
                  fontWeight: language === 'ar' ? 700 : 500,
                  letterSpacing: '0.05em',
                  cursor: 'pointer',
                  padding: '0 0.25rem',
                  textTransform: 'uppercase',
                  transition: 'color 0.2s ease'
                }}
              >
                العربية
              </button>
              <span style={{ color: 'rgba(255,255,255,0.15)', fontSize: '0.65rem' }}>|</span>
              <button
                onClick={() => setLanguage('en')}
                className={`topbar-lang-btn ${language === 'en' ? 'active' : ''}`}
                style={{
                  background: 'none',
                  border: 'none',
                  color: language === 'en' ? 'var(--gold)' : 'rgba(255,255,255,0.5)',
                  fontFamily: 'var(--font-ui)',
                  fontSize: '0.65rem',
                  fontWeight: language === 'en' ? 700 : 500,
                  letterSpacing: '0.05em',
                  cursor: 'pointer',
                  padding: '0 0.25rem',
                  textTransform: 'uppercase',
                  transition: 'color 0.2s ease'
                }}
              >
                English
              </button>
              <span style={{ color: 'rgba(255,255,255,0.15)', fontSize: '0.65rem' }}>|</span>
              <button
                onClick={() => setLanguage('fr')}
                className={`topbar-lang-btn ${language === 'fr' ? 'active' : ''}`}
                style={{
                  background: 'none',
                  border: 'none',
                  color: language === 'fr' ? 'var(--gold)' : 'rgba(255,255,255,0.5)',
                  fontFamily: 'var(--font-ui)',
                  fontSize: '0.65rem',
                  fontWeight: language === 'fr' ? 700 : 500,
                  letterSpacing: '0.05em',
                  cursor: 'pointer',
                  padding: '0 0.25rem',
                  textTransform: 'uppercase',
                  transition: 'color 0.2s ease'
                }}
              >
                Français
              </button>
            </div>
            <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: '0.7rem' }}>|</span>
            
            <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6rem', letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--gold)' }}>
              {t('common.admissions_open')}
            </span>
            <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: '0.7rem' }}>|</span>
            <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
              <a href="https://www.facebook.com/harringtondz" target="_blank" rel="noopener noreferrer" className="topbar-social-link" title="Facebook" style={{ display: 'flex', alignItems: 'center' }}>
                <Facebook size={14} />
              </a>
              <a href="https://www.instagram.com/theharrington.house?igsh=Mjh1ODVrOWtybm1s" target="_blank" rel="noopener noreferrer" className="topbar-social-link" title="Instagram" style={{ display: 'flex', alignItems: 'center' }}>
                <Instagram size={14} />
              </a>
              <a href="https://www.linkedin.com/company/harrington-house-academy/" target="_blank" rel="noopener noreferrer" className="topbar-social-link" title="LinkedIn" style={{ display: 'flex', alignItems: 'center' }}>
                <Linkedin size={14} />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Main navigation */}
      <nav className="nav-bar">
        <div className="nav-inner" style={{ flexDirection: isRtl ? 'row-reverse' : 'row' }}>
          {/* Brand Logo */}
          <a
            href="/"
            className="nav-brand"
            onClick={(e) => { e.preventDefault(); setTab('welcome'); }}
            aria-label="Go to Home"
            style={{ display: 'flex', alignItems: 'center', flexDirection: isRtl ? 'row-reverse' : 'row', textDecoration: 'none' }}
          >
            <img src="/logo.png" alt="Harrington House Logo" className="logo-img" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 45%', mixBlendMode: 'screen', display: 'block' }} />
          </a>

          {/* Desktop Nav */}
          <ul className="nav-links" style={{ display: 'flex', flexShrink: 1, minWidth: 0, flexDirection: isRtl ? 'row-reverse' : 'row', alignItems: 'center' }}>
            {NAV_ITEMS.map(n => (
              <li key={n.id}>
                <a
                  href={`/${n.id}?lang=${language}`}
                  className={`nav-link-btn ${tab === n.id ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); setTab(n.id); }}
                  style={{ textDecoration: 'none' }}
                >
                  {n.label}
                </a>
              </li>
            ))}

            {/* Dropdown Menu for Admissions & Placement Exam */}
            <li 
              style={{ position: 'relative' }}
              onMouseEnter={() => setDropdownOpen(true)}
              onMouseLeave={() => setDropdownOpen(false)}
            >
              <button
                type="button"
                className={`nav-link-btn ${tab === 'enrol' || tab === 'placement' ? 'active' : ''}`}
                onClick={() => setDropdownOpen(!dropdownOpen)}
                style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: '4px',
                  flexDirection: isRtl ? 'row-reverse' : 'row'
                }}
              >
                <span>{t('nav.enrol')}</span>
                <ChevronDown size={12} style={{ transition: 'transform 0.2s', transform: dropdownOpen ? 'rotate(180deg)' : 'none', flexShrink: 0 }} />
              </button>

              {/* Dropdown Box */}
              {dropdownOpen && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  [isRtl ? 'right' : 'left']: 0,
                  background: 'var(--navy)',
                  border: '1px solid rgba(197, 160, 89, 0.4)',
                  borderTop: '3px solid var(--gold)',
                  boxShadow: 'var(--shadow-lg)',
                  borderRadius: '4px',
                  minWidth: '240px',
                  padding: '0.5rem 0',
                  zIndex: 999,
                  direction: isRtl ? 'rtl' : 'ltr'
                }}>
                  <a
                    href={`/enrol?lang=${language}`}
                    onClick={(e) => { e.preventDefault(); setTab('enrol'); setDropdownOpen(false); }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '0.75rem 1.25rem',
                      color: tab === 'enrol' ? 'var(--gold)' : 'white',
                      textDecoration: 'none',
                      fontSize: '0.85rem',
                      fontFamily: 'var(--font-ui)',
                      fontWeight: tab === 'enrol' ? 600 : 400,
                      background: tab === 'enrol' ? 'rgba(255,255,255,0.06)' : 'transparent',
                      transition: 'background 0.2s'
                    }}
                  >
                    <Award size={15} style={{ color: 'var(--gold)' }} />
                    {language === 'ar' ? 'إجراءات القبول والتسجيل' : language === 'fr' ? 'Procédures d\'admission' : 'Admissions Overview'}
                  </a>

                  <a
                    href={`/placement?lang=${language}`}
                    onClick={(e) => { e.preventDefault(); setTab('placement'); setDropdownOpen(false); }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '0.75rem 1.25rem',
                      color: tab === 'placement' ? 'var(--gold)' : 'white',
                      textDecoration: 'none',
                      fontSize: '0.85rem',
                      fontFamily: 'var(--font-ui)',
                      fontWeight: tab === 'placement' ? 600 : 400,
                      background: tab === 'placement' ? 'rgba(255,255,255,0.06)' : 'transparent',
                      transition: 'background 0.2s',
                      borderTop: '1px solid rgba(255,255,255,0.08)'
                    }}
                  >
                    <Sparkles size={15} style={{ color: 'var(--gold)' }} />
                    {language === 'ar' ? 'اختبار تحديد المستوى (CEFR)' : language === 'fr' ? 'Test de Niveau (CEFR)' : 'Placement Exam (CEFR)'}
                  </a>
                </div>
              )}
            </li>

            <li>
              <a
                href={`/enrol?lang=${language}`}
                className="btn btn-gold"
                style={{ 
                  [isRtl ? 'marginRight' : 'marginLeft']: '1rem', 
                  padding: '0.5rem 1.25rem', 
                  fontSize: '0.65rem',
                  textDecoration: 'none',
                  display: 'inline-flex'
                }}
                onClick={(e) => { e.preventDefault(); setTab('enrol'); }}
              >
                {t('nav.apply_now')}
              </a>
            </li>
          </ul>

          {/* Mobile Hamburger Toggle Button */}
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation menu">
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Navigation Drawer - 100% Consistent Typography & Layout */}
        {menuOpen && (
          <ul className="nav-mobile-drawer animate-in" style={{ direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left' }}>
            {NAV_ITEMS.map(n => (
              <li key={n.id}>
                <a
                  href={`/${n.id}?lang=${language}`}
                  className={`nav-link-btn ${tab === n.id ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); setTab(n.id); setMenuOpen(false); }}
                  style={{ textDecoration: 'none', display: 'block', textAlign: isRtl ? 'right' : 'left' }}
                >
                  {n.label}
                </a>
              </li>
            ))}

            {/* Mobile Submenu Toggle - Identical styling to all main menu links */}
            <li>
              <button
                type="button"
                className={`nav-link-btn ${tab === 'enrol' || tab === 'placement' ? 'active' : ''}`}
                onClick={() => setMobileEnrolOpen(!mobileEnrolOpen)}
                style={{
                  width: '100%',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: 'none',
                  border: 'none',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                  padding: '0.75rem 1rem',
                  color: (tab === 'enrol' || tab === 'placement') ? 'var(--gold)' : 'rgba(255, 255, 255, 0.9)',
                  fontSize: '0.85rem',
                  fontFamily: 'var(--font-ui)',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  flexDirection: isRtl ? 'row-reverse' : 'row'
                }}
              >
                <span>{t('nav.enrol')}</span>
                <ChevronDown size={14} style={{ transition: 'transform 0.2s', transform: mobileEnrolOpen ? 'rotate(180deg)' : 'none', color: 'var(--gold)' }} />
              </button>

              {mobileEnrolOpen && (
                <div style={{ background: 'rgba(0, 0, 0, 0.2)', padding: '0.25rem 0' }}>
                  <a
                    href={`/enrol?lang=${language}`}
                    className={`nav-link-btn ${tab === 'enrol' ? 'active' : ''}`}
                    onClick={(e) => { e.preventDefault(); setTab('enrol'); setMenuOpen(false); }}
                    style={{
                      textDecoration: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: isRtl ? '0.7rem 2.25rem 0.7rem 1rem' : '0.7rem 1rem 0.7rem 2.25rem',
                      fontSize: '0.8rem',
                      color: tab === 'enrol' ? 'var(--gold)' : 'rgba(255,255,255,0.75)',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.03)',
                      flexDirection: isRtl ? 'row-reverse' : 'row'
                    }}
                  >
                    <Award size={14} style={{ color: 'var(--gold)', flexShrink: 0 }} />
                    <span>{language === 'ar' ? 'إجراءات القبول والتسجيل' : 'Admissions Overview'}</span>
                  </a>

                  <a
                    href={`/placement?lang=${language}`}
                    className={`nav-link-btn ${tab === 'placement' ? 'active' : ''}`}
                    onClick={(e) => { e.preventDefault(); setTab('placement'); setMenuOpen(false); }}
                    style={{
                      textDecoration: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: isRtl ? '0.7rem 2.25rem 0.7rem 1rem' : '0.7rem 1rem 0.7rem 2.25rem',
                      fontSize: '0.8rem',
                      color: tab === 'placement' ? 'var(--gold)' : 'rgba(255,255,255,0.75)',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.03)',
                      flexDirection: isRtl ? 'row-reverse' : 'row'
                    }}
                  >
                    <Sparkles size={14} style={{ color: 'var(--gold)', flexShrink: 0 }} />
                    <span>{language === 'ar' ? 'اختبار تحديد المستوى (CEFR)' : 'Placement Exam (CEFR)'}</span>
                  </a>
                </div>
              )}
            </li>

            <li style={{ marginTop: '0.75rem', padding: '0.5rem 1rem' }}>
              <a
                href={`/enrol?lang=${language}`}
                className="btn btn-gold"
                style={{ width: '100%', justifyContent: 'center', padding: '0.75rem', fontSize: '0.8rem', textDecoration: 'none', display: 'flex' }}
                onClick={(e) => { e.preventDefault(); setTab('enrol'); setMenuOpen(false); }}
              >
                {t('nav.apply_now')}
              </a>
            </li>
          </ul>
        )}
      </nav>

      {/* Page content */}
      <main className="animate-in" key={tab}>
        <Page setTab={setTab} />
      </main>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="grid-3" style={{ gap: '3rem', direction: isRtl ? 'rtl' : 'ltr' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.25rem', overflow: 'hidden', width: '240px', height: '68px', justifyContent: isRtl ? 'flex-end' : 'flex-start' }}>
                <img src="/logo.png" alt="Harrington House" className="logo-img" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 45%', mixBlendMode: 'screen', display: 'block' }} />
              </div>
              <p style={{ fontSize: '0.9rem', lineHeight: 1.7, marginBottom: '1.25rem', textAlign: 'justify' }}>
                {t('common.footer_desc')}
              </p>
            </div>

            <div>
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', color: 'white', marginBottom: '1.25rem', textAlign: isRtl ? 'right' : 'left' }}>
                {t('common.quick_links')}
              </h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.6rem', textAlign: isRtl ? 'right' : 'left' }}>
                {NAV_ITEMS.map(n => (
                  <li key={n.id}>
                    <a href={`/${n.id}`} onClick={(e) => { e.preventDefault(); setTab(n.id); }} style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none', fontSize: '0.9rem', transition: 'color 0.2s' }}>
                      {n.label}
                    </a>
                  </li>
                ))}
                <li>
                  <a href="/enrol" onClick={(e) => { e.preventDefault(); setTab('enrol'); }} style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none', fontSize: '0.9rem' }}>
                    {t('nav.enrol')}
                  </a>
                </li>
                <li>
                  <a href="/placement" onClick={(e) => { e.preventDefault(); setTab('placement'); }} style={{ color: 'var(--gold)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 600 }}>
                    ✨ {language === 'ar' ? 'اختبار تحديد المستوى' : 'Placement Exam'}
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', color: 'white', marginBottom: '1.25rem', textAlign: isRtl ? 'right' : 'left' }}>
                {t('common.contact_info')}
              </h4>
              <div style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.7)', lineHeight: 1.8, textAlign: isRtl ? 'right' : 'left' }}>
                <p style={{ margin: '0 0 0.5rem' }}>📍 Sidi Bel Abbes, Algeria</p>
                <p style={{ margin: '0 0 0.5rem' }}>📞 +213 (0) 48 77 12 34</p>
                <p style={{ margin: '0 0 0.5rem' }}>✉️ contact@harrington.edu.dz</p>
                <p style={{ margin: 0, color: 'var(--gold)', fontWeight: 600 }}>🤝 In Partnership with Mindots Academy Dubai</p>
              </div>
            </div>
          </div>

          <div style={{ marginTop: '3rem', paddingTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.1)', textAlign: 'center', fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)', direction: isRtl ? 'rtl' : 'ltr' }}>
            &copy; {new Date().getFullYear()} Harrington House Educational Centre. {t('common.all_rights_reserved')}
          </div>
        </div>
      </footer>
    </>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}
