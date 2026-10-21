import React, { useState } from 'react';
import {
  Award, Printer, X, CheckCircle, ShieldCheck, Download,
  Settings, Globe, Calendar, FileText, User, Building, QrCode,
  Save, Loader2, Sparkles, CheckCircle2, ChevronDown, ChevronUp
} from 'lucide-react';
import { portalClient } from '../../../lib/portalClient';
import { useToast } from '../../../context/ToastContext';

export default function TeacherCertificateModal({
  teacher,
  schedules = [],
  existingCertificate = null,
  onClose,
  onCertificateIssued
}) {
  if (!teacher) return null;

  const { showToast } = useToast();

  // Language: 'en' (English - Embassies standard), 'fr' (French - Campus France), 'ar' (Arabic - Ministries), 'bilingual' (EN/AR)
  const [certLang, setCertLang] = useState(existingCertificate?.language || 'en');
  const [showConfig, setShowConfig] = useState(!existingCertificate);
  const [saving, setSaving] = useState(false);
  const [savedCert, setSavedCert] = useState(existingCertificate);

  // Default serial number or existing
  const initialCertNumber = existingCertificate?.certificate_number ||
    `HH-TC-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

  // Default estimated hours based on schedules
  const estimatedHours = schedules.length > 0 ? schedules.length * 90 : 360;

  // Form state for customization
  const [form, setForm] = useState({
    certificate_number: initialCertNumber,
    teacher_name: existingCertificate?.teacher_name || teacher.full_name || '',
    teacher_name_en: existingCertificate?.teacher_name_en || teacher.full_name || '',
    passport_or_id: existingCertificate?.passport_or_id || '',
    nationality: existingCertificate?.nationality || 'Algerian',
    specialization: existingCertificate?.specialization || teacher.specialization || 'English Language & Linguistics',
    job_title: existingCertificate?.job_title || 'Certified Senior Language Instructor',
    start_date: existingCertificate?.start_date ||
      (teacher.created_at ? new Date(teacher.created_at).toISOString().split('T')[0] : '2023-09-15'),
    end_date: existingCertificate?.end_date || '',
    is_current: existingCertificate ? existingCertificate.is_current : true,
    total_hours: existingCertificate?.total_hours || estimatedHours,
    course_levels: existingCertificate?.course_levels || 'CEFR Levels A1 - C1, Academic Preparation & Business Communication',
    addressed_to: existingCertificate?.addressed_to || 'To Whom It May Concern',
    notes: existingCertificate?.notes || '',
    issue_date: existingCertificate?.issue_date || new Date().toISOString().split('T')[0],
  });

  const verificationUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/verify/teacher/${form.certificate_number}`
    : `https://harringtonhouse.org/verify/teacher/${form.certificate_number}`;

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(verificationUrl)}`;

  const handlePrint = () => {
    const originalTitle = document.title;
    const safeName = (form.teacher_name_en || form.teacher_name || 'Teacher').replace(/[^a-zA-Z0-9 ]/g, '').trim();
    document.title = `Harrington-House-Teacher-Certificate-${safeName}-${form.certificate_number}`;
    window.print();
    setTimeout(() => { document.title = originalTitle; }, 2000);
  };

  async function handleSaveCertificate() {
    setSaving(true);
    try {
      const payload = {
        certificate_number: form.certificate_number,
        teacher_id: teacher.id,
        teacher_name: form.teacher_name.trim(),
        teacher_name_en: form.teacher_name_en.trim(),
        passport_or_id: form.passport_or_id.trim() || null,
        nationality: form.nationality.trim() || null,
        specialization: form.specialization.trim(),
        job_title: form.job_title.trim(),
        start_date: form.start_date || null,
        end_date: form.is_current ? null : (form.end_date || null),
        is_current: form.is_current,
        total_hours: parseInt(form.total_hours || 0, 10),
        course_levels: form.course_levels.trim(),
        language: certLang,
        addressed_to: form.addressed_to.trim() || 'To Whom It May Concern',
        notes: form.notes.trim() || null,
        issue_date: form.issue_date,
        issued_by: 'Academic Board & Direction'
      };

      if (savedCert?.id) {
        // Update existing
        const { data, error } = await portalClient.database
          .from('teacher_certificates')
          .update(payload)
          .eq('id', savedCert.id)
          .select()
          .single();
        if (error) throw error;
        setSavedCert(data);
        showToast('تم تحديث بيانات الشهادة بنجاح في السجل الرسمي', 'success');
        if (onCertificateIssued) onCertificateIssued(data);
      } else {
        // Insert new
        const { data, error } = await portalClient.database
          .from('teacher_certificates')
          .insert([payload])
          .select()
          .single();
        if (error) throw error;
        setSavedCert(data);
        showToast('تم تسجيل وإصدار شهادة التدريس بنجاح في سجل الأكاديمية الرسمي!', 'success');
        if (onCertificateIssued) onCertificateIssued(data);
      }
      setShowConfig(false);
    } catch (err) {
      showToast(err.message || 'حدث خطأ أثناء حفظ الشهادة', 'error');
    } finally {
      setSaving(false);
    }
  }

  // Format dates for display
  const formatDateDisplay = (dateStr, lang) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      if (lang === 'ar') return d.toLocaleDateString('ar-DZ', { year: 'numeric', month: 'long', day: 'numeric' });
      if (lang === 'fr') return d.toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });
      return d.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="no-print-bg" style={{
      position: 'fixed', inset: 0, zIndex: 1300,
      background: 'rgba(0,19,38,0.7)', backdropFilter: 'blur(6px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1rem', overflowY: 'auto'
    }}>
      <div style={{
        background: '#fff', borderRadius: 16, width: '100%', maxWidth: 1040,
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)', overflow: 'hidden', position: 'relative',
        maxHeight: '94vh', display: 'flex', flexDirection: 'column'
      }}>

        {/* ── Top Control Bar (Hidden on Print) ── */}
        <div className="no-print" style={{
          background: 'var(--navy)', padding: '0.85rem 1.5rem',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          color: '#fff', borderBottom: '2px solid var(--gold)', flexWrap: 'wrap', gap: 10
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8, background: 'rgba(196,149,42,0.15)',
              border: '1px solid var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--gold)'
            }}>
              <Award size={20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <strong style={{ fontSize: '1rem', color: '#fff', fontFamily: 'var(--font-display)' }}>
                  إصدار شهادة تدريس واعتماد رسمي للأستاذ
                </strong>
                <span style={{
                  fontSize: '0.7rem', padding: '2px 8px', borderRadius: 100,
                  background: savedCert ? 'rgba(34,197,94,0.2)' : 'rgba(234,179,8,0.2)',
                  color: savedCert ? '#4ade80' : '#facc15', border: '1px solid currentColor', fontWeight: 700
                }}>
                  {savedCert ? '✓ مسجلة رسمياً بالسجل' : 'مسودة جديدة'}
                </span>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--gold)' }}>
                Official Teacher Certificate & Experience Letter (Embassies & Public Administrations)
              </div>
            </div>
          </div>

          {/* Language selector & actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', background: 'rgba(255,255,255,0.1)', borderRadius: 8, padding: 3 }}>
              {[
                { id: 'en', label: 'English (Embassies)' },
                { id: 'fr', label: 'Français' },
                { id: 'ar', label: 'العربية' },
                { id: 'bilingual', label: 'Bilingual (EN/AR)' },
              ].map(lang => (
                <button
                  key={lang.id}
                  onClick={() => setCertLang(lang.id)}
                  style={{
                    border: 'none', padding: '4px 9px', borderRadius: 6,
                    background: certLang === lang.id ? 'var(--gold)' : 'transparent',
                    color: certLang === lang.id ? '#fff' : 'rgba(255,255,255,0.75)',
                    fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit'
                  }}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowConfig(p => !p)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '0.45rem 0.85rem', borderRadius: 8,
                background: showConfig ? 'var(--gold)' : 'rgba(255,255,255,0.12)',
                color: '#fff', border: 'none', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer'
              }}
            >
              <Settings size={14} />
              {showConfig ? 'إخفاء التخصيص' : 'تخصيص البيانات'}
              {showConfig ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            <button
              onClick={handleSaveCertificate}
              disabled={saving}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '0.45rem 1rem', borderRadius: 8,
                background: '#16a34a', color: '#fff', border: 'none',
                fontSize: '0.78rem', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit'
              }}
            >
              {saving ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
              {savedCert ? 'تحديث السجل' : 'حفظ وتسجيل رسمي'}
            </button>

            <button
              onClick={handlePrint}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '0.45rem 1.1rem', borderRadius: 8,
                background: 'var(--gold)', color: '#fff', border: 'none',
                fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(0,0,0,0.25)', fontFamily: 'inherit'
              }}
            >
              <Printer size={15} /> طباعة وتصدير PDF
            </button>

            <button
              onClick={onClose}
              style={{
                background: 'rgba(255,255,255,0.12)', border: 'none',
                color: '#fff', width: 32, height: 32, borderRadius: 8,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* ── Customization Controls Panel (Collapsible) ── */}
        {showConfig && (
          <div className="no-print" style={{
            background: 'var(--cream)', borderBottom: '1px solid var(--border)',
            padding: '1rem 1.5rem', maxHeight: '250px', overflowY: 'auto',
            fontSize: '0.8rem', direction: 'rtl', textAlign: 'right'
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.75rem' }}>
              <div>
                <label style={{ display: 'block', fontWeight: 700, color: 'var(--navy)', marginBottom: 3 }}>
                  الاسم الكامل (بالأحرف اللاتينية / الإنجليزية) *
                </label>
                <input
                  type="text"
                  value={form.teacher_name_en}
                  onChange={e => setForm({ ...form, teacher_name_en: e.target.value })}
                  placeholder="e.g. Dr. Ahmed Benali"
                  style={{ width: '100%', padding: '0.45rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box', direction: 'ltr' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 700, color: 'var(--navy)', marginBottom: 3 }}>
                  الاسم الكامل (باللغة العربية)
                </label>
                <input
                  type="text"
                  value={form.teacher_name}
                  onChange={e => setForm({ ...form, teacher_name: e.target.value })}
                  style={{ width: '100%', padding: '0.45rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 700, color: 'var(--navy)', marginBottom: 3 }}>
                  رقم جواز السفر أو بطاقة الهوية (Passport / ID) *
                </label>
                <input
                  type="text"
                  value={form.passport_or_id}
                  onChange={e => setForm({ ...form, passport_or_id: e.target.value })}
                  placeholder="e.g. Passport: 219842109 / CNI: 1092384"
                  style={{ width: '100%', padding: '0.45rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box', direction: 'ltr' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 700, color: 'var(--navy)', marginBottom: 3 }}>
                  الجنسية (Nationality)
                </label>
                <input
                  type="text"
                  value={form.nationality}
                  onChange={e => setForm({ ...form, nationality: e.target.value })}
                  placeholder="Algerian / British / etc."
                  style={{ width: '100%', padding: '0.45rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 700, color: 'var(--navy)', marginBottom: 3 }}>
                  المسمى الوظيفي الأكاديمي (Job Title)
                </label>
                <input
                  type="text"
                  value={form.job_title}
                  onChange={e => setForm({ ...form, job_title: e.target.value })}
                  style={{ width: '100%', padding: '0.45rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 700, color: 'var(--navy)', marginBottom: 3 }}>
                  مادة التدريس والتخصص (Subject & Field)
                </label>
                <input
                  type="text"
                  value={form.specialization}
                  onChange={e => setForm({ ...form, specialization: e.target.value })}
                  style={{ width: '100%', padding: '0.45rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 700, color: 'var(--navy)', marginBottom: 3 }}>
                  تاريخ بداية التدريس / التعاقد
                </label>
                <input
                  type="date"
                  value={form.start_date}
                  onChange={e => setForm({ ...form, start_date: e.target.value })}
                  style={{ width: '100%', padding: '0.45rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                  <label style={{ fontWeight: 700, color: 'var(--navy)' }}>تاريخ النهاية</label>
                  <label style={{ fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', color: '#16a34a' }}>
                    <input
                      type="checkbox"
                      checked={form.is_current}
                      onChange={e => setForm({ ...form, is_current: e.target.checked })}
                    />
                    مستمر بالخدمة حتى الآن
                  </label>
                </div>
                {!form.is_current ? (
                  <input
                    type="date"
                    value={form.end_date}
                    onChange={e => setForm({ ...form, end_date: e.target.value })}
                    style={{ width: '100%', padding: '0.45rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                  />
                ) : (
                  <div style={{ padding: '0.45rem', background: 'rgba(22,163,74,0.08)', borderRadius: 6, color: '#16a34a', fontWeight: 700, fontSize: '0.78rem' }}>
                    مستمر حالياً (Present / Active)
                  </div>
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 700, color: 'var(--navy)', marginBottom: 3 }}>
                  إجمالي ساعات التدريس المعتمدة
                </label>
                <input
                  type="number"
                  value={form.total_hours}
                  onChange={e => setForm({ ...form, total_hours: e.target.value })}
                  style={{ width: '100%', padding: '0.45rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 700, color: 'var(--navy)', marginBottom: 3 }}>
                  الجهة الموجه إليها (Addressed To)
                </label>
                <input
                  type="text"
                  value={form.addressed_to}
                  onChange={e => setForm({ ...form, addressed_to: e.target.value })}
                  placeholder="To Whom It May Concern / Ambassade de France / etc."
                  style={{ width: '100%', padding: '0.45rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ display: 'block', fontWeight: 700, color: 'var(--navy)', marginBottom: 3 }}>
                  المستويات والبرامج المدرّسة (CEFR Levels & Programs)
                </label>
                <input
                  type="text"
                  value={form.course_levels}
                  onChange={e => setForm({ ...form, course_levels: e.target.value })}
                  style={{ width: '100%', padding: '0.45rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                />
              </div>
            </div>
          </div>
        )}

        {/* ── Printable Certificate Body (A4 Style) ── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', background: '#e9ecef', display: 'flex', justifyContent: 'center' }}>
          <div
            id="printable-teacher-certificate"
            className="printable-receipt-container certificate-paper"
            style={{
              background: '#ffffff',
              width: '100%',
              maxWidth: '860px',
              minHeight: '1120px',
              padding: '2.8rem 2.8rem',
              boxSizing: 'border-box',
              position: 'relative',
              boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
              fontFamily: "'Cairo', 'Segoe UI', Arial, sans-serif",
              color: '#0a2540',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              border: '14px double #0a2540',
              direction: certLang === 'ar' ? 'rtl' : 'ltr',
              textAlign: certLang === 'ar' ? 'right' : 'left'
            }}
          >
            {/* Ornamental Gold Inset Border */}
            <div style={{
              position: 'absolute', inset: 8,
              border: '1px solid #c4952a',
              pointerEvents: 'none'
            }} />
            <div style={{
              position: 'absolute', inset: 12,
              border: '1px solid rgba(196,149,42,0.4)',
              pointerEvents: 'none'
            }} />

            {/* Corner Filigree Decorations */}
            <div style={{ position: 'absolute', top: 16, left: 16, width: 34, height: 34, borderTop: '3px solid #c4952a', borderLeft: '3px solid #c4952a' }} />
            <div style={{ position: 'absolute', top: 16, right: 16, width: 34, height: 34, borderTop: '3px solid #c4952a', borderRight: '3px solid #c4952a' }} />
            <div style={{ position: 'absolute', bottom: 16, left: 16, width: 34, height: 34, borderBottom: '3px solid #c4952a', borderLeft: '3px solid #c4952a' }} />
            <div style={{ position: 'absolute', bottom: 16, right: 16, width: 34, height: 34, borderBottom: '3px solid #c4952a', borderRight: '3px solid #c4952a' }} />

            {/* Background Watermark Crest */}
            <div style={{
              position: 'absolute', inset: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              pointerEvents: 'none', opacity: 0.035, zIndex: 0
            }}>
              <div style={{ width: 440, height: 440, borderRadius: '50%', border: '24px solid #0a2540', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18rem', fontWeight: 900, color: '#0a2540', fontFamily: 'serif' }}>
                H
              </div>
            </div>

            {/* ── SECTION 1: OFFICIAL INSTITUTIONAL HEADER ── */}
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #c4952a', paddingBottom: '1rem', gap: 14 }}>
                {/* Logo & Bilingual Institute Title */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{
                    width: 62, height: 62, borderRadius: '50%',
                    background: '#0a2540', border: '3px solid #c4952a',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#c4952a', fontWeight: 900, fontSize: '1.9rem', flexShrink: 0,
                    boxShadow: '0 4px 10px rgba(10,37,64,0.3)'
                  }}>
                    H
                  </div>
                  <div>
                    <h1 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 900, color: '#0a2540', fontFamily: 'serif', letterSpacing: '0.04em', lineHeight: 1.2 }}>
                      HARRINGTON HOUSE LANGUAGE ACADEMY
                    </h1>
                    <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#c4952a', fontFamily: "'Cairo', sans-serif", marginTop: 2 }}>
                      معهد هارينغتون هاوس للغات والدراسات الأكاديمية
                    </div>
                    <div style={{ fontSize: '0.68rem', color: '#4b5563', letterSpacing: '0.08em', marginTop: 2, textTransform: 'uppercase' }}>
                      ACCREDITED INSTITUTE OF LANGUAGES & PROFESSIONAL TRAINING
                    </div>
                  </div>
                </div>

                {/* Official Accreditation Badges */}
                <div style={{ textAlign: certLang === 'ar' ? 'left' : 'right', fontSize: '0.68rem', color: '#4b5563', lineHeight: 1.45, borderLeft: certLang === 'ar' ? 'none' : '1px solid #e5e7eb', borderRight: certLang === 'ar' ? '1px solid #e5e7eb' : 'none', paddingLeft: certLang === 'ar' ? 0 : 12, paddingRight: certLang === 'ar' ? 12 : 0 }}>
                  <div><strong>Accreditation:</strong> HH-EDU-DZ-2022/441</div>
                  <div><strong>Commercial Reg:</strong> 16/00-0982341B22</div>
                  <div><strong>Tax ID (NIF):</strong> 002216098234195</div>
                  <div><strong>Address:</strong> 14 Blvd des Martyrs, Algiers</div>
                  <div><strong>Web:</strong> www.harringtonhouse.org</div>
                </div>
              </div>

              {/* Document Reference & Addressee Line */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.85rem', fontSize: '0.78rem', color: '#4b5563' }}>
                <div>
                  <span style={{ color: '#0a2540', fontWeight: 700 }}>REF: </span>
                  <span style={{ fontFamily: 'monospace', fontWeight: 800, color: '#c4952a' }}>{form.certificate_number}</span>
                </div>
                <div>
                  <span style={{ color: '#0a2540', fontWeight: 700 }}>
                    {certLang === 'ar' ? 'تاريخ التحرير: ' : certLang === 'fr' ? 'Date de délivrance: ' : 'Date of Issuance: '}
                  </span>
                  <strong>{formatDateDisplay(form.issue_date, certLang)}</strong>
                </div>
              </div>
            </div>

            {/* ── SECTION 2: CERTIFICATE TITLE & STATEMENT ── */}
            <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', margin: '1.25rem 0 1rem' }}>
              {/* Title based on language */}
              {certLang === 'en' && (
                <>
                  <div style={{ fontSize: '0.82rem', letterSpacing: '0.2em', color: '#c4952a', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>
                    Official Pedagogical & Academic Attestation
                  </div>
                  <h2 style={{ margin: 0, fontSize: '1.65rem', fontWeight: 900, color: '#0a2540', fontFamily: 'serif', letterSpacing: '0.04em', textTransform: 'uppercase', borderBottom: '2px solid #0a2540', display: 'inline-block', paddingBottom: 4 }}>
                    CERTIFICATE OF TEACHING SERVICE & ACCREDITATION
                  </h2>
                  <div style={{ fontSize: '0.82rem', color: '#6b7280', marginTop: 6, fontStyle: 'italic' }}>
                    Issued for Administrative, Academic, and Consular / Visa Application Formalities
                  </div>
                </>
              )}

              {certLang === 'fr' && (
                <>
                  <div style={{ fontSize: '0.82rem', letterSpacing: '0.2em', color: '#c4952a', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>
                    Attestation Académique et Pédagogique Officielle
                  </div>
                  <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 900, color: '#0a2540', fontFamily: 'serif', letterSpacing: '0.04em', textTransform: 'uppercase', borderBottom: '2px solid #0a2540', display: 'inline-block', paddingBottom: 4 }}>
                    ATTESTATION D'ENSEIGNEMENT ET D'EXPÉRIENCE
                  </h2>
                  <div style={{ fontSize: '0.82rem', color: '#6b7280', marginTop: 6, fontStyle: 'italic' }}>
                    Délivrée pour servir et valoir ce que de droit auprès des administrations et consulats
                  </div>
                </>
              )}

              {certLang === 'ar' && (
                <>
                  <div style={{ fontSize: '0.85rem', color: '#c4952a', fontWeight: 800, marginBottom: 4 }}>
                    شهادة تدريس واعتماد أكاديمي معتمدة رسمياً
                  </div>
                  <h2 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 900, color: '#0a2540', fontFamily: "'Cairo', sans-serif", borderBottom: '2px solid #0a2540', display: 'inline-block', paddingBottom: 4 }}>
                    شهادة ممارسة مهنة التدريس والخبرة الأكاديمية
                  </h2>
                  <div style={{ fontSize: '0.85rem', color: '#6b7280', marginTop: 6 }}>
                    مُسلّمة لتقديمها لدى الإدارات العمومية والبعثات الدبلوماسية والقنصلية
                  </div>
                </>
              )}

              {certLang === 'bilingual' && (
                <>
                  <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 900, color: '#0a2540', fontFamily: 'serif', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
                    CERTIFICATE OF TEACHING SERVICE & ACCREDITATION
                  </h2>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#c4952a', marginTop: 2 }}>
                    شهادة تدريس وخبرة أكاديمية معتمدة رسمياً
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: 4 }}>
                    Issued for Administrative, Consular & Academic Purposes | صالحة لكافة المعاملات الإدارية والقنصلية
                  </div>
                </>
              )}

              {/* Addressee tag */}
              <div style={{ marginTop: '0.75rem', display: 'inline-block', background: 'rgba(10,37,64,0.04)', border: '1px solid rgba(10,37,64,0.15)', padding: '3px 16px', borderRadius: 100, fontSize: '0.78rem', fontWeight: 700, color: '#0a2540' }}>
                {certLang === 'ar' ? 'الجهة الموجه إليها: ' : 'Addressed to: '} {form.addressed_to}
              </div>
            </div>

            {/* ── SECTION 3: FORMAL CERTIFICATION STATEMENT ── */}
            <div style={{ position: 'relative', zIndex: 1, margin: '0.5rem 0', lineHeight: 1.7, fontSize: '0.92rem' }}>
              {certLang === 'en' && (
                <p style={{ margin: 0, textAlign: 'justify' }}>
                  The Board of Governors and Academic Direction of <strong>Harrington House Language Academy</strong> hereby formally certify that:
                </p>
              )}
              {certLang === 'fr' && (
                <p style={{ margin: 0, textAlign: 'justify' }}>
                  La Direction Académique et le Conseil Pédagogique de <strong>Harrington House Language Academy</strong> certifient par la présente que :
                </p>
              )}
              {certLang === 'ar' && (
                <p style={{ margin: 0, textAlign: 'justify' }}>
                  يشهد مجلس إدارة والمديرية الأكاديمية لـ <strong>معهد هارينغتون هاوس للغات والدراسات الأكاديمية</strong> بأن الأستاذ(ة):
                </p>
              )}
              {certLang === 'bilingual' && (
                <p style={{ margin: 0, textAlign: 'justify' }}>
                  The Academic Board of <strong>Harrington House Language Academy</strong> certifies that / تشهد المديرية الأكاديمية بأن:
                </p>
              )}

              {/* Teacher Identity Highlight Box */}
              <div style={{
                background: 'linear-gradient(135deg, rgba(196,149,42,0.06) 0%, rgba(10,37,64,0.03) 100%)',
                border: '1.5px solid #c4952a',
                borderRadius: 10,
                padding: '1.1rem 1.4rem',
                margin: '0.85rem 0',
                display: 'grid',
                gridTemplateColumns: '2fr 1fr',
                gap: 12
              }}>
                <div>
                  <div style={{ fontSize: '0.72rem', color: '#c4952a', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Instructor Full Name / اسم الأستاذ(ة)
                  </div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#0a2540', fontFamily: 'serif', marginTop: 2 }}>
                    {form.teacher_name_en}
                  </div>
                  {form.teacher_name && form.teacher_name !== form.teacher_name_en && (
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#4b5563', fontFamily: "'Cairo', sans-serif", marginTop: 2 }}>
                      {form.teacher_name}
                    </div>
                  )}
                  <div style={{ fontSize: '0.82rem', color: '#4b5563', marginTop: 6 }}>
                    <strong>Role / Title:</strong> {form.job_title}
                  </div>
                </div>

                <div style={{ borderLeft: certLang === 'ar' ? 'none' : '1px dashed #c4952a', borderRight: certLang === 'ar' ? '1px dashed #c4952a' : 'none', paddingLeft: certLang === 'ar' ? 0 : 14, paddingRight: certLang === 'ar' ? 14 : 0, fontSize: '0.78rem', color: '#4b5563', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4 }}>
                  <div>
                    <span style={{ fontWeight: 700, color: '#0a2540' }}>Passport / CNI: </span>
                    <strong style={{ color: '#0a2540', fontFamily: 'monospace' }}>{form.passport_or_id || 'On File / مُسجل'}</strong>
                  </div>
                  <div>
                    <span style={{ fontWeight: 700, color: '#0a2540' }}>Nationality: </span>
                    <span>{form.nationality}</span>
                  </div>
                  <div>
                    <span style={{ fontWeight: 700, color: '#0a2540' }}>Specialization: </span>
                    <span>{form.specialization}</span>
                  </div>
                </div>
              </div>

              {/* Service & Teaching Metrics Grid */}
              <div style={{ marginTop: '0.75rem' }}>
                <p style={{ margin: '0 0 0.5rem', textAlign: 'justify' }}>
                  {certLang === 'en' && 'Has been officially engaged as an accredited faculty member and instructor, with the following documented record:'}
                  {certLang === 'fr' && "A exercé ses fonctions d'enseignant-formateur agréé selon les états de service ci-dessous :"}
                  {certLang === 'ar' && 'قد مارس(ت) مهام التدريس والتأطير الأكاديمي لدى معهدنا وفق البيانات المعتمدة التالية:'}
                  {certLang === 'bilingual' && 'Has performed teaching and pedagogical duties with the following documented service record:'}
                </p>

                <table style={{
                  width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem',
                  border: '1px solid #d1d5db', background: '#fff'
                }}>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td style={{ padding: '8px 12px', background: 'rgba(10,37,64,0.03)', fontWeight: 700, color: '#0a2540', width: '35%' }}>
                        {certLang === 'ar' ? 'فترة التدريس والخدمة' : 'Service Period / Tenure'}
                      </td>
                      <td style={{ padding: '8px 12px', color: '#111827', fontWeight: 600 }}>
                        {formatDateDisplay(form.start_date, certLang)} &nbsp;&rarr;&nbsp;{' '}
                        {form.is_current ? (
                          <strong style={{ color: '#16a34a' }}>
                            {certLang === 'ar' ? 'حتى تاريخه (مستمر بالخدمة)' : certLang === 'fr' ? 'À ce jour (En fonction)' : 'Present (Currently Active)'}
                          </strong>
                        ) : (
                          formatDateDisplay(form.end_date, certLang)
                        )}
                      </td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td style={{ padding: '8px 12px', background: 'rgba(10,37,64,0.03)', fontWeight: 700, color: '#0a2540' }}>
                        {certLang === 'ar' ? 'إجمالي الساعات التدريسية المعتمدة' : 'Accredited Teaching Volume'}
                      </td>
                      <td style={{ padding: '8px 12px', color: '#111827', fontWeight: 700 }}>
                        <span style={{ color: '#c4952a', fontSize: '0.95rem' }}>{form.total_hours}</span>{' '}
                        {certLang === 'ar' ? 'ساعة تدريسية معتمدة' : 'Certified Contact Teaching Hours'}
                      </td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td style={{ padding: '8px 12px', background: 'rgba(10,37,64,0.03)', fontWeight: 700, color: '#0a2540' }}>
                        {certLang === 'ar' ? 'المستويات والمقررات المُنجزة' : 'Curricula & CEFR Levels'}
                      </td>
                      <td style={{ padding: '8px 12px', color: '#111827' }}>
                        {form.course_levels}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: '8px 12px', background: 'rgba(10,37,64,0.03)', fontWeight: 700, color: '#0a2540' }}>
                        {certLang === 'ar' ? 'التقييم المهني والبيداغوجي' : 'Pedagogical Evaluation'}
                      </td>
                      <td style={{ padding: '8px 12px', color: '#16a34a', fontWeight: 700 }}>
                        ★ EXCELLENT &bull; HIGH PROFESSIONAL CONDUCT & STUDENT SATISFACTION
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Legal Validity Paragraph (Acceptable for Embassies & Ministries) */}
              <div style={{
                marginTop: '1rem',
                padding: '0.75rem 1rem',
                borderLeft: certLang === 'ar' ? 'none' : '3px solid #c4952a',
                borderRight: certLang === 'ar' ? '3px solid #c4952a' : 'none',
                background: 'rgba(196,149,42,0.04)',
                fontSize: '0.78rem',
                lineHeight: 1.6,
                color: '#374151',
                textAlign: 'justify'
              }}>
                {certLang === 'en' && (
                  <>
                    Throughout their tenure at Harrington House, the instructor has exhibited exemplary pedagogical competence, academic integrity, and strict adherence to institutional standards. This official certificate is issued upon the request of the interested party to serve and validate any legal, administrative, academic, or visa/consular formalities.
                  </>
                )}
                {certLang === 'fr' && (
                  <>
                    Durant son engagement, l'intéressé(e) a fait preuve de compétences pédagogiques remarquables, d'assiduité et d'un dévouement professionnel exemplaire. La présente attestation est délivrée à la demande de l'intéressé(e) pour servir et valoir ce que de droit auprès de toutes administrations publiques et représentations consulaires.
                  </>
                )}
                {certLang === 'ar' && (
                  <>
                    خلال فترة عمله(ا) لدى معهدنا، أثبت(ت) كفاءة بيداغوجية عالية وأخلاقاً مهنية رفيعة مع الالتزام التام بالمعايير الأكاديمية المعتمدة. وقد سُلّمت هذه الشهادة بطلب من المعني(ة) لتقديمها واستعمالها في كافة المعاملات الإدارية، الأكاديمية، والتأشيرات الدبلوماسية والقنصلية.
                  </>
                )}
                {certLang === 'bilingual' && (
                  <>
                    This certificate is issued to validate legal, administrative, and visa/consular formalities.
                    <br />
                    سُلّمت هذه الشهادة بناءً على طلب المعني(ة) لاستعمالها في كافة المعاملات الإدارية والقنصلية الرسمية.
                  </>
                )}
              </div>
            </div>

            {/* ── SECTION 4: SECURITY VERIFICATION, STAMP & DUAL SIGNATURES ── */}
            <div style={{ position: 'relative', zIndex: 1, borderTop: '2px solid #0a2540', paddingTop: '1.25rem', marginTop: '1.25rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr 1.1fr', alignItems: 'center', textAlign: 'center', gap: 10 }}>

                {/* Left: Dynamic QR Code & Electronic Verification */}
                <div style={{ textAlign: certLang === 'ar' ? 'right' : 'left', fontSize: '0.7rem', color: '#4b5563' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <img
                      src={qrImageUrl}
                      alt="Verification QR Code"
                      style={{ width: 68, height: 68, border: '1px solid #d1d5db', borderRadius: 4, padding: 2, background: '#fff' }}
                    />
                    <div>
                      <div style={{ fontWeight: 800, color: '#0a2540', fontSize: '0.72rem' }}>
                        SCAN TO VERIFY
                      </div>
                      <div style={{ color: '#c4952a', fontWeight: 700, marginTop: 1, fontSize: '0.65rem' }}>
                        التحقق الفوري عبر السجل
                      </div>
                      <div style={{ fontSize: '0.62rem', color: '#6b7280', marginTop: 2, wordBreak: 'break-all', fontFamily: 'monospace' }}>
                        {form.certificate_number}
                      </div>
                    </div>
                  </div>
                  <div style={{ marginTop: 6, fontSize: '0.64rem', color: '#9ca3af' }}>
                    Authenticity can be verified online at harringtonhouse.org/verify
                  </div>
                </div>

                {/* Center: Official Embossed Seal / Stamp */}
                <div>
                  <div style={{
                    width: 96, height: 96, borderRadius: '50%',
                    border: '3px double #c4952a', margin: '0 auto',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    color: '#c4952a', fontWeight: 800, fontSize: '0.68rem',
                    transform: 'rotate(-5deg)', background: 'rgba(196,149,42,0.05)',
                    boxShadow: '0 0 0 4px rgba(10,37,64,0.03)',
                    textTransform: 'uppercase', lineHeight: 1.2
                  }}>
                    <div style={{ fontSize: '0.55rem', letterSpacing: '0.08em', color: '#0a2540' }}>HARRINGTON HOUSE</div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 900, color: '#c4952a', margin: '2px 0' }}>OFFICIAL</div>
                    <div style={{ fontSize: '0.7rem', fontWeight: 900, color: '#0a2540' }}>SEAL</div>
                    <div style={{ fontSize: '0.52rem', letterSpacing: '0.05em', color: '#4b5563' }}>ACCREDITED 2022</div>
                  </div>
                </div>

                {/* Right: Dual Signatures */}
                <div style={{ textAlign: certLang === 'ar' ? 'left' : 'right', fontSize: '0.72rem', color: '#4b5563' }}>
                  <div style={{ fontWeight: 700, color: '#0a2540', marginBottom: 2 }}>
                    Director of Academic Affairs & Registrar
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#6b7280', marginBottom: 4 }}>
                    المدير الأكاديمي ومسؤول الاعتماد
                  </div>
                  <div style={{ height: 32, display: 'flex', alignItems: 'center', justifyContent: certLang === 'ar' ? 'flex-start' : 'flex-end' }}>
                    <span style={{ fontFamily: 'cursive', fontSize: '1.25rem', color: '#0a2540', fontWeight: 700 }}>
                      A. Harrington, Ph.D.
                    </span>
                  </div>
                  <div style={{
                    borderTop: '1px solid #9ca3af',
                    paddingTop: 3,
                    display: 'inline-block',
                    minWidth: 150,
                    textAlign: 'center',
                    fontSize: '0.65rem',
                    color: '#6b7280'
                  }}>
                    Signature & Institutional Seal
                  </div>
                </div>

              </div>
            </div>

            {/* Micro Legal Security Footer */}
            <div style={{
              position: 'relative', zIndex: 1, textAlign: 'center',
              borderTop: '1px dotted #e5e7eb', paddingTop: 6, marginTop: 8,
              fontSize: '0.62rem', color: '#9ca3af', letterSpacing: '0.02em'
            }}>
              Harrington House Language Institute &bull; Document ID: {form.certificate_number} &bull; Valid without physical alteration &bull; Registered in Harrington House ERP Central Registry
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
