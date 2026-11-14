import React from 'react';
import { X, Award, Star, CheckCircle, Target, Sparkles, GraduationCap } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export default function StudentEvaluationReportModal({
  isOpen,
  onClose,
  evaluation,
  teacherName,
  groupName,
  courseTitle
}) {
  const { isRtl } = useLanguage();

  if (!isOpen || !evaluation) return null;

  const competencies = [
    { label: isRtl ? 'الاستيعاب والتقدم الأكاديمي' : 'Comprehension & Progress', val: evaluation.rating_comprehension || 0 },
    { label: isRtl ? 'المشاركة والتفاعل الصفي' : 'Class Participation', val: evaluation.rating_participation || 0 },
    { label: isRtl ? 'الانضباط والالتزام والمواظبة' : 'Discipline & Punctuality', val: evaluation.rating_discipline || 0 },
    { label: isRtl ? 'حل الواجبات والتطبيقات' : 'Homework & Practice', val: evaluation.rating_homework || 0 },
  ];

  const overallRating = Number(evaluation.overall_rating) || 5;

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'rgba(0,19,38,0.7)',
      backdropFilter: 'blur(5px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1rem', zIndex: 1200,
      direction: isRtl ? 'rtl' : 'ltr',
      fontFamily: isRtl ? "'Cairo', 'Segoe UI', sans-serif" : "'Inter', -apple-system, sans-serif"
    }}>
      <div style={{
        background: '#fff',
        borderRadius: 20,
        width: '100%', maxWidth: 580,
        maxHeight: '92vh', overflowY: 'auto',
        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
        border: '1px solid var(--border)',
        animation: 'fadeIn 0.2s ease-out'
      }}>
        {/* Header */}
        <div style={{
          padding: '1.5rem',
          background: 'linear-gradient(135deg, var(--navy), #0b2545)',
          color: '#fff',
          borderRadius: '20px 20px 0 0',
          position: 'relative'
        }}>
          <button
            onClick={onClose}
            style={{
              position: 'absolute', top: '1.25rem', [isRtl ? 'left' : 'right']: '1.25rem',
              background: 'rgba(255,255,255,0.1)', border: 'none',
              width: 32, height: 32, borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', cursor: 'pointer'
            }}
          >
            <X size={18} />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: 'rgba(196,149,42,0.2)', border: '1px solid var(--gold)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Award size={22} color="var(--gold)" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#fff' }}>
                {isRtl ? 'بطاقة التقرير والتقييم الأكاديمي' : 'Academic Evaluation Report'}
              </h3>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'rgba(255,255,255,0.75)' }}>
                {isRtl ? 'معهد هارنغتون هاوس للغات والعلوم' : 'Harrington House Educational Centre'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 12, fontSize: '0.82rem', background: 'rgba(255,255,255,0.06)', padding: '0.65rem 0.85rem', borderRadius: 10 }}>
            {teacherName && (
              <div>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>{isRtl ? 'الأستاذ المحاضر: ' : 'Instructor: '}</span>
                <strong style={{ color: 'var(--gold)' }}>{teacherName}</strong>
              </div>
            )}
            {groupName && (
              <div>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>{isRtl ? 'الفوج: ' : 'Group: '}</span>
                <strong style={{ color: '#fff' }}>{groupName}</strong>
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div style={{ padding: '1.5rem' }}>
          {/* Overall Rating Banner */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(196,149,42,0.08), rgba(0,33,71,0.04))',
            border: '1.5px solid rgba(196,149,42,0.3)',
            borderRadius: 14, padding: '1.25rem', textAlign: 'center', marginBottom: '1.5rem'
          }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 4 }}>
              {isRtl ? 'التقييم الأكاديمي العام' : 'Overall Performance'}
            </span>
            <div style={{ display: 'inline-flex', gap: 6, direction: 'ltr', margin: '4px 0' }}>
              {[1, 2, 3, 4, 5].map(s => (
                <Star
                  key={s}
                  size={26}
                  color={s <= overallRating ? '#eab308' : '#cbd5e1'}
                  fill={s <= overallRating ? '#eab308' : 'none'}
                />
              ))}
            </div>
            <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--gold)' }}>
              {overallRating === 5 && (isRtl ? 'أداء متميز وتفوق ممتاز ★★★★★' : 'Outstanding Performance')}
              {overallRating === 4 && (isRtl ? 'أداء جيد جداً وتقدم ملحوظ ★★★★☆' : 'Very Good Performance')}
              {overallRating === 3 && (isRtl ? 'أداء جيد وتقدم مستقر ★★★☆☆' : 'Good Progress')}
              {overallRating <= 2 && (isRtl ? 'بحاجة لمتابعة ودعم إضافي' : 'Needs Practice')}
            </div>
          </div>

          {/* Competency Ratings */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: '1.5rem' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--navy)', textTransform: 'uppercase' }}>
              {isRtl ? 'محاور التقييم الصفي' : 'Classroom Competencies'}
            </span>
            {competencies.map(c => (
              <div
                key={c.label}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '0.65rem 0.85rem', background: '#f8fafc',
                  borderRadius: 10, border: '1px solid #e2e8f0'
                }}
              >
                <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--ink)' }}>
                  {c.label}
                </span>
                <div style={{ display: 'flex', gap: 3, direction: 'ltr' }}>
                  {[1, 2, 3, 4, 5].map(s => (
                    <Star
                      key={s}
                      size={16}
                      color={s <= c.val ? '#eab308' : '#cbd5e1'}
                      fill={s <= c.val ? '#eab308' : 'none'}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Strengths */}
          {evaluation.strengths && (
            <div style={{
              background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.3)',
              borderRadius: 10, padding: '0.85rem 1rem', marginBottom: '1rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, color: '#15803d', fontWeight: 800, fontSize: '0.85rem' }}>
                <CheckCircle size={16} />
                <span>{isRtl ? 'نقاط القوة والتميز' : 'Strengths'}</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink)', lineHeight: 1.5 }}>
                {evaluation.strengths}
              </p>
            </div>
          )}

          {/* Areas for Growth */}
          {evaluation.areas_for_improvement && (
            <div style={{
              background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.3)',
              borderRadius: 10, padding: '0.85rem 1rem', marginBottom: '1rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, color: '#b45309', fontWeight: 800, fontSize: '0.85rem' }}>
                <Target size={16} />
                <span>{isRtl ? 'نقاط التطوير والتدريب المقترحة' : 'Areas for Growth'}</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink)', lineHeight: 1.5 }}>
                {evaluation.areas_for_improvement}
              </p>
            </div>
          )}

          {/* Recommendation */}
          {evaluation.recommendation && (
            <div style={{
              background: 'rgba(0,33,71,0.04)', border: '1px solid rgba(0,33,71,0.15)',
              borderRadius: 10, padding: '0.85rem 1rem', marginBottom: '1rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, color: 'var(--navy)', fontWeight: 800, fontSize: '0.85rem' }}>
                <GraduationCap size={16} color="var(--gold)" />
                <span>{isRtl ? 'التوصية الأكاديمية للأستاذ' : 'Instructor Recommendation'}</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--navy)', fontWeight: 600, lineHeight: 1.5 }}>
                {evaluation.recommendation}
              </p>
            </div>
          )}

          {/* Close button */}
          <div style={{ textAlign: 'center', marginTop: '1.25rem' }}>
            <button
              onClick={onClose}
              style={{
                padding: '0.6rem 2rem', borderRadius: 8,
                background: 'var(--navy)', color: '#fff',
                border: 'none', fontWeight: 800, cursor: 'pointer',
                fontFamily: 'inherit', fontSize: '0.88rem'
              }}
            >
              {isRtl ? 'إغلاق البطاقة' : 'Close'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

