import React from 'react';
import { Award, Printer, ArrowRight, CheckCircle2 } from 'lucide-react';
import { LEVEL_LABELS } from '../../lib/adaptivePlacementEngine.js';

export default function PlacementCertificate({ candidateData, assessmentResult, onReset, onNavigateEnrol, isRtl, t }) {
  const { studentName, studentPhone, invigilatorName, certificateCode } = candidateData;
  const { finalLevel, score, totalQuestions, attemptsHistory } = assessmentResult;
  const levelInfo = LEVEL_LABELS[finalLevel] || { title: finalLevel, desc: 'Assessed CEFR Proficiency Level' };
  const percentage = Math.round((score / totalQuestions) * 100);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={{ maxWidth: '850px', margin: '0 auto', padding: '1.5rem 0' }}>
      
      {/* Action Bar (Hidden during print) */}
      <div className="no-print" style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '2rem',
        background: 'var(--navy)',
        padding: '1.25rem 2rem',
        borderRadius: '4px',
        color: 'white',
        flexWrap: 'wrap',
        gap: '1rem',
        direction: isRtl ? 'rtl' : 'ltr'
      }}>
        <div>
          <div style={{ fontFamily: 'var(--font-ui)', fontSize: '0.75rem', color: 'var(--gold)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            {isRtl ? 'اكتمل الاختبار بنجاح' : 'Assessment Complete'}
          </div>
          <div style={{ fontSize: '1.1rem', fontWeight: 600, marginTop: '2px' }}>
            {isRtl ? `المستوى المعتمد: ${levelInfo.title}` : `Official Placement Level: ${levelInfo.title}`}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button 
            onClick={handlePrint}
            className="btn btn-gold"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Printer size={16} /> {isRtl ? 'طباعة الشهادة الرسمية' : 'Print Certificate'}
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

      {/* Official Oxford Certificate Area */}
      <div className="certificate-paper" style={{
        background: 'var(--white)',
        border: '12px double var(--navy)',
        padding: '3.5rem 3rem',
        position: 'relative',
        boxShadow: 'var(--shadow-lg)',
        color: 'var(--navy)',
        textAlign: 'center',
        direction: 'ltr' // Certificates remain in standard Oxford English formatting
      }}>
        {/* Inner Gold Border Accent */}
        <div style={{
          position: 'absolute',
          inset: '8px',
          border: '2px solid var(--gold)',
          pointerEvents: 'none'
        }} />

        {/* Header Branding */}
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ fontFamily: 'var(--font-ui)', fontSize: '0.75rem', letterSpacing: '0.25em', color: 'var(--gold)', textTransform: 'uppercase', fontWeight: 600 }}>
            HARRINGTON HOUSE EDUCATIONAL CENTRE
          </div>
          <div style={{ fontFamily: 'var(--font-body)', fontSize: '0.85rem', color: 'var(--ink-muted)', fontStyle: 'italic', marginTop: '4px' }}>
            Sidi Bel Abbes, Algeria • In Partnership with Mindots Academy Dubai
          </div>
          <div style={{ width: '80px', height: '3px', background: 'var(--gold)', margin: '1rem auto' }} />
        </div>

        {/* Certificate Title */}
        <h1 style={{ 
          fontFamily: 'var(--font-display)', 
          fontSize: '2.4rem', 
          color: 'var(--navy)', 
          letterSpacing: '0.05em', 
          textTransform: 'uppercase',
          margin: '1.5rem 0 0.5rem'
        }}>
          Certificate of Placement
        </h1>

        <p style={{ fontFamily: 'var(--font-body)', fontSize: '1rem', color: 'var(--ink-muted)', fontStyle: 'italic', marginBottom: '2rem' }}>
          This official transcript certifies that the candidate has completed the invigilated English language proficiency assessment.
        </p>

        {/* Student Name */}
        <div style={{ margin: '2.5rem 0' }}>
          <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-ui)', color: 'var(--gold)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
            Candidate Name
          </div>
          <div style={{ 
            fontFamily: 'var(--font-display)', 
            fontSize: '2.6rem', 
            fontWeight: 700, 
            color: 'var(--navy)',
            borderBottom: '2px solid var(--border)',
            display: 'inline-block',
            padding: '0.25rem 2.5rem 0.5rem',
            marginTop: '0.5rem'
          }}>
            {studentName}
          </div>
        </div>

        {/* Placed Level Box */}
        <div style={{
          background: 'var(--cream)',
          border: '2px solid var(--gold)',
          padding: '1.75rem',
          maxWidth: '550px',
          margin: '2rem auto',
          borderRadius: '4px'
        }}>
          <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-ui)', color: 'var(--navy)', letterSpacing: '0.2em', textTransform: 'uppercase' }}>
            Assessed CEFR Proficiency Level
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', color: 'var(--gold)', fontWeight: 700, margin: '0.4rem 0' }}>
            {levelInfo.title}
          </div>
          <div style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', fontStyle: 'italic' }}>
            {levelInfo.desc}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginTop: '1rem', fontSize: '0.85rem', color: 'var(--navy)', fontWeight: 600 }}>
            <span>Score: {score} / {totalQuestions} ({percentage}%)</span>
            <span>Status: Verified Verified</span>
          </div>
        </div>

        {/* Certificate Metadata Footer */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(3, 1fr)', 
          gap: '1.5rem', 
          marginTop: '3.5rem', 
          paddingTop: '2rem',
          borderTop: '1px solid var(--border)',
          alignItems: 'end'
        }}>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-ui)', color: 'var(--gold)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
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
            <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--gold)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.5rem' }}>
              <Award size={26} />
            </div>
            <div style={{ fontSize: '0.65rem', fontFamily: 'var(--font-ui)', color: 'var(--navy)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
              Official Institutional Seal
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.8rem', fontStyle: 'italic', fontFamily: 'var(--font-display)', color: 'var(--navy)', borderBottom: '1px dashed var(--border)', paddingBottom: '4px', marginBottom: '4px' }}>
              {invigilatorName || 'Dr. Nadir Kateb'}
            </div>
            <div style={{ fontSize: '0.65rem', fontFamily: 'var(--font-ui)', color: 'var(--gold)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Academic Director / Invigilator
            </div>
          </div>
        </div>

      </div>

      {/* Reset / Start New Test Action (No-print) */}
      <div className="no-print" style={{ textAlign: 'center', marginTop: '2rem' }}>
        <button 
          onClick={onReset}
          className="btn btn-outline"
          style={{ padding: '0.6rem 1.5rem' }}
        >
          {isRtl ? 'إجراء اختبار جديد لطالب آخر' : 'Conduct New Assessment for Another Candidate'}
        </button>
      </div>

    </div>
  );
}
