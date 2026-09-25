import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft, CheckCircle, AlertCircle, ArrowUpRight, ArrowDownRight, BookOpen, HelpCircle } from 'lucide-react';
import { evaluatePlacementAttempt, LEVEL_LABELS } from '../../lib/adaptivePlacementEngine.js';

export default function PlacementQuizEngine({ 
  currentLevel, 
  questions, 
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

  const isGrammar = (currentQ.section || '').toLowerCase().includes('grammar');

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
    let score = 0;
    questions.forEach((q, idx) => {
      const qId = q.id || idx;
      const selected = userAnswers[qId];
      if (selected && selected.toUpperCase() === q.correctAnswer.toUpperCase()) {
        score++;
      }
    });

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
        justifyContent: 'space-between'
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
                fontSize: '0.8rem',
                fontWeight: 600
              }}>
                <BookOpen size={14} />
                {isGrammar 
                  ? (isRtl ? 'قسم القواعد اللغوية (Grammar)' : 'Grammar Section')
                  : (isRtl ? 'قسم المفردات والتراكيب (Vocabulary)' : 'Vocabulary Section')}
              </span>
            </div>

            <span style={{ fontSize: '0.8rem', color: 'var(--ink-light)', fontStyle: 'italic' }}>
              {isRtl ? 'علامة واحدة • اختر الإجابة المناسبة' : '1 Point • Select the best option'}
            </span>
          </div>

          {/* Student Direction Banner */}
          <div style={{
            background: 'var(--cream)',
            borderLeft: isRtl ? 'none' : '4px solid var(--gold)',
            borderRight: isRtl ? '4px solid var(--gold)' : 'none',
            padding: '0.85rem 1.25rem',
            borderRadius: '4px',
            marginBottom: '1.75rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <HelpCircle size={20} style={{ color: 'var(--gold)', flexShrink: 0 }} />
            <div style={{ fontSize: '0.85rem', color: 'var(--ink)', lineHeight: 1.5 }}>
              <strong style={{ display: 'block', color: 'var(--navy)', marginBottom: '2px' }}>
                {isRtl ? 'تعليمات السؤال:' : 'Question Directions:'}
              </strong>
              {isRtl 
                ? (isGrammar 
                    ? 'اقرأ الجملة بتمعن، ثم اختر الإجابة الصحيحة قواعدياً لملء الفراغ.' 
                    : 'اقرأ الجملة بتمعن، ثم اختر الكلمة الأكثر ملاءمة لمعنى السياق.')
                : (isGrammar
                    ? 'Read the sentence carefully and choose the grammatically correct option to fill in the blank.'
                    : 'Read the sentence carefully and select the word that best completes the context.')}
            </div>
          </div>

          {/* Clean English Question Sentence (Always forced to LTR for precise English display) */}
          <div style={{ 
            direction: 'ltr',
            textAlign: 'left',
            background: 'rgba(248, 249, 250, 0.7)',
            border: '1px solid var(--border)',
            padding: '1.25rem 1.5rem',
            borderRadius: '6px',
            marginBottom: '1.75rem'
          }}>
            <h2 style={{ 
              fontFamily: 'var(--font-display)', 
              fontSize: '1.3rem', 
              color: 'var(--navy)', 
              margin: 0,
              lineHeight: 1.6,
              fontWeight: 600
            }}>
              {renderQuestionTextWithHighlight(currentQ.cleanText || currentQ.questionText)}
            </h2>
          </div>

          {/* Options List (Option text forced to LTR for clear English reading) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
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
                    padding: '0.95rem 1.25rem',
                    background: isSelected ? 'var(--navy)' : 'var(--white)',
                    color: isSelected ? 'var(--white)' : 'var(--ink)',
                    border: `1.5px solid ${isSelected ? 'var(--navy)' : 'var(--border)'}`,
                    borderRadius: '6px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    width: '100%',
                    boxShadow: isSelected ? '0 4px 12px rgba(15,23,42,0.15)' : 'none'
                  }}
                >
                  {/* Badge Label A / B / C / D */}
                  <div style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    background: isSelected ? 'var(--gold)' : 'var(--cream)',
                    color: isSelected ? 'var(--white)' : 'var(--navy)',
                    border: `1px solid ${isSelected ? 'var(--gold)' : 'var(--border)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    flexShrink: 0
                  }}>
                    {key}
                  </div>

                  {/* Option English Text */}
                  <div style={{ 
                    fontSize: '1.05rem', 
                    flexGrow: 1, 
                    fontFamily: 'var(--font-body)',
                    direction: 'ltr',
                    textAlign: 'left',
                    fontWeight: isSelected ? 600 : 400
                  }}>
                    {text}
                  </div>

                  {isSelected && <CheckCircle size={20} style={{ color: 'var(--gold)', flexShrink: 0 }} />}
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
              gap: '6px'
            }}
          >
            <ChevronLeft size={16} className={isRtl ? 'rtl-flip' : ''} /> {isRtl ? 'السؤال السابق' : 'Previous'}
          </button>

          {currentIndex === totalQuestions - 1 ? (
            <button
              onClick={handleFinishExam}
              className="btn btn-gold"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '0.75rem 1.75rem' }}
            >
              {isRtl ? 'إنهاء الاختبار وحساب النتيجة' : 'Submit & Grade Test'}
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="btn btn-navy"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              {isRtl ? 'السؤال التالي' : 'Next'} <ChevronRight size={16} className={isRtl ? 'rtl-flip' : ''} />
            </button>
          )}
        </div>

      </div>

      {/* Multi-Stage Adaptive Evaluation Modal */}
      {evaluationModal && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ textAlign: 'center', direction: isRtl ? 'rtl' : 'ltr' }}>
            
            {evaluationModal.action === 'PROMOTE' && (
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#FEF3C7', color: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                <ArrowUpRight size={36} />
              </div>
            )}

            {evaluationModal.action === 'DEMOTE' && (
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                <ArrowDownRight size={36} />
              </div>
            )}

            {evaluationModal.action === 'CONFIRMED' && (
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#D1FAE5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                <CheckCircle size={36} />
              </div>
            )}

            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', color: 'var(--navy)', marginBottom: '0.25rem' }}>
              {evaluationModal.action === 'PROMOTE' && (isRtl ? 'ممتاز جداً! أداء متفوق (45+)' : 'Outstanding Performance!')}
              {evaluationModal.action === 'DEMOTE' && (isRtl ? 'الانتقال للتحقق من المستوى الأساسي' : 'Foundation Assessment Notice')}
              {evaluationModal.action === 'CONFIRMED' && (isRtl ? 'تم تحديد مستواك الرسمي بنجاح' : 'Placement Level Confirmed')}
            </h3>

            <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: '1rem' }}>
              {isRtl ? `الدرجة في اختبار ${currentLevel}: ${evaluationModal.score} / ${evaluationModal.total}` : `Score in Level ${currentLevel}: ${evaluationModal.score} / ${evaluationModal.total}`}
            </div>

            <div style={{
              background: 'var(--cream)',
              border: '2px solid var(--gold)',
              borderRadius: '8px',
              padding: '1.25rem',
              marginBottom: '1.5rem'
            }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--ink-light)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {evaluationModal.action === 'CONFIRMED' 
                  ? (isRtl ? 'المستوى المستحق النهائي (CEFR)' : 'Official Placed CEFR Level')
                  : (isRtl ? 'المستوى القادم المترقى إليه' : 'Next Adaptive Level Test')}
              </span>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--navy)', margin: '0.25rem 0' }}>
                {evaluationModal.action === 'CONFIRMED' ? evaluationModal.finalLevel : evaluationModal.nextLevel}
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
              {evaluationModal.action === 'CONFIRMED'
                ? (isRtl ? 'عرض واستخراج الشهادة الرسمية' : 'View & Print Official Certificate')
                : (isRtl ? `متابعة إجرائية اختبار المستوى ${evaluationModal.nextLevel}` : `Proceed to Level ${evaluationModal.nextLevel} Assessment`)}
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
