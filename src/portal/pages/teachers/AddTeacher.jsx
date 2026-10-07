import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { portalClient } from '../../../lib/portalClient';
import { ArrowRight, Save, User, Loader2, DollarSign, Award, CheckCircle2 } from 'lucide-react';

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
  fontFamily: 'inherit', transition: 'border-color 0.2s'
};

export default function AddTeacher() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    specialization: 'english',
    hourly_rate: '',
    status: 'active'
  });

  function set(key, val) {
    setForm(prev => ({ ...prev, [key]: val }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.full_name.trim() || !form.phone.trim()) {
      setError('الاسم الكامل ورقم الهاتف مطلوبان.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const payload = {
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        specialization: form.specialization,
        hourly_rate: form.hourly_rate ? parseFloat(form.hourly_rate) : 0,
        status: form.status
      };

      const { data, error: err } = await portalClient.database
        .from('academy_teachers')
        .insert([payload])
        .select()
        .single();

      if (err) throw err;

      setSuccess(true);
      setTimeout(() => navigate('/portal/teachers'), 1200);
    } catch (e) {
      setError(e.message || 'حدث خطأ أثناء حفظ بيانات المعلم.');
    } finally {
      setSaving(false);
    }
  }

  const sectionStyle = {
    background: 'var(--white)', border: '1px solid var(--border)',
    borderRadius: 14, padding: '1.75rem', marginBottom: '1.5rem', boxShadow: 'var(--shadow-sm)'
  };

  return (
    <div style={{ padding: '2rem', direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)', maxWidth: 800, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '2rem' }}>
        <button
          onClick={() => navigate('/portal/teachers')}
          style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--navy)', flexShrink: 0 }}
        >
          <ArrowRight size={16} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>إضافة معلم جديد</h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.85rem' }}>إدخال بيانات المحاضر الأكاديمية والشخصية في النظام</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={sectionStyle}>
          <h3 style={{ margin: '0 0 1.5rem', color: 'var(--gold)', fontSize: '0.9rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
            <User size={16} /> البيانات الشخصية والأكاديمية
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: '0 1.5rem' }}>
            <Field label="الاسم الكامل *">
              <input type="text" value={form.full_name} onChange={e => set('full_name', e.target.value)} required style={INPUT_STYLE} placeholder="أدخل اسم المعلم الثلاثي" />
            </Field>

            <Field label="رقم الهاتف *">
              <input type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} required style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: 'right' }} placeholder="+213 xxx xxx xxx" />
            </Field>

            <Field label="البريد الإلكتروني">
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: 'right' }} placeholder="teacher@harrington.edu" />
            </Field>

            <Field label="التخصص / اللغة المدرّسة">
              <select value={form.specialization} onChange={e => set('specialization', e.target.value)} style={{ ...INPUT_STYLE, cursor: 'pointer', colorScheme: 'light' }}>
                <option value="english">الإنجليزية</option>
                <option value="french">الفرنسية</option>
                <option value="german">الألمانية</option>
                <option value="spanish">الإسبانية</option>
              </select>
            </Field>

            <Field label="الأجر بالساعة (د.ج)">
              <input type="number" value={form.hourly_rate} onChange={e => set('hourly_rate', e.target.value)} style={INPUT_STYLE} placeholder="مثال: 1500" min="0" />
            </Field>

            <Field label="حالة المعلم">
              <select value={form.status} onChange={e => set('status', e.target.value)} style={{ ...INPUT_STYLE, cursor: 'pointer', colorScheme: 'light' }}>
                <option value="active">نشط</option>
                <option value="inactive">غير نشط</option>
              </select>
            </Field>
          </div>
        </div>

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', borderRadius: 8, padding: '0.85rem 1rem', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', color: '#16a34a', borderRadius: 8, padding: '0.85rem 1rem', marginBottom: '1.5rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} /> تم إضافة المعلم بنجاح! جاري التوجيه...
          </div>
        )}

        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-start' }}>
          <button
            type="submit"
            disabled={saving}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--gold)', border: 'none', borderRadius: 10,
              color: 'var(--white)', fontWeight: 700, fontSize: '0.9rem',
              padding: '0.75rem 2rem', cursor: saving ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit', boxShadow: 'var(--shadow-sm)'
            }}
          >
            {saving ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={16} />}
            {saving ? 'جاري الحفظ...' : 'حفظ بيانات المعلم'}
          </button>

          <button
            type="button"
            onClick={() => navigate('/portal/teachers')}
            style={{
              padding: '0.75rem 1.5rem', background: 'var(--white)',
              border: '1px solid var(--border)', borderRadius: 10,
              color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem'
            }}
          >
            إلغاء
          </button>
        </div>
      </form>
    </div>
  );
}
