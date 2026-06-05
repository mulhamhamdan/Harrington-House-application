import React from 'react';
import { GraduationCap, BookOpen, Globe, Users, Award, ChevronRight } from 'lucide-react';

export default function Welcome({ setTab }) {
  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="container">
          <div style={{ maxWidth: 680 }}>
            <span className="eyebrow hero-eyebrow">Harrington House Educational Centre</span>
            <h1 className="heading-xl" style={{ color: 'white', marginBottom: '1.5rem' }}>
              Where Ambition<br />Meets Excellence
            </h1>
            <p className="hero-lead">
              We are a world-class educational institution in Sidi Bel Abbes, Algeria, providing internationally certified language, technology, and professional programmes to learners who deserve the very best.
            </p>
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-gold" onClick={() => setTab('programs')}>
                Explore Programmes <ChevronRight size={14} />
              </button>
              <button className="btn btn-outline-white" onClick={() => setTab('enrol')}>
                Apply for Admission
              </button>
            </div>

            <div className="stat-row">
              <div className="stat-item">
                <div className="stat-num">5</div>
                <div className="stat-label">Academic Programmes</div>
              </div>
              <div className="stat-item">
                <div className="stat-num">20+</div>
                <div className="stat-label">Course Levels</div>
              </div>
              <div className="stat-item">
                <div className="stat-num">2</div>
                <div className="stat-label">International Partners</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Gold divider band */}
      <div style={{ background: 'var(--gold)', padding: '1rem 2rem' }}>
        <div className="container">
          <p style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: '1.1rem', color: 'white', textAlign: 'center', margin: 0 }}>
            "Intellectual Rigour · Quiet Determination · Aspirational Achievement"
          </p>
        </div>
      </div>

      {/* Introduction */}
      <section className="section" style={{ background: 'var(--white)' }}>
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'start', gap: '5rem' }}>
            <div>
              <span className="eyebrow">Our Purpose</span>
              <h2 className="heading-lg" style={{ marginBottom: '1.5rem' }}>
                Education as a Fundamental Human Right
              </h2>
              <span className="rule-gold" />
              <p className="drop-cap" style={{ marginTop: '1.5rem', textAlign: 'justify' }}>
                Harrington House is more than just an educational centre; it is a movement. Located in the heart of Sidi Bel Abbes, we open our doors to every learner regardless of background, with a particular commitment to girls and young women who have been failed by conventional systems.
              </p>
              <p style={{ textAlign: 'justify', color: 'var(--ink-muted)' }}>
                We believe that a single course, a single skill, or a single moment of empowerment can change the trajectory of an entire life. Fluency in an international language and digital literacy are no longer luxuries; they are survival skills in the twenty-first century.
              </p>
              <button className="btn btn-navy mt-4" onClick={() => setTab('about')}>
                Read Our Story <ChevronRight size={14} />
              </button>
            </div>

            {/* Image and Founder card */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
              <div style={{ width: '100%', borderRadius: '4px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.08)' }}>
                <img src="/purpose-image.png" alt="Our Purpose at Harrington House" style={{ width: '100%', display: 'block', objectFit: 'cover', maxHeight: '350px' }} />
              </div>

              <div>
                <div className="pull-quote">
                "I have taught at Oxford, collaborated with colleagues in Barcelona and Bordeaux, and trained hundreds of educators. Yet nothing has moved me more profoundly than the work we are building together at Harrington House."
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem', background: 'var(--cream)', border: '1px solid var(--border)' }}>
                <div style={{ width: 56, height: 56, borderRadius: '50%', border: '2px solid var(--gold)', overflow: 'hidden', flexShrink: 0 }}>
                  <img src="/nadir-kateb.jpeg" alt="Dr Nadir Kateb" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }} />
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-ui)', fontSize: '0.75rem', letterSpacing: '0.1em', color: 'var(--navy)', fontWeight: 600 }}>DR. NADIR KATEB</div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: '0.875rem', color: 'var(--ink-muted)', fontStyle: 'italic', marginTop: 2 }}>Founder & Head Teacher</div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: '0.8rem', color: 'var(--ink-light)', marginTop: 2 }}>Oxford · Barcelona · Bordeaux · Dubai</div>
                </div>
              </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Programmes overview */}
      <section className="section" style={{ background: 'var(--cream)' }}>
        <div className="container">
          <div className="text-center mb-4">
            <span className="eyebrow">What We Offer</span>
            <h2 className="heading-lg">Five Pillars of Academic Excellence</h2>
            <span className="rule-gold center" />
          </div>
          <div className="grid-3" style={{ marginTop: '2.5rem' }}>
            {[
              { icon: <BookOpen size={24} />, title: 'Language Education', desc: 'English & French from Starter to Advanced, Business English, and sector-specific ESP modules.' },
              { icon: <Globe size={24} />, title: 'IT & Digital Skills', desc: 'Computer literacy, programming fundamentals, web development, and ICDL certification.' },
              { icon: <Users size={24} />, title: 'Public Speaking', desc: 'Rhetoric, presentation design, voice modulation, and confident communication in professional settings.' },
              { icon: <Award size={24} />, title: 'Training of Trainers', desc: 'Our internationally certified TOT methodology helps you become a qualified professional educator.' },
              { icon: <GraduationCap size={24} />, title: 'Teacher Training', desc: 'Full certification in pedagogical methods, classroom management, and educational technology.' },
              { icon: <Globe size={24} />, title: 'Online Campus', desc: 'Hybrid and fully online programmes via Mindots Academy Dubai, accessible across Algeria.' },
            ].map((p, i) => (
              <div key={i} className="card" style={{ background: 'white' }}>
                <div style={{ color: 'var(--gold)', marginBottom: '1rem' }}>{p.icon}</div>
                <h3 className="heading-sm" style={{ marginBottom: '0.75rem' }}>{p.title}</h3>
                <p style={{ fontSize: '0.925rem', color: 'var(--ink-muted)', marginBottom: '1rem' }}>{p.desc}</p>
                <button
                  onClick={() => setTab(p.title === 'Online Campus' ? 'online' : 'programs')}
                  style={{ fontFamily: 'var(--font-ui)', fontSize: '0.65rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--gold)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: 4 }}
                >
                  Learn more <ChevronRight size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA band */}
      <section style={{ 
        position: 'relative',
        background: 'url(/cta-image.png) center/cover no-repeat',
        padding: '6rem 0'
      }}>
        {/* Dark overlay */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'linear-gradient(to bottom, rgba(15, 23, 42, 0.85), rgba(15, 23, 42, 0.95))' }} />
        
        <div className="container text-center" style={{ position: 'relative', zIndex: 1 }}>
          <span className="eyebrow" style={{ color: 'var(--gold)' }}>Open Admissions</span>
          <h2 className="heading-lg" style={{ color: 'white', margin: '1rem 0 0.75rem' }}>
            Your Journey Begins Here
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.7)', maxWidth: 500, margin: '0 auto 2rem', fontSize: '1rem' }}>
            Scholarship places are available for eligible learners. Apply today, as no prior qualifications are required.
          </p>
          <div className="flex justify-center gap-2 flex-wrap">
            <button className="btn btn-gold" onClick={() => setTab('enrol')}>Apply Now</button>
            <button className="btn btn-outline-white" onClick={() => setTab('volunteer')}>Volunteer With Us</button>
          </div>
          <div style={{ color: 'rgba(255,255,255,0.5)', marginTop: '2.5rem', fontSize: '0.875rem', display: 'flex', flexDirection: 'column', gap: '0.6rem', alignItems: 'center' }}>
            <div>
              Have questions? Contact us directly at <a href="mailto:info@theharrington.org" style={{ color: 'var(--gold)', textDecoration: 'none' }}>info@theharrington.org</a>
            </div>
            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', justifyContent: 'center', fontSize: '0.825rem', color: 'rgba(255,255,255,0.7)' }}>
              <span>Dubai: <a href="https://wa.me/971528018865" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold)', textDecoration: 'none' }}>+971 52 801 8865</a></span>
              <span>Sidi Bel Abbes: <a href="https://wa.me/213542979668" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold)', textDecoration: 'none' }}>+213 542 97 96 68</a></span>
              <span>Bordeaux: <a href="https://wa.me/33768796208" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold)', textDecoration: 'none' }}>+33 7 68 79 62 08</a></span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
