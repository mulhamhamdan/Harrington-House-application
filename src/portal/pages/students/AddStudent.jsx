import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import {
  ArrowRight, ArrowLeft, Save, User, Loader2, Award, Upload, Image,
  FileText, Trash2, BookOpen, ChevronDown, ChevronUp,
  Check, Receipt, Phone, Users, Search, X,
} from 'lucide-react';
import { uploadStudentIdCard, isPdfUrl, fileToBase64 } from '../../utils/studentStorageEngine';
import { resolveStudentPrice } from '../../utils/groupPricingEngine';

/* ─── helpers ── */
function Field({ label, children }) {
  return (
    <div style={{ marginBottom: '1.25rem' }}>
      <label style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.5rem', letterSpacing: '0.04em', textTransform: 'uppercase', fontFamily: 'var(--font-ui)' }}>
        {label}
      </label>
      {children}
    </div>
  );
}
function getDateAfter(days) {
  const d = new Date(); d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

/* ─── styles ── */
const INPUT_STYLE = {
  width: '100%', boxSizing: 'border-box', padding: '0.75rem 1rem',
  background: 'var(--cream)', border: '1px solid var(--border)',
  borderRadius: 8, color: 'var(--ink)', fontSize: '0.9rem', outline: 'none',
  fontFamily: 'inherit', transition: 'border-color 0.2s',
};
const IS = {
  width: '100%', boxSizing: 'border-box', padding: '0.65rem 0.9rem',
  borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)',
  fontSize: '0.875rem', fontFamily: "'Cairo','Segoe UI',sans-serif", outline: 'none',
};

/* ─── Receipt Modal ── */
function ReceiptModal({ receipt, onClose }) {
  if (!receipt) return null;
  const rows = [
    ['الطالب', receipt.student_name],
    ['الهاتف', receipt.student_phone],
    ['المجموعة / الكورس', receipt.course_name],
    ['إجمالي الرسوم', `${receipt.total_fee?.toLocaleString()} ${receipt.currency || 'د.ج'}`],
    ['المبلغ المدفوع', `${receipt.amount_paid?.toLocaleString()} ${receipt.currency || 'د.ج'}`],
    ['الرصيد المتبقي', `${receipt.remaining_balance?.toLocaleString()} ${receipt.currency || 'د.ج'}`],
    ['طريقة الدفع', receipt.payment_method === 'cash' ? 'نقداً' : receipt.payment_method === 'ccp' ? 'CCP بريد جزائر' : receipt.payment_method === 'bank' ? 'تحويل بنكي' : (receipt.payment_method || '')],
    ['استُلم بواسطة', receipt.received_by],
  ];
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(0,19,38,0.55)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 480, padding: '2rem', boxShadow: '0 20px 60px rgba(0,0,0,0.3)', fontFamily: "'Cairo','Segoe UI',sans-serif", direction: 'rtl' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem', borderBottom: '2px dashed #e2e8f0', paddingBottom: '1.25rem' }}>
          <div style={{ fontSize: '2rem', marginBottom: 6 }}>🧾</div>
          <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: 'var(--navy)' }}>إيصال الدفع</h2>
          <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: 4 }}>رقم الإيصال: <strong style={{ color: 'var(--gold)' }}>{receipt.receipt_number}</strong></div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
          {rows.map(([label, val]) => val && (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', padding: '0.35rem 0', borderBottom: '1px solid #f1f5f9' }}>
              <span style={{ color: '#64748b', fontWeight: 500 }}>{label}</span>
              <strong style={{ color: 'var(--navy)' }}>{val}</strong>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={() => window.print()} style={{ flex: 1, padding: '0.7rem', background: 'var(--navy)', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.9rem' }}>
            🖨 طباعة الإيصال
          </button>
          <button onClick={onClose} style={{ padding: '0.7rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, cursor: 'pointer', fontFamily: 'inherit' }}>
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════ */
export default function AddStudent() {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useAuth();
  const { language, isRtl } = useLanguage();
  const lang = language || 'ar';
  const prefill = location.state?.prefill;
  const { showToast } = useToast();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  // ID card
  const [idCardFile, setIdCardFile] = useState(null);
  const [idCardPreview, setIdCardPreview] = useState('');

  // Open groups & dropdown state
  const [openGroups, setOpenGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [groupDropdownOpen, setGroupDropdownOpen] = useState(false);
  const [groupSearchQuery, setGroupSearchQuery] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setGroupDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Student form
  const [form, setForm] = useState({
    student_name: prefill?.student_name || '',
    phone: prefill?.phone || '',
    email: prefill?.email || '',
    date_of_birth: '',
    nationality: '',
    address: '',
    guardian_name: '',
    guardian_phone: '',
    status: 'active',
    notes: prefill?.certificate_code
      ? `تم إجراء اختبار تحديد المستوى. رمز الشهادة: ${prefill.certificate_code}. النتيجة: ${prefill.score}/${prefill.total_questions || 50}`
      : '',
  });

  // Enrollment form
  const [eForm, setEForm] = useState({
    group_id: '',
    payment_status: 'unpaid',
    amount_paid: '',
    payment_method: 'cash',
    payment_due_date: getDateAfter(7),
  });

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const setE = (k, v) => setEForm(p => ({ ...p, [k]: v }));

  useEffect(() => {
    if (prefill) {
      setForm(p => ({
        ...p,
        student_name: prefill.student_name || p.student_name,
        phone: prefill.phone || p.phone,
        email: prefill.email || p.email,
        notes: prefill.certificate_code
          ? `تم إجراء اختبار تحديد المستوى. رمز الشهادة: ${prefill.certificate_code}. النتيجة: ${prefill.score}/${prefill.total_questions || 50}`
          : p.notes,
      }));
    }
  }, []);

  useEffect(() => {
    async function loadGroups() {
      setLoadingGroups(true);
      const { data, error } = await portalClient.database
        .from('course_groups')
        .select('id, group_name, price, discount_info, currency, start_date, enrolled_count, max_students, courses(id, title_ar, extra_fields, teaching_language, level)')
        .in('status', ['open', 'active'])
        .order('start_date');
      if (error) console.error('Error loading open groups:', error);
      setOpenGroups(data || []);
      setLoadingGroups(false);
    }
    loadGroups();
  }, []);

  const selectedGroup = openGroups.find(g => g.id === eForm.group_id) || null;
  const selectedCourse = selectedGroup?.courses || null;
  const priceInfo = selectedGroup ? resolveStudentPrice(selectedGroup, selectedCourse, form.date_of_birth, 'ar') : null;
  const applicablePrice = priceInfo?.applicablePrice ?? 0;

  const filteredGroups = openGroups.filter(g => {
    if (!groupSearchQuery.trim()) return true;
    const q = groupSearchQuery.trim().toLowerCase();
    const courseTitle = (g.courses?.title_ar || '').toLowerCase();
    const groupName = (g.group_name || '').toLowerCase();
    const level = (g.courses?.level || '').toLowerCase();
    return courseTitle.includes(q) || groupName.includes(q) || level.includes(q);
  });

  // Auto-set amount when group / payment status / dob changes
  useEffect(() => {
    if (!selectedGroup) return;
    if (eForm.payment_status === 'paid') {
      setEForm(p => ({ ...p, amount_paid: applicablePrice }));
    } else if (eForm.payment_status === 'partial') {
      setEForm(p => ({ ...p, amount_paid: Math.round(applicablePrice / 2) }));
    } else {
      setEForm(p => ({ ...p, amount_paid: 0 }));
    }
  }, [eForm.group_id, eForm.payment_status, form.date_of_birth]);

  /* ── submit ── */
  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.student_name.trim() || !form.phone.trim()) {
      setError('الاسم الكامل ورقم الهاتف مطلوبان.');
      showToast('الاسم الكامل ورقم الهاتف مطلوبان.', 'warning');
      return;
    }
    if (!eForm.group_id || !selectedGroup) {
      setError('يرجى اختيار المجموعة والكورس لتسجيل الطالب وإصدار الفاتورة.');
      showToast('يرجى اختيار المجموعة والكورس.', 'warning');
      return;
    }
    setError('');
    setSaving(true);
    try {
      // Build student payload
      const studentPayload = {
        student_name: form.student_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        date_of_birth: form.date_of_birth || null,
        nationality: form.nationality.trim() || null,
        address: form.address.trim() || null,
        guardian_name: form.guardian_name.trim() || null,
        guardian_phone: form.guardian_phone.trim() || null,
        target_language: selectedCourse?.teaching_language || 'english',
        level: selectedCourse?.level || 'A1',
        status: 'active',
        enrollment_date: selectedGroup?.start_date || new Date().toISOString().split('T')[0],
        registration_date: new Date().toISOString(),
        notes: form.notes.trim() || null,
      };

      // Upload ID card
      if (idCardFile) {
        try {
          const up = await uploadStudentIdCard(idCardFile, form.phone.trim() || form.student_name.trim());
          studentPayload.id_card_url = up.url;
          studentPayload.id_card_key = up.key;
        } catch (upErr) { console.warn('ID card upload error:', upErr); }
      }

      // Insert student
      const { data: newStudent, error: insertErr } = await portalClient.database
        .from('academy_students').insert([studentPayload]).select().single();
      if (insertErr) {
        setError('خطأ: ' + insertErr.message);
        showToast(insertErr.message, 'error');
        return;
      }

      // Enrollment in group
      const pi = resolveStudentPrice(selectedGroup, selectedCourse, form.date_of_birth, 'ar');
      const totalFee = pi.applicablePrice;
      const paidAmount = parseFloat(eForm.amount_paid) || 0;
      const remaining = Math.max(0, totalFee - paidAmount);
      const receiptNo = `REC-${Date.now().toString().slice(-6)}`;
      const tierNote = `[فئة السعر: ${pi.tierLabel} - ${totalFee.toLocaleString()} ${selectedGroup.currency || 'د.ج'}]`;
      const dueDate = eForm.payment_status !== 'paid' ? (eForm.payment_due_date || selectedGroup.start_date || getDateAfter(7)) : null;

      await portalClient.database.from('course_enrollments').insert([{
        group_id: eForm.group_id,
        student_id: newStudent.id,
        student_name: form.student_name.trim(),
        student_phone: form.phone.trim(),
        guardian_name: form.guardian_name.trim() || null,
        guardian_phone: form.guardian_phone.trim() || null,
        status: 'confirmed',
        payment_status: eForm.payment_status,
        payment_due_date: dueDate,
        amount_paid: paidAmount,
        remaining_balance: remaining,
        receipt_number: paidAmount > 0 ? receiptNo : null,
        notes: `${tierNote}${form.notes ? ' ' + form.notes : ''}`.trim(),
        enrolled_by: profile?.full_name || 'موظف',
      }]);

      await portalClient.database.from('course_groups')
        .update({ enrolled_count: (selectedGroup.enrolled_count || 0) + 1 })
        .eq('id', eForm.group_id);

        if (paidAmount > 0) {
          await portalClient.database.from('academy_payments').insert([{
            receipt_number: receiptNo,
            student_id: newStudent.id,
            student_name: form.student_name.trim(),
            student_phone: form.phone.trim(),
            course_name: `${selectedCourse?.title_ar || 'الكورس'} - ${selectedGroup.group_name}`,
            total_fee: totalFee,
            amount_paid: paidAmount,
            remaining_balance: remaining,
            payment_method: eForm.payment_method || 'cash',
            notes: `تسجيل جديد — ${selectedGroup.group_name} (${pi.tierLabel}).`,
            received_by: profile?.full_name || 'موظف الاستقبال',
          }]);

          setReceipt({
            receipt_number: receiptNo,
            student_name: form.student_name.trim(),
            student_phone: form.phone.trim(),
            course_name: `${selectedCourse?.title_ar || 'الكورس'} - ${selectedGroup.group_name}`,
            total_fee: totalFee,
            amount_paid: paidAmount,
            remaining_balance: remaining,
            payment_method: eForm.payment_method,
            currency: selectedGroup.currency || 'د.ج',
            received_by: profile?.full_name || 'موظف الاستقبال',
            _studentId: newStudent.id,
          });
          setSaving(false);
          return; // wait for receipt close
        }

        showToast('تم تسجيل الطالب في المجموعة بنجاح!', 'success');
        navigate(`/portal/students/${newStudent.id}`);
    } catch (err) {
      setError('خطأ غير متوقع: ' + err.message);
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function handleReceiptClose() {
    const sid = receipt?._studentId;
    setReceipt(null);
    showToast('تم تسجيل الطالب وإصدار الإيصال بنجاح!', 'success');
    if (sid) {
      navigate(`/portal/students/${sid}`);
    } else {
      navigate('/portal/students');
    }
  }

  const sectionStyle = {
    background: 'var(--white)', border: '1px solid var(--border)',
    borderRadius: 14, padding: '1.75rem', marginBottom: '1.5rem', boxShadow: 'var(--shadow-sm)',
  };
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  return (
    <div style={{ padding: '2rem', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)', maxWidth: 960, margin: '0 auto' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '2rem' }}>
        <button onClick={() => navigate('/portal/students')} style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--navy)', flexShrink: 0 }}>
          <BackIcon size={16} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>تسجيل طالب جديد</h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.85rem' }}>إدخال معلومات الطالب كاملةً في سجل المعهد</p>
        </div>
      </div>

      {/* Prefill banner */}
      {prefill && (
        <div style={{ background: 'rgba(196,149,42,0.1)', border: '1px solid rgba(196,149,42,0.3)', borderRadius: 12, padding: '1rem 1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: 12, color: 'var(--navy)' }}>
          <Award size={24} style={{ color: 'var(--gold)', flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>تم استيراد البيانات من اختبار تحديد المستوى</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', marginTop: 2 }}>
              رمز الشهادة: <strong>{prefill.certificate_code || '—'}</strong> | المستوى المقيم: <span style={{ color: 'var(--gold)', fontWeight: 700 }}>{prefill.level}</span>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>

        {/* ══ SECTION 1: Personal Info ══ */}
        <div style={sectionStyle}>
          <h3 style={{ margin: '0 0 1.5rem', color: 'var(--gold)', fontSize: '0.9rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
            <User size={16} /> المعلومات الشخصية
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: '0 1.5rem' }}>
            <Field label="الاسم الكامل *">
              <input id="s-name" type="text" value={form.student_name} onChange={e => set('student_name', e.target.value)} required style={INPUT_STYLE} placeholder="أدخل الاسم الكامل للطالب" />
            </Field>
            <Field label="رقم الهاتف *">
              <input id="s-phone" type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} required style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }} placeholder="+213 xxx xxx xxx" />
            </Field>
            <Field label="البريد الإلكتروني">
              <input id="s-email" type="email" value={form.email} onChange={e => set('email', e.target.value)} style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }} placeholder="example@email.com" />
            </Field>
            <Field label="تاريخ الميلاد">
              <input id="s-dob" type="date" value={form.date_of_birth} onChange={e => set('date_of_birth', e.target.value)} style={{ ...INPUT_STYLE, colorScheme: 'light' }} />
            </Field>
            <Field label="الجنسية">
              <input id="s-nationality" type="text" value={form.nationality} onChange={e => set('nationality', e.target.value)} style={INPUT_STYLE} placeholder="الجزائرية" />
            </Field>
            <Field label="عنوان السكن">
              <input id="s-address" type="text" value={form.address} onChange={e => set('address', e.target.value)} style={INPUT_STYLE} placeholder="المدينة، الحي" />
            </Field>
          </div>

          {/* ID Card Upload */}
          <div style={{ marginTop: '0.5rem', background: 'rgba(196,149,42,0.05)', border: '1px dashed rgba(196,149,42,0.4)', borderRadius: 12, padding: '1rem' }}>
            <p style={{ margin: '0 0 0.65rem', fontSize: '0.82rem', fontWeight: 700, color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: 7 }}>
              <Image size={15} /> صورة بطاقة الهوية الوطنية (اختياري)
            </p>
            {idCardPreview ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                {isPdfUrl(idCardPreview) ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '0.6rem 1rem' }}>
                    <FileText size={22} color="#ef4444" />
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--ink)' }}>{idCardFile?.name || 'ملف PDF'}</span>
                  </div>
                ) : (
                  <img src={idCardPreview} alt="بطاقة الهوية" style={{ width: 120, height: 75, objectFit: 'cover', borderRadius: 8, border: '2px solid var(--border)', boxShadow: 'var(--shadow-sm)' }} />
                )}
                <button type="button" onClick={() => { setIdCardFile(null); setIdCardPreview(''); }}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 7, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                  <Trash2 size={13} /> حذف
                </button>
              </div>
            ) : (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer', padding: '0.65rem 1.25rem', borderRadius: 9, background: 'var(--cream)', border: '1px solid var(--border)' }}>
                <Upload size={16} color="var(--ink-muted)" />
                <span style={{ fontSize: '0.85rem', color: 'var(--ink-muted)', fontWeight: 500 }}>اختر صورة أو ملف PDF</span>
                <input id="s-idcard" type="file" accept="image/*,.pdf" style={{ display: 'none' }}
                  onChange={async e => {
                    const f = e.target.files?.[0]; if (!f) return;
                    setIdCardFile(f);
                    if (!isPdfUrl(f.name)) setIdCardPreview(await fileToBase64(f));
                    else setIdCardPreview('pdf:' + f.name);
                  }} />
              </label>
            )}
          </div>
        </div>

        {/* ══ SECTION 2: Guardian / Emergency (unified) ══ */}
        <div style={sectionStyle}>
          <h3 style={{ margin: '0 0 1.5rem', color: 'var(--navy)', fontSize: '0.9rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
            <Phone size={16} /> ولي الأمر / جهة الاتصال للطوارئ (اختياري)
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: '0 1.5rem' }}>
            <Field label="اسم ولي الأمر">
              <input id="s-guardian-name" type="text" value={form.guardian_name} onChange={e => set('guardian_name', e.target.value)} style={INPUT_STYLE} placeholder="اسم ولي الأمر / الوالد / المسؤول" />
            </Field>
            <Field label="هاتف ولي الأمر">
              <input id="s-guardian-phone" type="tel" value={form.guardian_phone} onChange={e => set('guardian_phone', e.target.value)} style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }} placeholder="+213 xxx xxx xxx" />
            </Field>
          </div>
        </div>

        {/* ══ SECTION 3: Enroll in Group & Invoice (Replaced Academic Info) ══ */}
        <div style={sectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '0.95rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
              <Users size={18} color="var(--gold)" /> التسجيل في المجموعة وإصدار الفاتورة *
            </h3>
            {selectedGroup && (
              <span style={{ fontSize: '0.8rem', background: 'rgba(196,149,42,0.1)', color: 'var(--gold)', padding: '3px 10px', borderRadius: 20, fontWeight: 700 }}>
                {selectedCourse?.title_ar || 'الكورس'} — {selectedGroup.group_name}
              </span>
            )}
          </div>

          {/* Searchable Dropdown for Groups */}
          <div style={{ marginBottom: '1.25rem', position: 'relative' }} ref={dropdownRef}>
            <label style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.8rem', fontWeight: 700, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-ui)' }}>
              اختر المجموعة والكورس *
            </label>

            {loadingGroups ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--ink-muted)', fontSize: '0.85rem', padding: '0.8rem 1rem', background: 'var(--cream)', borderRadius: 10, border: '1px solid var(--border)' }}>
                <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> جاري تحميل المجموعات المتاحة...
              </div>
            ) : openGroups.length === 0 ? (
              <div style={{ padding: '0.85rem 1rem', background: 'var(--cream)', borderRadius: 10, border: '1px solid var(--border)', color: 'var(--ink-muted)', fontSize: '0.85rem', textAlign: 'center' }}>
                لا توجد مجموعات مفتوحة حالياً
              </div>
            ) : (
              <>
                {/* Dropdown trigger bar */}
                <div
                  id="group-select-trigger"
                  onClick={() => setGroupDropdownOpen(prev => !prev)}
                  style={{
                    width: '100%', boxSizing: 'border-box', padding: '0.75rem 1rem',
                    background: 'var(--cream)',
                    border: groupDropdownOpen ? '2px solid var(--gold)' : selectedGroup ? '1.5px solid var(--gold)' : '1px solid var(--border)',
                    borderRadius: 10, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    boxShadow: groupDropdownOpen ? '0 0 0 3px rgba(196,149,42,0.15)' : 'none',
                    transition: 'all 0.15s ease-in-out',
                  }}
                >
                  {selectedGroup ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                      <div style={{ width: 28, height: 28, borderRadius: 6, background: 'rgba(196,149,42,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Users size={15} color="var(--gold)" />
                      </div>
                      <div style={{ minWidth: 0, flex: 1, textAlign: isRtl ? 'right' : 'left' }}>
                        <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--navy)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {selectedCourse?.title_ar || '—'} — <span style={{ color: 'var(--gold)' }}>{selectedGroup.group_name}</span>
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', display: 'flex', gap: 12, marginTop: 2 }}>
                          {selectedGroup.start_date && <span>📅 {new Date(selectedGroup.start_date).toLocaleDateString('ar-DZ', { dateStyle: 'medium' })}</span>}
                          <span>👥 {selectedGroup.enrolled_count || 0}/{selectedGroup.max_students || 15} مقاعد</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--ink-muted)', fontSize: '0.88rem' }}>
                      <Search size={16} color="var(--ink-muted)" />
                      <span>انقر للبحث واختيار الكورس والمجموعة...</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, marginRight: isRtl ? 10 : 0, marginLeft: !isRtl ? 10 : 0 }}>
                    {selectedGroup && (
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          setE('group_id', '');
                        }}
                        style={{ padding: 4, borderRadius: 6, color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        title="إلغاء التحديد"
                      >
                        <X size={15} />
                      </span>
                    )}
                    <span style={{ color: 'var(--ink-muted)', display: 'flex', alignItems: 'center' }}>
                      {groupDropdownOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </span>
                  </div>
                </div>

                {/* Floating Search Popover */}
                {groupDropdownOpen && (
                  <div
                    style={{
                      position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0,
                      background: 'var(--white)',
                      border: '1px solid var(--border)',
                      borderRadius: 12,
                      boxShadow: '0 16px 40px rgba(0,0,0,0.15)',
                      zIndex: 100,
                      overflow: 'hidden',
                    }}
                  >
                    {/* Search input header */}
                    <div style={{ padding: '0.75rem 1rem', background: 'var(--cream)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Search size={16} color="var(--gold)" />
                      <input
                        id="group-search-input"
                        type="text"
                        autoFocus
                        value={groupSearchQuery}
                        onChange={e => setGroupSearchQuery(e.target.value)}
                        placeholder="ابحث باسم الكورس، أو اسم المجموعة..."
                        style={{
                          flex: 1, background: 'transparent', border: 'none',
                          outline: 'none', fontSize: '0.875rem', color: 'var(--ink)',
                          fontFamily: 'inherit',
                        }}
                      />
                      {groupSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setGroupSearchQuery('')}
                          style={{ background: 'transparent', border: 'none', padding: 2, cursor: 'pointer', color: 'var(--ink-muted)', display: 'flex' }}
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>

                    {/* Groups list inside dropdown */}
                    <div style={{ maxHeight: 260, overflowY: 'auto', padding: '0.35rem 0' }}>
                      {filteredGroups.length === 0 ? (
                        <div style={{ padding: '1.75rem 1rem', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
                          <Search size={22} style={{ margin: '0 auto 6px', display: 'block', opacity: 0.35 }} />
                          لا توجد نتائج مطابقة لـ "{groupSearchQuery}"
                        </div>
                      ) : (
                        filteredGroups.map(g => {
                          const isSelected = eForm.group_id === g.id;
                          const maxSt = g.max_students || g.capacity || 0;
                          const pct = maxSt > 0 ? Math.round(((g.enrolled_count || 0) / maxSt) * 100) : null;
                          const pi = resolveStudentPrice(g, g.courses, form.date_of_birth, 'ar');
                          return (
                            <div
                              key={g.id}
                              onClick={() => {
                                setE('group_id', g.id);
                                setGroupDropdownOpen(false);
                                setGroupSearchQuery('');
                              }}
                              style={{
                                padding: '0.75rem 1rem',
                                cursor: 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                background: isSelected ? 'rgba(196,149,42,0.08)' : 'transparent',
                                borderRight: isSelected && isRtl ? '3px solid var(--gold)' : '3px solid transparent',
                                borderLeft: isSelected && !isRtl ? '3px solid var(--gold)' : '3px solid transparent',
                                transition: 'background 0.15s',
                              }}
                              onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'rgba(0,0,0,0.025)'; }}
                              onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <div style={{
                                  width: 20, height: 20, borderRadius: '50%',
                                  border: '2px solid ' + (isSelected ? 'var(--gold)' : 'var(--border)'),
                                  background: isSelected ? 'var(--gold)' : 'transparent',
                                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                                }}>
                                  {isSelected && <Check size={12} color="#fff" />}
                                </div>
                                <div>
                                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: isSelected ? 'var(--navy)' : 'var(--ink)' }}>
                                    {g.courses?.title_ar || '—'} — <span style={{ color: 'var(--gold)' }}>{g.group_name}</span>
                                  </div>
                                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: 2, display: 'flex', gap: 12 }}>
                                    {g.start_date && <span>📅 {new Date(g.start_date).toLocaleDateString('ar-DZ', { dateStyle: 'medium' })}</span>}
                                    {pct !== null && <span>👥 {g.enrolled_count || 0}/{maxSt} ({pct}%)</span>}
                                  </div>
                                </div>
                              </div>

                              <div style={{ textAlign: isRtl ? 'left' : 'right', flexShrink: 0, paddingRight: isRtl ? 12 : 0, paddingLeft: !isRtl ? 12 : 0 }}>
                                <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--navy)' }}>
                                  {pi.applicablePrice.toLocaleString()} {g.currency || 'د.ج'}
                                </div>
                                <div style={{ fontSize: '0.68rem', color: 'var(--ink-muted)' }}>{pi.tierLabel}</div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Age / price badge */}
          {selectedGroup && priceInfo && (
            <div style={{
              background: priceInfo.isChild ? 'rgba(59,130,246,0.08)' : 'rgba(16,185,129,0.08)',
              border: `1px solid ${priceInfo.isChild ? 'rgba(59,130,246,0.3)' : 'rgba(16,185,129,0.3)'}`,
              borderRadius: 10, padding: '0.75rem 1rem', marginBottom: '1.25rem',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '1.4rem' }}>{priceInfo.isChild ? '🧒' : '🧑'}</span>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.85rem', color: 'var(--navy)' }}>{priceInfo.badgeText}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                    {form.date_of_birth ? `العمر المحسوب: ${priceInfo.age} سنة` : 'لم يتم إدخال تاريخ ميلاد الطالب (يُطبق السعر الافتراضي)'}
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'left' }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)', display: 'block' }}>السعر المستحق</span>
                <strong style={{ fontSize: '1.15rem', color: 'var(--navy)' }}>{applicablePrice.toLocaleString()} {selectedGroup.currency || 'د.ج'}</strong>
              </div>
            </div>
          )}

          {/* Payment fields */}
          {selectedGroup && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: '1.25rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em', fontFamily: 'var(--font-ui)' }}>حالة الدفع</label>
                  <select style={{ ...IS, cursor: 'pointer' }} value={eForm.payment_status} onChange={e => setE('payment_status', e.target.value)}>
                    <option value="unpaid">لم يُدفع بعد (دفع مؤجل)</option>
                    <option value="partial">دفع جزئي</option>
                    <option value="paid">مدفوع بالكامل</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em', fontFamily: 'var(--font-ui)' }}>
                    {eForm.payment_status === 'paid' ? 'المبلغ المدفوع' : eForm.payment_status === 'partial' ? 'الدفعة الأولى' : 'المبلغ الإجمالي (مؤجل)'}
                  </label>
                  <input
                    type="number" min="0"
                    readOnly={eForm.payment_status === 'unpaid'}
                    style={{ ...IS, direction: 'ltr', opacity: eForm.payment_status === 'unpaid' ? 0.6 : 1 }}
                    value={eForm.payment_status === 'unpaid' ? applicablePrice : (eForm.amount_paid ?? '')}
                    onChange={e => eForm.payment_status !== 'unpaid' && setE('amount_paid', parseFloat(e.target.value) || 0)}
                  />
                </div>

                {eForm.payment_status !== 'paid' && (
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em', fontFamily: 'var(--font-ui)' }}>تاريخ استحقاق الدفع</label>
                    <input type="date" style={{ ...IS, direction: 'ltr', colorScheme: 'light' }} value={eForm.payment_due_date} onChange={e => setE('payment_due_date', e.target.value)} />
                  </div>
                )}

                {eForm.payment_status !== 'unpaid' && (
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em', fontFamily: 'var(--font-ui)' }}>طريقة الدفع</label>
                    <select style={{ ...IS, cursor: 'pointer' }} value={eForm.payment_method} onChange={e => setE('payment_method', e.target.value)}>
                      <option value="cash">نقداً</option>
                      <option value="ccp">بريد جزائر — CCP</option>
                      <option value="bank">تحويل بنكي</option>
                      <option value="other">أخرى</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Summary bar */}
              {eForm.payment_status !== 'unpaid' && parseFloat(eForm.amount_paid) > 0 && (
                <div style={{ background: 'rgba(22,163,74,0.07)', border: '1px solid rgba(22,163,74,0.2)', borderRadius: 10, padding: '0.85rem 1.1rem', display: 'flex', gap: 28, flexWrap: 'wrap', alignItems: 'center', marginBottom: '1.25rem' }}>
                  {[
                    ['إجمالي الرسوم', `${applicablePrice.toLocaleString()} ${selectedGroup.currency || 'د.ج'}`, 'var(--navy)'],
                    ['المدفوع الآن', `${parseFloat(eForm.amount_paid || 0).toLocaleString()} ${selectedGroup.currency || 'د.ج'}`, '#16a34a'],
                    ['المتبقي', `${Math.max(0, applicablePrice - parseFloat(eForm.amount_paid || 0)).toLocaleString()} ${selectedGroup.currency || 'د.ج'}`,
                      Math.max(0, applicablePrice - parseFloat(eForm.amount_paid || 0)) > 0 ? '#f59e0b' : '#16a34a'],
                  ].map(([label, val, color]) => (
                    <div key={label}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{label}</div>
                      <strong style={{ color }}>{val}</strong>
                    </div>
                  ))}
                  <div style={{ marginRight: 'auto', display: 'flex', alignItems: 'center', gap: 5, color: 'var(--gold)', fontWeight: 700, fontSize: '0.82rem' }}>
                    <Receipt size={14} /> سيتم إصدار إيصال تلقائياً
                  </div>
                </div>
              )}
            </>
          )}

          {/* Notes field */}
          <div style={{ marginTop: '0.5rem' }}>
            <label style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.5rem', letterSpacing: '0.04em', textTransform: 'uppercase', fontFamily: 'var(--font-ui)' }}>
              ملاحظات إضافية (اختياري)
            </label>
            <textarea id="s-notes" value={form.notes} onChange={e => set('notes', e.target.value)} rows={3} style={{ ...INPUT_STYLE, resize: 'vertical', lineHeight: 1.6 }} placeholder="أي معلومات أو ملاحظات إضافية..." />
          </div>
        </div>

        {/* Error */}
        {error && (
          <div style={{ background: 'rgba(220,50,50,0.12)', border: '1px solid rgba(220,50,50,0.35)', borderRadius: 8, padding: '0.75rem 1rem', marginBottom: '1.25rem', color: '#ff8080', fontSize: '0.875rem' }}>
            {error}
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 12, justifyContent: isRtl ? 'flex-start' : 'flex-end' }}>
          <button
            id="save-student-btn" type="submit" disabled={saving}
            style={{ display: 'flex', alignItems: 'center', gap: 8, background: saving ? 'rgba(196,149,42,0.4)' : 'var(--gold)', border: 'none', borderRadius: 10, color: 'var(--white)', fontWeight: 700, fontSize: '0.95rem', padding: '0.8rem 2rem', cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}
          >
            {saving ? (
              <><Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> جاري الحفظ والتسجيل...</>
            ) : (
              <><Receipt size={18} /> حفظ وتسجيل في المجموعة وإصدار إيصال</>
            )}
          </button>
          <button type="button" onClick={() => navigate('/portal/students')} style={{ padding: '0.8rem 1.5rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.9rem' }}>
            إلغاء
          </button>
        </div>
      </form>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* Receipt Modal */}
      <ReceiptModal receipt={receipt} onClose={handleReceiptClose} />
    </div>
  );
}
