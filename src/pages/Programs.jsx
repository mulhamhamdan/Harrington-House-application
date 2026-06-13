import React, { useState } from 'react';
import { ChevronDown, Search, ChevronRight } from 'lucide-react';

const PROGRAMS = [
  {
    id: 'language', label: 'Language Education',
    intro: 'Informed by Dr. Kateb\'s applied linguistics research at leading European universities, our language programmes focus on strategically valuable international languages for Algerian learners, in partnership with Mindots Academy Dubai.',
    courses: [
      // English
      { name: 'Starter English', level: 'Beginner', desc: 'Foundational letters, basic vocabulary, and essential spoken greetings for learners with no prior knowledge.', lang: 'English' },
      { name: 'Elementary English', level: 'Elementary', desc: 'Core vocabulary and everyday communication where you learn to introduce yourself and engage in simple conversations.', lang: 'English' },
      { name: 'Pre-Intermediate English', level: 'Pre-Intermediate', desc: 'Basic tenses, sentence builders, and vocabulary for travel or entry-level employment.', lang: 'English' },
      { name: 'Intermediate English', level: 'Intermediate', desc: 'Grammar consolidation, broader expression, structured paragraphs and short essays.', lang: 'English' },
      { name: 'Upper-Intermediate English', level: 'Upper-Intermediate', desc: 'Academic and professional contexts, structured debates, public presentations, and standard job settings.', lang: 'English' },
      { name: 'Advanced English', level: 'Advanced', desc: 'Near-native fluency, complex writing, and understanding high-level literary and scientific texts.', lang: 'English' },
      { name: 'Business English & ESP', level: 'Professional', desc: 'Corporate communication, CV drafting, job-seeker readiness, and sector-specific terminology.', lang: 'English' },
      { name: 'General English Course', level: 'General', desc: 'Conducted by Mindots Academy, offering ample tips for speaking in English, with sessions on the four primary language skill areas: Reading, Speaking, Writing, and Listening.', lang: 'English' },
      { name: 'Business English Course', level: 'Professional', desc: 'Mindots Academy’s Business English Course offers a complete package in professional, Business English, together with elements for acquiring efficient proficiency.', lang: 'English' },
      { name: 'Speaking English Course', level: 'Speaking', desc: 'A complete intensive course based on speaking and pronunciation, allowing you to express daily needs in elaborated and proficient ways.', lang: 'English' },
      { name: 'Intensive English Course', level: 'Intensive', desc: 'Designed to unlock the key to English speaking and achieve high fluency in a short time. Provides practical classes and methods.', lang: 'English' },
      { name: 'Intensive Business English Course', level: 'Professional', desc: 'Designed for corporate teams and companies to improve business communication and presentation standards.', lang: 'English' },
      { name: 'Writing English Course', level: 'Writing', desc: 'A course based on spelling and syntax, helping you write professional English without mistakes.', lang: 'English' },
      { name: 'Oxford English Course', level: 'Advanced', desc: 'Designed by Dr. Nadir Kateb from Oxford University. Teaches popular idioms to help you speak like a native speaker faster.', lang: 'English' },
      { name: 'Corporate English Course', level: 'Professional', desc: 'Designed for companies and business groups to improve grammar, vocabulary, and corporate terminology.', lang: 'English' },
      { name: 'English Speaking Club', level: 'Club', desc: 'Practice speaking English twice weekly over coffee with no restrictions, enjoying an active schedule and building community.', lang: 'English' },

      // French
      { name: 'French Language Programme', level: 'All Levels', desc: 'Structured French literacy and professional communication, Starter through Professional.', lang: 'French' },
      { name: 'Intensive French Language Course', level: 'Intensive', desc: 'Dive into French vocabulary and grammar with intensive sessions guided by native speakers.', lang: 'French' },
      { name: 'Online French Language Course', level: 'Online', desc: 'Highly interactive online classes combining sound pronunciation patterns and conversational practice.', lang: 'French' },
      { name: 'Corporate French Language Course', level: 'Professional', desc: 'Tailored vocabulary for business negotiations, professional presentations, and corporate correspondence.', lang: 'French' },
      { name: 'French Language Course', level: 'General', desc: 'A comprehensive course to build strong grammatical foundations and expand everyday speaking fluency.', lang: 'French' },
      { name: 'Speaking French Language Course', level: 'Speaking', desc: 'Practice speaking like a native, focusing on accent, rhythm, and common idioms.', lang: 'French' },
      { name: 'French Language Class', level: 'General', desc: 'Interactive face-to-face and online lessons designed to master everyday communications.', lang: 'French' },

      // Spanish
      { name: 'General Spanish Course', level: 'General', desc: 'Learn speaking, listening, reading, writing, grammar, vocabulary, and Spanish culture.', lang: 'Spanish' },
      { name: 'Private Spanish Class', level: 'Private', desc: 'One-on-one sessions with native instructors tailored to your specific goals and pace.', lang: 'Spanish' },
      { name: 'Online Spanish Course', level: 'Online', desc: 'Flexible online learning combining rich study materials and native tutor sessions.', lang: 'Spanish' },
      { name: 'Corporate Spanish Course', level: 'Professional', desc: 'Equip your team to successfully negotiate, present, and close deals in Spanish.', lang: 'Spanish' },
      { name: 'Business Spanish Class', level: 'Professional', desc: 'Master business terminology and communication styles for professional interactions.', lang: 'Spanish' },
      { name: 'Learn Spanish Dubai', level: 'General', desc: 'Practical language instruction focusing on fast-paced conversational mastery.', lang: 'Spanish' },

      // Arabic
      { name: 'Intensive Arabic Course', level: 'Intensive', desc: 'Discover the joy of speaking Arabic fluently across different regional accents and dialects.', lang: 'Arabic' },
      { name: 'Online Arabic Course', level: 'Online', desc: 'Learn to speak Arabic online, covering Khaleeji, Lebanese, Egyptian, and other dialects.', lang: 'Arabic' },
      { name: 'Corporate Arabic Course', level: 'Professional', desc: 'Designed for corporate professionals seeking fluent and professional business Arabic.', lang: 'Arabic' },
      { name: 'Arabic Language Course', level: 'General', desc: 'Comprehensive coverage of the four main skills: listening, speaking, reading, and writing.', lang: 'Arabic' },
      { name: 'Corporate Intensive Arabic Class', level: 'Professional', desc: 'Fast-paced corporate instruction to enable fluent communication with business partners.', lang: 'Arabic' },

      // Italian
      { name: 'Intensive Italian Language Course', level: 'Intensive', desc: 'Unlock fluent conversational Italian in record time with native instructors.', lang: 'Italian' },
      { name: 'Learn Italian Language in Dubai', level: 'General', desc: 'Immerse yourself in Italian language and expression right from the beginning.', lang: 'Italian' },
      { name: 'Italian Speaking Course', level: 'Speaking', desc: 'Elevate your conversational skills and master authentic Italian expressions.', lang: 'Italian' },
      { name: 'Online Italian Course', level: 'Online', desc: 'Bringing Italy to your fingertips through flexible, expert-led online modules.', lang: 'Italian' },
      { name: 'Corporate Italian Course', level: 'Professional', desc: 'Tailored course focusing on language proficiency and cultural etiquette in business.', lang: 'Italian' },
      { name: 'Italian Language & Culture Course', level: 'General', desc: 'Explore the rich culture, history, and linguistic details of the Italian language.', lang: 'Italian' },

      // Other
      { name: 'Korean Speaking Course', level: 'General', desc: 'Authentic interactions led by native instructors for conversational fluency and cultural nuance.', lang: 'Other' },
      { name: 'Japanese Course in Dubai', level: 'General', desc: 'Learn the complex and beautiful aspects of Japanese language and culture.', lang: 'Other' },
      { name: 'Learn Portuguese in Dubai', level: 'General', desc: 'Linguistic adventure focusing on the melodic tones and everyday use of Portuguese.', lang: 'Other' },
      { name: 'Chinese Course', level: 'General', desc: 'Master conversational Mandarin, sentence structures, and Chinese business etiquette.', lang: 'Other' },
      { name: 'Tamil Language Course', level: 'General', desc: 'A warm and engaging course to learn reading, writing, and speaking this classical language.', lang: 'Other' },
      { name: 'Urdu Language Course', level: 'General', desc: 'Discover the beauty of Urdu script, pronunciation, and literature.', lang: 'Other' }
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
  const [activeLang, setActiveLang] = useState('English');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(null);

  const program = PROGRAMS.find(p => p.id === activeProgram);
  
  const coursesToFilter = activeProgram === 'language'
    ? program.courses.filter(c => c.lang === activeLang)
    : program.courses;

  const filtered = coursesToFilter.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.desc.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      {/* Page header */}
      <section 
        style={{ 
          position: 'relative', 
          background: 'url("/programs-header-bg.jpeg") center/cover no-repeat', 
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
                onClick={() => { setActiveProgram(p.id); setActiveLang('English'); setSearch(''); setExpanded(null); }}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Language sub-tabs for Language Education */}
          {activeProgram === 'language' && (
            <div className="lang-tabs">
              {['English', 'French', 'Spanish', 'Arabic', 'Italian', 'Other'].map(lang => (
                <button
                  key={lang}
                  className={`lang-tab ${activeLang === lang ? 'active' : ''}`}
                  onClick={() => { setActiveLang(lang); setSearch(''); setExpanded(null); }}
                >
                  {lang === 'Other' ? 'Other Languages' : `${lang}`}
                </button>
              ))}
            </div>
          )}

          {/* Programme intro */}
          <div style={{ background: 'var(--cream)', border: '1px solid var(--border)', borderLeft: '4px solid var(--gold)', padding: '1.5rem 2rem', marginBottom: '2.5rem' }}>
            <h2 className="heading-md" style={{ marginBottom: '0.75rem' }}>
              {activeProgram === 'language' ? `${program.label} - ${activeLang === 'Other' ? 'Other Languages' : activeLang}` : program.label}
            </h2>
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
