import React from 'react';
import { Award, Printer, X, CheckCircle, ShieldCheck } from 'lucide-react';

export default function CourseCertificateModal({ enrollment, group, course, onClose }) {
  if (!enrollment || !group) return null;

  const studentName = enrollment.student_name || 'طالب معهد هارينغتون هاوس';
  const courseTitle = course?.title_ar || group.courses?.title_ar || 'دورة تدريبية متقدمة';
  const groupName = group.group_name || '';
  const score = enrollment.exam_score !== null && enrollment.exam_score !== undefined ? `${enrollment.exam_score}%` : 'امتياز';
  const certNumber = enrollment.certificate_number || `HH-CERT-${Date.now().toString().slice(-6)}`;
  const certDate = enrollment.certificate_date 
    ? new Date(enrollment.certificate_date).toLocaleDateString('ar-DZ') 
    : new Date().toLocaleDateString('ar-DZ');

  const handlePrint = () => {
    const originalTitle = document.title;
    const safeName = studentName.replace(/[^a-zA-Z0-9\u0600-\u06FF ]/g, '').trim();
    document.title = `${safeName} - شهادة معهد هارينغتون هاوس (${certNumber})`;
    window.print();
    setTimeout(() => { document.title = originalTitle; }, 2000);
  };

  return (
    <div className="no-print-bg" style={{
      position: 'fixed', inset: 0, zIndex: 1200,
      background: 'rgba(0,19,38,0.6)', backdropFilter: 'blur(5px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1.5rem', overflowY: 'auto'
    }}>
      <div style={{
        background: '#fff', borderRadius: 16, width: '100%', maxWidth: 880,
        boxShadow: 'var(--shadow-xl)', overflow: 'hidden', position: 'relative'
      }}>
        
        {/* Top Control Bar (Hidden on print) */}
        <div className="no-print" style={{
          background: 'var(--navy)', padding: '1rem 1.75rem',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          color: '#fff', direction: 'rtl', fontFamily: "'Cairo',sans-serif"
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Award size={22} color="var(--gold)" />
            <div>
              <strong style={{ fontSize: '1rem', color: '#fff' }}>شهادة إتمام واجتياز الكورس الرسمية</strong>
              <div style={{ fontSize: '0.75rem', color: 'var(--gold)' }}>معهد هارينغتون هاوس للغات والتدريب الأكاديمي</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              onClick={handlePrint}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '0.55rem 1.25rem', borderRadius: 8,
                background: 'var(--gold)', color: '#fff', border: 'none',
                fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer',
                fontFamily: 'inherit', boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
              }}
            >
              <Printer size={16} /> طباعة الشهادة الرسمية (PDF)
            </button>
            <button
              onClick={onClose}
              style={{
                background: 'rgba(255,255,255,0.1)', border: 'none',
                color: '#fff', padding: '0.55rem 1rem', borderRadius: 8,
                cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem'
              }}
            >
              إغلاق
            </button>
          </div>
        </div>

        {/* Printable Certificate Body */}
        <div className="printable-receipt-container certificate-paper" style={{
          background: '#ffffff',
          padding: '3rem 2.5rem',
          border: '12px double var(--navy)',
          textAlign: 'center',
          fontFamily: "'Cairo', 'Segoe UI', sans-serif",
          color: 'var(--navy)',
          position: 'relative',
          boxSizing: 'border-box',
          minHeight: '620px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}>

          {/* Decorative Corner Filigrees */}
          <div style={{ position: 'absolute', top: 12, left: 12, width: 28, height: 28, borderTop: '2px solid var(--gold)', borderLeft: '2px solid var(--gold)' }} />
          <div style={{ position: 'absolute', top: 12, right: 12, width: 28, height: 28, borderTop: '2px solid var(--gold)', borderRight: '2px solid var(--gold)' }} />
          <div style={{ position: 'absolute', bottom: 12, left: 12, width: 28, height: 28, borderBottom: '2px solid var(--gold)', borderLeft: '2px solid var(--gold)' }} />
          <div style={{ position: 'absolute', bottom: 12, right: 12, width: 28, height: 28, borderBottom: '2px solid var(--gold)', borderRight: '2px solid var(--gold)' }} />

          {/* Header Section */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 4 }}>
              <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--navy)', color: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '1.4rem', border: '2px solid var(--gold)' }}>
                H
              </div>
              <h1 style={{ margin: 0, fontSize: '1.8rem', fontWeight: 900, color: 'var(--navy)', fontFamily: 'var(--font-display)', letterSpacing: '0.02em' }}>
                معهد هارينغتون هاوس للغات
              </h1>
            </div>
            <p style={{ margin: '2px 0 0', color: 'var(--gold)', fontSize: '0.85rem', fontWeight: 700, letterSpacing: '0.15em' }}>
              HARRINGTON HOUSE LANGUAGE INSTITUTE
            </p>
            <div style={{ height: 2, width: '60%', margin: '1.25rem auto 1.5rem', background: 'linear-gradient(90deg, transparent, var(--gold), transparent)' }} />
            
            <div style={{ color: 'var(--gold)', fontSize: '1.15rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
              شهادة إتمام واجتياز دورة تدريبية
            </div>
            <p style={{ margin: '0', fontSize: '0.95rem', color: 'var(--ink-muted)' }}>
              يشهد معهد هارينغتون هاوس بأن الطالب(ة):
            </p>
          </div>

          {/* Student Name */}
          <div style={{ margin: '1rem 0' }}>
            <div style={{
              fontSize: '2.1rem', fontWeight: 900, color: 'var(--navy)',
              fontFamily: 'var(--font-display)', display: 'inline-block',
              borderBottom: '2px solid var(--gold)', paddingBottom: '0.25rem',
              minWidth: '320px'
            }}>
              {studentName}
            </div>
          </div>

          {/* Course Details */}
          <div style={{ margin: '0 auto', maxWidth: 620, fontSize: '1rem', lineHeight: 1.8, color: 'var(--ink)' }}>
            قد أتم(ت) بنجاح متطلبات الدورة التدريبية المقررة في:
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)', margin: '0.35rem 0' }}>
              {courseTitle} ({groupName})
            </div>
            وذلك بعد استيفاء شروط الحضور والالتزام الأكاديمي واجتياز الاختبار النهائي بنتيجة:
            <span style={{ fontWeight: 800, color: '#16a34a', margin: '0 6px', fontSize: '1.15rem' }}>
              {score}
            </span>
          </div>

          {/* Footer: Serial, Signatures, and Official Seal */}
          <div style={{ marginTop: '2.5rem', borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', alignItems: 'center', textAlign: 'center' }}>
              
              {/* Left: Certificate Metadata */}
              <div style={{ textAlign: 'right', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                <div>رقم الشهادة المعتمد:</div>
                <strong style={{ color: 'var(--gold)', fontFamily: 'monospace', fontSize: '0.85rem' }}>{certNumber}</strong>
                <div style={{ marginTop: 4 }}>تاريخ الإصدار: {certDate}</div>
              </div>

              {/* Center: Official Seal */}
              <div>
                <div style={{
                  width: 82, height: 82, borderRadius: '50%',
                  border: '2px dashed var(--gold)', margin: '0 auto',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'var(--gold)', fontWeight: 800, fontSize: '0.72rem',
                  transform: 'rotate(-10deg)', background: 'rgba(196,149,42,0.04)'
                }}>
                  OFFICIAL<br />SEAL<br />HARRINGTON
                </div>
              </div>

              {/* Right: Signature */}
              <div style={{ textAlign: 'left', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                <div>توقيع المدير الأكاديمي</div>
                <div style={{ height: 35, display: 'flex', alignItems: 'center', justifyContent: 'flex-start' }}>
                  <span style={{ fontFamily: 'cursive', fontSize: '1.1rem', color: 'var(--navy)' }}>Harrington Academic Board</span>
                </div>
                <div style={{ borderTop: '1px dotted var(--ink-light)', paddingTop: 2, width: '140px' }}>
                  الختم والاعتماد الرسمي
                </div>
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
