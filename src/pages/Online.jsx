import React from 'react';
import { ChevronRight, Globe, Award, BookOpen, Code, MessageSquare } from 'lucide-react';

const ONLINE_COURSES = [
  {
    icon: <BookOpen size={22} />,
    title: 'Online English & French',
    desc: 'Mirroring our rigorous in-person programmes. On-demand video lessons, interactive grammar exercises, and scheduled live speaking sessions. Available Starter through Advanced, with a Business English track.',
    badges: ['All Levels', 'Live Sessions', 'Certified'],
  },
  {
    icon: <Code size={22} />,
    title: 'Online IT & Programming',
    desc: 'Project-based programming from foundational computer literacy to intermediate web development. Students submit real coding projects and receive direct tutor feedback and peer community support.',
    badges: ['Project-Based', 'Tutor Feedback', 'Portfolio'],
  },
  {
    icon: <MessageSquare size={22} />,
    title: 'Online Presentations & TOT',
    desc: 'Video speech feedback, slide design, and our flagship internationally certified Online Training of Trainers — combining self-paced modules with live video micro-teaching sessions.',
    badges: ['International Certificate', 'Micro-Teaching', 'Certified'],
  },
];

export default function Online({ setTab }) {
  return (
    <>
      {/* Page header */}
      <section 
        style={{ 
          position: 'relative', 
          background: 'url("/online-header-bg.png") center/cover no-repeat', 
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
          <span className="eyebrow" style={{ color: 'var(--gold)' }}>Distance Learning</span>
          <h1 className="heading-xl" style={{ color: 'white', marginTop: '0.5rem', maxWidth: 600 }}>
            Online Campus
          </h1>
          <span className="rule-gold" style={{ marginTop: '1.5rem' }} />
          <p style={{ color: 'rgba(255,255,255,0.7)', maxWidth: 540, marginTop: '1.25rem', fontSize: '1rem' }}>
            World-class learning, wherever you are — in Algeria, across Africa, or anywhere in the world. In full partnership with Mindots Academy Dubai.
          </p>
        </div>
      </section>

      {/* Partnership section */}
      <section className="section">
        <div className="container">
          <div className="grid-2" style={{ gap: '5rem', alignItems: 'start' }}>
            <div>
              <span className="eyebrow">Strategic Partnership</span>
              <h2 className="heading-lg" style={{ marginBottom: '1.25rem' }}>
                Mindots Academy Dubai
              </h2>
              <span className="rule-gold" />
              <p className="drop-cap" style={{ marginTop: '1.5rem', textAlign: 'justify' }}>
                Education should not stop at a postcode, a transport link, or a disability. In partnership with Mindots Academy Dubai — the UAE's first digital campus — Harrington House now offers a growing portfolio of fully online and hybrid courses accessible to all.
              </p>
              <p style={{ textAlign: 'justify', color: 'var(--ink-muted)' }}>
                Through this partnership, Harrington House online learners gain access to Mindots' extensive digital library, certified course pathways, and a global community of over 6,000 active learners across three continents.
              </p>
              <p style={{ textAlign: 'justify', color: 'var(--ink-muted)' }}>
                All certificates earned through our online campus are jointly issued by Harrington House and Mindots Academy Dubai — carrying genuine international recognition and value.
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className="card-navy" style={{ padding: '2.5rem' }}>
                <Globe size={28} style={{ color: 'var(--gold)', marginBottom: '1rem' }} />
                <h3 className="heading-sm" style={{ color: 'white', marginBottom: '0.75rem' }}>6,000+ Global Learners</h3>
                <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.925rem', margin: 0 }}>
                  Join a community spanning three continents, with learners from Algeria, the UAE, Europe, and beyond.
                </p>
              </div>
              <div className="card-cream">
                <Award size={24} style={{ color: 'var(--gold)', marginBottom: '0.75rem' }} />
                <h4 className="heading-sm" style={{ marginBottom: '0.5rem' }}>International Certification</h4>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', margin: 0 }}>
                  Dual certificates from Harrington House and Mindots Dubai — recognised by employers internationally.
                </p>
              </div>
              <div className="card-cream">
                <h4 className="heading-sm" style={{ marginBottom: '0.5rem', color: 'var(--gold)' }}>Scholarship Available</h4>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', marginBottom: '1rem' }}>
                  Selected online courses carry full or partial fee waivers for eligible learners from low-income households or remote regions.
                </p>
                <button className="btn btn-navy" onClick={() => setTab('enrol')} style={{ fontSize: '0.65rem', padding: '0.6rem 1.25rem' }}>
                  Apply for Online Scholarship <ChevronRight size={13} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <hr className="section-divider" />

      {/* Online disciplines */}
      <section className="section" style={{ background: 'var(--cream)' }}>
        <div className="container">
          <div className="text-center mb-4">
            <span className="eyebrow">Available Online</span>
            <h2 className="heading-lg">Online Disciplines</h2>
            <span className="rule-gold center" />
          </div>
          <div className="grid-3" style={{ marginTop: '2.5rem' }}>
            {ONLINE_COURSES.map((c, i) => (
              <div key={i} className="card" style={{ background: 'white' }}>
                <div style={{ color: 'var(--gold)', marginBottom: '1rem' }}>{c.icon}</div>
                <h3 className="heading-sm" style={{ marginBottom: '0.75rem' }}>{c.title}</h3>
                <p style={{ fontSize: '0.925rem', color: 'var(--ink-muted)', marginBottom: '1.25rem', textAlign: 'justify' }}>{c.desc}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {c.badges.map(b => <span key={b} className="badge">{b}</span>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section">
        <div className="container">
          <div className="text-center mb-4">
            <span className="eyebrow">Enrolment Process</span>
            <h2 className="heading-lg">How to Join the Online Campus</h2>
            <span className="rule-gold center" />
          </div>
          <div style={{ display: 'flex', gap: '2rem', marginTop: '2.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {[
              { step: '01', title: 'Apply Online', desc: 'Complete the registration form and select your preferred online programme.' },
              { step: '02', title: 'Assessment', desc: 'Take a short placement assessment to determine the ideal starting level.' },
              { step: '03', title: 'Enrol & Study', desc: 'Access your course dashboard, live sessions, and learning materials.' },
              { step: '04', title: 'Graduate', desc: 'Earn your joint Harrington House & Mindots Dubai certification.' },
            ].map((s, i) => (
              <div key={i} style={{ flex: '1 1 200px', maxWidth: 250, textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 700, color: 'var(--gold)', lineHeight: 1, marginBottom: '0.75rem' }}>{s.step}</div>
                <h4 className="heading-sm" style={{ marginBottom: '0.5rem' }}>{s.title}</h4>
                <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)', margin: 0 }}>{s.desc}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-4">
            <button className="btn btn-navy" onClick={() => setTab('enrol')}>
              Register for Online Study <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
