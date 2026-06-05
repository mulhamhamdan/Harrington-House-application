import React, { useState } from 'react';
import { ChevronDown, Search, ChevronRight } from 'lucide-react';

const PROGRAMS = [
  {
    id: 'language', label: 'Language Education',
    intro: 'Informed by Dr. Kateb\'s applied linguistics research at leading European universities, our language programmes focus on English and French, the two most strategically valuable international languages for Algerian learners.',
    courses: [
      { name: 'Starter English', level: 'Beginner', desc: 'Foundational letters, basic vocabulary, and essential spoken greetings for learners with no prior knowledge.' },
      { name: 'Elementary English', level: 'Elementary', desc: 'Core vocabulary and everyday communication where you learn to introduce yourself and engage in simple conversations.' },
      { name: 'Pre-Intermediate English', level: 'Pre-Intermediate', desc: 'Basic tenses, sentence builders, and vocabulary for travel or entry-level employment.' },
      { name: 'Intermediate English', level: 'Intermediate', desc: 'Grammar consolidation, broader expression, structured paragraphs and short essays.' },
      { name: 'Upper-Intermediate English', level: 'Upper-Intermediate', desc: 'Academic and professional contexts, structured debates, public presentations, and standard job settings.' },
      { name: 'Advanced English', level: 'Advanced', desc: 'Near-native fluency, complex writing, and understanding high-level literary and scientific texts.' },
      { name: 'Business English & ESP', level: 'Professional', desc: 'Corporate communication, CV drafting, job-seeker readiness, and sector-specific terminology.' },
      { name: 'French Language Programme', level: 'All Levels', desc: 'Structured French literacy and professional communication, Starter through Professional.' },
    ]
  },
  {
    id: 'it', label: 'IT & Digital Skills',
    intro: 'Digital skills are essential in the modern economy. Our programmes address the technology gender gap and equip learners with practical, industry-relevant computing and programming knowledge.',
    courses: [
      { name: 'Digital Literacy Foundations', level: 'Beginner', desc: 'Computer basics, operating systems, internet, email, and productivity tools.' },
      { name: 'Introduction to Programming', level: 'Beginner', desc: 'Learn core concepts like variables, loops, conditions, and functions using visual, beginner-friendly languages.' },
      { name: 'Web Development Essentials', level: 'Intermediate', desc: 'Structure and design of standard websites using HTML5, CSS3, and basic JavaScript.' },
      { name: 'Advanced Programming', level: 'Advanced', desc: 'Object-oriented programming, algorithms, and building desktop or mobile applications.' },
      { name: 'ICDL Certification Preparation', level: 'Certification', desc: 'International Computer Driving Licence track, the globally recognised computer examination.' },
    ]
  },
  {
    id: 'speaking', label: 'Public Speaking',
    intro: 'One of the most neglected and most powerful skills in traditional education. Drawing on applied linguistics, rhetoric, and performance coaching to build absolute communication confidence.',
    courses: [
      { name: 'Presentation Skills & Public Speaking', level: 'All Levels', desc: 'Overcome fear, design logical outlines, use voice modulation and body language. Includes video analysis sessions.' },
    ]
  },
  {
    id: 'tot', label: 'Training of Trainers',
    intro: 'A globally recognised TOT methodology. Equips participants not only with subject knowledge but with advanced pedagogical facilitation techniques to become professional trainers.',
    courses: [
      { name: 'Training of Trainers (TOT)', level: 'Professional', desc: 'Learn to design syllabi, deliver workshops, lead group dynamics, and mentor adult learners to become internationally certified.' },
    ]
  },
  {
    id: 'teacher', label: 'Teacher Training',
    intro: 'Delivered in partnership with Mindots Academy Dubai. Covers lesson planning, classroom management, student assessment, and embedding educational technologies in teaching practice.',
    courses: [
      { name: 'Teacher Training Programme', level: 'Certification', desc: 'Complete certification for careers in schools, academies, or language centres. Priority placement available.' },
    ]
  },
];

export default function Programs({ setTab }) {
  const [activeProgram, setActiveProgram] = useState('language');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(null);

  const program = PROGRAMS.find(p => p.id === activeProgram);
  const filtered = program.courses.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.desc.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      {/* Page header */}
      <section style={{ background: 'var(--navy)', padding: '5rem 0 4rem', borderBottom: '3px solid var(--gold)' }}>
        <div className="container">
          <span className="eyebrow" style={{ color: 'var(--gold)' }}>Academic Catalogue</span>
          <h1 className="heading-xl" style={{ color: 'white', marginTop: '0.5rem', maxWidth: 600 }}>
            Programmes &amp; Courses
          </h1>
          <span className="rule-gold" style={{ marginTop: '1.5rem' }} />
          <p style={{ color: 'rgba(255,255,255,0.7)', maxWidth: 520, marginTop: '1.25rem', fontSize: '1rem' }}>
            Five academic programmes spanning language, technology, communication, and professional training, all informed by internationally recognised frameworks.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {/* Programme tabs */}
          <div className="program-tabs">
            {PROGRAMS.map(p => (
              <button
                key={p.id}
                className={`program-tab ${activeProgram === p.id ? 'active' : ''}`}
                onClick={() => { setActiveProgram(p.id); setSearch(''); setExpanded(null); }}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Programme intro */}
          <div style={{ background: 'var(--cream)', border: '1px solid var(--border)', borderLeft: '4px solid var(--gold)', padding: '1.5rem 2rem', marginBottom: '2.5rem' }}>
            <h2 className="heading-md" style={{ marginBottom: '0.75rem' }}>{program.label}</h2>
            <p style={{ color: 'var(--ink-muted)', margin: 0, fontSize: '0.975rem' }}>{program.intro}</p>
          </div>

          {/* Search */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <h3 className="heading-sm" style={{ color: 'var(--ink-muted)' }}>
              {filtered.length} Course{filtered.length !== 1 ? 's' : ''} Available
            </h3>
            <div style={{ position: 'relative', maxWidth: 320 }}>
              <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-light)' }} />
              <input
                type="text"
                placeholder="Search courses..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '2.25rem', fontSize: '0.9rem' }}
              />
            </div>
          </div>

          {/* Course accordion */}
          <div style={{ border: '1px solid var(--border)' }}>
            {filtered.length === 0 && (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
                No courses match "{search}".
              </div>
            )}
            {filtered.map((c, i) => (
              <div key={i} className="accordion-item" style={{ borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none' }}>
                <button
                  className="accordion-trigger"
                  style={{ padding: '1.25rem 1.5rem' }}
                  onClick={() => setExpanded(expanded === i ? null : i)}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span className="badge">{c.level}</span>
                    <span style={{ fontFamily: 'var(--font-body)', fontWeight: 600 }}>{c.name}</span>
                  </span>
                  <ChevronDown size={16} style={{ transition: 'transform 0.2s', transform: expanded === i ? 'rotate(180deg)' : 'none', flexShrink: 0 }} />
                </button>
                {expanded === i && (
                  <div className="accordion-body animate-in" style={{ padding: '0 1.5rem 1.5rem' }}>
                    <p style={{ marginBottom: '1rem' }}>{c.desc}</p>
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                      <span className="badge badge-navy">Mindots Certified</span>
                      <span className="badge">Scholarship Eligible</span>
                      <span className="badge">In-Person &amp; Online</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Enrol CTA */}
          <div style={{ marginTop: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem', padding: '2rem', background: 'var(--cream)', border: '1px solid var(--border)' }}>
            <div>
              <h4 className="heading-sm" style={{ marginBottom: '0.35rem' }}>Ready to enrol?</h4>
              <p style={{ color: 'var(--ink-muted)', margin: 0, fontSize: '0.9rem' }}>Register online or visit us in Sidi Bel Abbes. Scholarship places available.</p>
              <div style={{ color: 'var(--ink-muted)', marginTop: '0.5rem', fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <div>
                  Questions? Email us at <a href="mailto:info@theharrington.org" style={{ color: 'var(--gold)', textDecoration: 'none' }}>info@theharrington.org</a>
                </div>
                <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', fontSize: '0.825rem', color: 'var(--ink-muted)' }}>
                  <span>Dubai: <a href="https://wa.me/971528018865" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--navy)', textDecoration: 'none', fontWeight: 500 }}>+971 52 801 8865</a></span>
                  <span>Sidi Bel Abbes: <a href="https://wa.me/213542979668" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--navy)', textDecoration: 'none', fontWeight: 500 }}>+213 542 97 96 68</a></span>
                  <span>Bordeaux: <a href="https://wa.me/33768796208" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--navy)', textDecoration: 'none', fontWeight: 500 }}>+33 7 68 79 62 08</a></span>
                </div>
              </div>
            </div>
            <button className="btn btn-navy" onClick={() => setTab('enrol')}>
              Apply Now <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
