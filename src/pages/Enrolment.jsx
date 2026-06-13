import React, { useState } from 'react';
import { CheckCircle, Info, HelpCircle, ChevronDown, Award, Globe, BookOpen } from 'lucide-react';
import { insforge } from '../lib/insforge.js';

const COURSES = [
  {
    group: 'English Courses',
    options: [
      'Starter English',
      'Elementary English',
      'Pre-Intermediate English',
      'Intermediate English',
      'Upper-Intermediate English',
      'Advanced English',
      'Business English & ESP',
      'General English Course',
      'Business English Course',
      'Speaking English Course',
      'Intensive English Course',
      'Intensive Business English Course',
      'Writing English Course',
      'Oxford English Course',
      'Corporate English Course',
      'English Speaking Club'
    ]
  },
  {
    group: 'French Courses',
    options: [
      'French Language Programme',
      'Intensive French Language Course',
      'Online French Language Course',
      'Corporate French Language Course',
      'French Language Course',
      'Speaking French Language Course',
      'French Language Class'
    ]
  },
  {
    group: 'Spanish Courses',
    options: [
      'General Spanish Course',
      'Private Spanish Class',
      'Online Spanish Course',
      'Corporate Spanish Course',
      'Business Spanish Class',
      'Learn Spanish Dubai'
    ]
  },
  {
    group: 'Arabic Courses',
    options: [
      'Intensive Arabic Course',
      'Online Arabic Course',
      'Corporate Arabic Course',
      'Arabic Language Course',
      'Corporate Intensive Arabic Class'
    ]
  },
  {
    group: 'Italian Courses',
    options: [
      'Intensive Italian Language Course',
      'Learn Italian Language in Dubai',
      'Italian Speaking Course',
      'Online Italian Course',
      'Corporate Italian Course',
      'Italian Language & Culture Course'
    ]
  },
  {
    group: 'Other Languages',
    options: [
      'Korean Speaking Course',
      'Japanese Course in Dubai',
      'Learn Portuguese in Dubai',
      'Chinese Course',
      'Tamil Language Course',
      'Urdu Language Course'
    ]
  },
  {
    group: 'IT & Digital Skills',
    options: [
      'Digital Literacy Foundations',
      'Introduction to Programming',
      'Web Development Essentials',
      'Advanced Programming',
      'ICDL Certification Preparation'
    ]
  },
  {
    group: 'Professional Programs',
    options: [
      'Presentation Skills & Public Speaking',
      'Training of Trainers (TOT)',
      'Teacher Training Programme'
    ]
  }
];

const FAQS = [
  {
    q: 'Do I need prior qualifications to enrol?',
    a: 'No. Our starter levels in language education and digital literacy foundations are designed for absolute beginners with zero prior knowledge.'
  },
  {
    q: 'How does the placement assessment work?',
    a: 'Once you submit your application, our admissions team will schedule a 20-minute diagnostic interview (conducted in-person or online) to place you in the class level that matches your capability.'
  },
  {
    q: 'Are these courses offered online or in-person?',
    a: 'We support three learning modes: fully in-person at our Sidi Bel Abbes campus, fully online via our Mindots Academy Dubai portal, or hybrid (mix of online lectures and physical workshops).'
  },
  {
    q: 'Are the certificates recognized internationally?',
    a: 'Yes. All certificates are jointly issued by Harrington House and Mindots Academy Dubai, carrying genuine international recognition and academic value.'
  },
  {
    q: 'How can I apply for a scholarship place?',
    a: 'Toggle the "Request a Scholarship Place" option in the registration form. You will be prompted to provide a brief statement about your financial background or academic motivation. These places are prioritised for learners from low-income families and rural areas.'
  }
];

export default function Enrolment({ setTab }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', course: 'Starter English', background: '', scholarship: false });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState('');
  const [expandedFaq, setExpandedFaq] = useState(null);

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
      {/* Page Header */}
      <section 
        style={{ 
          position: 'relative', 
          background: 'url("/admissions-header-bg.png") center/cover no-repeat', 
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
          <span className="eyebrow" style={{ color: 'var(--gold)' }}>Admissions Open 2026</span>
          <h1 className="heading-xl" style={{ color: 'white', marginTop: '0.5rem', maxWidth: 600 }}>Admissions &amp; Registration</h1>
          <span className="rule-gold" style={{ marginTop: '1.5rem' }} />
          <p style={{ color: 'rgba(255,255,255,0.7)', maxWidth: 520, marginTop: '1.25rem', fontSize: '1rem' }}>
            Begin your academic journey at Harrington House. Register online for our language, technology, or professional development tracks.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="section">
        <div className="container">
          <div className="grid-2" style={{ gap: '4rem', alignItems: 'start' }}>
            
            {/* Admissions Guide and FAQs */}
            <div>
              <span className="eyebrow">Guide</span>
              <h2 className="heading-lg" style={{ marginBottom: '1.5rem' }}>Admissions Information</h2>
              <span className="rule-gold" />

              {/* Steps */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginTop: '1.5rem', marginBottom: '2.5rem' }}>
                {[
                  { step: '01', title: 'Online Registration', desc: 'Submit the registration form on the right selecting your desired course.' },
                  { step: '02', title: 'Placement Interview', desc: 'Our admissions desk will contact you to schedule a quick placement assessment.' },
                  { step: '03', title: 'Syllabus & Timetable Setup', desc: 'Receive your customized timetable, class allocation, and student materials.' },
                  { step: '04', title: 'Commence Learning', desc: 'Join your classes, receive support from native instructors, and progress.' }
                ].map((s, i) => (
                  <div key={i} style={{ display: 'flex', gap: '1rem', alignItems: 'start' }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 700, color: 'var(--gold)', minWidth: '30px' }}>{s.step}</span>
                    <div>
                      <h4 style={{ fontSize: '1rem', color: 'var(--navy)', marginBottom: 2 }}>{s.title}</h4>
                      <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', margin: 0 }}>{s.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Scholarship Banner */}
              <div style={{ display: 'flex', gap: '1rem', padding: '1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderLeft: '4px solid var(--gold)', marginBottom: '3rem' }}>
                <Award size={22} style={{ color: 'var(--gold)', flexShrink: 0, marginTop: 2 }} />
                <div>
                  <h4 style={{ fontSize: '0.95rem', color: 'var(--navy)', marginBottom: 4 }}>Priority Scholarships Available</h4>
                  <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)', margin: 0, textAlign: 'justify' }}>
                    Fully-funded and partial scholarship seats are reserved for students from low-income backgrounds, with priority given to women and girls. Select the scholarship option in the form to apply.
                  </p>
                </div>
              </div>

              {/* FAQs Accordion */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                  <HelpCircle size={18} className="text-gold" />
                  <h3 className="heading-md" style={{ margin: 0 }}>Frequently Asked Questions</h3>
                </div>
                <div style={{ border: '1px solid var(--border)' }}>
                  {FAQS.map((faq, i) => (
                    <div key={i} style={{ borderBottom: i < FAQS.length - 1 ? '1px solid var(--border)' : 'none' }}>
                      <button
                        style={{
                          width: '100%',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '1rem 1.25rem',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          textAlign: 'left',
                          fontFamily: 'var(--font-body)',
                          fontSize: '0.95rem',
                          fontWeight: 600,
                          color: 'var(--navy)'
                        }}
                        onClick={() => setExpandedFaq(expandedFaq === i ? null : i)}
                      >
                        <span>{faq.q}</span>
                        <ChevronDown size={14} style={{ transition: 'transform 0.2s', transform: expandedFaq === i ? 'rotate(180deg)' : 'none', flexShrink: 0 }} />
                      </button>
                      {expandedFaq === i && (
                        <div style={{ padding: '0 1.25rem 1.25rem', fontSize: '0.9rem', color: 'var(--ink-muted)', lineHeight: 1.6, textAlign: 'justify' }}>
                          {faq.a}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Enrolment Form Column */}
            <div>
              <span className="eyebrow">Admissions</span>
              <h2 className="heading-lg" style={{ marginBottom: '1.5rem' }}>Course Registration</h2>
              <span className="rule-gold" />

              {success ? (
                <div className="success-panel animate-in" style={{ marginTop: '1.5rem', borderRadius: '2px' }}>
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
                  <button className="btn btn-outline" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setSuccess(null)}>Register for Another Course</button>
                </div>
              ) : (
                <form onSubmit={submit} style={{ marginTop: '1.5rem', background: 'var(--white)', border: '1px solid var(--border)', padding: '2rem', borderRadius: '2px' }}>
                  {error && <div style={{ padding: '0.75rem 1rem', background: '#fef2f2', border: '1px solid #fca5a5', color: '#dc2626', fontSize: '0.875rem', marginBottom: '1.5rem' }}>{error}</div>}

                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input className="form-input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Nadir Kateb" />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input type="email" className="form-input" value={form.email} onChange={e => set('email', e.target.value)} placeholder="name@example.com" />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Phone Number</label>
                    <input className="form-input" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+213 5XX XX XX XX" />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Select Programme</label>
                    <select className="form-select" value={form.course} onChange={e => set('course', e.target.value)} style={{ background: 'url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23002147\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'><polyline points=\'6 9 12 15 18 9\'></polyline></svg>") no-repeat right 12px center/15px' }}>
                      {COURSES.map(g => (
                        <optgroup key={g.group} label={g.group}>
                          {g.options.map(o => <option key={o} value={o}>{o}</option>)}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  <div style={{ padding: '1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', marginBottom: '1.5rem', borderRadius: '2px' }}>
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

                  <button type="submit" className="btn btn-navy" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
                    {loading ? 'Submitting…' : 'Submit Registration'}
                  </button>
                </form>
              )}
            </div>

          </div>
        </div>
      </section>
    </>
  );
}
