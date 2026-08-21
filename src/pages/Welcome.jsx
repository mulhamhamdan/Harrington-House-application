import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { GraduationCap, BookOpen, Globe, Users, Award, ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import reviewsData from '../data/reviews.json';

export default function Welcome({ setTab }) {
  const { t, isRtl } = useLanguage();
  const [activeImage, setActiveImage] = useState(null);

  return (
    <>
      {/* Hero */}
      <section className="hero" style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container">
          <div style={{ maxWidth: 680, textAlign: isRtl ? 'right' : 'left' }}>
            <span className="eyebrow hero-eyebrow">{t('welcome.hero_eyebrow')}</span>
            <h1 className="heading-xl" style={{ color: 'white', marginBottom: '1.5rem', whiteSpace: 'pre-line' }}>
              {t('welcome.hero_title')}
            </h1>
            <p className="hero-lead">
              {t('welcome.hero_lead')}
            </p>
            <div className="flex flex-wrap gap-2" style={{ justifyContent: isRtl ? 'flex-start' : 'flex-start', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
              <a href="/programs" className="btn btn-gold" onClick={(e) => { e.preventDefault(); setTab('programs'); }} style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {t('common.explore_programs')} <ChevronRight size={14} className={isRtl ? 'rtl-flip' : ''} />
              </a>
              <a href="/enrol" className="btn btn-outline-white" onClick={(e) => { e.preventDefault(); setTab('enrol'); }} style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>
                {t('common.apply_admission')}
              </a>
            </div>

            <div className="stat-row" style={{ flexDirection: isRtl ? 'row-reverse' : 'row', justifyContent: 'flex-start' }}>
              <div className="stat-item" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                <div className="stat-num">{isRtl ? '١٠٠+' : '100+'}</div>
                <div className="stat-label">{t('welcome.stat_programs')}</div>
              </div>
              <div className="stat-item" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                <div className="stat-num">{isRtl ? '٢٠+' : '20+'}</div>
                <div className="stat-label">{t('welcome.stat_levels')}</div>
              </div>
              <div className="stat-item" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                <div className="stat-num">{isRtl ? '٣٠+' : '30+'}</div>
                <div className="stat-label">{t('welcome.stat_partners')}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Gold divider band */}
      <div style={{ background: 'var(--gold)', padding: '1rem 2rem' }}>
        <div className="container">
          <p style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: '1.1rem', color: 'white', textAlign: 'center', margin: 0 }}>
            {t('welcome.quote_divider')}
          </p>
        </div>
      </div>

      {/* Introduction */}
      <section className="section" style={{ background: 'var(--white)', direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'start', gap: '5rem' }}>
            <div>
              <span className="eyebrow">{t('welcome.purpose_eyebrow')}</span>
              <h2 className="heading-lg" style={{ marginBottom: '1.5rem', textAlign: isRtl ? 'right' : 'left' }}>
                {t('welcome.purpose_title')}
              </h2>
              <span className="rule-gold" style={{ [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
              <p className="drop-cap" style={{ marginTop: '1.5rem', textAlign: 'justify' }}>
                {t('welcome.purpose_dropcap')}
              </p>
              <p style={{ textAlign: 'justify', color: 'var(--ink-muted)' }}>
                {t('welcome.purpose_body')}
              </p>
              <a href="/about" className="btn btn-navy mt-4" onClick={(e) => { e.preventDefault(); setTab('about'); }} style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {t('common.read_story')} <ChevronRight size={14} className={isRtl ? 'rtl-flip' : ''} />
              </a>
            </div>

            {/* Image and Founder card */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
              <div style={{ width: '100%', borderRadius: '4px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.08)' }}>
                <img src="/purpose-image.png" alt="Our Purpose at Harrington House" style={{ width: '100%', display: 'block', objectFit: 'cover', maxHeight: '350px' }} />
              </div>

              <div>
                <div className="pull-quote">
                  {t('welcome.quote_nadir')}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                  <div style={{ width: 56, height: 56, borderRadius: '50%', border: '2px solid var(--gold)', overflow: 'hidden', flexShrink: 0 }}>
                    <img src="/nadir-kateb.jpeg" alt="Dr Nadir Kateb" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }} />
                  </div>
                  <div style={{ textAlign: isRtl ? 'right' : 'left' }}>
                    <div style={{ fontFamily: 'var(--font-ui)', fontSize: '0.75rem', letterSpacing: '0.1em', color: 'var(--navy)', fontWeight: 600 }}>{t('welcome.nadir_title')}</div>
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: '0.875rem', color: 'var(--ink-muted)', fontStyle: 'italic', marginTop: 2 }}>{t('welcome.nadir_subtitle')}</div>
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: '0.8rem', color: 'var(--ink-light)', marginTop: 2 }}>{t('welcome.nadir_creds')}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Programmes overview */}
      <section className="section" style={{ background: 'var(--cream)', direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container">
          <div className="text-center mb-4">
            <span className="eyebrow">{t('welcome.pillars_eyebrow')}</span>
            <h2 className="heading-lg">{t('welcome.pillars_title')}</h2>
            <span className="rule-gold center" />
          </div>
          <div className="grid-3" style={{ marginTop: '2.5rem' }}>
            {[
              { icon: <BookOpen size={24} />, key: 'lang', title: t('welcome.pillars.lang.title'), desc: t('welcome.pillars.lang.desc') },
              { icon: <Globe size={24} />, key: 'it', title: t('welcome.pillars.it.title'), desc: t('welcome.pillars.it.desc') },
              { icon: <Users size={24} />, key: 'speaking', title: t('welcome.pillars.speaking.title'), desc: t('welcome.pillars.speaking.desc') },
              { icon: <Award size={24} />, key: 'tot', title: t('welcome.pillars.tot.title'), desc: t('welcome.pillars.tot.desc') },
              { icon: <GraduationCap size={24} />, key: 'training', title: t('welcome.pillars.training.title'), desc: t('welcome.pillars.training.desc') },
              { icon: <Globe size={24} />, key: 'online', title: t('welcome.pillars.online.title'), desc: t('welcome.pillars.online.desc') },
            ].map((p, i) => (
              <div key={i} className="card" style={{ background: 'white', display: 'flex', flexDirection: 'column', alignItems: isRtl ? 'flex-start' : 'flex-start' }}>
                <div style={{ color: 'var(--gold)', marginBottom: '1rem' }}>{p.icon}</div>
                <h3 className="heading-sm" style={{ marginBottom: '0.75rem', textAlign: isRtl ? 'right' : 'left' }}>{p.title}</h3>
                <p style={{ fontSize: '0.925rem', color: 'var(--ink-muted)', marginBottom: '1rem', textAlign: 'justify', flexGrow: 1 }}>{p.desc}</p>
                <a
                  href={p.key === 'online' ? '/online' : '/programs'}
                  onClick={(e) => { e.preventDefault(); setTab(p.key === 'online' ? 'online' : 'programs'); }}
                  style={{ textDecoration: 'none', fontFamily: 'var(--font-ui)', fontSize: '0.65rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--gold)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: 4, flexDirection: isRtl ? 'row-reverse' : 'row' }}
                >
                  {t('welcome.learn_more')} <ChevronRight size={12} className={isRtl ? 'rtl-flip' : ''} />
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Global Accreditations & Partnerships Network */}
      <section className="section" style={{ background: 'var(--white)', borderTop: '1px solid var(--border)', padding: '5rem 0', direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container">
          <div className="text-center mb-4">
            <span className="eyebrow">{t('welcome.partners_eyebrow')}</span>
            <h2 className="heading-lg">{t('welcome.partners_title')}</h2>
            <span className="rule-gold center" />
            <p style={{ maxWidth: '600px', margin: '1rem auto 0', color: 'var(--ink-muted)', fontSize: '0.95rem' }}>
              {t('welcome.partners_text')}
            </p>
          </div>

          <div className="partners-grid" style={{ marginTop: '3rem' }}>
            <a href="https://www.transvalor.com" target="_blank" rel="noopener noreferrer" className="partner-logo-item" title="Transvalor">
              <img src="/Transvalor Logo.PNG" alt="Transvalor" />
            </a>

            <a href="https://www.ox.ac.uk" target="_blank" rel="noopener noreferrer" className="partner-logo-item" title="University of Oxford">
              <svg viewBox="0 0 180 40" width="150" height="34">
                <path d="M4 2c0 0 0 8 0 10c0 5 4.5 9 10 9s10-4 10-9c0-2 0-10 0-10H4z" fill="#002147" />
                <path d="M7 6.5h14v8H7v-8z" fill="#ffffff" />
                <path d="M7 6.5v8M14 6.5v8M21 6.5v8M7 6.5h14M7 14.5h14" stroke="#002147" strokeWidth="0.8" fill="none" />
                <text x="8.5" y="9.5" fontFamily="serif" fontSize="3" fill="#002147" fontWeight="bold">DOM-IN-US</text>
                <text x="8.5" y="13.5" fontFamily="serif" fontSize="3.2" fill="#002147" fontWeight="bold">ILLU-MINA</text>
                <path d="M8 17.5l1.5-1 1.5 1v-2.2h-3v2.2zM16 17.5l1.5-1 1.5 1v-2.2h-3v2.2zM12 5l1.5-1 1.5 1v-2h-3v2z" fill="#C4952A" />
                <text x="32" y="22" fontFamily="Georgia, serif" fontSize="12" fontWeight="bold" fill="#002147" letterSpacing="0.08em">UNIVERSITY OF</text>
                <text x="32" y="33" fontFamily="Georgia, serif" fontSize="10.5" fontWeight="bold" fill="#002147" letterSpacing="0.12em">OXFORD</text>
              </svg>
            </a>

            <a href="https://www.cronos-conseil.fr" target="_blank" rel="noopener noreferrer" className="partner-logo-item" title="Cronos Conseil">
              <img src="/Cronos Conseil Logo.PNG" alt="Cronos Conseil" />
            </a>

            <a href="https://www.ielts.org" target="_blank" rel="noopener noreferrer" className="partner-logo-item" title="IELTS">
              <img src="/IELTS Logo.PNG" alt="IELTS" />
            </a>

            <a href="https://www.ets.org/toeic.html" target="_blank" rel="noopener noreferrer" className="partner-logo-item" title="TOEIC">
              <img src="/Toeic Logo.PNG" alt="TOEIC" />
            </a>

            <a href="https://www.ets.org/toefl.html" target="_blank" rel="noopener noreferrer" className="partner-logo-item" title="TOEFL">
              <img src="/Toifl Logo.PNG" alt="TOEFL" />
            </a>

            <a href="https://www.dm.gov.ae" target="_blank" rel="noopener noreferrer" className="partner-logo-item" title="Dubai Municipality">
              <img src="/Dubai Municipality Logo.PNG" alt="Dubai Municipality" />
            </a>

            <a href="https://dubaiculture.gov.ae" target="_blank" rel="noopener noreferrer" className="partner-logo-item" title="Dubai Culture">
              <img src="/Dubai Culture Logo.PNG" alt="Dubai Culture" />
            </a>

            <a href="https://www.aphp.fr" target="_blank" rel="noopener noreferrer" className="partner-logo-item" title="Les Hôpitaux de Paris (AP-HP)">
              <img src="/Hopitaux de paris Logo.PNG" alt="AP-HP Paris" />
            </a>

            <a href="https://www.univ-sba.dz" target="_blank" rel="noopener noreferrer" className="partner-logo-item" title="CHU Abdelkader Hassani">
              <img src="/Sidi Bel Abbes University Logo.PNG" alt="CHU Abdelkader Hassani" style={{ maxHeight: '55px' }} />
            </a>

            <a href="https://www.google.org/intl/en_us/" target="_blank" rel="noopener noreferrer" className="partner-logo-item" title="Google">
              <img src="/Google Logo.PNG" alt="Google" />
            </a>
          </div>
        </div>
      </section>

      {/* Reviews Section */}
      <section className="reviews-section" style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container">
          <div className="text-center" style={{ marginBottom: '3.5rem' }}>
            <span className="eyebrow">{isRtl ? 'آراء طلابنا' : 'What Our Students Say'}</span>
            <h2 className="heading-lg" style={{ marginBottom: '1rem' }}>
              {isRtl ? 'شهادات النجاح والتميز الأكاديمي' : 'Testimonials & Academic Success'}
            </h2>
            <span className="rule-gold center" />
          </div>

          {/* Google Reviews */}
          <div style={{ marginBottom: '4rem' }}>
            <h3 className="heading-md" style={{ color: 'var(--navy)', borderBottom: '2px solid var(--gold)', paddingBottom: '0.5rem', marginBottom: '1.5rem', display: 'inline-block' }}>
              {t('welcome.reviews_google')}
            </h3>
            <div className="reviews-grid-google">
              {reviewsData.google.map((rev, index) => (
                <div 
                  key={index} 
                  className="review-card-wrapper google-card animate-in"
                  onClick={() => setActiveImage(rev.url)}
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <img src={rev.url} alt="Google Review" className="review-card-img" />
                  <div className="review-card-overlay">
                    <span>{isRtl ? '🔍 تكبير الصورة' : '🔍 View Larger'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* LinkedIn Reviews */}
          <div>
            <h3 className="heading-md" style={{ color: 'var(--navy)', borderBottom: '2px solid var(--gold)', paddingBottom: '0.5rem', marginBottom: '1.5rem', display: 'inline-block' }}>
              {t('welcome.reviews_linkedin')}
            </h3>
            <div className="reviews-grid-linkedin">
              {reviewsData.linkedin.map((rev, index) => (
                <div 
                  key={index} 
                  className="review-card-wrapper linkedin-card animate-in"
                  onClick={() => setActiveImage(rev.url)}
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <img src={rev.url} alt="LinkedIn Review" className="review-card-img" />
                  <div className="review-card-overlay">
                    <span>{isRtl ? '🔍 تكبير الصورة' : '🔍 View Larger'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Lightbox Modal */}
      {activeImage && createPortal(
        <div className="lightbox-overlay" onClick={() => setActiveImage(null)}>
          <div className="lightbox-content-wrapper" onClick={(e) => e.stopPropagation()}>
            <button className="lightbox-close-btn" onClick={() => setActiveImage(null)}>×</button>
            <img src={activeImage} alt="Expanded Review" className="lightbox-img" />
          </div>
        </div>,
        document.body
      )}

      {/* CTA band */}
      <section style={{ 
        position: 'relative',
        background: 'url(/cta-image.png) center/cover no-repeat',
        padding: '6rem 0',
        direction: isRtl ? 'rtl' : 'ltr'
      }}>
        {/* Dark overlay */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'linear-gradient(to bottom, rgba(15, 23, 42, 0.85), rgba(15, 23, 42, 0.95))' }} />
        
        <div className="container text-center" style={{ position: 'relative', zIndex: 1 }}>
          <span className="eyebrow" style={{ color: 'var(--gold)' }}>{t('welcome.cta_eyebrow')}</span>
          <h2 className="heading-lg" style={{ color: 'white', margin: '1rem 0 0.75rem' }}>
            {t('welcome.cta_title')}
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.7)', maxWidth: 500, margin: '0 auto 2rem', fontSize: '1rem' }}>
            {t('welcome.cta_text')}
          </p>
          <div className="flex justify-center gap-2 flex-wrap" style={{ flexDirection: isRtl ? 'row-reverse' : 'row' }}>
            <a href="/enrol" className="btn btn-gold" onClick={(e) => { e.preventDefault(); setTab('enrol'); }} style={{ textDecoration: 'none', display: 'inline-flex' }}>{t('nav.apply_now')}</a>
            <a href="/volunteer" className="btn btn-outline-white" onClick={(e) => { e.preventDefault(); setTab('volunteer'); }} style={{ textDecoration: 'none', display: 'inline-flex' }}>{t('common.volunteer_with_us')}</a>
          </div>
          <div style={{ color: 'rgba(255,255,255,0.5)', marginTop: '2.5rem', fontSize: '0.875rem', display: 'flex', flexDirection: 'column', gap: '0.6rem', alignItems: 'center' }}>
            <div>
              {t('common.have_questions')} <a href="mailto:info@theharrington.org" style={{ color: 'var(--gold)', textDecoration: 'none' }}>info@theharrington.org</a>
            </div>
            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', justifyContent: 'center', fontSize: '0.825rem', color: 'rgba(255,255,255,0.7)', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
              <span>{isRtl ? 'دبي:' : 'Dubai:'} <a href="https://wa.me/971528018865" target="_blank" rel="noopener noreferrer" dir="ltr" style={{ color: 'var(--gold)', textDecoration: 'none', display: 'inline-block' }}>+971 52 801 8865</a></span>
              <span>{isRtl ? 'سيدي بلعباس:' : 'Sidi Bel Abbes:'} <a href="https://wa.me/213542979668" target="_blank" rel="noopener noreferrer" dir="ltr" style={{ color: 'var(--gold)', textDecoration: 'none', display: 'inline-block' }}>+213 542 97 96 68</a></span>
              <span>{isRtl ? 'بوردو:' : 'Bordeaux:'} <a href="https://wa.me/33768796208" target="_blank" rel="noopener noreferrer" dir="ltr" style={{ color: 'var(--gold)', textDecoration: 'none', display: 'inline-block' }}>+33 7 68 79 62 08</a></span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
