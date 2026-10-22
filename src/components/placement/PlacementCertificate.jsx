import React, { useState } from 'react';
import { Award, Printer, ArrowRight, ShieldCheck, XCircle, CheckCircle, ChevronDown, ChevronUp, BookOpen, HelpCircle } from 'lucide-react';
import { LEVEL_LABELS } from '../../lib/adaptivePlacementEngine.js';

export default function PlacementCertificate({ candidateData, assessmentResult, reviewQuestions = [], reviewAnswers = {}, subjectLanguage = 'english', onReset, onNavigateEnrol, isRtl, t }) {
  const { studentName, studentPhone, invigilatorName, certificateCode, examDate } = candidateData;
  const { finalLevel, score, totalQuestions } = assessmentResult;
  const subjectName = subjectLanguage === 'spanish' ? 'Spanish' : subjectLanguage === 'german' ? 'German' : subjectLanguage === 'french' ? 'French' : 'English';
  const levelInfo = LEVEL_LABELS[finalLevel] || { title: finalLevel, desc: 'Assessed CEFR Proficiency Level' };
  const percentage = Math.round((score / totalQuestions) * 100);

  const [showReview, setShowReview] = useState(false);

  // Build the wrong-answers list
  const wrongAnswers = reviewQuestions.reduce((acc, q, idx) => {
    const qId = q.id ?? idx;
    const selected = reviewAnswers[qId];
    const correct = (q.correctAnswer || '').toUpperCase();
    const selectedUp = (selected || '').toUpperCase();
    if (selected && selectedUp !== correct) {
      acc.push({ q, selected: selectedUp, correct, idx });
    }
    return acc;
  }, []);

  const handlePrint = () => {
    // Set document title temporarily so the PDF filename becomes the student's name
    const originalTitle = document.title;
    const safeName = (studentName || 'Candidate').replace(/[^a-zA-Z0-9\u0600-\u06FF ]/g, '').trim();
    document.title = `${safeName} - Harrington House Placement Certificate (${certificateCode})`;
    window.print();
    // Restore original title after a short delay
    setTimeout(() => { document.title = originalTitle; }, 2000);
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
        direction: 'ltr',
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
              Date: {new Date(examDate || Date.now()).toLocaleDateString('en-GB')}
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

      {/* ─── ERROR REVIEW SECTION (Screen Only, Hidden on Print) ─── */}
      {reviewQuestions.length > 0 && (
        <div className="no-print" style={{ marginTop: '2rem', direction: isRtl ? 'rtl' : 'ltr' }}>
          
          {/* Toggle Header */}
          <button
            onClick={() => setShowReview(v => !v)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '1.1rem 1.5rem',
              background: showReview ? 'var(--navy)' : 'var(--cream)',
              border: '2px solid var(--navy)',
              borderRadius: showReview ? '8px 8px 0 0' : '8px',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{
                width: 36, height: 36, borderRadius: '50%',
                background: wrongAnswers.length > 0 ? '#FEE2E2' : '#D1FAE5',
                color: wrongAnswers.length > 0 ? '#DC2626' : '#059669',
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
              }}>
                {wrongAnswers.length > 0 ? <XCircle size={18} /> : <CheckCircle size={18} />}
              </div>
              <div style={{ textAlign: isRtl ? 'right' : 'left' }}>
                <div style={{ fontWeight: 700, fontSize: '1rem', color: showReview ? 'white' : 'var(--navy)', fontFamily: 'var(--font-display)' }}>
                  {isRtl ? 'مراجعة الأسئلة والإجابات الصحيحة' : 'Review Your Answers & Mistakes'}
                </div>
                <div style={{ fontSize: '0.8rem', color: showReview ? 'rgba(255,255,255,0.75)' : 'var(--ink-muted)', marginTop: '2px' }}>
                  {wrongAnswers.length > 0
                    ? (isRtl
                      ? `أخطأت في ${wrongAnswers.length} سؤال من أصل ${reviewQuestions.length}`
                      : `${wrongAnswers.length} incorrect out of ${reviewQuestions.length} questions`)
                    : (isRtl ? 'أجبت على جميع الأسئلة بشكل صحيح! 🎉' : 'All answers correct! Perfect score! 🎉')}
                </div>
              </div>
            </div>
            <div style={{ color: showReview ? 'var(--gold)' : 'var(--navy)', flexShrink: 0 }}>
              {showReview ? <ChevronUp size={22} /> : <ChevronDown size={22} />}
            </div>
          </button>

          {/* Review Content */}
          {showReview && (
            <div style={{
              border: '2px solid var(--navy)',
              borderTop: 'none',
              borderRadius: '0 0 8px 8px',
              overflow: 'hidden'
            }}>
              {/* Score summary bar */}
              <div style={{
                background: 'var(--cream)',
                padding: '0.85rem 1.5rem',
                display: 'flex',
                gap: '2rem',
                flexWrap: 'wrap',
                borderBottom: '1px solid var(--border)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: 600, color: '#059669' }}>
                  <CheckCircle size={16} />
                  {isRtl ? `إجابات صحيحة: ${score}` : `Correct: ${score}`}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: 600, color: '#DC2626' }}>
                  <XCircle size={16} />
                  {isRtl ? `إجابات خاطئة: ${wrongAnswers.length}` : `Wrong: ${wrongAnswers.length}`}
                </div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--navy)' }}>
                  {isRtl ? `الإجمالي: ${score} / ${reviewQuestions.length} (${percentage}%)` : `Total: ${score} / ${reviewQuestions.length} (${percentage}%)`}
                </div>
              </div>

              {/* Question-by-question review */}
              <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
                {reviewQuestions.map((q, idx) => {
                  const qId = q.id ?? idx;
                  const selected = (reviewAnswers[qId] || '').toUpperCase();
                  const correct = (q.correctAnswer || '').toUpperCase();
                  const isCorrect = selected && selected === correct;
                  const isGrammar = (q.section || '').toLowerCase().includes('grammar');
                  const bgColor = isCorrect ? '#F0FDF4' : selected ? '#FFF7F7' : '#FFFBEB';

                  return (
                    <div key={qId} style={{
                      padding: '1.25rem 1.5rem',
                      borderBottom: '1px solid var(--border)',
                      background: bgColor,
                      direction: 'ltr'
                    }}>
                      {/* Question header */}
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '0.85rem' }}>
                        <div style={{
                          width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                          background: isCorrect ? '#D1FAE5' : selected ? '#FEE2E2' : '#FEF3C7',
                          color: isCorrect ? '#059669' : selected ? '#DC2626' : '#D97706',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 700
                        }}>
                          {idx + 1}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                            <span style={{
                              display: 'inline-flex', alignItems: 'center', gap: '4px',
                              background: isGrammar ? 'rgba(30,58,138,0.08)' : 'rgba(217,119,6,0.08)',
                              color: isGrammar ? '#1E3A8A' : '#B45309',
                              padding: '0.15rem 0.5rem', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 600
                            }}>
                              {isGrammar ? <BookOpen size={11} /> : <HelpCircle size={11} />}
                              {isGrammar ? 'Grammar' : 'Vocabulary'}
                            </span>
                            {isCorrect ? (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#059669', fontSize: '0.78rem', fontWeight: 700 }}>
                                <CheckCircle size={13} /> {isRtl ? 'إجابة صحيحة' : 'Correct'}
                              </span>
                            ) : selected ? (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#DC2626', fontSize: '0.78rem', fontWeight: 700 }}>
                                <XCircle size={13} /> {isRtl ? 'إجابة خاطئة' : 'Wrong'}
                              </span>
                            ) : (
                              <span style={{ color: '#D97706', fontSize: '0.78rem', fontWeight: 700 }}>
                                {isRtl ? 'لم تتم الإجابة' : 'Not answered'}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.9rem', color: 'var(--navy)', lineHeight: 1.55, fontFamily: 'var(--font-body)' }}>
                            {q.questionText || q.cleanText}
                          </div>
                        </div>
                      </div>

                      {/* Answer options */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', marginLeft: '2.5rem' }}>
                        {Object.entries(q.options || {}).map(([key, text]) => {
                          const isThisCorrect = key.toUpperCase() === correct;
                          const isThisSelected = key.toUpperCase() === selected;
                          let bg = 'var(--white)', border = '1px solid var(--border)', color = 'var(--ink)';
                          if (isThisCorrect) { bg = '#D1FAE5'; border = '2px solid #059669'; color = '#065F46'; }
                          else if (isThisSelected && !isCorrect) { bg = '#FEE2E2'; border = '2px solid #DC2626'; color = '#7F1D1D'; }

                          return (
                            <div key={key} style={{
                              display: 'flex', alignItems: 'center', gap: '0.5rem',
                              padding: '0.45rem 0.75rem', borderRadius: '6px',
                              background: bg, border, color, fontSize: '0.83rem'
                            }}>
                              <span style={{
                                width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
                                background: isThisCorrect ? '#059669' : isThisSelected && !isCorrect ? '#DC2626' : 'var(--cream-dark)',
                                color: (isThisCorrect || (isThisSelected && !isCorrect)) ? 'white' : 'var(--navy)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '0.72rem', fontWeight: 700
                              }}>
                                {key}
                              </span>
                              <span style={{ fontWeight: isThisCorrect ? 700 : 400 }}>{text}</span>
                              {isThisCorrect && <CheckCircle size={13} style={{ marginLeft: 'auto', color: '#059669', flexShrink: 0 }} />}
                              {isThisSelected && !isCorrect && <XCircle size={13} style={{ marginLeft: 'auto', color: '#DC2626', flexShrink: 0 }} />}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bottom summary */}
              <div style={{ padding: '1rem 1.5rem', background: 'var(--cream)', textAlign: 'center', fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                {isRtl
                  ? 'لمعرفة المزيد حول أخطائك وتحسين مستواك، تواصل مع أساتذة هارينغتون هاوس.'
                  : 'For personalised feedback on your mistakes, speak with a Harrington House instructor.'}
              </div>
            </div>
          )}
        </div>
      )}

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
