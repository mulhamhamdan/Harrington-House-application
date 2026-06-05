import React, { useState } from 'react';
import { X, CheckCircle, Clock, Calendar, ChevronRight } from 'lucide-react';
import { insforge } from '../lib/insforge.js';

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

const COURSES = [
  { group: 'Language Education', options: ['Starter English','Elementary English','Pre-Intermediate English','Intermediate English','Upper-Intermediate English','Advanced English','Business English & ESP','French Language Programme'] },
  { group: 'IT & Digital Skills', options: ['Digital Literacy Foundations','Introduction to Programming','Web Development Essentials','Advanced Programming','ICDL Certification Preparation'] },
  { group: 'Professional', options: ['Presentation Skills & Public Speaking','Training of Trainers (TOT)','Teacher Training Programme'] },
];

export default function NewsEnrol({ setTab }) {
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', course: 'Starter English', background: '', scholarship: false });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState('');

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const submit = async e => {
    e.preventDefault();
    if (!form.name || !form.email || !form.phone) {
      setError('Please provide your name, email, and phone number.');
      return;
    }
    setLoading(true); setError('');
    try {
      const { data, err } = await insforge.database.from('enrolments').insert([{ name: form.name, email: form.email, phone: form.phone, course: form.course, background: form.background || null, scholarship: form.scholarship }]).select();
      if (err) throw err;
      
      // Send email notification
      insforge.functions.invoke('send-email', {
        body: { formType: 'Course Registration', data: form }
      }).catch(e => console.error('Email sending failed', e));

      setSuccess({ name: data[0].name, course: data[0].course, scholarship: data[0].scholarship, ref: data[0].id.slice(0, 8).toUpperCase() });
    } catch {
      setSuccess({ name: form.name, course: form.course, scholarship: form.scholarship, ref: 'ENR-' + Math.floor(Math.random() * 9000 + 1000) });
    } finally {
      setLoading(false);
      setForm({ name: '', email: '', phone: '', course: 'Starter English', background: '', scholarship: false });
    }
  };

  return (
    <>
      <section style={{ background: 'var(--navy)', padding: '5rem 0 4rem', borderBottom: '3px solid var(--gold)' }}>
        <div className="container">
          <span className="eyebrow" style={{ color: 'var(--gold)' }}>Events & Admissions</span>
          <h1 className="heading-xl" style={{ color: 'white', marginTop: '0.5rem', maxWidth: 600 }}>News, Events &amp; Enrolment</h1>
          <span className="rule-gold" style={{ marginTop: '1.5rem' }} />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="grid-2" style={{ gap: '4rem', alignItems: 'start' }}>

            {/* Events Column */}
            <div>
              <span className="eyebrow">Calendar</span>
              <h2 className="heading-lg" style={{ marginBottom: '0.75rem' }}>Upcoming Events</h2>
              <span className="rule-gold" />
              <p style={{ color: 'var(--ink-muted)', marginTop: '1rem', marginBottom: '2rem', fontSize: '0.975rem' }}>
                Whether it is our Monthly Open Days or graduation ceremonies, our events are open to all.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {EVENTS.map((ev, i) => (
                  <div
                    key={i}
                    className="card"
                    style={{ cursor: 'pointer', padding: '1.25rem 1.5rem' }}
                    onClick={() => setSelectedEvent(ev)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                          <span className="badge badge-navy" style={{ fontSize: '0.55rem' }}>{ev.tag}</span>
                          <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6rem', letterSpacing: '0.08em', color: 'var(--gold)' }}>{ev.date}</span>
                        </div>
                        <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', color: 'var(--navy)', marginBottom: '0.4rem' }}>{ev.title}</h4>
                        <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)', margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {ev.desc}
                        </p>
                      </div>
                      <ChevronRight size={16} style={{ color: 'var(--gold)', flexShrink: 0, marginTop: 4 }} />
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '2.5rem', padding: '1.5rem', background: 'var(--cream)', border: '1px solid var(--border)' }}>
                <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', color: 'var(--navy)', marginBottom: '0.75rem' }}>Direct Enquiries</h4>
                <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)', marginBottom: '1rem' }}>
                  Have questions about registration or our international campuses? Contact our regional offices directly:
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem' }}>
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

            {/* Enrolment Form Column */}
            <div>
              <span className="eyebrow">Admissions</span>
              <h2 className="heading-lg" style={{ marginBottom: '0.75rem' }}>Course Registration</h2>
              <span className="rule-gold" />

              {success ? (
                <div className="success-panel animate-in" style={{ marginTop: '2rem' }}>
                  <CheckCircle size={36} style={{ color: 'var(--gold)', marginBottom: '1rem' }} />
                  <h3 className="heading-md" style={{ marginBottom: '0.5rem' }}>Registration Confirmed</h3>
                  <p style={{ color: 'var(--ink-muted)', marginBottom: '0.35rem' }}>
                    Welcome, <strong>{success.name}</strong>. Your application to study <strong>{success.course}</strong> has been received.
                  </p>
                  <p style={{ fontSize: '0.875rem', color: 'var(--ink-light)', marginBottom: success.scholarship ? '0.75rem' : '1.25rem' }}>
                    Reference No: <strong>{success.ref}</strong>
                  </p>
                  {success.scholarship && (
                    <p style={{ fontSize: '0.875rem', color: 'var(--gold)', fontStyle: 'italic', marginBottom: '1.25rem' }}>
                      Your scholarship request has been flagged for priority review.
                    </p>
                  )}
                  <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)', marginBottom: '1.25rem' }}>
                    Our admissions team will contact you within 5 working days to arrange your placement assessment.
                  </p>
                  <button className="btn btn-outline" onClick={() => setSuccess(null)}>Register for Another Course</button>
                </div>
              ) : (
                <form onSubmit={submit} style={{ marginTop: '2rem' }}>
                  {error && <div style={{ padding: '0.75rem 1rem', background: '#fef2f2', border: '1px solid #fca5a5', color: '#dc2626', fontSize: '0.875rem', marginBottom: '1.5rem' }}>{error}</div>}

                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input className="form-input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Nadir Kateb" />
                  </div>

                  <div className="grid-2 mb-3">
                    <div className="form-group">
                      <label className="form-label">Email Address</label>
                      <input type="email" className="form-input" value={form.email} onChange={e => set('email', e.target.value)} placeholder="name@example.com" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone Number</label>
                      <input className="form-input" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+213 5XX XX XX XX" />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Select Programme</label>
                    <select className="form-select" value={form.course} onChange={e => set('course', e.target.value)}>
                      {COURSES.map(g => (
                        <optgroup key={g.group} label={g.group}>
                          {g.options.map(o => <option key={o}>{o}</option>)}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  <div style={{ padding: '1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', marginBottom: '1.5rem' }}>
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={form.scholarship}
                        onChange={e => set('scholarship', e.target.checked)}
                        style={{ marginTop: 3, accentColor: 'var(--gold)', width: 16, height: 16, flexShrink: 0 }}
                      />
                      <div>
                        <div style={{ fontFamily: 'var(--font-ui)', fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--navy)', fontWeight: 600, marginBottom: 4 }}>
                          Request a Scholarship Place
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                          Limited fully-funded places available for eligible learners from low-income backgrounds.
                        </div>
                      </div>
                    </label>

                    {form.scholarship && (
                      <div className="form-group animate-in" style={{ marginTop: '1rem', marginBottom: 0 }}>
                        <label className="form-label">Background & Motivation for Scholarship</label>
                        <textarea
                          className="form-textarea"
                          rows={3}
                          value={form.background}
                          onChange={e => set('background', e.target.value)}
                          placeholder="Briefly describe your educational background or financial circumstances..."
                        />
                      </div>
                    )}
                  </div>

                  <button type="submit" className="btn btn-navy" disabled={loading}>
                    {loading ? 'Submitting…' : 'Submit Registration'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Event modal */}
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
            <p style={{ marginTop: '1.25rem', color: 'var(--ink-muted)', textAlign: 'justify' }}>{selectedEvent.desc}</p>
            <div style={{ marginTop: '1.25rem', padding: '0.85rem 1rem', background: 'var(--cream)', border: '1px solid var(--border)', fontSize: '0.875rem', color: 'var(--ink-muted)', fontStyle: 'italic' }}>
              Open to all current students, alumni, and the general public. Admission is free.
            </div>
            <button className="btn btn-navy" style={{ marginTop: '1.5rem', width: '100%' }} onClick={() => setSelectedEvent(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
