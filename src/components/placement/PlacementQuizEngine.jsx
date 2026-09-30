import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft, CheckCircle, AlertCircle, BookOpen, HelpCircle } from 'lucide-react';
import { evaluatePlacementAttemptBySubject, LEVEL_LABELS } from '../../lib/adaptivePlacementEngine.js';

export default function PlacementQuizEngine({ 
  currentLevel, 
  questions, 
  subjectLanguage = 'english',
  onAttemptComplete, 
  onQuestionChange,
  isRtl 
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState({}); // { qId: 'A' | 'B' | 'C' | 'D' }
  const [evaluationModal, setEvaluationModal] = useState(null); // { action, nextLevel, finalLevel, score, message }

  // Reset state whenever active level or questions pool changes
  useEffect(() => {
    setCurrentIndex(0);
    setUserAnswers({});
    setEvaluationModal(null);
  }, [currentLevel, questions]);

  // Notify parent of question index progress for live monitor tracking
  useEffect(() => {
    if (onQuestionChange) {
      onQuestionChange(currentIndex);
    }
  }, [currentIndex, onQuestionChange]);

  const currentQ = questions[currentIndex] || questions[0];
  const totalQuestions = questions.length;
  const answeredCount = Object.keys(userAnswers).length;
  const progressPercent = Math.round(((currentIndex + 1) / totalQuestions) * 100);

  // Check if student has selected an answer for current question
  const isCurrentQuestionAnswered = Boolean(userAnswers[currentQ.id || currentIndex]);

  const isGrammar = (currentQ.section || '').toLowerCase().includes('grammar');

  const handleSelectOption = (optionKey) => {
    setUserAnswers(prev => ({
      ...prev,
      [currentQ.id || currentIndex]: optionKey
    }));
  };

  const handleNext = () => {
    if (!isCurrentQuestionAnswered) return; // Block advance if unanswered
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleFinishExam = () => {
    if (!isCurrentQuestionAnswered) return; // Block finish if current question unanswered

    let score = 0;
    questions.forEach((q, idx) => {
      const qId = q.id || idx;
      const selected = userAnswers[qId];
      if (selected && selected.toUpperCase() === q.correctAnswer.toUpperCase()) {
        score++;
      }
    });

    const evalResult = evaluatePlacementAttemptBySubject(subjectLanguage, currentLevel, score);
    setEvaluationModal({
      ...evalResult,
      score,
      total: totalQuestions
    });
  };

  const handleConfirmModalAction = () => {
    if (!evaluationModal) return;
    onAttemptComplete({
      levelTested: currentLevel,
      score: evaluationModal.score,
      totalQuestions: evaluationModal.total,
      evaluation: evaluationModal,
      // Pass full question + answer data for error review
      questions: questions,
      userAnswers: { ...userAnswers }
    });
    setEvaluationModal(null);
  };

  // Helper to highlight blank underscores in sentence
  const renderQuestionTextWithHighlight = (text) => {
    if (!text) return '';
    const parts = text.split(/(_{2,})/g);
    return parts.map((part, i) => {
      if (/^_{2,}$/.test(part)) {
        return (
          <span 
            key={i} 
            style={{ 
              display: 'inline-block',
              minWidth: '60px',
              padding: '0 8px',
              margin: '0 4px',
              borderBottom: '3px solid var(--gold)',
              background: 'rgba(212, 175, 55, 0.12)',
              borderRadius: '2px',
              color: 'var(--navy)',
              fontWeight: 700,
              textAlign: 'center'
            }}
          >
            _____
          </span>
        );
      }
      return part;
    });
  };

  return (
    <div style={{ maxWidth: '840px', margin: '0 auto', direction: isRtl ? 'rtl' : 'ltr' }}>
      
      {/* Quiz Top Header Bar */}
      <div style={{
        background: 'var(--navy)',
        color: 'white',
        padding: '1.25rem 2rem',
        borderRadius: '8px 8px 0 0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
            {isRtl ? 'امتحان تحديد المستوى التكيفي' : 'Active Assessment Session'}
          </span>
          <h3 style={{ color: 'white', margin: 0, fontSize: '1.25rem', fontFamily: 'var(--font-display)' }}>
            {LEVEL_LABELS[currentLevel]?.title || currentLevel}
          </h3>
        </div>

        <div style={{ textAlign: isRtl ? 'left' : 'right' }}>
          <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.85)', fontFamily: 'var(--font-ui)', fontWeight: 600 }}>
            {isRtl ? `السؤال ${currentIndex + 1} من ${totalQuestions}` : `Question ${currentIndex + 1} of ${totalQuestions}`}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--gold)' }}>
            {isRtl ? `تمت الإجابة: ${answeredCount} / ${totalQuestions}` : `Answered: ${answeredCount} / ${totalQuestions}`}
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div style={{ height: '6px', background: 'var(--cream-dark)', width: '100%' }}>
        <div style={{ 
          height: '100%', 
          width: `${progressPercent}%`, 
          background: 'var(--gold)', 
          transition: 'width 0.3s ease' 
        }} />
      </div>

      {/* Main Single Question Container */}
      <div style={{
        background: 'var(--white)',
        border: '1px solid var(--border)',
        borderTop: 'none',
        borderRadius: '0 0 8px 8px',
        padding: '2.5rem 2rem',
        boxShadow: 'var(--shadow-md)',
        minHeight: '420px',
        display: 'flex',
        flexDirection: 'column',
        justify幻想: 'space-between'
      }}>

        <div>
          
          {/* Section Badge & Question Meta */}
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginBottom: '1.5rem',
            paddingBottom: '0.75rem',
            borderBottom: '1px dashed var(--border)',
            flexWrap: 'wrap',
            gap: '0.5rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span className="badge badge-navy" style={{ fontSize: '0.85rem', padding: '0.35rem 0.75rem' }}>
                Q{currentIndex + 1}
              </span>

              {/* Bilingual Section Tag */}
              <span style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: '0.4rem', 
                background: isGrammar ? 'rgba(30, 58, 138, 0.08)' : 'rgba(217, 119, 6, 0.08)',
                color: isGrammar ? '#1E3A8A' : '#B45309',
                padding: '0.3rem 0.75rem',
                borderRadius: '4px',
                fontSize: '0.88rem',
                fontWeight: 600
              }}>
                {isGrammar ? <BookOpen size={14} /> : <HelpCircle size={14} />}
                {isGrammar 
                  ? (isRtl ? 'قسم القواعد والتراكيب (Grammar & Structure)' : 'Grammar & Structure') 
                  : (isRtl ? 'قسم المفردات والاستخدام (Vocabulary & Usage)' : 'Vocabulary & Usage')}
              </span>
            </div>

            <div style={{ fontSize: '0.8rem', color: 'var(--ink-light)', fontWeight: 500 }}>
              {isRtl ? 'اختر الإجابة الصحيحة لتستكمل' : 'Select one answer to enable Next'}
            </div>
          </div>

          {/* Reading Passage / Context Box (If available) */}
          {(currentQ.passage || currentQ.context) && (
            <div style={{
              background: '#F8FAFC',
              border: '1px solid #CBD5E1',
              borderLeft: isRtl ? '1px solid #CBD5E1' : '4px solid var(--gold)',
              borderRight: isRtl ? '4px solid var(--gold)' : '1px solid #CBD5E1',
              padding: '1.25rem 1.5rem',
              borderRadius: '6px',
              marginBottom: '1.5rem',
              fontSize: '0.92rem',
              color: 'var(--navy)',
              lineHeight: 1.75,
              maxHeight: '260px',
              overflowY: 'auto'
            }}>
              {currentQ.passageTitle && (
                <div style={{ fontWeight: 700, color: 'var(--gold)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <BookOpen size={16} /> {currentQ.passageTitle}
                </div>
              )}
              <div style={{ whiteSpace: 'pre-line', fontSize: '0.9rem', color: '#334155' }}>
                {currentQ.passage || currentQ.context}
              </div>
            </div>
          )}

          {/* Question Text */}
          <h2 style={{ 
            fontSize: '1.25rem', 
            color: 'var(--navy)', 
            marginBottom: '2rem', 
            lineHeight: 1.6,
            fontFamily: 'var(--font-body)',
            direction: 'ltr',
            textAlign: 'left'
          }}>
            {renderQuestionTextWithHighlight(currentQ.questionText)}
          </h2>

          {/* Multiple Choice Options (A, B, C, D) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.85rem' }}>
            {Object.entries(currentQ.options || {}).map(([key, text]) => {
              const isSelected = userAnswers[currentQ.id || currentIndex] === key;
              return (
                <button
                  key={key}
                  onClick={() => handleSelectOption(key)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '1rem 1.25rem',
                    borderRadius: '8px',
                    border: isSelected ? '2px solid var(--gold)' : '1px solid var(--border)',
                    background: isSelected ? 'rgba(212, 175, 55, 0.08)' : 'var(--white)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    textAlign: isRtl ? 'right' : 'left'
                  }}
                  className="option-hover"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                    <span style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      background: isSelected ? 'var(--gold)' : 'var(--cream-dark)',
                      color: isSelected ? 'white' : 'var(--navy)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      flexShrink: 0
                    }}>
                      {key}
                    </span>
                    <span style={{ 
                      fontSize: '1rem', 
                      color: 'var(--navy)',
                      fontFamily: 'var(--font-body)',
                      direction: 'ltr',
                      textAlign: 'left',
                      fontWeight: isSelected ? 600 : 400
                    }}>
                      {text}
                    </span>
                  </div>

                  {isSelected && <CheckCircle size={20} style={{ color: 'var(--gold)', flexShrink: 0 }} />}
                </button>
              );
            })}
          </div>

        </div>

        {/* Navigation Footer */}
        <div style={{ marginTop: '2.5rem' }}>
          
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            paddingTop: '1rem',
            borderTop: '1px solid var(--border)',
            flexDirection: isRtl ? 'row-reverse' : 'row'
          }}>
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="btn btn-outline"
              style={{ 
                opacity: currentIndex === 0 ? 0.4 : 1, 
                cursor: currentIndex === 0 ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <ChevronLeft size={16} className={isRtl ? 'rtl-flip' : ''} /> {isRtl ? 'السؤال السابق' : 'Previous'}
            </button>

            {currentIndex === totalQuestions - 1 ? (
              <button
                onClick={handleFinishExam}
                disabled={!isCurrentQuestionAnswered}
                className="btn btn-gold"
                style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  padding: '0.75rem 1.75rem',
                  opacity: !isCurrentQuestionAnswered ? 0.5 : 1,
                  cursor: !isCurrentQuestionAnswered ? 'not-allowed' : 'pointer'
                }}
              >
                {isRtl ? 'إنهاء الاختبار وحساب النتيجة' : 'Submit & Grade Test'}
              </button>
            ) : (
              <button
                onClick={handleNext}
                disabled={!isCurrentQuestionAnswered}
                className="btn btn-navy"
                style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: '6px',
                  opacity: !isCurrentQuestionAnswered ? 0.5 : 1,
                  cursor: !isCurrentQuestionAnswered ? 'not-allowed' : 'pointer'
                }}
              >
                {isRtl ? 'السؤال التالي' : 'Next'} <ChevronRight size={16} className={isRtl ? 'rtl-flip' : ''} />
              </button>
            )}
          </div>
        </div>

      </div>

      {/* Single-Stage 50-Question Direct CEFR Evaluation Modal */}
      {evaluationModal && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ textAlign: 'center', direction: isRtl ? 'rtl' : 'ltr' }}>
            
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#D1FAE5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <CheckCircle size={36} />
            </div>

            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--navy)', marginBottom: '0.25rem' }}>
              {isRtl ? 'تم تحديد مستواك في اللغة الإنجليزية بنجاح' : 'Placement Level Determined'}
            </h3>

            <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: '1rem' }}>
              {isRtl ? `نتيجة الاختبار الإجمالية: ${evaluationModal.score} / ${evaluationModal.total}` : `Total Score: ${evaluationModal.score} / ${evaluationModal.total}`}
            </div>

            <div style={{
              background: 'var(--cream)',
              border: '2px solid var(--gold)',
              borderRadius: '8px',
              padding: '1.25rem',
              marginBottom: '1.5rem'
            }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--ink-light)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {isRtl ? 'المستوى المستحق النهائي (CEFR Level)' : 'Official Placed CEFR Level'}
              </span>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--navy)', margin: '0.25rem 0' }}>
                {evaluationModal.finalLevel}
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--ink-muted)', margin: 0, lineHeight: 1.5 }}>
                {evaluationModal.message}
              </p>
            </div>

            <button
              onClick={handleConfirmModalAction}
              className="btn btn-gold w-full"
              style={{ padding: '0.85rem', fontSize: '1rem' }}
            >
              {isRtl ? 'عرض واستخراج الشهادة الرسمية' : 'View & Print Official Certificate'}
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
