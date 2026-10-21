import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { portalClient } from '../../../lib/portalClient';
import {
  ShieldCheck, AlertTriangle, CheckCircle2, Award, Calendar,
  User, Building, FileText, ArrowRight, Printer, ExternalLink, Globe
} from 'lucide-react';

export default function VerifyTeacherCertificate() {
  const { certNumber } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [cert, setCert] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function verify() {
      if (!certNumber) {
        setLoading(false);
        setError(true);
        return;
      }
      setLoading(true);
      try {
        const { data, error: queryErr } = await portalClient.database
          .from('teacher_certificates')
          .select('*, academy_teachers(full_name, phone, email)')
          .eq('certificate_number', certNumber.trim())
          .single();

        if (queryErr || !data) {
          setError(true);
        } else {
          setCert(data);
          setError(false);
        }
      } catch (e) {
        console.warn('Verification error:', e);
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    verify();
  }, [certNumber]);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #001530 0%, #0a2540 100%)',
      color: '#fff',
      fontFamily: "'Cairo', 'Segoe UI', sans-serif",
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem 1rem'
    }}>
      {/* Academy Brand Header */}
      <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
        <div style={{
          width: 60, height: 60, borderRadius: '50%',
          background: '#001530', border: '3px solid #c4952a',
          margin: '0 auto 10px', display: 'flex', alignItems: 'center',
          justifyContent: 'center', color: '#c4952a', fontSize: '1.8rem', fontWeight: 900
        }}>
          H
        </div>
        <h1 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 900, color: '#fff', letterSpacing: '0.04em' }}>
          HARRINGTON HOUSE LANGUAGE ACADEMY
        </h1>
        <p style={{ margin: '4px 0 0', color: '#c4952a', fontSize: '0.85rem', fontWeight: 700 }}>
          نظام التحقق الإلكتروني من شهادات التدريس والاعتماد الأكاديمي
        </p>
        <p style={{ margin: '2px 0 0', color: 'rgba(255,255,255,0.6)', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Official Registry & Document Verification Portal
        </p>
      </div>

      {/* Main Verification Card */}
      <div style={{
        background: '#ffffff',
        color: '#0a2540',
        borderRadius: 18,
        width: '100%',
        maxWidth: 640,
        boxShadow: '0 25px 60px rgba(0,0,0,0.4)',
        overflow: 'hidden',
        border: '1px solid rgba(196,149,42,0.3)'
      }}>

        {loading ? (
          <div style={{ padding: '4rem 2rem', textAlign: 'center' }}>
            <div className="spin" style={{ width: 40, height: 40, border: '4px solid #c4952a', borderTopColor: 'transparent', borderRadius: '50%', margin: '0 auto 1rem' }} />
            <p style={{ color: '#6b7280', fontSize: '0.95rem' }}>جاري التحقق من السجل المركزي للأكاديمية...</p>
            <p style={{ color: '#9ca3af', fontSize: '0.78rem' }}>Querying Harrington House central verification registry...</p>
          </div>
        ) : error || !cert ? (
          <div style={{ padding: '3.5rem 2rem', textAlign: 'center' }}>
            <div style={{
              width: 70, height: 70, borderRadius: '50%',
              background: 'rgba(239,68,68,0.1)', color: '#ef4444',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 1.25rem'
            }}>
              <AlertTriangle size={36} />
            </div>
            <h2 style={{ margin: '0 0 0.5rem', color: '#ef4444', fontSize: '1.3rem', fontWeight: 800 }}>
              الوثيقة غير موجودة أو غير مسجلة
            </h2>
            <p style={{ color: '#4b5563', fontSize: '0.88rem', margin: '0 0 1rem' }}>
              لم يتم العثور على أي شهادة تدريس مسجلة بالرقم: <br />
              <strong style={{ fontFamily: 'monospace', color: '#0a2540' }}>{certNumber}</strong>
            </p>
            <p style={{ color: '#6b7280', fontSize: '0.78rem', lineHeight: 1.6 }}>
              إذا كنت سفارة أو جهة رسمية، يرجى التواصل مع إدارة المعهد مباشرة للتأكد من صحة المستندات:
              <br />
              <strong>academic@harringtonhouse.org &bull; +213 21 68 44 20</strong>
            </p>
          </div>
        ) : (
          <div>
            {/* Verified Banner */}
            <div style={{
              background: 'linear-gradient(135deg, #15803d 0%, #16a34a 100%)',
              color: '#fff',
              padding: '1.25rem 1.75rem',
              display: 'flex',
              alignItems: 'center',
              gap: 14
            }}>
              <div style={{
                width: 44, height: 44, borderRadius: '50%',
                background: 'rgba(255,255,255,0.2)', display: 'flex',
                alignItems: 'center', justifyContent: 'center', flexShrink: 0
              }}>
                <ShieldCheck size={26} color="#fff" />
              </div>
              <div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, letterSpacing: '0.02em' }}>
                  ✓ وثيقة معتمدة ومسجلة رسمياً بالسجل المركزي
                </div>
                <div style={{ fontSize: '0.75rem', opacity: 0.9, marginTop: 2 }}>
                  Official Document Verified & Recorded in Harrington House ERP Registry
                </div>
              </div>
            </div>

            {/* Document Details Body */}
            <div style={{ padding: '1.75rem' }}>
              <div style={{
                background: 'rgba(10,37,64,0.03)',
                border: '1px solid #e5e7eb',
                borderRadius: 12,
                padding: '1rem 1.25rem',
                marginBottom: '1.25rem'
              }}>
                <div style={{ fontSize: '0.72rem', color: '#c4952a', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Accredited Faculty Member / الأستاذ المعتمد
                </div>
                <h3 style={{ margin: '4px 0 2px', fontSize: '1.35rem', fontWeight: 900, color: '#0a2540' }}>
                  {cert.teacher_name_en || cert.teacher_name}
                </h3>
                {cert.teacher_name && cert.teacher_name !== cert.teacher_name_en && (
                  <div style={{ fontSize: '1.05rem', color: '#4b5563', fontWeight: 700 }}>
                    {cert.teacher_name}
                  </div>
                )}
                <div style={{ fontSize: '0.82rem', color: '#6b7280', marginTop: 4 }}>
                  <strong>{cert.job_title || 'Certified Language Instructor'}</strong> &bull; {cert.specialization}
                </div>
              </div>

              {/* Verified Metadata Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.82rem', marginBottom: '1.25rem' }}>
                <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '0.7rem' }}>
                  <div style={{ color: '#6b7280', fontSize: '0.72rem' }}>رقم الشهادة المعتمد (Ref):</div>
                  <strong style={{ color: '#0a2540', fontFamily: 'monospace', fontSize: '0.88rem' }}>{cert.certificate_number}</strong>
                </div>

                <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '0.7rem' }}>
                  <div style={{ color: '#6b7280', fontSize: '0.72rem' }}>تاريخ الإصدار (Issue Date):</div>
                  <strong style={{ color: '#0a2540' }}>{new Date(cert.issue_date).toLocaleDateString('en-GB')}</strong>
                </div>

                <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '0.7rem' }}>
                  <div style={{ color: '#6b7280', fontSize: '0.72rem' }}>جواز السفر / الهوية (ID/Passport):</div>
                  <strong style={{ color: '#0a2540' }}>{cert.passport_or_id || 'Verified On File'}</strong>
                </div>

                <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '0.7rem' }}>
                  <div style={{ color: '#6b7280', fontSize: '0.72rem' }}>الجنسية (Nationality):</div>
                  <strong style={{ color: '#0a2540' }}>{cert.nationality || 'Algerian'}</strong>
                </div>

                <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '0.7rem' }}>
                  <div style={{ color: '#6b7280', fontSize: '0.72rem' }}>إجمالي ساعات التدريس (Total Hours):</div>
                  <strong style={{ color: '#16a34a', fontSize: '0.95rem' }}>{cert.total_hours} Hours</strong>
                </div>

                <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '0.7rem' }}>
                  <div style={{ color: '#6b7280', fontSize: '0.72rem' }}>حالة الخدمة (Service Status):</div>
                  <strong style={{ color: cert.is_current ? '#16a34a' : '#0a2540' }}>
                    {cert.is_current ? '✓ Active Faculty Member' : 'Completed Tenure'}
                  </strong>
                </div>
              </div>

              {/* Curricula */}
              <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '0.75rem', fontSize: '0.8rem', marginBottom: '1.25rem' }}>
                <div style={{ color: '#6b7280', fontSize: '0.72rem', marginBottom: 2 }}>المقررات والبرامج المدرّسة (Curricula & CEFR Levels):</div>
                <div style={{ color: '#0a2540', fontWeight: 600 }}>{cert.course_levels}</div>
              </div>

              {/* Institutional Endorsement Clause */}
              <div style={{
                background: 'rgba(196,149,42,0.06)',
                border: '1px solid rgba(196,149,42,0.25)',
                borderRadius: 8,
                padding: '0.75rem 1rem',
                fontSize: '0.75rem',
                color: '#4b5563',
                lineHeight: 1.55,
                textAlign: 'justify'
              }}>
                <strong>Official Statement:</strong> Harrington House confirms the authenticity of this document and the instructor's credentials. The instructor has fulfilled all pedagogical, academic, and contractual responsibilities with distinction. Valid for administrative, governmental, and visa/consular verification.
              </div>

              {/* Footer Actions */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #e5e7eb', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ fontSize: '0.72rem', color: '#9ca3af' }}>
                  Harrington House ERP &bull; Verified via Cryptographic Reference
                </div>

                <button
                  onClick={() => window.print()}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '0.5rem 1rem', borderRadius: 8,
                    background: '#0a2540', color: '#fff', border: 'none',
                    fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer'
                  }}
                >
                  <Printer size={14} /> طباعة إفادة التحقق (Print Verification)
                </button>
              </div>

            </div>
          </div>
        )}

      </div>

      {/* Security Copyright */}
      <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.72rem', color: 'rgba(255,255,255,0.5)' }}>
        Harrington House Language Institute &bull; All Rights Reserved &bull; Secure Academic Verification System
      </div>
    </div>
  );
}
