import React, { useState, useEffect } from 'react';
import { X, Star, ShieldCheck, Sparkles, Send, Loader2, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export default function TeacherReviewModal({
  isOpen,
  onClose,
  teacher,
  group,
  studentId,
  existingReview,
  onSubmitReview
}) {
  const { language, isRtl } = useLanguage();

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);

  const [ratingClarity, setRatingClarity] = useState(5);
  const [ratingPunctuality, setRatingPunctuality] = useState(5);
  const [ratingEngagement, setRatingEngagement] = useState(5);
  const [ratingMaterials, setRatingMaterials] = useState(5);

  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (existingReview) {
      setRating(Number(existingReview.rating) || 5);
      setRatingClarity(Number(existingReview.rating_clarity) || 5);
      setRatingPunctuality(Number(existingReview.rating_punctuality) || 5);
      setRatingEngagement(Number(existingReview.rating_engagement) || 5);
      setRatingMaterials(Number(existingReview.rating_materials) || 5);
      setComment(existingReview.comment || '');
    } else {
      setRating(5);
      setRatingClarity(5);
      setRatingPunctuality(5);
      setRatingEngagement(5);
      setRatingMaterials(5);
      setComment('');
    }
    setSuccess(false);
    setErrorMsg('');
  }, [existingReview, isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      await onSubmitReview({
        existingId: existingReview?.id,
        teacherId: teacher?.id || group?.teacher_id,
        studentId,
        groupId: group?.id,
        courseId: group?.course_id,
        rating,
        ratingClarity,
        ratingPunctuality,
        ratingEngagement,
        ratingMaterials,
        comment
      });
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ التقييم');
    } finally {
      setSubmitting(false);
    }
  }

  const dimensions = [
    { id: 'clarity', label: isRtl ? 'وضوح الشرح والأسلوب' : 'Clarity of Explanation', val: ratingClarity, set: setRatingClarity },
    { id: 'punctuality', label: isRtl ? 'الالتزام بالمواعيد والحصص' : 'Punctuality & Commitment', val: ratingPunctuality, set: setRatingPunctuality },
    { id: 'engagement', label: isRtl ? 'التفاعل الصفي والدعم والتحفيز' : 'Class Interaction & Support', val: ratingEngagement, set: setRatingEngagement },
    { id: 'materials', label: isRtl ? 'جودة المواد والتمارين المقترحة' : 'Materials & Exercises Quality', val: ratingMaterials, set: setRatingMaterials },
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
        width: '100%', maxWidth: 580,
        maxHeight: '92vh', overflowY: 'auto',
        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
        border: '1px solid rgba(196,149,42,0.3)',
        animation: 'fadeIn 0.2s ease-out'
      }}>
        {/* Header */}
        <div style={{
          padding: '1.25rem 1.5rem',
          background: 'linear-gradient(135deg, var(--navy), #0b2545)',
          color: '#fff',
          borderRadius: '20px 20px 0 0',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          position: 'relative'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={18} color="var(--gold)" />
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#fff' }}>
                {existingReview ? (isRtl ? 'تعديل تقييم الأستاذ' : 'Update Instructor Review') : (isRtl ? 'تقييم الأستاذ المحاضر' : 'Review Your Instructor')}
              </h3>
            </div>
            <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'rgba(255,255,255,0.75)' }}>
              {teacher?.full_name ? `${isRtl ? 'الأستاذ: ' : 'Instructor: '} ${teacher.full_name}` : ''} {group?.group_name ? `• ${group.group_name}` : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.1)', border: 'none',
              width: 32, height: 32, borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', cursor: 'pointer', transition: 'background 0.2s'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Confidentiality Notice */}
        <div style={{
          margin: '1.25rem 1.5rem 0.5rem',
          padding: '0.85rem 1rem',
          background: 'rgba(196,149,42,0.08)',
          border: '1.5px solid rgba(196,149,42,0.35)',
          borderRadius: 12,
          display: 'flex', alignItems: 'flex-start', gap: 10
        }}>
          <ShieldCheck size={22} color="var(--gold)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: '0.82rem', color: 'var(--ink)', lineHeight: 1.5 }}>
            <strong style={{ color: 'var(--navy)', display: 'block', marginBottom: 2 }}>
              {isRtl ? '🔒 خصوصية تامة ومحمية (هوية مجهولة للأستاذ)' : '🔒 Fully Confidential (Anonymous to Instructor)'}
            </strong>
            {isRtl
              ? 'تقييمك وملاحظاتك ستظهر للأستاذ بهوية مجهولة تماماً لحرية إبداء الرأي. الإدارة العامة للمعهد وحدها تملك صلاحية المراجعة لضمان معايير الجودة الأكاديمية.'
              : 'Your review and feedback will be presented to the instructor anonymously to ensure complete honesty. Only the institute administration can audit submissions for educational quality.'}
          </div>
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
              <span>{isRtl ? 'تم حفظ التقييم بنجاح! شكراً لمشاركتك البناءة ✓' : 'Review submitted successfully! Thank you ✓'}</span>
            </div>
          )}

          {/* Overall Rating (Big Stars) */}
          <div style={{ textAlign: 'center', marginBottom: '1.5rem', background: 'var(--cream)', padding: '1rem', borderRadius: 14 }}>
            <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 800, color: 'var(--navy)', marginBottom: 8 }}>
              {isRtl ? 'التقييم العام للأستاذ' : 'Overall Instructor Rating'}
            </label>
            <div style={{ display: 'inline-flex', gap: 8, direction: 'ltr' }}>
              {[1, 2, 3, 4, 5].map(star => {
                const filled = star <= (hoverRating || rating);
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      padding: 2, transition: 'transform 0.15s',
                      transform: hoverRating === star ? 'scale(1.2)' : 'scale(1)'
                    }}
                  >
                    <Star
                      size={32}
                      color={filled ? '#eab308' : '#cbd5e1'}
                      fill={filled ? '#eab308' : 'none'}
                    />
                  </button>
                );
              })}
            </div>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gold)', marginTop: 4 }}>
              {rating === 5 && (isRtl ? 'ممتاز جداً ★★★★★' : 'Excellent')}
              {rating === 4 && (isRtl ? 'جيد جداً ★★★★☆' : 'Very Good')}
              {rating === 3 && (isRtl ? 'جيد ★★★☆☆' : 'Good')}
              {rating === 2 && (isRtl ? 'مقبول ★★☆☆☆' : 'Fair')}
              {rating === 1 && (isRtl ? 'ضعيف ★☆☆☆☆' : 'Poor')}
            </div>
          </div>

          {/* Detailed Dimensions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: '1.5rem' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--navy)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isRtl ? 'تقييم معايير الجودة والأداء' : 'Detailed Quality Criteria'}
            </span>

            {dimensions.map(dim => (
              <div
                key={dim.id}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '0.65rem 0.85rem', background: '#f8fafc',
                  borderRadius: 10, border: '1px solid #e2e8f0', gap: 8
                }}
              >
                <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--ink)' }}>
                  {dim.label}
                </span>
                <div style={{ display: 'flex', gap: 4, direction: 'ltr' }}>
                  {[1, 2, 3, 4, 5].map(s => {
                    const active = s <= dim.val;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => dim.set(s)}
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

          {/* Qualitative Comment */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 6 }}>
              {isRtl ? 'ملاحظاتك ورأيك الإيجابي أو البناء (اختياري)' : 'Your constructive feedback or appreciation (Optional)'}
            </label>
            <textarea
              value={comment}
              onChange={e => setComment(e.target.value)}
              rows={4}
              placeholder={isRtl ? 'شاركنا تجربتك في الفوج، ما الذي أعجبك، وما الذي يمكن تحسينه...' : 'Share your classroom experience, what worked well, and what could be improved...'}
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '0.75rem 1rem', borderRadius: 10,
                border: '1.5px solid var(--border)', fontSize: '0.86rem',
                fontFamily: 'inherit', resize: 'vertical', outline: 'none'
              }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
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
              disabled={submitting || success}
              style={{
                padding: '0.65rem 1.5rem', borderRadius: 8,
                background: 'var(--gold)', border: 'none',
                color: '#fff', fontWeight: 800, cursor: 'pointer',
                fontFamily: 'inherit', fontSize: '0.88rem',
                display: 'inline-flex', alignItems: 'center', gap: 8,
                opacity: submitting ? 0.7 : 1
              }}
            >
              {submitting ? <Loader2 size={16} className="spin" /> : <Send size={15} />}
              <span>{existingReview ? (isRtl ? 'حفظ التعديلات' : 'Update Review') : (isRtl ? 'إرسال التقييم' : 'Submit Review')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

