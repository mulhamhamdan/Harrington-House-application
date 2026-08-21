import React from 'react';
import { Award, Target, BookOpen, Compass, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function About({ setTab }) {
  const { t, isRtl } = useLanguage();

  const values = [
    { icon: <ShieldCheck size={28} />, title: t('about.values.inclusivity.title'), desc: t('about.values.inclusivity.desc') },
    { icon: <Award size={28} />, title: t('about.values.excellence.title'), desc: t('about.values.excellence.desc') },
    { icon: <Target size={28} />, title: t('about.values.empowerment.title'), desc: t('about.values.empowerment.desc') },
    { icon: <Compass size={28} />, title: t('about.values.community.title'), desc: t('about.values.community.desc') },
    { icon: <BookOpen size={28} />, title: t('about.values.innovation.title'), desc: t('about.values.innovation.desc') },
  ];

  return (
    <>
      {/* Page Header */}
      <section 
        style={{ 
          position: 'relative', 
          background: 'url("/about-header-bg.png") center/cover no-repeat', 
          padding: '5.5rem 0 4.5rem', 
          borderBottom: '3px solid var(--gold)',
          overflow: 'hidden'
        }}
      >
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(to right, rgba(0, 21, 71, 0.93) 0%, rgba(0, 21, 71, 0.75) 50%, rgba(0, 21, 71, 0.93) 100%)',
          zIndex: 1
        }} />
        <div className="container" style={{ position: 'relative', zIndex: 2, direction: isRtl ? 'rtl' : 'ltr' }}>
          <span className="eyebrow" style={{ color: 'var(--gold)' }}>{t('about.header_eyebrow')}</span>
          <h1 className="heading-xl" style={{ color: 'white', marginTop: '0.5rem' }}>{t('about.header_title')}</h1>
          <span className="rule-gold" style={{ marginTop: '1.5rem', [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
        </div>
      </section>

      {/* Main Content */}
      <section className="section" style={{ background: 'var(--white)', direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container">
          <div className="grid-2" style={{ gap: '4.5rem', alignItems: 'start' }}>
            
            {/* Left Column: Identity & Mission */}
            <div>
              <span className="eyebrow">{t('about.identity_eyebrow')}</span>
              <h2 className="heading-lg" style={{ marginBottom: '1.5rem', textAlign: isRtl ? 'right' : 'left' }}>{t('about.identity_title')}</h2>
              <span className="rule-gold" style={{ [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
              
              <p className="drop-cap" style={{ marginTop: '1.5rem', textAlign: 'justify' }}>
                {t('about.identity_dropcap')}
              </p>
              
              <p style={{ textAlign: 'justify', color: 'var(--ink-muted)' }}>
                {t('about.identity_p1')}
              </p>

              <p style={{ textAlign: 'justify', color: 'var(--ink-muted)' }}>
                {t('about.identity_p2')}
              </p>
            </div>

            {/* Right Column: Traditional seats context */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              <blockquote style={{ 
                margin: 0, 
                padding: '1.5rem', 
                borderLeft: isRtl ? 'none' : '4px solid var(--gold)',
                borderRight: isRtl ? '4px solid var(--gold)' : 'none',
                background: 'var(--cream)',
                fontFamily: 'var(--font-display)',
                fontStyle: 'italic',
                fontSize: '1.15rem',
                color: 'var(--navy)',
                lineHeight: 1.6,
                textAlign: 'justify'
              }}>
                {t('about.quote_name')}
              </blockquote>

              <div style={{ border: '1px solid var(--border)', padding: '1.75rem', borderRadius: '4px' }}>
                <h3 className="heading-md" style={{ color: 'var(--navy)', marginTop: 0, marginBottom: '0.75rem' }}>{t('about.footprint_title')}</h3>
                <p style={{ fontSize: '0.925rem', color: 'var(--ink-muted)', lineHeight: 1.6, margin: 0, textAlign: 'justify' }}>
                  {t('about.footprint_desc')}
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Founder Section */}
      <section className="section" style={{ background: 'var(--cream)', direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container">
          <div className="grid-2" style={{ gap: '4.5rem', alignItems: 'center' }}>
            
            {/* Founder Image */}
            <div style={{ width: '100%', borderRadius: '4px', overflow: 'hidden', boxShadow: '0 15px 35px rgba(0,0,0,0.08)' }}>
              <img src="/nadir-kateb.jpeg" alt="Dr Nadir Kateb" style={{ width: '100%', display: 'block', objectFit: 'cover', maxHeight: '550px' }} />
            </div>

            {/* Biography */}
            <div>
              <span className="eyebrow">{t('about.founder_eyebrow')}</span>
              <h2 className="heading-lg" style={{ marginBottom: '1.5rem', textAlign: isRtl ? 'right' : 'left' }}>{t('about.founder_title')}</h2>
              <span className="rule-gold" style={{ [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
              
              <h4 style={{ color: 'var(--navy)', fontSize: '1.1rem', marginTop: '1.25rem', marginBottom: '0.75rem' }}>
                {t('welcome.nadir_title')} <span style={{ color: 'var(--gold)', fontWeight: 400 }}>| {t('welcome.nadir_subtitle')}</span>
              </h4>

              <p style={{ textAlign: 'justify', fontSize: '0.95rem', color: 'var(--ink-muted)' }}>
                {t('about.founder_p1')}
              </p>

              <p style={{ textAlign: 'justify', fontSize: '0.95rem', color: 'var(--ink-muted)' }}>
                {t('about.founder_p2')}
              </p>

              <p style={{ textAlign: 'justify', fontSize: '0.95rem', color: 'var(--ink-muted)' }}>
                {t('about.founder_p3')}
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="section" style={{ background: 'var(--white)', direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container">
          <div className="text-center mb-4">
            <span className="eyebrow">{t('about.values_eyebrow')}</span>
            <h2 className="heading-lg">{t('about.values_title')}</h2>
            <span className="rule-gold center" />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', justifyContent: 'center', marginTop: '3rem', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
            {values.map((v, i) => (
              <div key={i} className="value-card">
                <div className="value-icon-container">{v.icon}</div>
                <h4 style={{ color: 'var(--navy)', fontSize: '1.05rem', margin: '0 0 0.5rem 0' }}>{v.title}</h4>
                <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)', margin: 0, lineHeight: 1.5, textAlign: 'justify' }}>{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mini CTA Band */}
      <section style={{ background: 'var(--navy)', borderTop: '2px solid var(--gold)', padding: '4.5rem 0', direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container text-center">
          <h2 className="heading-lg" style={{ color: 'white', margin: '0 0 0.75rem 0' }}>
            {t('about.ready_join')}
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.95rem', margin: '0 0 2rem 0' }}>
            {t('about.scholarship_hint')}
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
            <a href="/enrol" className="btn btn-gold" onClick={(e) => { e.preventDefault(); setTab('enrol'); }} style={{ textDecoration: 'none', display: 'inline-flex' }}>{t('nav.apply_now')}</a>
            <a href="/programs" className="btn btn-outline-white" onClick={(e) => { e.preventDefault(); setTab('programs'); }} style={{ textDecoration: 'none', display: 'inline-flex' }}>{t('common.explore_programs')}</a>
          </div>
        </div>
      </section>
    </>
  );
}
