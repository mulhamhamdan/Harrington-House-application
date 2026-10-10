import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import { ArrowRight, ArrowLeft, Save, User, Loader2, Award } from 'lucide-react';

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

const TEXT = {
  title: { ar: 'تسجيل طالب جديد', en: 'Register New Student', fr: 'Inscrire un Nouvel Étudiant' },
  subtitle: { ar: 'إدخال معلومات الطالب كاملةً في سجل المعهد', en: 'Enter full student details into the institute registry', fr: "Entrez les détails complets de l'étudiant dans le registre" },
  importedData: { ar: 'تم استيراد البيانات من اختبار تحديد المستوى', en: 'Data imported from placement exam', fr: 'Données importées du test de niveau' },
  certCode: { ar: 'رمز الشهادة:', en: 'Certificate Code:', fr: 'Code du certificat:' },
  assessedLevel: { ar: 'المستوى المقيم:', en: 'Assessed Level:', fr: 'Niveau évalué:' },
  
  personalInfo: { ar: 'المعلومات الشخصية', en: 'Personal Information', fr: 'Informations Personnelles' },
  fullName: { ar: 'الاسم الكامل *', en: 'Full Name *', fr: 'Nom Complet *' },
  fullNamePlaceholder: { ar: 'أدخل الاسم الكامل للطالب', en: "Enter student's full name", fr: 'Entrez le nom complet' },
  phone: { ar: 'رقم الهاتف *', en: 'Phone Number *', fr: 'Numéro de Téléphone *' },
  email: { ar: 'البريد الإلكتروني', en: 'Email Address', fr: 'Adresse Électronique' },
  dob: { ar: 'تاريخ الميلاد', en: 'Date of Birth', fr: 'Date de Naissance' },
  nationality: { ar: 'الجنسية', en: 'Nationality', fr: 'Nationalité' },
  nationalityPlaceholder: { ar: 'الجزائرية', en: 'Algerian', fr: 'Algérienne' },
  address: { ar: 'العنوان', en: 'Address', fr: 'Adresse' },
  addressPlaceholder: { ar: 'المدينة، الحي', en: 'City, Neighborhood', fr: 'Ville, Quartier' },

  emergencyInfo: { ar: 'معلومات جهة الاتصال للطوارئ (اختياري)', en: 'Emergency Contact Information (Optional)', fr: "Contact d'Urgence (Optionnel)" },
  guardianName: { ar: 'اسم جهة الاتصال للطوارئ', en: 'Emergency Contact Name', fr: "Nom du Contact d'Urgence" },
  guardianNamePlaceholder: { ar: 'اسم جهة الاتصال للطوارئ / ولي الأمر', en: 'Emergency Contact / Guardian Name', fr: "Contact d'urgence / Tuteur" },
  guardianPhone: { ar: 'رقم هاتف الطوارئ', en: 'Emergency Phone Number', fr: "Téléphone d'Urgence" },

  academicInfo: { ar: 'المعلومات الأكاديمية', en: 'Academic Information', fr: 'Informations Académiques' },
  targetLanguage: { ar: 'اللغة المستهدفة', en: 'Target Language', fr: 'Langue Ciblée' },
  currentLevel: { ar: 'المستوى الحالي', en: 'Current Level', fr: 'Niveau Actuel' },
  enrollmentDate: { ar: 'تاريخ الالتحاق', en: 'Enrollment Date', fr: "Date d'Inscription" },
  studentStatus: { ar: 'حالة الطالب', en: 'Student Status', fr: "Statut de l'Étudiant" },
  notes: { ar: 'ملاحظات إضافية', en: 'Additional Notes', fr: 'Notes Complémentaires' },
  notesPlaceholder: { ar: 'أي معلومات إضافية تتعلق بالطالب...', en: 'Any additional information regarding the student...', fr: 'Toute information complémentaire...' },

  langEnglish: { ar: 'الإنجليزية', en: 'English', fr: 'Anglais' },
  langFrench: { ar: 'الفرنسية', en: 'French', fr: 'Français' },
  langGerman: { ar: 'الألمانية', en: 'German', fr: 'Allemand' },
  langSpanish: { ar: 'الإسبانية', en: 'Spanish', fr: 'Espagnol' },

  statusActive: { ar: 'نشط', en: 'Active', fr: 'Actif' },
  statusInactive: { ar: 'غير نشط', en: 'Inactive', fr: 'Inactif' },
  statusGraduated: { ar: 'متخرج', en: 'Graduated', fr: 'Diplômé' },
  statusSuspended: { ar: 'موقوف', en: 'Suspended', fr: 'Suspendu' },

  save: { ar: 'حفظ بيانات الطالب', en: 'Save Student Data', fr: "Enregistrer l'Étudiant" },
  saving: { ar: 'جاري الحفظ...', en: 'Saving...', fr: 'Enregistrement...' },
  cancel: { ar: 'إلغاء', en: 'Cancel', fr: 'Annuler' },
  reqError: { ar: 'الاسم الكامل ورقم الهاتف مطلوبان.', en: 'Full name and phone number are required.', fr: 'Le nom complet et le téléphone sont requis.' },
  saveError: { ar: 'حدث خطأ أثناء الحفظ: ', en: 'Error saving student data: ', fr: "Erreur lors de l'enregistrement: " },
  unexpectedError: { ar: 'خطأ غير متوقع: ', en: 'Unexpected error: ', fr: 'Erreur inattendue: ' },
};

export default function AddStudent() {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useAuth();
  const { language, isRtl } = useLanguage();
  const lang = language || 'ar';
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

  const t = (key) => TEXT[key]?.[lang] || TEXT[key]?.ar || '';

  const { showToast } = useToast();

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.student_name.trim() || !form.phone.trim()) {
      setError(t('reqError'));
      showToast(t('reqError'), 'warning');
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
        setError(t('saveError') + insertErr.message);
        showToast(insertErr.message, 'error');
      } else {
        showToast(
          lang === 'en' ? 'Student registered successfully!' :
          lang === 'fr' ? 'Étudiant inscrit avec succès !' :
          'تم تسجيل الطالب بنجاح!',
          'success'
        );
        navigate(`/portal/students/${data.id}`);
      }
    } catch (e) {
      setError(t('unexpectedError') + e.message);
      showToast(e.message, 'error');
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
    <div style={{ padding: '2rem', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)', maxWidth: 900, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '2rem' }}>
        <button
          onClick={() => navigate('/portal/students')}
          style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--navy)', flexShrink: 0 }}
        >
          <BackIcon size={16} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>{t('title')}</h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.85rem' }}>{t('subtitle')}</p>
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
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{t('importedData')}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', marginTop: 2 }}>
              {t('certCode')} <strong>{prefill.certificate_code || '—'}</strong> | {t('assessedLevel')} <span style={{ color: 'var(--gold)', fontWeight: 700 }}>{prefill.level}</span>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Section 1: Personal Info */}
        <div style={sectionStyle}>
          <h3 style={{ margin: '0 0 1.5rem', color: 'var(--gold)', fontSize: '0.9rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
            <User size={16} /> {t('personalInfo')}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: '0 1.5rem' }}>
            <Field label={t('fullName')}>
              <input id="s-name" type="text" value={form.student_name} onChange={e => set('student_name', e.target.value)} required style={INPUT_STYLE} placeholder={t('fullNamePlaceholder')} />
            </Field>
            <Field label={t('phone')}>
              <input id="s-phone" type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} required style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }} placeholder="+213 xxx xxx xxx" />
            </Field>
            <Field label={t('email')}>
              <input id="s-email" type="email" value={form.email} onChange={e => set('email', e.target.value)} style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }} placeholder="example@email.com" />
            </Field>
            <Field label={t('dob')}>
              <input id="s-dob" type="date" value={form.date_of_birth} onChange={e => set('date_of_birth', e.target.value)} style={{ ...INPUT_STYLE, colorScheme: 'light' }} />
            </Field>
            <Field label={t('nationality')}>
              <input id="s-nationality" type="text" value={form.nationality} onChange={e => set('nationality', e.target.value)} style={INPUT_STYLE} placeholder={t('nationalityPlaceholder')} />
            </Field>
            <Field label={t('address')}>
              <input id="s-address" type="text" value={form.address} onChange={e => set('address', e.target.value)} style={INPUT_STYLE} placeholder={t('addressPlaceholder')} />
            </Field>
          </div>
        </div>

        {/* Section 2: Emergency Contact */}
        <div style={sectionStyle}>
          <h3 style={{ margin: '0 0 1.5rem', color: 'var(--navy)', fontSize: '0.9rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
            {t('emergencyInfo')}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: '0 1.5rem' }}>
            <Field label={t('guardianName')}>
              <input id="s-guardian-name" type="text" value={form.guardian_name} onChange={e => set('guardian_name', e.target.value)} style={INPUT_STYLE} placeholder={t('guardianNamePlaceholder')} />
            </Field>
            <Field label={t('guardianPhone')}>
              <input id="s-guardian-phone" type="tel" value={form.guardian_phone} onChange={e => set('guardian_phone', e.target.value)} style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }} placeholder="+213 xxx xxx xxx" />
            </Field>
          </div>
        </div>

        {/* Section 3: Academic Info */}
        <div style={sectionStyle}>
          <h3 style={{ margin: '0 0 1.5rem', color: '#4ade80', fontSize: '0.9rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
            {t('academicInfo')}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '0 1.5rem' }}>
            <Field label={t('targetLanguage')}>
              <select id="s-lang" value={form.target_language} onChange={e => set('target_language', e.target.value)} style={{ ...INPUT_STYLE, cursor: 'pointer', colorScheme: 'light' }}>
                <option value="english">{t('langEnglish')}</option>
                <option value="french">{t('langFrench')}</option>
                <option value="german">{t('langGerman')}</option>
                <option value="spanish">{t('langSpanish')}</option>
              </select>
            </Field>
            <Field label={t('currentLevel')}>
              <select id="s-level" value={form.level} onChange={e => set('level', e.target.value)} style={{ ...INPUT_STYLE, cursor: 'pointer', colorScheme: 'light' }}>
                {['A1','A2','B1','B2','C1','C2'].map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </Field>
            <Field label={t('enrollmentDate')}>
              <input id="s-enroll-date" type="date" value={form.enrollment_date} onChange={e => set('enrollment_date', e.target.value)} style={{ ...INPUT_STYLE, colorScheme: 'light' }} />
            </Field>
            <Field label={t('studentStatus')}>
              <select id="s-status" value={form.status} onChange={e => set('status', e.target.value)} style={{ ...INPUT_STYLE, cursor: 'pointer', colorScheme: 'light' }}>
                <option value="active">{t('statusActive')}</option>
                <option value="inactive">{t('statusInactive')}</option>
                <option value="graduated">{t('statusGraduated')}</option>
                <option value="suspended">{t('statusSuspended')}</option>
              </select>
            </Field>
          </div>
          <Field label={t('notes')}>
            <textarea id="s-notes" value={form.notes} onChange={e => set('notes', e.target.value)} rows={3} style={{ ...INPUT_STYLE, resize: 'vertical', lineHeight: 1.6 }} placeholder={t('notesPlaceholder')} />
          </Field>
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
            {saving ? t('saving') : t('save')}
          </button>
          <button type="button" onClick={() => navigate('/portal/students')} style={{ padding: '0.8rem 1.5rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.9rem' }}>
            {t('cancel')}
          </button>
        </div>
      </form>
      <style>{`@keyframes spin { to { transform: rotate(360deg); }}`}</style>
    </div>
  );
}
