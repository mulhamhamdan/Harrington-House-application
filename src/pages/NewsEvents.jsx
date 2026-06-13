import React, { useState } from 'react';
import { X, Calendar, Clock, ChevronRight, MessageSquare, Megaphone, Bell } from 'lucide-react';

const EVENTS = [
  {
    tag: 'Open Day',
    title: 'Monthly Open Day',
    date: 'Saturday, 6 June 2026',
    time: '10:00 – 16:00',
    desc: 'Free public open day. Tour our Sidi Bel Abbes centre, meet Dr. Nadir Kateb, experience mini-lessons, and secure course placements. The event is open to all and no registration is required.',
  },
  {
    tag: 'Competition',
    title: 'Public Speaking & Rhetoric Competition',
    date: 'Thursday, 18 June 2026',
    time: '14:00 – 17:30',
    desc: 'Celebrating our Presentation Skills graduates. Students showcase rhetoric on topics from digital literacy to gender equity in a supportive, celebratory atmosphere.',
  },
  {
    tag: 'Guest Lecture',
    title: 'Digital Entrepreneurship Lecture',
    date: 'Tuesday, 30 June 2026',
    time: '17:00 – 18:30',
    desc: 'International digital innovators in partnership with Mindots Academy Dubai share key trends in coding, visual marketing, and online freelancing for young women.',
  },
  {
    tag: 'Ceremony',
    title: 'TOT & Teacher Training Graduation',
    date: 'Friday, 10 July 2026',
    time: '15:00 – 18:00',
    desc: 'Formal certificate ceremony for our new professional educators, followed by a networking reception with local school principals and educational policy stakeholders.',
  },
];

const ANNOUNCEMENTS = [
  {
    title: 'Summer Scholarship Applications Open',
    date: '1 June 2026',
    content: 'Applications for our fully funded language and digital literacy scholarships are now open. Prospective students can apply online through our Admissions tab.'
  },
  {
    title: 'New Language Offerings Added',
    date: '25 May 2026',
    content: 'In collaboration with Mindots Academy Dubai, we have expanded our language catalog to include Spanish, Arabic, Italian, Chinese, Korean, and Japanese.'
  },
  {
    title: 'Sidi Bel Abbes Center Expansion',
    date: '10 May 2026',
    content: 'To support our growing student body, we are adding two new multimedia classrooms and a dedicated self-study language lab, scheduled to open in July.'
  }
];

export default function NewsEvents({ setTab }) {
  const [selectedEvent, setSelectedEvent] = useState(null);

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
        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <span className="eyebrow" style={{ color: 'var(--gold)' }}>Announcements & Calendar</span>
          <h1 className="heading-xl" style={{ color: 'white', marginTop: '0.5rem', maxWidth: 600 }}>News &amp; Events</h1>
          <span className="rule-gold" style={{ marginTop: '1.5rem' }} />
          <p style={{ color: 'rgba(255,255,255,0.7)', maxWidth: 520, marginTop: '1.25rem', fontSize: '1rem' }}>
            Stay updated with the latest news, center announcements, academic ceremonies, and public speaking competitions at Harrington House.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="section">
        <div className="container">
          <div className="grid-2" style={{ gap: '4rem', alignItems: 'start' }}>
            
            {/* Events Column */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                <Calendar size={20} className="text-gold" />
                <span className="eyebrow" style={{ marginBottom: 0 }}>Calendar</span>
              </div>
              <h2 className="heading-lg" style={{ marginBottom: '0.75rem' }}>Upcoming Events</h2>
              <span className="rule-gold" />
              <p style={{ color: 'var(--ink-muted)', marginTop: '1rem', marginBottom: '2rem', fontSize: '0.975rem' }}>
                Join us for our monthly open days, lectures, and graduation celebrations. Click on any event card to view the detailed schedule and location.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {EVENTS.map((ev, i) => (
                  <div
                    key={i}
                    className="card"
                    style={{ cursor: 'pointer', padding: '1.5rem', borderRadius: '2px' }}
                    onClick={() => setSelectedEvent(ev)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                          <span className="badge badge-navy" style={{ fontSize: '0.55rem' }}>{ev.tag}</span>
                          <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.65rem', letterSpacing: '0.08em', color: 'var(--gold)' }}>{ev.date}</span>
                        </div>
                        <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', color: 'var(--navy)', marginBottom: '0.5rem' }}>{ev.title}</h4>
                        <p style={{ fontSize: '0.925rem', color: 'var(--ink-muted)', margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {ev.desc}
                        </p>
                      </div>
                      <ChevronRight size={18} style={{ color: 'var(--gold)', flexShrink: 0, marginTop: 4 }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* News & Announcements Column */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                <Megaphone size={20} className="text-gold" />
                <span className="eyebrow" style={{ marginBottom: 0 }}>Latest Updates</span>
              </div>
              <h2 className="heading-lg" style={{ marginBottom: '0.75rem' }}>Announcements</h2>
              <span className="rule-gold" />
              <p style={{ color: 'var(--ink-muted)', marginTop: '1rem', marginBottom: '2rem', fontSize: '0.975rem' }}>
                Keep track of development updates, new course catalogs, and academic announcements at our institutions.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2.5rem' }}>
                {ANNOUNCEMENTS.map((ann, i) => (
                  <div key={i} style={{ borderBottom: '1px solid var(--border)', paddingBottom: '1.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                      <Bell size={13} style={{ color: 'var(--gold)' }} />
                      <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-ui)', color: 'var(--ink-light)' }}>{ann.date}</span>
                    </div>
                    <h4 style={{ fontSize: '1.05rem', color: 'var(--navy)', marginBottom: '0.5rem' }}>{ann.title}</h4>
                    <p style={{ fontSize: '0.925rem', color: 'var(--ink-muted)', margin: 0, textAlign: 'justify' }}>{ann.content}</p>
                  </div>
                ))}
              </div>

              {/* Contact Panel */}
              <div style={{ padding: '1.75rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: '2px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <MessageSquare size={18} className="text-gold" />
                  <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', color: 'var(--navy)', margin: 0 }}>Direct Admissions Enquiries</h4>
                </div>
                <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)', marginBottom: '1.25rem' }}>
                  Have questions about registration deadlines, entrance tests, or class timetables? Contact our international offices directly:
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.85rem' }}>
                  <div>
                    <span style={{ fontWeight: 600, color: 'var(--navy)' }}>Harrington Dubai:</span>{' '}
                    <a href="https://wa.me/971528018865" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold)', textDecoration: 'none', fontWeight: 500 }}>+971 52 801 8865</a>
                  </div>
                  <div>
                    <span style={{ fontWeight: 600, color: 'var(--navy)' }}>Harrington Sidi Bel Abbes:</span>{' '}
                    <a href="https://wa.me/213542979668" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold)', textDecoration: 'none', fontWeight: 500 }}>+213 542 97 96 68</a>
                  </div>
                  <div>
                    <span style={{ fontWeight: 600, color: 'var(--navy)' }}>Harrington Bordeaux:</span>{' '}
                    <a href="https://wa.me/33768796208" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold)', textDecoration: 'none', fontWeight: 500 }}>+33 7 68 79 62 08</a>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* Event Modal */}
      {selectedEvent && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setSelectedEvent(null)}>
          <div className="modal-box animate-in">
            <button className="modal-close" onClick={() => setSelectedEvent(null)}><X size={20} /></button>
            <span className="badge badge-navy" style={{ marginBottom: '1rem', display: 'inline-block' }}>{selectedEvent.tag}</span>
            <h2 className="heading-md" style={{ marginBottom: '1rem' }}>{selectedEvent.title}</h2>
            <span className="rule-gold" />
            <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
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
              Open to all current students, alumni, and the general public. Admission is free.
            </div>
            <button className="btn btn-navy" style={{ marginTop: '1.5rem', width: '100%', justifyContent: 'center' }} onClick={() => setSelectedEvent(null)}>
              Close Details
            </button>
          </div>
        </div>
      )}
    </>
  );
}
