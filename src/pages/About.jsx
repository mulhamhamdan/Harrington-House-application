import React from 'react';
import { ChevronRight, Globe, Award } from 'lucide-react';

const values = [
  { title: 'Inclusivity', desc: 'Every learner belongs here, regardless of gender, age, or financial situation.' },
  { title: 'Excellence', desc: 'We hold our programmes, trainers, and outcomes to the highest international standards.' },
  { title: 'Empowerment', desc: 'We equip learners not just with knowledge, but with the confidence to use it.' },
  { title: 'Community', desc: 'We build ecosystems of support, mentorship, and shared purpose.' },
  { title: 'Innovation', desc: 'We continuously evolve our methods to remain relevant in a fast-changing world.' },
];

export default function About({ setTab }) {
  return (
    <>
      {/* Page header */}
      <section 
        style={{ 
          position: 'relative', 
          background: 'url("/about-header-bg.png") center/cover no-repeat', 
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
          <span className="eyebrow" style={{ color: 'var(--gold)' }}>Our Institution</span>
          <h1 className="heading-xl" style={{ color: 'white', marginTop: '0.5rem', maxWidth: 600 }}>
            About Harrington House
          </h1>
          <span className="rule-gold" style={{ marginTop: '1.5rem' }} />
        </div>
      </section>

      {/* Mission */}
      <section className="section">
        <div className="container">
          <div className="grid-2" style={{ gap: '5rem', alignItems: 'start' }}>
            <div>
              <span className="eyebrow">Our Identity</span>
              <h2 className="heading-lg" style={{ marginBottom: '1.25rem' }}>
                A Movement, Not Just an Institution
              </h2>
              <span className="rule-gold" />
              <p className="drop-cap" style={{ marginTop: '1.5rem', textAlign: 'justify' }}>
                Harrington House is more than just an educational centre; it is a movement. Located in the heart of Sidi Bel Abbes, Algeria, we open our doors to every learner, with a particular commitment to girls and young women who have been failed by conventional educational systems.
              </p>
              <p style={{ textAlign: 'justify', color: 'var(--ink-muted)' }}>
                Our mission is straightforward: to make education practical and life-changing. Every programme we design, every trainer we deploy, and every partnership we forge is guided by this core belief. There are no prerequisites for ambition.
              </p>
              <p style={{ textAlign: 'justify', color: 'var(--ink-muted)' }}>
                We are especially dedicated to reaching those who have traditionally been left behind — learners from under-resourced families, young women who dropped out of school, and individuals who never had access to a structured learning environment.
              </p>
            </div>
            <div>
              <div className="pull-quote">
                "The name 'Harrington House' carries a deliberate resonance. It evokes the tradition of great British seats of learning, conjuring an atmosphere of intellectual rigour, quiet determination, and aspirational achievement."
              </div>
              <div className="card-cream" style={{ marginTop: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                  <Globe size={20} style={{ color: 'var(--gold)' }} />
                  <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--navy)' }}>International Footprint</span>
                </div>
                <p style={{ fontSize: '0.925rem', color: 'var(--ink-muted)', textAlign: 'justify' }}>
                  Harrington House operates in close collaboration with <strong>Mindots Academy Dubai</strong>, the UAE's first digital campus. This partnership ensures our learners benefit from globally recognised methodologies and connections to international educational networks.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <hr className="section-divider" />

      {/* Founder */}
      <section className="section" style={{ background: 'var(--cream)' }}>
        <div className="container">
          <div className="text-center mb-4">
            <span className="eyebrow">Leadership</span>
            <h2 className="heading-lg">Our Founder & Head Teacher</h2>
            <span className="rule-gold center" />
          </div>

          <div style={{ maxWidth: 960, margin: '3rem auto 0' }}>
            <div style={{ display: 'flex', gap: '0', alignItems: 'stretch', flexWrap: 'wrap', border: '1px solid var(--border)', overflow: 'hidden', background: 'white' }}>

              {/* Portrait column */}
              <div style={{ flexShrink: 0, width: 300, minWidth: 260, position: 'relative', background: 'var(--navy)' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'linear-gradient(to bottom, transparent 60%, rgba(15,23,42,0.9) 100%)' }} />
                <img
                  src="/nadir-kateb.jpeg"
                  alt="Dr. Nadir Kateb, Founder & Head Teacher"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top', display: 'block', minHeight: 400 }}
                />
                {/* Name overlay at bottom of photo */}
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '1.5rem 1.25rem', zIndex: 2 }}>
                  <div style={{ width: 32, height: 3, background: 'var(--gold)', marginBottom: '0.6rem' }} />
                  <div style={{ fontFamily: 'var(--font-ui)', fontSize: '0.65rem', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'white', fontWeight: 700 }}>DR. NADIR KATEB</div>
                  <div style={{ fontFamily: 'var(--font-body)', fontStyle: 'italic', fontSize: '0.8rem', color: 'rgba(255,255,255,0.75)', marginTop: 3 }}>Founder & Head Teacher</div>
                </div>
              </div>

              {/* Content column */}
              <div style={{ flex: 1, minWidth: 280, display: 'flex', flexDirection: 'column' }}>
                {/* Gold top accent */}
                <div style={{ height: 4, background: 'var(--gold)', flexShrink: 0 }} />

                <div style={{ padding: '2.5rem 2.5rem 2rem', flex: 1 }}>
                  <p style={{ textAlign: 'justify', marginBottom: '1.25rem', lineHeight: 1.85 }}>
                    Harrington House was founded by <strong>Dr. Nadir Kateb</strong>, a distinguished linguist, applied language researcher, and university lecturer whose career has spanned institutions of international renown, including Oxford University, the University of Barcelona, and the University of Bordeaux.
                  </p>
                  <p style={{ textAlign: 'justify', color: 'var(--ink-muted)', marginBottom: '1.25rem', lineHeight: 1.85 }}>
                    With over 18 years of experience in education and language teaching across Europe, the Middle East, and North Africa, Dr. Kateb recognised a profound gap between the quality of education available in Algeria and the potential of its people.
                  </p>
                  <p style={{ textAlign: 'justify', color: 'var(--ink-muted)', lineHeight: 1.85 }}>
                    Driven by this vision, he established Harrington House as an initiative rooted in his home region, a city and province with enormous untapped intellectual capital. The centre represents his most personal and ambitious project yet: bringing world-class educational standards to those who need them most.
                  </p>
                </div>

                {/* Credentials strip */}
                <div style={{ borderTop: '1px solid var(--border)', padding: '1.25rem 2.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.6rem', background: 'var(--cream)' }}>
                  {['Oxford University', 'University of Barcelona', 'University of Bordeaux', 'Mindots Academy Dubai'].map(inst => (
                    <span key={inst} className="badge badge-navy" style={{ fontSize: '0.55rem' }}>{inst}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <hr className="section-divider" />

      {/* Core Values */}
      <section className="section">
        <div className="container">
          <div className="text-center mb-4">
            <span className="eyebrow">What Drives Us</span>
            <h2 className="heading-lg">Our Core Principles</h2>
            <span className="rule-gold center" />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', marginTop: '2.5rem', justifyContent: 'center' }}>
            {values.map((v, i) => (
              <div key={i} style={{ flex: '1 1 200px', maxWidth: 240, textAlign: 'center', padding: '2rem 1.5rem', border: '1px solid var(--border)', background: 'var(--cream)' }}>
                <div style={{ width: 40, height: 3, background: 'var(--gold)', margin: '0 auto 1.25rem' }} />
                <h3 className="heading-sm" style={{ marginBottom: '0.75rem' }}>{v.title}</h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)', margin: 0 }}>{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ background: 'var(--navy)', padding: '4rem 0' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '2rem' }}>
          <div>
            <h3 className="heading-md" style={{ color: 'white', marginBottom: '0.5rem' }}>Ready to Join Our Community?</h3>
            <p style={{ color: 'rgba(255,255,255,0.7)', margin: 0, fontSize: '0.975rem' }}>Scholarship places are available and no prior qualifications are required.</p>
            <div style={{ color: 'rgba(255,255,255,0.5)', marginTop: '0.75rem', fontSize: '0.875rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <div>
                Contact us: <a href="mailto:info@theharrington.org" style={{ color: 'var(--gold)', textDecoration: 'none' }}>info@theharrington.org</a>
              </div>
              <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', fontSize: '0.825rem', color: 'rgba(255,255,255,0.7)' }}>
                <span>Dubai: <a href="https://wa.me/971528018865" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold)', textDecoration: 'none' }}>+971 52 801 8865</a></span>
                <span>Sidi Bel Abbes: <a href="https://wa.me/213542979668" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold)', textDecoration: 'none' }}>+213 542 97 96 68</a></span>
                <span>Bordeaux: <a href="https://wa.me/33768796208" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold)', textDecoration: 'none' }}>+33 7 68 79 62 08</a></span>
              </div>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button className="btn btn-gold" onClick={() => setTab('enrol')}>Apply for Admission <ChevronRight size={14} /></button>
            <button className="btn btn-outline-white" onClick={() => setTab('programs')}>View Programmes</button>
          </div>
        </div>
      </section>
    </>
  );
}
