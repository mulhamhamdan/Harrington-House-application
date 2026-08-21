import React, { useState, useEffect } from 'react';
import Welcome from './pages/Welcome.jsx';
import About from './pages/About.jsx';
import Programs from './pages/Programs.jsx';
import Online from './pages/Online.jsx';
import Volunteer from './pages/Volunteer.jsx';
import NewsEvents from './pages/NewsEvents.jsx';
import Enrolment from './pages/Enrolment.jsx';
import { Menu, X, Facebook, Instagram, Linkedin } from 'lucide-react';
import { LanguageProvider, useLanguage } from './context/LanguageContext.jsx';
import { seoMetadata } from './data/seoMetadata.js';

function AppContent() {
  const [tab, setTabState] = useState(() => {
    const path = window.location.pathname.replace(/^\/|\/$/g, '');
    const validTabs = ['about', 'programs', 'online', 'volunteer', 'news', 'enrol'];
    return validTabs.includes(path) ? path : 'welcome';
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const { language, setLanguage, t, isRtl } = useLanguage();

  const setTab = (newTab) => {
    setTabState(newTab);
    const path = newTab === 'welcome' ? '/' : `/${newTab}`;
    window.history.pushState(null, '', path + window.location.search);
  };

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.replace(/^\/|\/$/g, '');
      const validTabs = ['about', 'programs', 'online', 'volunteer', 'news', 'enrol'];
      setTabState(validTabs.includes(path) ? path : 'welcome');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const meta = seoMetadata[language]?.[tab] || seoMetadata['en'][tab] || seoMetadata['en']['welcome'];
    
    // Update Title
    document.title = meta.title;
    
    // Update Description
    let descriptionMeta = document.querySelector('meta[name="description"]');
    if (!descriptionMeta) {
      descriptionMeta = document.createElement('meta');
      descriptionMeta.setAttribute('name', 'description');
      document.head.appendChild(descriptionMeta);
    }
    descriptionMeta.setAttribute('content', meta.description);

    // Update Open Graph Title
    let ogTitleMeta = document.querySelector('meta[property="og:title"]');
    if (!ogTitleMeta) {
      ogTitleMeta = document.createElement('meta');
      ogTitleMeta.setAttribute('property', 'og:title');
      document.head.appendChild(ogTitleMeta);
    }
    ogTitleMeta.setAttribute('content', meta.title);

    // Update Open Graph Description
    let ogDescMeta = document.querySelector('meta[property="og:description"]');
    if (!ogDescMeta) {
      ogDescMeta = document.createElement('meta');
      ogDescMeta.setAttribute('property', 'og:description');
      document.head.appendChild(ogDescMeta);
    }
    ogDescMeta.setAttribute('content', meta.description);

    // Update Open Graph URL
    let ogUrlMeta = document.querySelector('meta[property="og:url"]');
    if (!ogUrlMeta) {
      ogUrlMeta = document.createElement('meta');
      ogUrlMeta.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrlMeta);
    }
    const cleanPath = tab === 'welcome' ? '/' : `/${tab}`;
    const currentUrl = 'https://theharrington.org' + cleanPath + `?lang=${language}`;
    ogUrlMeta.setAttribute('content', currentUrl);

    // Update Canonical link
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', currentUrl);
  }, [language, tab]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setMenuOpen(false);
  }, [tab]);

  const NAV_ITEMS = [
    { id: 'about', label: t('nav.about') },
    { id: 'programs', label: t('nav.programs') },
    { id: 'online', label: t('nav.online') },
    { id: 'volunteer', label: t('nav.volunteer') },
    { id: 'news', label: t('nav.news') },
    { id: 'enrol', label: t('nav.enrol') },
  ];

  const pages = { 
    welcome: Welcome, 
    about: About, 
    programs: Programs, 
    online: Online, 
    volunteer: Volunteer, 
    news: NewsEvents, 
    enrol: Enrolment 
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
          {/* Brand */}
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
          <ul className="nav-links" style={{ display: 'flex', flexShrink: 1, minWidth: 0, flexDirection: isRtl ? 'row-reverse' : 'row' }}>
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

        {/* Mobile Navigation Drawer */}
        {menuOpen && (
          <ul className="nav-mobile-drawer animate-in">
            {NAV_ITEMS.map(n => (
              <li key={n.id}>
                <a
                  href={`/${n.id}?lang=${language}`}
                  className={`nav-link-btn ${tab === n.id ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); setTab(n.id); setMenuOpen(false); }}
                  style={{ textDecoration: 'none', display: 'block' }}
                >
                  {n.label}
                </a>
              </li>
            ))}
            <li style={{ marginTop: '0.5rem', padding: '0.5rem 1rem' }}>
              <a
                href={`/enrol?lang=${language}`}
                className="btn btn-gold"
                style={{ width: '100%', justifyContent: 'center', padding: '0.65rem', fontSize: '0.75rem', textDecoration: 'none', display: 'flex' }}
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
              <span className="rule-gold" style={{ marginBottom: '1rem', [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
                <a href="https://www.facebook.com/harringtondz" target="_blank" rel="noopener noreferrer" className="footer-social-btn" title="Facebook">
                  <Facebook size={16} />
                </a>
                <a href="https://www.instagram.com/theharrington.house?igsh=Mjh1ODVrOWtybm1s" target="_blank" rel="noopener noreferrer" className="footer-social-btn" title="Instagram">
                  <Instagram size={16} />
                </a>
                <a href="https://www.linkedin.com/company/harrington-house-academy/" target="_blank" rel="noopener noreferrer" className="footer-social-btn" title="LinkedIn">
                  <Linkedin size={16} />
                </a>
              </div>
            </div>

            <div>
              <h4>{t('common.navigation')}</h4>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: 0 }}>
                {NAV_ITEMS.map(n => (
                  <li key={n.id}>
                    <a
                      href={`/${n.id}?lang=${language}`}
                      onClick={(e) => { e.preventDefault(); setTab(n.id); }}
                      style={{ textDecoration: 'none', display: 'block', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '0.9rem', color: 'rgba(255,255,255,0.6)', padding: 0, textAlign: isRtl ? 'right' : 'left' }}
                      className="footer-link"
                    >
                      {n.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4>{t('common.contact_us')} &amp; {language === 'ar' ? 'الشركاء' : language === 'fr' ? 'Partenaires' : 'Partners'}</h4>
              <p style={{ fontSize: '0.9rem', marginBottom: '0.5rem', textAlign: isRtl ? 'right' : 'left' }}>
                <a href="mailto:info@theharrington.org" style={{ color: 'var(--gold)', textDecoration: 'none' }}>info@theharrington.org</a>
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', marginTop: '0.75rem', marginBottom: '1rem', textAlign: isRtl ? 'right' : 'left' }}>
                <div>
                  <span style={{ color: 'var(--gold)', fontWeight: 600 }}>{language === 'ar' ? 'دبي:' : language === 'fr' ? 'Dubaï :' : 'Dubai:'}</span>{' '}
                  <a href="https://wa.me/971528018865" target="_blank" rel="noopener noreferrer" dir="ltr" style={{ color: 'inherit', textDecoration: 'none', display: 'inline-block' }}>+971 52 801 8865</a>
                </div>
                <div>
                  <span style={{ color: 'var(--gold)', fontWeight: 600 }}>{language === 'ar' ? 'سيدي بلعباس:' : language === 'fr' ? 'Sidi Bel Abbès :' : 'Sidi Bel Abbes:'}</span>{' '}
                  <a href="https://wa.me/213542979668" target="_blank" rel="noopener noreferrer" dir="ltr" style={{ color: 'inherit', textDecoration: 'none', display: 'inline-block' }}>+213 542 97 96 68</a>
                </div>
                <div>
                  <span style={{ color: 'var(--gold)', fontWeight: 600 }}>{language === 'ar' ? 'بوردو:' : language === 'fr' ? 'Bordeaux :' : 'Bordeaux:'}</span>{' '}
                  <a href="https://wa.me/33768796208" target="_blank" rel="noopener noreferrer" dir="ltr" style={{ color: 'inherit', textDecoration: 'none', display: 'inline-block' }}>+33 7 68 79 62 08</a>
                </div>
              </div>

              <p style={{ fontSize: '0.9rem', marginBottom: '0.5rem', textAlign: isRtl ? 'right' : 'left' }}>
                {t('common.partnership')}<br />
                <a href="https://www.mindots.institute" target="_blank" rel="noopener noreferrer" className="footer-partner-link">{t('common.mindots')}</a>
              </p>
              <p style={{ fontSize: '0.9rem', marginBottom: '1.25rem', textAlign: isRtl ? 'right' : 'left' }}>
                {t('common.founder')}
              </p>
              <a
                href={`/enrol?lang=${language}`}
                className="btn btn-outline-white"
                style={{ textDecoration: 'none', display: 'flex', fontSize: '0.65rem', padding: '0.6rem 1.25rem', width: '100%', justifyContent: 'center' }}
                onClick={(e) => { e.preventDefault(); setTab('enrol'); }}
              >
                {t('common.enquire_now')}
              </a>
            </div>
          </div>

          <div className="footer-bottom" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
            <span>&copy; {new Date().getFullYear()} {t('common.rights_reserved')}</span>
            <span>{t('common.location')}</span>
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
