import React, { useState } from 'react';
import { ChevronDown, Search, ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Programs({ setTab }) {
  const { language, t, isRtl } = useLanguage();
  const [activeProgram, setActiveProgram] = useState('language');
  const [activeLang, setActiveLang] = useState('English');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(null);

  const catalog = t('programs.catalog');
  const program = catalog.find(p => p.id === activeProgram) || catalog[0];

  const coursesToFilter = activeProgram === 'language'
    ? program.courses.filter(c => c.lang === activeLang)
    : program.courses;

  const filtered = coursesToFilter.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.desc.toLowerCase().includes(search.toLowerCase())
  );

  const subLangOptions = [
    { key: 'English', label: language === 'ar' ? 'الإنجليزية' : 'English' },
    { key: 'French', label: language === 'ar' ? 'الفرنسية' : 'French' },
    { key: 'Spanish', label: language === 'ar' ? 'الإسبانية' : 'Spanish' },
    { key: 'Arabic', label: language === 'ar' ? 'العربية' : 'Arabic' },
    { key: 'Italian', label: language === 'ar' ? 'الإيطالية' : 'Italian' },
    { key: 'Other', label: t('programs.other_langs') }
  ];

  const certBadges = t('programs.cert_badges');

  return (
    <>
      {/* Page header */}
      <section 
        style={{ 
          position: 'relative', 
          background: 'url("/programs-header-bg.jpeg") center/cover no-repeat', 
          padding: '5.5rem 0 4.5rem', 
          borderBottom: '3px solid var(--gold)',
          overflow: 'hidden'
        }}
      >
        {/* Dark overlay for premium typography legibility */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(to right, rgba(0, 21, 71, 0.93) 0%, rgba(0, 21, 71, 0.75) 50%, rgba(0, 21, 71, 0.93) 100%)',
          zIndex: 1
        }} />
        <div className="container" style={{ position: 'relative', zIndex: 2, direction: isRtl ? 'rtl' : 'ltr' }}>
          <span className="eyebrow" style={{ color: 'var(--gold)' }}>{t('programs.header_eyebrow')}</span>
          <h1 className="heading-xl" style={{ color: 'white', marginTop: '0.5rem', maxWidth: 600 }}>
            {t('programs.header_title')}
          </h1>
          <span className="rule-gold" style={{ marginTop: '1.5rem', [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
          <p style={{ color: 'rgba(255,255,255,0.7)', maxWidth: 520, marginTop: '1.25rem', fontSize: '1rem' }}>
            {t('programs.header_desc')}
          </p>
        </div>
      </section>

      <section className="section" style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container">
          {/* Programme tabs */}
          <div className="program-tabs" style={{ flexDirection: isRtl ? 'row-reverse' : 'row' }}>
            {catalog.map(p => (
              <button
                key={p.id}
                className={`program-tab ${activeProgram === p.id ? 'active' : ''}`}
                onClick={() => { setActiveProgram(p.id); setActiveLang('English'); setSearch(''); setExpanded(null); }}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Language sub-tabs for Language Education */}
          {activeProgram === 'language' && (
            <div className="lang-tabs" style={{ flexDirection: isRtl ? 'row-reverse' : 'row' }}>
              {subLangOptions.map(opt => (
                <button
                  key={opt.key}
                  className={`lang-tab ${activeLang === opt.key ? 'active' : ''}`}
                  onClick={() => { setActiveLang(opt.key); setSearch(''); setExpanded(null); }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {/* Programme intro */}
          <div style={{ background: 'var(--cream)', border: '1px solid var(--border)', borderLeft: isRtl ? 'none' : '4px solid var(--gold)', borderRight: isRtl ? '4px solid var(--gold)' : 'none', padding: '1.5rem 2rem', marginBottom: '2.5rem' }}>
            <h2 className="heading-md" style={{ marginBottom: '0.75rem', textAlign: isRtl ? 'right' : 'left' }}>
              {activeProgram === 'language' 
                ? `${program.label} - ${subLangOptions.find(o => o.key === activeLang)?.label || activeLang}` 
                : program.label}
            </h2>
            <p style={{ color: 'var(--ink-muted)', margin: 0, fontSize: '0.975rem', textAlign: 'justify' }}>{program.intro}</p>
          </div>

          {/* Search */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
            <h3 className="heading-sm" style={{ color: 'var(--ink-muted)' }}>
              {filtered.length} {t('programs.courses_available')}
            </h3>
            <div style={{ position: 'relative', maxWidth: 320, width: '100%' }}>
              <Search size={15} style={{ position: 'absolute', [isRtl ? 'right' : 'left']: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-light)' }} />
              <input
                type="text"
                placeholder={t('programs.search_placeholder')}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="form-input"
                style={{ [isRtl ? 'paddingRight' : 'paddingLeft']: '2.25rem', fontSize: '0.9rem', textAlign: isRtl ? 'right' : 'left' }}
              />
            </div>
          </div>

          {/* Course accordion */}
          <div style={{ border: '1px solid var(--border)' }}>
            {filtered.length === 0 && (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
                {t('programs.no_matches').replace('{search}', search)}
              </div>
            )}
            {filtered.map((c, i) => (
              <div key={i} className="accordion-item" style={{ borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none' }}>
                <button
                  className="accordion-trigger"
                  style={{ padding: '1.25rem 1.5rem', width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexDirection: isRtl ? 'row-reverse' : 'row' }}
                  onClick={() => setExpanded(expanded === i ? null : i)}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                    <span className="badge">{c.level}</span>
                    <span style={{ fontFamily: 'var(--font-body)', fontWeight: 600 }}>{c.name}</span>
                  </span>
                  <ChevronDown size={16} style={{ transition: 'transform 0.2s', transform: expanded === i ? 'rotate(180deg)' : 'none', flexShrink: 0 }} />
                </button>
                {expanded === i && (
                  <div className="accordion-body animate-in" style={{ padding: '0 1.5rem 1.5rem', textAlign: isRtl ? 'right' : 'left' }}>
                    <p style={{ marginBottom: '1rem', textAlign: 'justify' }}>{c.desc}</p>
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                      <span className="badge badge-navy">{t('programs.badge_mindots')}</span>
                      <span className="badge">{t('programs.badge_scholarship')}</span>
                      <span className="badge">{t('programs.badge_modes')}</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Global Certification Showcase */}
          <div className="grid-2" style={{ gap: '4rem', marginTop: '4.5rem', alignItems: 'start' }}>
            <div>
              <span className="eyebrow">{isRtl ? 'الاعتراف والاعتمادات' : 'Recognition & Accreditation'}</span>
              <h3 className="heading-md" style={{ marginBottom: '1.25rem' }}>{t('programs.certification_title')}</h3>
              <p style={{ fontSize: '0.95rem', color: 'var(--ink-muted)', lineHeight: 1.7, textAlign: 'justify', marginBottom: '1.5rem' }}>
                {t('programs.certification_desc')}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {certBadges.map((badge, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--gold)', flexShrink: 0 }} />
                    <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--navy)' }}>{badge}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ background: 'var(--cream)', border: '1px solid var(--border)', padding: '2rem', borderRadius: '4px' }}>
              <span className="eyebrow">{isRtl ? 'التطوير المهني' : 'Professional Development'}</span>
              <h3 className="heading-md" style={{ marginBottom: '1.25rem' }}>{t('programs.tot_pathway_title')}</h3>
              <p style={{ fontSize: '0.925rem', color: 'var(--ink-muted)', lineHeight: 1.7, textAlign: 'justify', margin: 0 }}>
                {t('programs.tot_pathway_desc')}
              </p>
            </div>
          </div>

          {/* Enrol CTA */}
          <div style={{ marginTop: '4.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem', padding: '2rem', background: 'var(--cream)', border: '1px solid var(--border)', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
            <div style={{ textAlign: isRtl ? 'right' : 'left' }}>
              <h4 className="heading-sm" style={{ marginBottom: '0.35rem' }}>{t('programs.ready_enrol')}</h4>
              <p style={{ color: 'var(--ink-muted)', margin: 0, fontSize: '0.9rem' }}>{t('programs.enrol_desc')}</p>
              <div style={{ color: 'var(--ink-muted)', marginTop: '0.5rem', fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <div>
                  {t('programs.questions_mail')} <a href="mailto:info@theharrington.org" style={{ color: 'var(--gold)', textDecoration: 'none' }}>info@theharrington.org</a>
                </div>
                <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', fontSize: '0.825rem', color: 'var(--ink-muted)', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                  <span>{t('programs.dubai')}: <a href="https://wa.me/971528018865" target="_blank" rel="noopener noreferrer" dir="ltr" style={{ color: 'var(--navy)', textDecoration: 'none', fontWeight: 500, display: 'inline-block' }}>+971 52 801 8865</a></span>
                  <span>{t('programs.sba')}: <a href="https://wa.me/213542979668" target="_blank" rel="noopener noreferrer" dir="ltr" style={{ color: 'var(--navy)', textDecoration: 'none', fontWeight: 500, display: 'inline-block' }}>+213 542 97 96 68</a></span>
                  <span>{t('programs.bordeaux')}: <a href="https://wa.me/33768796208" target="_blank" rel="noopener noreferrer" dir="ltr" style={{ color: 'var(--navy)', textDecoration: 'none', fontWeight: 500, display: 'inline-block' }}>+33 7 68 79 62 08</a></span>
                </div>
              </div>
            </div>
            <a href="/enrol" className="btn btn-navy" onClick={(e) => { e.preventDefault(); setTab('enrol'); }} style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {t('nav.apply_now')} <ChevronRight size={14} className={isRtl ? 'rtl-flip' : ''} />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
