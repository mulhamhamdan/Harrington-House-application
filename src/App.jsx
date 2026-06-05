import React, { useState, useEffect } from 'react';
import Welcome from './pages/Welcome.jsx';
import About from './pages/About.jsx';
import Programs from './pages/Programs.jsx';
import Online from './pages/Online.jsx';
import Volunteer from './pages/Volunteer.jsx';
import NewsEnrol from './pages/NewsEnrol.jsx';
import { Menu, X } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'about',     label: 'About' },
  { id: 'programs',  label: 'Programmes' },
  { id: 'online',    label: 'Online Campus' },
  { id: 'volunteer', label: 'Volunteer' },
  { id: 'enrol',     label: 'News & Enrolment' },
];

export default function App() {
  const [tab, setTab] = useState('welcome');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setMenuOpen(false);
  }, [tab]);

  const pages = { welcome: Welcome, about: About, programs: Programs, online: Online, volunteer: Volunteer, enrol: NewsEnrol };
  const Page = pages[tab] || Welcome;

  return (
    <>
      {/* Top utility bar */}
      <div style={{ background: '#001530', borderBottom: '1px solid rgba(196,149,42,0.3)', padding: '0.4rem 2rem' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6rem', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)' }}>
            Sidi Bel Abbes, Algeria &bull; In Partnership with <a href="https://www.mindots.institute" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold)', textDecoration: 'none', fontWeight: 600 }}>Mindots Academy Dubai</a>
          </span>
          <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--gold)' }}>
            Admissions Open 2026
          </span>
        </div>
      </div>

      {/* Main navigation */}
      <nav className="nav-bar">
        <div className="nav-inner">
          {/* Brand */}
          <button
            className="nav-brand"
            onClick={() => setTab('welcome')}
            aria-label="Go to Home"
            style={{ flexShrink: 0, minWidth: 0, display: 'flex', alignItems: 'center', width: '320px', height: '90px', overflow: 'hidden', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
          >
            <img src="/logo.png" alt="Harrington House Logo" className="logo-img" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 45%', mixBlendMode: 'screen' }} />
          </button>

          {/* Desktop Nav */}
          <ul className="nav-links" style={{ display: 'flex', flexShrink: 1, minWidth: 0 }}>
            {NAV_ITEMS.map(n => (
              <li key={n.id}>
                <button
                  className={`nav-link-btn ${tab === n.id ? 'active' : ''}`}
                  onClick={() => setTab(n.id)}
                >
                  {n.label}
                </button>
              </li>
            ))}
            <li>
              <button
                className="btn btn-gold"
                style={{ marginLeft: '1rem', padding: '0.5rem 1.25rem', fontSize: '0.65rem' }}
                onClick={() => setTab('enrol')}
              >
                Apply Now
              </button>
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
                <button
                  className={`nav-link-btn ${tab === n.id ? 'active' : ''}`}
                  onClick={() => { setTab(n.id); setMenuOpen(false); }}
                >
                  {n.label}
                </button>
              </li>
            ))}
            <li style={{ marginTop: '0.5rem', padding: '0.5rem 1rem' }}>
              <button
                className="btn btn-gold"
                style={{ width: '100%', justifyContent: 'center', padding: '0.65rem', fontSize: '0.75rem' }}
                onClick={() => { setTab('enrol'); setMenuOpen(false); }}
              >
                Apply Now
              </button>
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
          <div className="grid-3" style={{ gap: '3rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.25rem', overflow: 'hidden', width: '240px', height: '68px' }}>
                <img src="/logo.png" alt="Harrington House" className="logo-img" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 45%', mixBlendMode: 'screen' }} />
              </div>
              <p style={{ fontSize: '0.9rem', lineHeight: 1.7, marginBottom: '1.25rem' }}>
                A centre of educational excellence in Sidi Bel Abbes, dedicated to transforming lives through language and technology.
              </p>
              <span className="rule-gold" />
            </div>

            <div>
              <h4>Navigation</h4>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {NAV_ITEMS.map(n => (
                  <li key={n.id}>
                    <button
                      onClick={() => setTab(n.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '0.9rem', color: 'rgba(255,255,255,0.6)', padding: 0, textAlign: 'left' }}
                      className="footer-link"
                    >
                      {n.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4>Contact &amp; Partners</h4>
              <p style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                <a href="mailto:info@theharrington.org" style={{ color: 'var(--gold)', textDecoration: 'none' }}>info@theharrington.org</a>
              </p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', marginTop: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <span style={{ color: 'var(--gold)', fontWeight: 600 }}>Dubai:</span>{' '}
                  <a href="https://wa.me/971528018865" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>+971 52 801 8865</a>
                </div>
                <div>
                  <span style={{ color: 'var(--gold)', fontWeight: 600 }}>Sidi Bel Abbes:</span>{' '}
                  <a href="https://wa.me/213542979668" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>+213 542 97 96 68</a>
                </div>
                <div>
                  <span style={{ color: 'var(--gold)', fontWeight: 600 }}>Bordeaux:</span>{' '}
                  <a href="https://wa.me/33768796208" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>+33 7 68 79 62 08</a>
                </div>
              </div>

              <p style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                In partnership with<br />
                <a href="https://www.mindots.institute" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold)', textDecoration: 'none', fontWeight: 600 }}>Mindots Academy Dubai</a>
              </p>
              <p style={{ fontSize: '0.9rem', marginBottom: '1.25rem' }}>
                Founder: Dr. Nadir Kateb
              </p>
              <button className="btn btn-outline-white" style={{ fontSize: '0.65rem', padding: '0.6rem 1.25rem' }} onClick={() => setTab('enrol')}>
                Enquire Now
              </button>
            </div>
          </div>

          <div className="footer-bottom" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span>&copy; {new Date().getFullYear()} Harrington House Educational Centre. All Rights Reserved.</span>
            <span>Sidi Bel Abbes &bull; Algeria</span>
          </div>
        </div>
      </footer>
    </>
  );
}
