import React, { useState } from 'react';
import { X, Calendar, Clock, ChevronRight, MessageSquare, Megaphone, Bell } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function NewsEvents({ setTab }) {
  const { language, t, isRtl } = useLanguage();
  const [selectedEvent, setSelectedEvent] = useState(null);

  const EVENTS = t('news.events_list');
  const ANNOUNCEMENTS = t('news.news_list');

  return (
    <>
      {/* Page Header */}
      <section 
        style={{ 
          position: 'relative', 
          background: 'url("/news-header-bg.png") center/cover no-repeat', 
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
          <span className="eyebrow" style={{ color: 'var(--gold)' }}>{t('news.header_eyebrow')}</span>
          <h1 className="heading-xl" style={{ color: 'white', marginTop: '0.5rem', maxWidth: 600 }}>{t('news.header_title')}</h1>
          <span className="rule-gold" style={{ marginTop: '1.5rem', [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
          <p style={{ color: 'rgba(255,255,255,0.7)', maxWidth: 520, marginTop: '1.25rem', fontSize: '1rem' }}>
            {t('news.header_desc')}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="section" style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container">
          <div className="grid-2" style={{ gap: '4rem', alignItems: 'start' }}>
            
            {/* Events Column */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                <Calendar size={20} className="text-gold" />
                <span className="eyebrow" style={{ marginBottom: 0 }}>{t('news.lbl_calendar')}</span>
              </div>
              <h2 className="heading-lg" style={{ marginBottom: '0.75rem', textAlign: isRtl ? 'right' : 'left' }}>{t('news.events_title')}</h2>
              <span className="rule-gold" style={{ [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
              <p style={{ color: 'var(--ink-muted)', marginTop: '1rem', marginBottom: '2rem', fontSize: '0.975rem', textAlign: isRtl ? 'right' : 'left' }}>
                {t('news.events_desc')}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {EVENTS.map((ev, i) => (
                  <div
                    key={i}
                    className="card"
                    style={{ cursor: 'pointer', padding: '1.5rem', borderRadius: '2px' }}
                    onClick={() => setSelectedEvent(ev)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                      <div style={{ flex: 1, textAlign: isRtl ? 'right' : 'left' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                          <span className="badge badge-navy" style={{ fontSize: '0.55rem' }}>{ev.tag}</span>
                          <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.65rem', letterSpacing: '0.08em', color: 'var(--gold)' }}>{ev.date}</span>
                        </div>
                        <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', color: 'var(--navy)', marginBottom: '0.5rem' }}>{ev.title}</h4>
                        <p style={{ fontSize: '0.925rem', color: 'var(--ink-muted)', margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {ev.desc}
                        </p>
                      </div>
                      <ChevronRight size={18} className={isRtl ? 'rtl-flip text-gold' : 'text-gold'} style={{ flexShrink: 0, marginTop: 4 }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* News & Announcements Column */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                <Megaphone size={20} className="text-gold" />
                <span className="eyebrow" style={{ marginBottom: 0 }}>{t('news.lbl_latest')}</span>
              </div>
              <h2 className="heading-lg" style={{ marginBottom: '0.75rem', textAlign: isRtl ? 'right' : 'left' }}>{t('news.news_title')}</h2>
              <span className="rule-gold" style={{ [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
              <p style={{ color: 'var(--ink-muted)', marginTop: '1rem', marginBottom: '2rem', fontSize: '0.975rem', textAlign: isRtl ? 'right' : 'left' }}>
                {t('news.news_desc')}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2.5rem' }}>
                {ANNOUNCEMENTS.map((ann, i) => (
                  <div key={i} style={{ borderBottom: '1px solid var(--border)', paddingBottom: '1.25rem', textAlign: isRtl ? 'right' : 'left' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                      <Bell size={13} style={{ color: 'var(--gold)' }} />
                      <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-ui)', color: 'var(--ink-light)' }}>{ann.date}</span>
                    </div>
                    <h4 style={{ fontSize: '1.05rem', color: 'var(--navy)', marginBottom: '0.5rem' }}>{ann.title}</h4>
                    <p style={{ fontSize: '0.925rem', color: 'var(--ink-muted)', margin: 0, textAlign: 'justify' }}>{ann.content}</p>
                  </div>
                ))}
              </div>

              {/* Contact Panel */}
              <div style={{ padding: '1.75rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: '2px', textAlign: isRtl ? 'right' : 'left' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                  <MessageSquare size={18} className="text-gold" />
                  <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', color: 'var(--navy)', margin: 0 }}>{t('news.enquiry_title')}</h4>
                </div>
                <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)', marginBottom: '1.25rem' }}>
                  {t('news.enquiry_desc')}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.85rem' }}>
                  <div style={{ display: 'flex', gap: '0.25rem', flexDirection: isRtl ? 'row-reverse' : 'row', justifyContent: 'flex-start' }}>
                    <span style={{ fontWeight: 600, color: 'var(--navy)' }}>{t('news.dubai_lbl')}:</span>{' '}
                    <a href="https://wa.me/971528018865" target="_blank" rel="noopener noreferrer" dir="ltr" style={{ color: 'var(--gold)', textDecoration: 'none', fontWeight: 500, display: 'inline-block' }}>+971 52 801 8865</a>
                  </div>
                  <div style={{ display: 'flex', gap: '0.25rem', flexDirection: isRtl ? 'row-reverse' : 'row', justifyContent: 'flex-start' }}>
                    <span style={{ fontWeight: 600, color: 'var(--navy)' }}>{t('news.sba_lbl')}:</span>{' '}
                    <a href="https://wa.me/213542979668" target="_blank" rel="noopener noreferrer" dir="ltr" style={{ color: 'var(--gold)', textDecoration: 'none', fontWeight: 500, display: 'inline-block' }}>+213 542 97 96 68</a>
                  </div>
                  <div style={{ display: 'flex', gap: '0.25rem', flexDirection: isRtl ? 'row-reverse' : 'row', justifyContent: 'flex-start' }}>
                    <span style={{ fontWeight: 600, color: 'var(--navy)' }}>{t('news.bordeaux_lbl')}:</span>{' '}
                    <a href="https://wa.me/33768796208" target="_blank" rel="noopener noreferrer" dir="ltr" style={{ color: 'var(--gold)', textDecoration: 'none', fontWeight: 500, display: 'inline-block' }}>+33 7 68 79 62 08</a>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* Event Modal */}
      {selectedEvent && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setSelectedEvent(null)} style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
          <div className="modal-box animate-in" style={{ textAlign: isRtl ? 'right' : 'left' }}>
            <button className="modal-close" onClick={() => setSelectedEvent(null)} style={{ [isRtl ? 'left' : 'right']: '1.5rem', [isRtl ? 'right' : 'left']: 'auto' }}><X size={20} /></button>
            <span className="badge badge-navy" style={{ marginBottom: '1rem', display: 'inline-block' }}>{selectedEvent.tag}</span>
            <h2 className="heading-md" style={{ marginBottom: '1rem' }}>{selectedEvent.title}</h2>
            <span className="rule-gold" style={{ [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
            <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1.25rem', flexWrap: 'wrap', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', color: 'var(--ink-muted)' }}>
                <Calendar size={15} style={{ color: 'var(--gold)' }} />
                {selectedEvent.date}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', color: 'var(--ink-muted)' }}>
                <Clock size={15} style={{ color: 'var(--gold)' }} />
                {selectedEvent.time}
              </div>
            </div>
            <p style={{ marginTop: '1.25rem', color: 'var(--ink-muted)', textAlign: 'justify', lineHeight: 1.7 }}>{selectedEvent.desc}</p>
            <div style={{ marginTop: '1.25rem', padding: '0.85rem 1rem', background: 'var(--cream)', border: '1px solid var(--border)', fontSize: '0.875rem', color: 'var(--ink-muted)', fontStyle: 'italic' }}>
              {t('news.modal_hint')}
            </div>
            <button className="btn btn-navy" style={{ marginTop: '1.5rem', width: '100%', justifyContent: 'center' }} onClick={() => setSelectedEvent(null)}>
              {t('news.modal_close')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
