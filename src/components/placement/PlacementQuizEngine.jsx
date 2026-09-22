import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft, CheckCircle, AlertCircle, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { evaluatePlacementAttempt, LEVEL_LABELS } from '../../lib/adaptivePlacementEngine.js';

export default function PlacementQuizEngine({ 
  currentLevel, 
  questions, 
  onAttemptComplete, 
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

  const currentQ = questions[currentIndex] || questions[0];
  const totalQuestions = questions.length;
  const answeredCount = Object.keys(userAnswers).length;
  const progressPercent = Math.round(((currentIndex + 1) / totalQuestions) * 100);

  const handleSelectOption = (optionKey) => {
    setUserAnswers(prev => ({
      ...prev,
      [currentQ.id || currentIndex]: optionKey
    }));
  };

  const handleNext = () => {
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
    // Calculate Score out of 50
    let score = 0;
    questions.forEach((q, idx) => {
      const qId = q.id || idx;
      const selected = userAnswers[qId];
      if (selected && selected.toUpperCase() === q.correctAnswer.toUpperCase()) {
        score++;
      }
    });

    // Run Adaptive Progression Evaluation
    const evalResult = evaluatePlacementAttempt(currentLevel, score);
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
      evaluation: evaluationModal
    });
    setEvaluationModal(null);
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', direction: isRtl ? 'rtl' : 'ltr' }}>
      
      {/* Quiz Top Bar */}
      <div style={{
        background: 'var(--navy)',
        color: 'white',
        padding: '1.25rem 2rem',
        borderRadius: '4px 4px 0 0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
            {isRtl ? 'اختبار تحديد المستوى الجاري' : 'Active Assessment Level'}
          </span>
          <h3 style={{ color: 'white', margin: 0, fontSize: '1.2rem', fontFamily: 'var(--font-display)' }}>
            {LEVEL_LABELS[currentLevel]?.title || currentLevel}
          </h3>
        </div>

        <div style={{ textAlign: isRtl ? 'left' : 'right' }}>
          <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)', fontFamily: 'var(--font-ui)' }}>
            {isRtl ? `السؤال ${currentIndex + 1} من ${totalQuestions}` : `Question ${currentIndex + 1} of ${totalQuestions}`}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--gold)', fontWeight: 600 }}>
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

      {/* Main Single Question Box */}
      <div style={{
        background: 'var(--white)',
        border: '1px solid var(--border)',
        borderTop: 'none',
        padding: '2.5rem 2rem',
        boxShadow: 'var(--shadow-md)',
        minHeight: '380px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}>

        <div>
          {/* Question Number Badge */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <span className="badge badge-navy">
              Q{currentIndex + 1}
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--ink-light)', fontStyle: 'italic' }}>
              1 Point • Select the best answer
            </span>
          </div>

          {/* Question Text */}
          <h2 style={{ 
            fontFamily: 'var(--font-display)', 
            fontSize: '1.25rem', 
            color: 'var(--navy)', 
            marginBottom: '2rem',
            lineHeight: 1.6,
            textAlign: 'justify'
          }}>
            {currentQ.questionText}
          </h2>

          {/* Options List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {Object.entries(currentQ.options || {}).map(([key, text]) => {
              const qId = currentQ.id || currentIndex;
              const isSelected = userAnswers[qId] === key;
              return (
                <button
                  key={key}
                  onClick={() => handleSelectOption(key)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    padding: '1rem 1.25rem',
                    background: isSelected ? 'var(--navy)' : 'var(--cream)',
                    color: isSelected ? 'var(--white)' : 'var(--ink)',
                    border: `1.5px solid ${isSelected ? 'var(--navy)' : 'var(--border)'}`,
                    borderRadius: '4px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    textAlign: isRtl ? 'right' : 'left',
                    width: '100%'
                  }}
                >
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: isSelected ? 'var(--gold)' : 'var(--white)',
                    color: isSelected ? 'var(--white)' : 'var(--navy)',
                    border: `1px solid ${isSelected ? 'var(--gold)' : 'var(--border)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    flexShrink: 0
                  }}>
                    {key}
                  </div>
                  <div style={{ fontSize: '1rem', flexGrow: 1, fontFamily: 'var(--font-body)' }}>
                    {text}
                  </div>
                  {isSelected && <CheckCircle size={18} style={{ color: 'var(--gold)', flexShrink: 0 }} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Navigation Footer */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          marginTop: '2.5rem',
          paddingTop: '1.5rem',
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
              gap: '4px'
            }}
          >
            <ChevronLeft size={16} className={isRtl ? 'rtl-flip' : ''} /> {isRtl ? 'السابق' : 'Previous'}
          </button>

          {currentIndex === totalQuestions - 1 ? (
            <button
              onClick={handleFinishExam}
              className="btn btn-gold"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              {isRtl ? 'إنهاء الامتحان وحساب النتيجة' : 'Submit & Grade Exam'}
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="btn btn-navy"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              {isRtl ? 'التالي' : 'Next'} <ChevronRight size={16} className={isRtl ? 'rtl-flip' : ''} />
            </button>
          )}
        </div>

      </div>

      {/* Adaptive Level Evaluation Modal */}
      {evaluationModal && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ textAlign: 'center', direction: isRtl ? 'rtl' : 'ltr' }}>
            
            {evaluationModal.action === 'DEMOTE' && (
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#FEE2E2', color: '#DC2626', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                <ArrowDownRight size={32} />
              </div>
            )}

            {evaluationModal.action === 'PROMOTE' && (
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#FEF3C7', color: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                <ArrowUpRight size={32} />
              </div>
            )}

            {evaluationModal.action === 'CONFIRMED' && (
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#D1FAE5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                <CheckCircle size={32} />
              </div>
            )}

            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--navy)', marginBottom: '0.5rem' }}>
              {evaluationModal.action === 'DEMOTE' && (isRtl ? 'تحديد المستوى - النتيجة دون 25' : 'Level Progression Notice')}
              {evaluationModal.action === 'PROMOTE' && (isRtl ? 'ممتاز! نتيجة عالية جداً (45+)' : 'Outstanding Performance!')}
              {evaluationModal.action === 'CONFIRMED' && (isRtl ? 'تم تحديد المستوى بنجاح' : 'Placement Level Confirmed')}
            </h3>

            <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--gold)', margin: '0.5rem 0' }}>
              {isRtl ? `الدرجة المحصلة: ${evaluationModal.score} من ${evaluationModal.total}` : `Score Achieved: ${evaluationModal.score} / ${evaluationModal.total}`}
            </div>

            <p style={{ fontSize: '0.95rem', color: 'var(--ink-muted)', margin: '1rem 0 2rem', lineHeight: 1.6 }}>
              {evaluationModal.message}
            </p>

            <button
              onClick={handleConfirmModalAction}
              className="btn btn-gold w-full"
            >
              {evaluationModal.action === 'CONFIRMED' 
                ? (isRtl ? 'عرض واستخراج الشهادة الرسمية' : 'View & Print Official Certificate')
                : (isRtl ? `متابعة تقديم اختبار المستوى ${evaluationModal.nextLevel}` : `Proceed to Level ${evaluationModal.nextLevel} Assessment`)}
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
