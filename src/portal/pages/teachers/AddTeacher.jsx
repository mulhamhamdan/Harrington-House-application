import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { portalClient } from '../../../lib/portalClient';
import { useLanguage } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import { ArrowRight, ArrowLeft, Save, User, Loader2, CheckCircle2 } from 'lucide-react';
import { TEACHER_SPECIALIZATION_GROUPS } from '../../constants/teacherSpecializations';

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

const TEXT = {
  pageTitle: { ar: 'إضافة معلم جديد', en: 'Add New Teacher', fr: 'Ajouter un nouvel enseignant' },
  pageSubtitle: { ar: 'إدخال بيانات المحاضر الأكاديمية والشخصية في النظام', en: 'Enter academic and personal details for the instructor', fr: "Saisir les détails académiques et personnels de l'enseignant" },
  sectionPersonal: { ar: 'البيانات الشخصية والأكاديمية', en: 'Personal & Academic Info', fr: 'Informations personnelles et académiques' },
  fullName: { ar: 'الاسم الكامل *', en: 'Full Name *', fr: 'Nom complet *' },
  fullNamePlaceholder: { ar: 'أدخل اسم المعلم الثلاثي', en: 'Enter instructor full name', fr: "Saisir le nom complet de l'enseignant" },
  phone: { ar: 'رقم الهاتف *', en: 'Phone Number *', fr: 'Numéro de téléphone *' },
  email: { ar: 'البريد الإلكتروني', en: 'Email Address', fr: 'Adresse e-mail' },
  specialization: { ar: 'التخصص / المادة المدرّسة', en: 'Specialization / Taught Subject', fr: 'Spécialité / Matière enseignée' },
  hourlyRate: { ar: 'الأجر بالساعة (د.ج)', en: 'Hourly Rate (DZD)', fr: 'Taux horaire (DZD)' },
  teacherStatus: { ar: 'حالة المعلم', en: 'Teacher Status', fr: "Statut de l'enseignant" },
  customSpecPlaceholder: { ar: 'اكتب التخصص المحدد هنا...', en: 'Type custom specialization...', fr: 'Saisir la spécialité personnalisée...' },

  statusActive: { ar: 'نشط', en: 'Active', fr: 'Actif' },
  statusInactive: { ar: 'غير نشط', en: 'Inactive', fr: 'Inactif' },

  valRequired: { ar: 'الاسم الكامل ورقم الهاتف مطلوبان.', en: 'Full name and phone number are required.', fr: 'Le nom complet et le numéro de téléphone sont obligatoires.' },
  saveSuccess: { ar: 'تم إضافة المعلم بنجاح! جاري التوجيه...', en: 'Teacher added successfully! Redirecting...', fr: 'Enseignant ajouté avec succès ! Redirection...' },
  saveError: { ar: 'حدث خطأ أثناء حفظ بيانات المعلم.', en: 'An error occurred while saving teacher data.', fr: "Une erreur est survenue lors de l'enregistrement de l'enseignant." },
  
  save: { ar: 'حفظ بيانات المعلم', en: 'Save Teacher', fr: "Enregistrer l'enseignant" },
  saving: { ar: 'جاري الحفظ...', en: 'Saving...', fr: 'Enregistrement...' },
  cancel: { ar: 'إلغاء', en: 'Cancel', fr: 'Annuler' },
};

export default function AddTeacher() {
  const navigate = useNavigate();
  const { language, isRtl } = useLanguage();
  const lang = language || 'ar';
  const t = (k) => TEXT[k]?.[lang] || TEXT[k]?.ar || '';

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [customSpec, setCustomSpec] = useState('');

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

  const { showToast } = useToast();

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.full_name.trim() || !form.phone.trim()) {
      setError(t('valRequired'));
      showToast(t('valRequired'), 'warning');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const finalSpecialization = form.specialization === 'custom_other'
        ? (customSpec.trim() || 'General')
        : form.specialization;

      const payload = {
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        specialization: finalSpecialization,
        hourly_rate: form.hourly_rate ? parseFloat(form.hourly_rate) : 0,
        status: form.status
      };

      const { data, error: err } = await portalClient.database
        .from('academy_teachers')
        .insert([payload])
        .select()
        .single();

      if (err) throw err;

      showToast(
        language === 'en' ? 'Teacher added successfully!' :
        language === 'fr' ? 'Enseignant ajouté avec succès !' :
        'تم إضافة المعلم بنجاح!',
        'success'
      );
      setSuccess(true);
      setTimeout(() => navigate('/portal/teachers'), 1200);
    } catch (e) {
      setError(e.message || t('saveError'));
      showToast(e.message || t('saveError'), 'error');
    } finally {
      setSaving(false);
    }
  }

  const sectionStyle = {
    background: 'var(--white)', border: '1px solid var(--border)',
    borderRadius: 14, padding: '1.75rem', marginBottom: '1.5rem', boxShadow: 'var(--shadow-sm)'
  };

  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  return (
    <div style={{ padding: '2rem', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)', maxWidth: 800, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '2rem' }}>
        <button
          onClick={() => navigate('/portal/teachers')}
          style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--navy)', flexShrink: 0 }}
        >
          <BackIcon size={16} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>{t('pageTitle')}</h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.85rem' }}>{t('pageSubtitle')}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={sectionStyle}>
          <h3 style={{ margin: '0 0 1.5rem', color: 'var(--gold)', fontSize: '0.9rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
            <User size={16} /> {t('sectionPersonal')}
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: '0 1.5rem' }}>
            <Field label={t('fullName')}>
              <input type="text" value={form.full_name} onChange={e => set('full_name', e.target.value)} required style={INPUT_STYLE} placeholder={t('fullNamePlaceholder')} />
            </Field>

            <Field label={t('phone')}>
              <input type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} required style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }} placeholder="+213 xxx xxx xxx" />
            </Field>

            <Field label={t('email')}>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }} placeholder="teacher@harrington.edu" />
            </Field>

            <Field label={t('specialization')}>
              <select value={form.specialization} onChange={e => set('specialization', e.target.value)} style={{ ...INPUT_STYLE, cursor: 'pointer', colorScheme: 'light' }}>
                {TEACHER_SPECIALIZATION_GROUPS.map(group => (
                  <optgroup key={group.id} label={group.label[lang] || group.label.ar}>
                    {group.options.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label[lang] || opt.label.ar}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              {form.specialization === 'custom_other' && (
                <input
                  type="text"
                  value={customSpec}
                  onChange={e => setCustomSpec(e.target.value)}
                  placeholder={t('customSpecPlaceholder')}
                  style={{ ...INPUT_STYLE, marginTop: 8 }}
                  required
                />
              )}
            </Field>

            <Field label={t('hourlyRate')}>
              <input type="number" value={form.hourly_rate} onChange={e => set('hourly_rate', e.target.value)} style={INPUT_STYLE} placeholder="1500" min="0" />
            </Field>

            <Field label={t('teacherStatus')}>
              <select value={form.status} onChange={e => set('status', e.target.value)} style={{ ...INPUT_STYLE, cursor: 'pointer', colorScheme: 'light' }}>
                <option value="active">{t('statusActive')}</option>
                <option value="inactive">{t('statusInactive')}</option>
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
            <CheckCircle2 size={16} /> {t('saveSuccess')}
          </div>
        )}

        <div style={{ display: 'flex', gap: 12, justifyContent: isRtl ? 'flex-start' : 'flex-end' }}>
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
            {saving ? t('saving') : t('save')}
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
            {t('cancel')}
          </button>
        </div>
      </form>
    </div>
  );
}
