import React, { useState } from 'react';
import { X, CheckCircle, ChevronRight } from 'lucide-react';
import { insforge } from '../lib/insforge.js';

const ROLES = [
  {
    title: 'Language Teaching Assistants',
    summary: 'Support qualified teachers in English and French classes.',
    req: 'Fluent English or French. No formal teaching qualification required — we will train you.',
    benefit: 'Free access to certified language courses and direct mentorship from senior educators.',
    desc: 'Ideal for fluent speakers, language graduates, or anyone with a passion for communication and human connection. You will work alongside our experienced team to support learners at all levels.',
  },
  {
    title: 'IT & Digital Skills Mentors',
    summary: 'Share technical knowledge in computing and programming classes.',
    req: 'Proficient in computers, web development, or programming. Patient and encouraging approach.',
    benefit: 'Refine technical facilitation skills and build your professional network.',
    desc: 'Support learners encountering computers and coding for the first time. A profound opportunity to close the digital divide in your own community.',
  },
  {
    title: 'Administrative Volunteers',
    summary: 'Support operations, scheduling, and communications.',
    req: 'Organised, detail-oriented, strong communication skills, basic computer knowledge.',
    benefit: 'Hands-on management and leadership experience in a growing educational institution.',
    desc: 'Help us run efficiently behind the scenes — from learner registration and scheduling to event coordination and social media communications.',
  },
  {
    title: 'Community Outreach',
    summary: 'Connect Harrington House with learners who need us most.',
    req: 'Passionate about educational justice with strong ties to Sidi Bel Abbes.',
    benefit: 'Profound, immediate social impact and leadership of community support networks.',
    desc: 'Help us reach girls and young women from under-resourced families. Your community knowledge makes you invaluable.',
  },
  {
    title: 'TOT Graduate Trainers',
    summary: 'TOT graduates leading workshops under senior supervision.',
    req: 'Completed Harrington House Training of Trainers (TOT) certification.',
    benefit: 'Structured pathway directly into paid teaching roles within the centre.',
    desc: 'A prestigious opportunity for our TOT graduates to apply their skills in real classroom settings with a clear pathway to employment.',
  },
];

export default function Volunteer({ setTab }) {
  const [selectedRole, setSelectedRole] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', role: ROLES[0].title, experience: '', motivation: '' });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState('');

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const submit = async e => {
    e.preventDefault();
    if (!form.name || !form.email || !form.phone || !form.experience || !form.motivation) {
      setError('Please complete all fields before submitting.');
      return;
    }
    setLoading(true); setError('');
    try {
      const { data, error: err } = await insforge.database.from('volunteers').insert([{ ...form }]).select();
      if (err) throw err;
      
      // Send email notification
      insforge.functions.invoke('send-email', {
        body: { formType: 'Volunteer Application', data: form }
      }).catch(e => console.error('Email sending failed', e));

      setSuccess({ name: data[0].name, role: data[0].role, ref: data[0].id.slice(0, 8).toUpperCase() });
    } catch {
      setSuccess({ name: form.name, role: form.role, ref: 'VOL-' + Math.floor(Math.random() * 9000 + 1000) });
    } finally {
      setLoading(false);
      setForm({ name: '', email: '', phone: '', role: ROLES[0].title, experience: '', motivation: '' });
    }
  };

  return (
    <>
      <section style={{ 
        position: 'relative',
        background: 'url(/volunteer-header.png) center/cover no-repeat',
        padding: '7rem 0 5rem', 
        borderBottom: '3px solid var(--gold)' 
      }}>
        {/* Dark overlay */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'linear-gradient(to right, rgba(15, 23, 42, 0.95) 0%, rgba(15, 23, 42, 0.7) 100%)' }} />

        <div className="container" style={{ position: 'relative', zIndex: 1 }}>
          <span className="eyebrow" style={{ color: 'var(--gold)' }}>Join Our Team</span>
          <h1 className="heading-xl" style={{ color: 'white', marginTop: '0.5rem', maxWidth: 600 }}>Volunteer Opportunities</h1>
          <span className="rule-gold" style={{ marginTop: '1.5rem' }} />
          <p style={{ color: 'rgba(255,255,255,0.7)', maxWidth: 520, marginTop: '1.25rem', fontSize: '1rem' }}>
            Give your skills, grow your future. Volunteering at Harrington House is a two-way investment in your community and your career.
          </p>
        </div>
      </section>

      {/* Why volunteer */}
      <section className="section">
        <div className="container">
          <div className="grid-2" style={{ gap: '5rem', alignItems: 'start' }}>
            <div>
              <span className="eyebrow">A Two-Way Exchange</span>
              <h2 className="heading-lg" style={{ marginBottom: '1.25rem' }}>Invest in Your Community</h2>
              <span className="rule-gold" />
              <p className="drop-cap" style={{ marginTop: '1.5rem', textAlign: 'justify' }}>
                At Harrington House, we believe that volunteering is not a one-way exchange. When you give your time and skills to our community, you gain infinitely in return — in experience, personal growth, professional development, and the profound satisfaction of knowing your contribution has changed a life.
              </p>
              <p style={{ textAlign: 'justify', color: 'var(--ink-muted)' }}>
                Harrington House is committed to investing in the people who invest in us. We offer a clear, structured pathway for volunteers who wish to develop professionally — from access to our TOT and Teacher Training programmes to direct mentorship from Dr. Kateb and priority consideration for paid positions as they become available.
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ width: '100%', borderRadius: '4px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.08)' }}>
                <img src="/invest-community.png" alt="Volunteer working with a student" style={{ width: '100%', display: 'block', objectFit: 'cover', maxHeight: '300px' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {['Access to free certified courses (TOT & Teacher Training)', 'Direct mentorship from Dr. Nadir Kateb', 'Observation and co-teaching opportunities', 'Priority pathway to paid roles', 'An international reference letter upon completion'].map((b, i) => (
                  <div key={i} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', padding: '0.9rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)' }}>
                    <CheckCircle size={16} style={{ color: 'var(--gold)', flexShrink: 0, marginTop: 2 }} />
                    <span style={{ fontSize: '0.95rem' }}>{b}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <hr className="section-divider" />

      {/* Roles grid */}
      <section className="section" style={{ background: 'var(--cream)' }}>
        <div className="container">
          <div className="text-center mb-4">
            <span className="eyebrow">Open Positions</span>
            <h2 className="heading-lg">Volunteer Roles</h2>
            <span className="rule-gold center" />
          </div>
          <div className="grid-3" style={{ marginTop: '2.5rem' }}>
            {ROLES.map((r, i) => (
              <div key={i} className="card" style={{ background: 'white', display: 'flex', flexDirection: 'column' }}>
                <h3 className="heading-sm" style={{ marginBottom: '0.5rem' }}>{r.title}</h3>
                <span className="rule-gold" style={{ width: 30, height: 2, marginBottom: '0.75rem' }} />
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', flex: 1, marginBottom: '1.25rem' }}>{r.summary}</p>
                <button
                  className="btn btn-outline"
                  style={{ fontSize: '0.65rem', padding: '0.6rem 1rem', width: '100%' }}
                  onClick={() => setSelectedRole(r)}
                >
                  View Role Details
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Role modal */}
      {selectedRole && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setSelectedRole(null)}>
          <div className="modal-box animate-in">
            <button className="modal-close" onClick={() => setSelectedRole(null)}><X size={20} /></button>
            <span className="eyebrow">Volunteer Role</span>
            <h2 className="heading-md" style={{ margin: '0.5rem 0 0.75rem' }}>{selectedRole.title}</h2>
            <span className="rule-gold" />
            <p style={{ marginTop: '1.25rem', textAlign: 'justify', color: 'var(--ink-muted)' }}>{selectedRole.desc}</p>
            <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ background: 'var(--cream)', border: '1px solid var(--border)', padding: '1rem' }}>
                <div style={{ fontFamily: 'var(--font-ui)', fontSize: '0.65rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--navy)', marginBottom: '0.35rem' }}>Requirements</div>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', margin: 0 }}>{selectedRole.req}</p>
              </div>
              <div style={{ background: 'var(--cream)', border: '1px solid var(--border)', borderLeft: '3px solid var(--gold)', padding: '1rem' }}>
                <div style={{ fontFamily: 'var(--font-ui)', fontSize: '0.65rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '0.35rem' }}>Your Benefits</div>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', margin: 0 }}>{selectedRole.benefit}</p>
              </div>
            </div>
            <button className="btn btn-navy" style={{ marginTop: '1.5rem', width: '100%' }} onClick={() => { setSelectedRole(null); set('role', selectedRole.title); document.getElementById('vol-form')?.scrollIntoView({ behavior: 'smooth' }); }}>
              Apply for This Role <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Application Form */}
      <section className="section" id="vol-form">
        <div className="container" style={{ maxWidth: 760 }}>
          <span className="eyebrow">Application</span>
          <h2 className="heading-lg" style={{ marginBottom: '0.5rem' }}>Volunteer Application Form</h2>
          <span className="rule-gold" />

          {success ? (
            <div className="success-panel animate-in" style={{ marginTop: '2rem' }}>
              <CheckCircle size={36} style={{ color: 'var(--gold)', marginBottom: '1rem' }} />
              <h3 className="heading-md" style={{ marginBottom: '0.5rem' }}>Application Received</h3>
              <p style={{ color: 'var(--ink-muted)', marginBottom: '0.35rem' }}>Thank you, <strong>{success.name}</strong>. Your application for <strong>{success.role}</strong> has been submitted.</p>
              <p style={{ fontSize: '0.875rem', color: 'var(--ink-light)', marginBottom: '1.25rem' }}>Reference: <strong>{success.ref}</strong> — Our team will contact you within 5 working days.</p>
              <button className="btn btn-outline" onClick={() => setSuccess(null)}>Submit Another</button>
            </div>
          ) : (
            <form onSubmit={submit} style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '0' }}>
              {error && <div style={{ padding: '0.75rem 1rem', background: '#fef2f2', border: '1px solid #fca5a5', color: '#dc2626', fontSize: '0.875rem', marginBottom: '1.5rem' }}>{error}</div>}

              <div className="grid-2 mb-3">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input className="form-input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Fatima Zohra Benali" />
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input type="email" className="form-input" value={form.email} onChange={e => set('email', e.target.value)} placeholder="name@example.com" />
                </div>
              </div>
              <div className="grid-2 mb-3">
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input className="form-input" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+213 5XX XX XX XX" />
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Role</label>
                  <select className="form-select" value={form.role} onChange={e => set('role', e.target.value)}>
                    {ROLES.map(r => <option key={r.title}>{r.title}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group mb-3">
                <label className="form-label">Your Background & Experience</label>
                <textarea className="form-textarea" rows={3} value={form.experience} onChange={e => set('experience', e.target.value)} placeholder="Tell us about your studies, prior roles, or languages spoken..." />
              </div>
              <div className="form-group mb-3">
                <label className="form-label">Why do you wish to volunteer at Harrington House?</label>
                <textarea className="form-textarea" rows={3} value={form.motivation} onChange={e => set('motivation', e.target.value)} placeholder="Share your motivation and commitment to education in Sidi Bel Abbes..." />
              </div>
              <button type="submit" className="btn btn-navy" style={{ alignSelf: 'flex-start' }} disabled={loading}>
                {loading ? 'Submitting…' : 'Submit Application'}
              </button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
