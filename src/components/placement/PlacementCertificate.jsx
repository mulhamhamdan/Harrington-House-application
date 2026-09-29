import React from 'react';
import { Award, Printer, ArrowRight, ShieldCheck } from 'lucide-react';
import { LEVEL_LABELS } from '../../lib/adaptivePlacementEngine.js';

export default function PlacementCertificate({ candidateData, assessmentResult, subjectLanguage = 'english', onReset, onNavigateEnrol, isRtl, t }) {
  const { studentName, studentPhone, invigilatorName, certificateCode } = candidateData;
  const { finalLevel, score, totalQuestions } = assessmentResult;
  const subjectName = subjectLanguage === 'spanish' ? 'Spanish' : subjectLanguage === 'german' ? 'German' : 'English';
  const levelInfo = LEVEL_LABELS[finalLevel] || { title: finalLevel, desc: 'Assessed CEFR Proficiency Level' };
  const percentage = Math.round((score / totalQuestions) * 100);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="certificate-print-container" style={{ maxWidth: '850px', margin: '0 auto', padding: '1rem 0' }}>
      
      {/* Action Bar (Hidden during PDF print) */}
      <div className="no-print" style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '1.5rem',
        background: 'var(--navy)',
        padding: '1rem 1.75rem',
        borderRadius: '6px',
        color: 'white',
        flexWrap: 'wrap',
        gap: '1rem',
        direction: isRtl ? 'rtl' : 'ltr'
      }}>
        <div>
          <div style={{ fontFamily: 'var(--font-ui)', fontSize: '0.72rem', color: 'var(--gold)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            {isRtl ? 'اكتمل الاختبار بنجاح' : 'Assessment Complete'}
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 600, marginTop: '2px' }}>
            {isRtl ? `المستوى المعتمد: ${levelInfo.title}` : `Official Placement Level: ${levelInfo.title}`}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button 
            onClick={handlePrint}
            className="btn btn-gold"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Printer size={16} /> {isRtl ? 'طباعة الشهادة الرسمية (PDF)' : 'Print / Export Single Page PDF'}
          </button>
          
          {onNavigateEnrol && (
            <button 
              onClick={() => onNavigateEnrol(finalLevel)}
              className="btn btn-outline-white"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              {isRtl ? 'استكمال التسجيل الآن' : 'Proceed to Enrolment'} <ArrowRight size={14} className={isRtl ? 'rtl-flip' : ''} />
            </button>
          )}
        </div>
      </div>

      {/* Official Oxford/Harrington Single-Page Printable Certificate */}
      <div className="certificate-paper" style={{
        background: '#ffffff',
        border: '10px double var(--navy)',
        padding: '2.5rem 2.25rem 2rem',
        position: 'relative',
        boxShadow: 'var(--shadow-lg)',
        color: 'var(--navy)',
        textAlign: 'center',
        direction: 'ltr', // Certificates remain in standard Oxford English formatting
        boxSizing: 'border-box',
        minHeight: '820px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}>
        {/* Inner Gold Border Accent */}
        <div style={{
          position: 'absolute',
          inset: '8px',
          border: '2px solid var(--gold)',
          pointerEvents: 'none'
        }} />

        {/* Top Header & Branding Section */}
        <div>
          {/* Official Harrington Monogram Logo */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '0.85rem' }}>
            <img 
              src="/harrington-monogram.svg" 
              alt="Harrington House Monogram Logo" 
              style={{ height: '75px', width: '75px', objectFit: 'contain' }}
            />
          </div>

          <div style={{ fontFamily: 'var(--font-ui)', fontSize: '0.8rem', letterSpacing: '0.22em', color: 'var(--gold)', textTransform: 'uppercase', fontWeight: 700 }}>
            HARRINGTON HOUSE EDUCATIONAL CENTRE
          </div>
          <div style={{ fontFamily: 'var(--font-body)', fontSize: '0.85rem', color: 'var(--ink-muted)', fontStyle: 'italic', marginTop: '3px' }}>
            Sidi Bel Abbes, Algeria • In Partnership with Mindots Academy Dubai
          </div>
          <div style={{ width: '80px', height: '3px', background: 'var(--gold)', margin: '0.85rem auto 0' }} />
        </div>

        {/* Certificate Title & Subtitle */}
        <div style={{ margin: '1rem 0' }}>
          <h1 style={{ 
            fontFamily: 'var(--font-display)', 
            fontSize: '2.25rem', 
            color: 'var(--navy)', 
            letterSpacing: '0.05em', 
            textTransform: 'uppercase',
            margin: '0.5rem 0 0.35rem'
          }}>
            Certificate of Placement
          </h1>

          <p style={{ fontFamily: 'var(--font-body)', fontSize: '0.95rem', color: 'var(--ink-muted)', fontStyle: 'italic', maxWidth: '620px', margin: '0 auto' }}>
            This official transcript certifies that the candidate has completed the invigilated {subjectName} language proficiency assessment.
          </p>
        </div>

        {/* Candidate Name Section */}
        <div style={{ margin: '1.25rem 0' }}>
          <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-ui)', color: 'var(--gold)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
            Candidate Name
          </div>
          <div style={{ 
            fontFamily: 'var(--font-display)', 
            fontSize: '2.35rem', 
            fontWeight: 700, 
            color: 'var(--navy)',
            borderBottom: '2px solid var(--border)',
            display: 'inline-block',
            padding: '0.15rem 2.25rem 0.35rem',
            marginTop: '0.35rem'
          }}>
            {studentName}
          </div>
        </div>

        {/* Assessed Level Box */}
        <div style={{
          background: 'var(--cream)',
          border: '2px solid var(--gold)',
          padding: '1.35rem 1.75rem',
          maxWidth: '520px',
          margin: '1.15rem auto',
          borderRadius: '4px'
        }}>
          <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-ui)', color: 'var(--navy)', letterSpacing: '0.2em', textTransform: 'uppercase', fontWeight: 600 }}>
            Assessed CEFR Proficiency Level
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.1rem', color: 'var(--gold)', fontWeight: 800, margin: '0.35rem 0' }}>
            {levelInfo.title}
          </div>
          <div style={{ fontSize: '0.88rem', color: 'var(--ink-muted)', fontStyle: 'italic' }}>
            {levelInfo.desc}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1.75rem', marginTop: '0.85rem', fontSize: '0.85rem', color: 'var(--navy)', fontWeight: 600 }}>
            <span>Score: {score} / {totalQuestions} ({percentage}%)</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#059669' }}>
              <ShieldCheck size={15} /> Official Verified Result
            </span>
          </div>
        </div>

        {/* Certificate Metadata Footer */}
        <div className="certificate-footer" style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(3, 1fr)', 
          gap: '1.25rem', 
          marginTop: '1.75rem', 
          paddingTop: '1.25rem',
          borderTop: '1px solid var(--border)',
          alignItems: 'end'
        }}>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: '0.68rem', fontFamily: 'var(--font-ui)', color: 'var(--gold)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Verification Code
            </div>
            <div style={{ fontSize: '0.9rem', fontFamily: 'monospace', fontWeight: 'bold', color: 'var(--navy)', marginTop: '2px' }}>
              {certificateCode}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: '2px' }}>
              Date: {new Date().toLocaleDateString('en-GB')}
            </div>
          </div>

          <div style={{ textAlign: 'center' }}>
            <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: 'var(--gold)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.35rem' }}>
              <Award size={22} />
            </div>
            <div style={{ fontSize: '0.62rem', fontFamily: 'var(--font-ui)', color: 'var(--navy)', letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 600 }}>
              Official Institutional Seal
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.88rem', fontStyle: 'italic', fontFamily: 'var(--font-display)', color: 'var(--navy)', borderBottom: '1px dashed var(--border)', paddingBottom: '4px', marginBottom: '3px' }}>
              {invigilatorName || 'Dr. Nadir Kateb'}
            </div>
            <div style={{ fontSize: '0.62rem', fontFamily: 'var(--font-ui)', color: 'var(--gold)', letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600 }}>
              Academic Director / Invigilator
            </div>
          </div>
        </div>

      </div>

      {/* Reset / Start New Test Action (Hidden during print) */}
      <div className="no-print" style={{ textAlign: 'center', marginTop: '1.5rem' }}>
        <button 
          onClick={onReset}
          className="btn btn-outline"
          style={{ padding: '0.55rem 1.35rem' }}
        >
          {isRtl ? 'إجراء اختبار جديد لطالب آخر' : 'Conduct New Assessment for Another Candidate'}
        </button>
      </div>

    </div>
  );
}
