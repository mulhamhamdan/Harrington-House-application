import React, { useState, useEffect } from 'react';
import { X, Star, Award, ShieldAlert, Save, Loader2, CheckCircle2, Lock, Eye } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export default function StudentEvaluationModal({
  isOpen,
  onClose,
  student,
  teacherId,
  existingEvaluation,
  onSave
}) {
  const { isRtl } = useLanguage();

  const [overallRating, setOverallRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);

  const [ratingComprehension, setRatingComprehension] = useState(5);
  const [ratingParticipation, setRatingParticipation] = useState(5);
  const [ratingDiscipline, setRatingDiscipline] = useState(5);
  const [ratingHomework, setRatingHomework] = useState(5);

  const [strengths, setStrengths] = useState('');
  const [areasForImprovement, setAreasForImprovement] = useState('');
  const [recommendation, setRecommendation] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [isVisibleToStudent, setIsVisibleToStudent] = useState(true);

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (existingEvaluation) {
      setOverallRating(Number(existingEvaluation.overall_rating) || 5);
      setRatingComprehension(Number(existingEvaluation.rating_comprehension) || 5);
      setRatingParticipation(Number(existingEvaluation.rating_participation) || 5);
      setRatingDiscipline(Number(existingEvaluation.rating_discipline) || 5);
      setRatingHomework(Number(existingEvaluation.rating_homework) || 5);
      setStrengths(existingEvaluation.strengths || '');
      setAreasForImprovement(existingEvaluation.areas_for_improvement || '');
      setRecommendation(existingEvaluation.recommendation || '');
      setInternalNotes(existingEvaluation.internal_notes || '');
      setIsVisibleToStudent(existingEvaluation.is_visible_to_student !== false);
    } else {
      setOverallRating(5);
      setRatingComprehension(5);
      setRatingParticipation(5);
      setRatingDiscipline(5);
      setRatingHomework(5);
      setStrengths('');
      setAreasForImprovement('');
      setRecommendation('');
      setInternalNotes('');
      setIsVisibleToStudent(true);
    }
    setSuccess(false);
    setErrorMsg('');
  }, [existingEvaluation, isOpen]);

  if (!isOpen || !student) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);

    try {
      await onSave({
        student_id: student.studentId || student.id,
        teacher_id: teacherId || existingEvaluation?.teacher_id,
        group_id: student.groupId || student.group_id || existingEvaluation?.group_id,
        course_id: student.courseId || student.course_id || existingEvaluation?.course_id,
        evaluation_type: 'continuous',
        overall_rating: overallRating,
        rating_comprehension: ratingComprehension,
        rating_participation: ratingParticipation,
        rating_discipline: ratingDiscipline,
        rating_homework: ratingHomework,
        strengths,
        areas_for_improvement: areasForImprovement,
        recommendation,
        internal_notes: internalNotes,
        is_visible_to_student: isVisibleToStudent
      });

      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ تقييم الطالب');
    } finally {
      setSaving(false);
    }
  }

  const competencies = [
    { id: 'comp', label: isRtl ? 'الاستيعاب والتقدم الأكاديمي' : 'Comprehension & Academic Progress', val: ratingComprehension, set: setRatingComprehension },
    { id: 'part', label: isRtl ? 'المشاركة والتفاعل الصفي' : 'Classroom Participation', val: ratingParticipation, set: setRatingParticipation },
    { id: 'disc', label: isRtl ? 'الانضباط والالتزام والمواظبة' : 'Discipline & Punctuality', val: ratingDiscipline, set: setRatingDiscipline },
    { id: 'hw', label: isRtl ? 'حل الواجبات والتطبيقات المنزلية' : 'Homework & Assignments', val: ratingHomework, set: setRatingHomework },
  ];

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
        width: '100%', maxWidth: 650,
        maxHeight: '92vh', overflowY: 'auto',
        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
        border: '1px solid var(--border)',
        animation: 'fadeIn 0.2s ease-out'
      }}>
        {/* Header */}
        <div style={{
          padding: '1.25rem 1.5rem',
          background: 'linear-gradient(135deg, var(--navy), #0b2545)',
          color: '#fff',
          borderRadius: '20px 20px 0 0',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Award size={20} color="var(--gold)" />
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#fff' }}>
                {isRtl ? 'التقييم والملاحظات الأكاديمية للطالب' : 'Student Academic Evaluation'}
              </h3>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--gold)' }}>
                {student.studentName || student.student_name}
              </span>
              {student.studentCode && (
                <span style={{ background: 'rgba(255,255,255,0.15)', padding: '1px 6px', borderRadius: 4, fontSize: '0.72rem', fontFamily: 'monospace' }}>
                  {student.studentCode}
                </span>
              )}
              {student.groupName && (
                <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)' }}>
                  • {student.groupName}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.1)', border: 'none',
              width: 32, height: 32, borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', cursor: 'pointer'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ padding: '1.25rem 1.5rem' }}>
          {errorMsg && (
            <div style={{
              background: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444',
              color: '#b91c1c', borderRadius: 8, padding: '0.65rem 1rem',
              fontSize: '0.85rem', marginBottom: '1rem', fontWeight: 600
            }}>
              {errorMsg}
            </div>
          )}

          {success && (
            <div style={{
              background: 'rgba(34,197,94,0.12)', border: '1px solid #22c55e',
              color: '#15803d', borderRadius: 8, padding: '0.75rem 1rem',
              fontSize: '0.88rem', marginBottom: '1rem', fontWeight: 700,
              display: 'flex', alignItems: 'center', gap: 8
            }}>
              <CheckCircle2 size={18} color="#22c55e" />
              <span>{isRtl ? 'تم حفظ تقييم الطالب بنجاح ✓' : 'Student evaluation saved successfully ✓'}</span>
            </div>
          )}

          {/* Overall Rating (Stars) */}
          <div style={{ textAlign: 'center', marginBottom: '1.25rem', background: 'var(--cream)', padding: '1rem', borderRadius: 14 }}>
            <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 800, color: 'var(--navy)', marginBottom: 6 }}>
              {isRtl ? 'التقييم الأكاديمي الإجمالي للطالب' : 'Overall Student Rating'}
            </label>
            <div style={{ display: 'inline-flex', gap: 8, direction: 'ltr' }}>
              {[1, 2, 3, 4, 5].map(star => {
                const filled = star <= (hoverRating || overallRating);
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setOverallRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      padding: 2, transition: 'transform 0.15s',
                      transform: hoverRating === star ? 'scale(1.2)' : 'scale(1)'
                    }}
                  >
                    <Star
                      size={28}
                      color={filled ? '#eab308' : '#cbd5e1'}
                      fill={filled ? '#eab308' : 'none'}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Competencies Rubric */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: '1.25rem' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--navy)', textTransform: 'uppercase' }}>
              {isRtl ? 'محاور الكفاءة والأداء الصفي' : 'Competency Rubric'}
            </span>

            {competencies.map(c => (
              <div
                key={c.id}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '0.6rem 0.85rem', background: '#f8fafc',
                  borderRadius: 10, border: '1px solid #e2e8f0', gap: 8
                }}
              >
                <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--ink)' }}>
                  {c.label}
                </span>
                <div style={{ display: 'flex', gap: 4, direction: 'ltr' }}>
                  {[1, 2, 3, 4, 5].map(s => {
                    const active = s <= c.val;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => c.set(s)}
                        style={{
                          background: 'none', border: 'none', cursor: 'pointer', padding: 1
                        }}
                      >
                        <Star
                          size={18}
                          color={active ? '#eab308' : '#cbd5e1'}
                          fill={active ? '#eab308' : 'none'}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Qualitative Feedback Grids */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
            {/* Strengths */}
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#16a34a', marginBottom: 4 }}>
                {isRtl ? '🌟 نقاط القوة والتميز' : '🌟 Strengths & Highlights'}
              </label>
              <textarea
                value={strengths}
                onChange={e => setStrengths(e.target.value)}
                rows={3}
                placeholder={isRtl ? 'مثال: نطق ممتاز، سرعة في الاستيعاب، مبادرة في المحادثة...' : 'e.g. Excellent pronunciation, proactive in conversations...'}
                style={{
                  width: '100%', boxSizing: 'border-box',
                  padding: '0.65rem 0.85rem', borderRadius: 8,
                  border: '1px solid #86efac', fontSize: '0.84rem',
                  fontFamily: 'inherit', resize: 'vertical'
                }}
              />
            </div>

            {/* Areas for improvement */}
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#d97706', marginBottom: 4 }}>
                {isRtl ? '🎯 نقاط بحاجة إلى تطوير وتدريب' : '🎯 Areas for Growth'}
              </label>
              <textarea
                value={areasForImprovement}
                onChange={e => setAreasForImprovement(e.target.value)}
                rows={3}
                placeholder={isRtl ? 'مثال: مراجعة تصريف أفعال الماضي، زيادة الثقة عند التحدث...' : 'e.g. Past tense conjugation practice, speaking confidence...'}
                style={{
                  width: '100%', boxSizing: 'border-box',
                  padding: '0.65rem 0.85rem', borderRadius: 8,
                  border: '1px solid #fde047', fontSize: '0.84rem',
                  fontFamily: 'inherit', resize: 'vertical'
                }}
              />
            </div>
          </div>

          {/* Academic Recommendation */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
              {isRtl ? '📜 التوصية البيداغوجية للأستاذ' : '📜 Teacher Recommendation'}
            </label>
            <input
              type="text"
              value={recommendation}
              onChange={e => setRecommendation(e.target.value)}
              placeholder={isRtl ? 'مثال: مؤهل للانتقال للمستوى الأعلى B2 بنجاح، يُنصح بتكثيف الاستماع...' : 'e.g. Recommended for B2 level advancement, focus on listening...'}
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '0.65rem 0.85rem', borderRadius: 8,
                border: '1.5px solid var(--border)', fontSize: '0.84rem',
                fontFamily: 'inherit'
              }}
            />
          </div>

          {/* Internal Private Notes (Admin & Teachers ONLY) */}
          <div style={{
            background: 'rgba(239,68,68,0.04)',
            border: '1.5px dashed rgba(239,68,68,0.3)',
            borderRadius: 10, padding: '0.85rem 1rem', marginBottom: '1.25rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Lock size={15} color="#dc2626" />
              <label style={{ fontSize: '0.82rem', fontWeight: 800, color: '#b91c1c' }}>
                {isRtl ? 'ملاحظات إدارية وبيداغوجية سرية (لا تظهر للطالب أبداً)' : 'Internal Private Notes (Hidden from Student)'}
              </label>
            </div>
            <textarea
              value={internalNotes}
              onChange={e => setInternalNotes(e.target.value)}
              rows={2}
              placeholder={isRtl ? 'ملاحظات خاصة بمستوى التزام الطالب أو متابعته مع الإدارة...' : 'Administrative notes for staff & faculty only...'}
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '0.5rem 0.75rem', borderRadius: 6,
                border: '1px solid #fca5a5', fontSize: '0.82rem',
                fontFamily: 'inherit', resize: 'vertical'
              }}
            />
          </div>

          {/* Visibility toggle */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', padding: '0.5rem 0' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.84rem', color: 'var(--ink)' }}>
              <input
                type="checkbox"
                checked={isVisibleToStudent}
                onChange={e => setIsVisibleToStudent(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: 'var(--gold)', cursor: 'pointer' }}
              />
              <span>{isRtl ? 'إظهار التقييم والملاحظات للطالب في غرفته الافتراضية' : 'Publish report card to student in their Virtual Room'}</span>
            </label>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              style={{
                padding: '0.65rem 1.25rem', borderRadius: 8,
                background: 'var(--cream)', border: '1px solid var(--border)',
                color: 'var(--navy)', fontWeight: 700, cursor: 'pointer',
                fontFamily: 'inherit', fontSize: '0.85rem'
              }}
            >
              {isRtl ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving || success}
              style={{
                padding: '0.65rem 1.5rem', borderRadius: 8,
                background: 'var(--navy)', border: 'none',
                color: '#fff', fontWeight: 800, cursor: 'pointer',
                fontFamily: 'inherit', fontSize: '0.88rem',
                display: 'inline-flex', alignItems: 'center', gap: 8,
                opacity: saving ? 0.7 : 1
              }}
            >
              {saving ? <Loader2 size={16} className="spin" /> : <Save size={15} color="var(--gold)" />}
              <span>{isRtl ? 'حفظ التقييم' : 'Save Evaluation'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

