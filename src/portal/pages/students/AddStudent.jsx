import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { ArrowRight, Save, User, Loader2, Award, CheckCircle2 } from 'lucide-react';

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

const INPUT_STYLE = {
  width: '100%', boxSizing: 'border-box',
  padding: '0.75rem 1rem',
  background: 'var(--cream)', border: '1px solid var(--border)',
  borderRadius: 8, color: 'var(--ink)', fontSize: '0.9rem', outline: 'none',
  fontFamily: 'inherit',
  transition: 'border-color 0.2s',
};

export default function AddStudent() {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useAuth();
  const prefill = location.state?.prefill;

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    student_name: prefill?.student_name || '',
    phone: prefill?.phone || '',
    email: prefill?.email || '',
    date_of_birth: '',
    nationality: '',
    address: '',
    guardian_name: '',
    guardian_phone: '',
    target_language: prefill?.target_language || 'english',
    level: prefill?.level || 'A2',
    status: 'active',
    enrollment_date: new Date().toISOString().split('T')[0],
    notes: prefill?.certificate_code ? `تم إجراء اختبار تحديد المستوى. رمز الشهادة: ${prefill.certificate_code}. النتيجة: ${prefill.score}/${prefill.total_questions || 50}` : '',
  });

  useEffect(() => {
    if (prefill) {
      setForm(prev => ({
        ...prev,
        student_name: prefill.student_name || prev.student_name,
        phone: prefill.phone || prev.phone,
        email: prefill.email || prev.email,
        target_language: prefill.target_language || prev.target_language,
        level: prefill.level || prev.level,
        notes: prefill.certificate_code 
          ? `تم إجراء اختبار تحديد المستوى. رمز الشهادة: ${prefill.certificate_code}. النتيجة: ${prefill.score}/${prefill.total_questions || 50}`
          : prev.notes
      }));
    }
  }, [prefill]);

  function set(key, val) {
    setForm(prev => ({ ...prev, [key]: val }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.student_name.trim() || !form.phone.trim()) {
      setError('الاسم الكامل ورقم الهاتف مطلوبان.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const payload = {
        student_name: form.student_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        date_of_birth: form.date_of_birth || null,
        nationality: form.nationality.trim() || null,
        address: form.address.trim() || null,
        guardian_name: form.guardian_name.trim() || null,
        guardian_phone: form.guardian_phone.trim() || null,
        target_language: form.target_language,
        level: form.level,
        status: form.status,
        enrollment_date: form.enrollment_date || null,
        registration_date: new Date().toISOString(),
        notes: form.notes.trim() || null,
      };

      const { data, error: insertErr } = await portalClient.database
        .from('academy_students')
        .insert([payload])
        .select()
        .single();

      if (insertErr) {
        setError('حدث خطأ أثناء الحفظ: ' + insertErr.message);
      } else {
        navigate(`/portal/students/${data.id}`);
      }
    } catch (e) {
      setError('خطأ غير متوقع: ' + e.message);
    } finally {
      setSaving(false);
    }
  }

  const sectionStyle = {
    background: 'var(--white)', border: '1px solid var(--border)',
    borderRadius: 14, padding: '1.75rem', marginBottom: '1.5rem', boxShadow: 'var(--shadow-sm)'
  };

  return (
    <div style={{ padding: '2rem', direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)', maxWidth: 900, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '2rem' }}>
        <button
          onClick={() => navigate('/portal/students')}
          style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--navy)', flexShrink: 0 }}
        >
          <ArrowRight size={16} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>تسجيل طالب جديد</h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.85rem' }}>إدخال معلومات الطالب كاملةً في سجل المعهد</p>
        </div>
      </div>

      {prefill && (
        <div style={{
          background: 'rgba(196,149,42,0.1)', border: '1px solid rgba(196,149,42,0.3)',
          borderRadius: 12, padding: '1rem 1.25rem', marginBottom: '1.5rem',
          display: 'flex', alignItems: 'center', gap: 12, color: 'var(--navy)'
        }}>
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
        {/* Section 1: Personal Info */}
        <div style={sectionStyle}>
          <h3 style={{ margin: '0 0 1.5rem', color: 'var(--gold)', fontSize: '0.9rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
            <User size={16} /> المعلومات الشخصية
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: '0 1.5rem' }}>
            <Field label="الاسم الكامل *">
              <input id="s-name" type="text" value={form.student_name} onChange={e => set('student_name', e.target.value)} required style={INPUT_STYLE} placeholder="أدخل الاسم الكامل للطالب" />
            </Field>
            <Field label="رقم الهاتف *">
              <input id="s-phone" type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} required style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: 'right' }} placeholder="+213 xxx xxx xxx" />
            </Field>
            <Field label="البريد الإلكتروني">
              <input id="s-email" type="email" value={form.email} onChange={e => set('email', e.target.value)} style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: 'right' }} placeholder="example@email.com" />
            </Field>
            <Field label="تاريخ الميلاد">
              <input id="s-dob" type="date" value={form.date_of_birth} onChange={e => set('date_of_birth', e.target.value)} style={{ ...INPUT_STYLE, colorScheme: 'light' }} />
            </Field>
            <Field label="الجنسية">
              <input id="s-nationality" type="text" value={form.nationality} onChange={e => set('nationality', e.target.value)} style={INPUT_STYLE} placeholder="الجزائرية" />
            </Field>
            <Field label="العنوان">
              <input id="s-address" type="text" value={form.address} onChange={e => set('address', e.target.value)} style={INPUT_STYLE} placeholder="المدينة، الحي" />
            </Field>
          </div>
        </div>

        {/* Section 2: Emergency Contact */}
        <div style={sectionStyle}>
          <h3 style={{ margin: '0 0 1.5rem', color: 'var(--navy)', fontSize: '0.9rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
            معلومات جهة الاتصال للطوارئ (اختياري)
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: '0 1.5rem' }}>
            <Field label="اسم جهة الاتصال للطوارئ">
              <input id="s-guardian-name" type="text" value={form.guardian_name} onChange={e => set('guardian_name', e.target.value)} style={INPUT_STYLE} placeholder="اسم جهة الاتصال للطوارئ / ولي الأمر" />
            </Field>
            <Field label="رقم هاتف الطوارئ">
              <input id="s-guardian-phone" type="tel" value={form.guardian_phone} onChange={e => set('guardian_phone', e.target.value)} style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: 'right' }} placeholder="+213 xxx xxx xxx" />
            </Field>
          </div>
        </div>

        {/* Section 3: Academic Info */}
        <div style={sectionStyle}>
          <h3 style={{ margin: '0 0 1.5rem', color: '#4ade80', fontSize: '0.9rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
            المعلومات الأكاديمية
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '0 1.5rem' }}>
            <Field label="اللغة المستهدفة">
              <select id="s-lang" value={form.target_language} onChange={e => set('target_language', e.target.value)} style={{ ...INPUT_STYLE, cursor: 'pointer', colorScheme: 'light' }}>
                <option value="english">الإنجليزية</option>
                <option value="french">الفرنسية</option>
                <option value="german">الألمانية</option>
                <option value="spanish">الإسبانية</option>
              </select>
            </Field>
            <Field label="المستوى الحالي">
              <select id="s-level" value={form.level} onChange={e => set('level', e.target.value)} style={{ ...INPUT_STYLE, cursor: 'pointer', colorScheme: 'light' }}>
                {['A1','A2','B1','B2','C1','C2'].map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </Field>
            <Field label="تاريخ الالتحاق">
              <input id="s-enroll-date" type="date" value={form.enrollment_date} onChange={e => set('enrollment_date', e.target.value)} style={{ ...INPUT_STYLE, colorScheme: 'light' }} />
            </Field>
            <Field label="حالة الطالب">
              <select id="s-status" value={form.status} onChange={e => set('status', e.target.value)} style={{ ...INPUT_STYLE, cursor: 'pointer', colorScheme: 'light' }}>
                <option value="active">نشط</option>
                <option value="inactive">غير نشط</option>
                <option value="graduated">متخرج</option>
                <option value="suspended">موقوف</option>
              </select>
            </Field>
          </div>
          <Field label="ملاحظات إضافية">
            <textarea id="s-notes" value={form.notes} onChange={e => set('notes', e.target.value)} rows={3} style={{ ...INPUT_STYLE, resize: 'vertical', lineHeight: 1.6 }} placeholder="أي معلومات إضافية تتعلق بالطالب..." />
          </Field>
        </div>

        {/* Error */}
        {error && (
          <div style={{ background: 'rgba(220,50,50,0.12)', border: '1px solid rgba(220,50,50,0.35)', borderRadius: 8, padding: '0.75rem 1rem', marginBottom: '1.25rem', color: '#ff8080', fontSize: '0.875rem' }}>
            {error}
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-start' }}>
          <button
            id="save-student-btn"
            type="submit"
            disabled={saving}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: saving ? 'rgba(196,149,42,0.4)' : 'var(--gold)',
              border: 'none', borderRadius: 10, color: 'var(--white)',
              fontWeight: 700, fontSize: '0.95rem', padding: '0.8rem 2rem',
              cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
            }}
          >
            {saving ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={18} />}
            {saving ? 'جاري الحفظ...' : 'حفظ الطالب'}
          </button>
          <button type="button" onClick={() => navigate('/portal/students')} style={{ padding: '0.8rem 1.5rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.9rem' }}>
            إلغاء
          </button>
        </div>
      </form>
      <style>{`@keyframes spin { to { transform: rotate(360deg); }}`}</style>
    </div>
  );
}
