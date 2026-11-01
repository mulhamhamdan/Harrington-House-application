import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { portalClient } from '../../../lib/portalClient';
import { useLanguage } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import {
  ArrowRight, ArrowLeft, Save, User, Loader2, CheckCircle2,
  Upload, Image, FileText, Trash2, Eye, Award, FileCheck, X,
  ShieldCheck, Printer, AlertCircle, AlertTriangle
} from 'lucide-react';
import { TEACHER_SPECIALIZATION_GROUPS } from '../../constants/teacherSpecializations';
import { uploadTeacherDocument, isPdfUrl, fileToBase64 } from '../../utils/teacherStorageEngine';
import TeacherContractModal from '../../components/teachers/TeacherContractModal';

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
  pageTitle: { ar: 'إضافة أستاذ جديد', en: 'Add New Teacher', fr: 'Ajouter un nouvel enseignant' },
  pageSubtitle: { ar: 'إدخال بيانات الأستاذ الشخصية والأكاديمية وإرفاق الوثائق الرسمية', en: 'Enter instructor details and upload official documents', fr: "Saisir les détails de l'enseignant et joindre les documents" },
  sectionPersonal: { ar: 'البيانات الشخصية والمهنية', en: 'Personal & Professional Info', fr: 'Informations personnelles et professionnelles' },
  sectionDocuments: { ar: 'الوثائق الرسمية والمستندات (اختيارية)', en: 'Official Documents (Optional)', fr: 'Documents officiels (Optionnel)' },
  sectionDocumentsDesc: {
    ar: 'يمكن إرفاق الوثائق الرسمية الآن أو إضافتها لاحقاً من الملف الشخصي للأستاذ.',
    en: 'Documents can be uploaded now or added later from the teacher profile.',
    fr: 'Les documents peuvent être téléversés maintenant ou ajoutés plus tard depuis le profil de l’enseignant.'
  },
  fileSizeLimit: {
    ar: 'JPG, PNG, WebP أو PDF (أقصى 10MB)',
    en: 'JPG, PNG, WebP or PDF (Max 10MB)',
    fr: 'JPG, PNG, WebP ou PDF (Max 10 Mo)'
  },
  fullName: { ar: 'الاسم الكامل *', en: 'Full Name *', fr: 'Nom complet *' },
  fullNamePlaceholder: { ar: 'أدخل اسم الأستاذ الثلاثي', en: 'Enter instructor full name', fr: "Saisir le nom complet de l'enseignant" },
  phone: { ar: 'رقم الهاتف *', en: 'Phone Number *', fr: 'Numéro de téléphone *' },
  email: { ar: 'البريد الإلكتروني (لتسجيل الدخول) *', en: 'Email Address (for login) *', fr: 'Adresse e-mail (pour connexion) *' },
  emailPlaceholder: { ar: 'أدخل البريد الإلكتروني (يجب أن يكون فريداً)', en: 'Enter email address (must be unique)', fr: 'Saisir l\'adresse e-mail (doit être unique)' },
  specialization: { ar: 'التخصص / المادة المدرّسة', en: 'Specialization / Taught Subject', fr: 'Spécialité / Matière enseignée' },
  hourlyRate: { ar: 'الأجر بالساعة (د.ج)', en: 'Hourly Rate (DZD)', fr: 'Taux horaire (DZD)' },
  teacherStatus: { ar: 'حالة الأستاذ', en: 'Teacher Status', fr: "Statut de l'enseignant" },
  customSpecPlaceholder: { ar: 'اكتب التخصص المحدد هنا...', en: 'Type custom specialization...', fr: 'Saisir la spécialité personnalisée...' },

  idCardTitle: { ar: 'بطاقة الهوية الوطنية أو جواز السفر', en: 'National ID Card or Passport', fr: "Carte d'identité ou Passeport" },
  idCardDesc: { ar: 'يرجى إرفاق صورة واضحة لبطاقة الهوية أو ملف PDF (اختياري)', en: 'Attach a clear photo of ID or PDF file (Optional)', fr: "Joindre une photo claire de la pièce d'identité ou un PDF (Optionnel)" },
  certTitle: { ar: 'الشهادة الحاصل عليها / المؤهل العلمي', en: 'Degree / Academic Certificate', fr: 'Diplôme ou Certificat académique' },
  certDesc: { ar: 'يرجى إرفاق صورة الشهادة الجامعية أو الماستر أو المؤهل المهني (اختياري)', en: 'Attach diploma, degree, or professional certificate (Optional)', fr: 'Joindre le diplôme universitaire ou le certificat (Optionnel)' },

  statusActive: { ar: 'نشط', en: 'Active', fr: 'Actif' },
  statusInactive: { ar: 'غير نشط', en: 'Inactive', fr: 'Inactif' },

  valRequired: { ar: 'الاسم الكامل ورقم الهاتف والبريد الإلكتروني حقول مطلوبة.', en: 'Full name, phone number, and email address are required.', fr: 'Le nom complet, le numéro de téléphone et l\'adresse e-mail sont obligatoires.' },
  valInvalidEmail: { ar: 'يرجى إدخال عنوان بريد إلكتروني صالح (مثال: teacher@gmail.com).', en: 'Please enter a valid email address (e.g., teacher@gmail.com).', fr: 'Veuillez saisir une adresse e-mail valide (ex : teacher@gmail.com).' },
  duplicateEmailError: { ar: 'هذا البريد الإلكتروني مسجل بالفعل لأستاذ آخر. يجب أن يكون البريد الإلكتروني فريداً لكل أستاذ.', en: 'This email is already registered to another teacher. Email must be unique for each teacher.', fr: 'Cette adresse e-mail est déjà utilisée pour un autre enseignant. L\'e-mail doit être unique pour chaque enseignant.' },
  duplicatePhoneError: { ar: 'رقم الهاتف هذا مسجل بالفعل لأستاذ آخر. يجب أن يكون رقم الهاتف فريداً لكل أستاذ.', en: 'This phone number is already registered to another teacher. Phone number must be unique for each teacher.', fr: 'Ce numéro de téléphone est déjà enregistré pour un autre enseignant. Le numéro doit être unique pour chaque enseignant.' },
  valIdCardRequired: { ar: 'يرجى إرفاق بطاقة الهوية الخاصة بالأستاذ.', en: 'Teacher ID card is required.', fr: "La pièce d'identité de l'enseignant est obligatoire." },
  valCertRequired: { ar: 'يرجى إرفاق الشهادة الحاصل عليها الأستاذ.', en: 'Teacher certificate/degree is required.', fr: "Le diplôme de l'enseignant est obligatoire." },
  saveSuccess: { ar: 'تم تسجيل بيانات الأستاذ بنجاح!', en: 'Teacher registered successfully!', fr: 'Enseignant enregistré avec succès !' },
  saveError: { ar: 'حدث خطأ أثناء حفظ بيانات الأستاذ.', en: 'An error occurred while saving teacher data.', fr: "Une erreur est survenue lors de l'enregistrement de l'enseignant." },
  
  saveAndContract: { ar: 'حفظ وإصدار عقد العمل فوراً للتوقيع', en: 'Save & Issue Employment Contract Now', fr: 'Enregistrer et Établir le Contrat' },
  saveOnly: { ar: 'حفظ بيانات الأستاذ فقط', en: 'Save Teacher Only', fr: 'Enregistrer uniquement' },
  saving: { ar: 'جاري التحقق من البيانات والحفظ...', en: 'Checking data and saving...', fr: 'Vérification et enregistrement...' },
  cancel: { ar: 'إلغاء', en: 'Cancel', fr: 'Annuler' },
};

export default function AddTeacher() {
  const navigate = useNavigate();
  const { language, isRtl } = useLanguage();
  const { profile, role, isReceptionist } = useAuth();
  const effectiveRole = role || profile?.role;
  const isRecep = isReceptionist || effectiveRole === 'receptionist';
  const lang = language || 'ar';
  const t = (k) => TEXT[k]?.[lang] || TEXT[k]?.ar || '';

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [success, setSuccess] = useState(false);
  const [customSpec, setCustomSpec] = useState('');
  const [submitIntent, setSubmitIntent] = useState('contract'); // 'contract' | 'save_only'

  // Contract issuance state
  const [createdTeacher, setCreatedTeacher] = useState(null);
  const [showContractModal, setShowContractModal] = useState(false);

  // Form fields
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    specialization: 'english',
    hourly_rate: '',
    status: 'active'
  });

  // Attached files
  const [idCardFile, setIdCardFile] = useState(null);
  const [idCardPreview, setIdCardPreview] = useState('');

  const [certFile, setCertFile] = useState(null);
  const [certPreview, setCertPreview] = useState('');

  const [lightboxUrl, setLightboxUrl] = useState(null);

  function set(key, val) {
    setForm(prev => ({ ...prev, [key]: val }));
    if (key === 'email') {
      setEmailError('');
      if (error && error.includes(t('duplicateEmailError'))) setError('');
    }
    if (key === 'phone') {
      setPhoneError('');
      if (error && error.includes(t('duplicatePhoneError'))) setError('');
    }
  }

  const { showToast } = useToast();

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanFullName = form.full_name.trim();
    const cleanPhone = form.phone.trim();
    const cleanEmail = form.email.trim().toLowerCase();

    // Reset warnings
    setError('');
    setEmailError('');
    setPhoneError('');

    // 1. Required fields check
    if (!cleanFullName || !cleanPhone || !cleanEmail) {
      setError(t('valRequired'));
      showToast(t('valRequired'), 'warning');
      return;
    }

    // 2. Email format check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      const msg = t('valInvalidEmail');
      setEmailError(msg);
      setError(msg);
      showToast(msg, 'warning');
      return;
    }

    setSaving(true);
    try {
      // 3. Uniqueness check: email in academy_teachers
      const { data: existingEmailTeacher } = await portalClient.database
        .from('academy_teachers')
        .select('id, full_name, email')
        .ilike('email', cleanEmail)
        .maybeSingle();

      if (existingEmailTeacher) {
        const msg = `${t('duplicateEmailError')} (${existingEmailTeacher.full_name}: ${existingEmailTeacher.email})`;
        setEmailError(msg);
        setError(msg);
        showToast(msg, 'warning');
        setSaving(false);
        return;
      }

      // 4. Uniqueness check: phone in academy_teachers
      const { data: existingPhoneTeacher } = await portalClient.database
        .from('academy_teachers')
        .select('id, full_name, phone')
        .eq('phone', cleanPhone)
        .maybeSingle();

      if (existingPhoneTeacher) {
        const msg = `${t('duplicatePhoneError')} (${existingPhoneTeacher.full_name}: ${existingPhoneTeacher.phone})`;
        setPhoneError(msg);
        setError(msg);
        showToast(msg, 'warning');
        setSaving(false);
        return;
      }

      const finalSpecialization = form.specialization === 'custom_other'
        ? (customSpec.trim() || 'General')
        : form.specialization;

      // 5. Upload documents if provided to 'teacher-documents' bucket
      const [idUpload, certUpload] = await Promise.all([
        idCardFile ? uploadTeacherDocument(idCardFile, 'id_card', cleanPhone || cleanFullName) : Promise.resolve({ url: null, key: null }),
        certFile ? uploadTeacherDocument(certFile, 'certificate', cleanPhone || cleanFullName) : Promise.resolve({ url: null, key: null }),
      ]);

      // 6. Build teacher payload
      const payload = {
        full_name: cleanFullName,
        phone: cleanPhone,
        email: cleanEmail,
        specialization: finalSpecialization,
        hourly_rate: form.hourly_rate ? parseFloat(form.hourly_rate) : 0,
        status: form.status,
        id_card_url: idUpload?.url || null,
        id_card_key: idUpload?.key || null,
        certificate_url: certUpload?.url || null,
        certificate_key: certUpload?.key || null,
      };

      const { data, error: err } = await portalClient.database
        .from('academy_teachers')
        .insert([payload])
        .select()
        .single();

      if (err) throw err;

      // 7. Auto-link to existing user_profiles record if an account already exists with this exact email
      try {
        const { data: matchingProfile } = await portalClient.database
          .from('user_profiles')
          .select('id, role')
          .ilike('email', cleanEmail)
          .maybeSingle();

        if (matchingProfile) {
          await portalClient.database
            .from('user_profiles')
            .update({
              linked_teacher_id: data.id,
              ...(matchingProfile.role !== 'admin' && matchingProfile.role !== 'receptionist' ? { role: 'teacher' } : {})
            })
            .eq('id', matchingProfile.id);
        }
      } catch (linkErr) {
        console.warn('Could not auto-link user profile:', linkErr);
      }

      showToast(t('saveSuccess'), 'success');
      setSuccess(true);
      setCreatedTeacher(data);

      if (submitIntent === 'contract') {
        // Open Contract Modal immediately
        setShowContractModal(true);
      }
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
    <div style={{ padding: '2rem', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)', maxWidth: 860, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '2rem' }}>
        <button
          onClick={() => (isRecep ? navigate('/portal/dashboard') : (window.history.length > 1 ? navigate(-1) : navigate('/portal/teachers')))}
          style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--navy)', flexShrink: 0 }}
        >
          <BackIcon size={16} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>{t('pageTitle')}</h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.85rem' }}>{t('pageSubtitle')}</p>
        </div>
      </div>

      {/* Warning banner when duplicate or validation error occurs */}
      {error && (
        <div style={{
          background: 'rgba(239,68,68,0.08)',
          border: '1.5px solid rgba(239,68,68,0.4)',
          borderRadius: 12,
          padding: '1rem 1.25rem',
          marginBottom: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          color: '#b91c1c'
        }}>
          <AlertTriangle size={22} style={{ flexShrink: 0, color: '#dc2626' }} />
          <div style={{ flex: 1, fontSize: '0.88rem', fontWeight: 700, lineHeight: 1.5 }}>
            {error}
          </div>
          <button
            type="button"
            onClick={() => setError('')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#b91c1c', padding: 4 }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Section 1: Personal & Academic Info */}
        <div style={sectionStyle}>
          <h3 style={{ margin: '0 0 1.5rem', color: 'var(--gold)', fontSize: '0.9rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
            <User size={16} /> {t('sectionPersonal')}
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: '0 1.5rem' }}>
            <Field label={t('fullName')}>
              <input type="text" value={form.full_name} onChange={e => set('full_name', e.target.value)} required style={INPUT_STYLE} placeholder={t('fullNamePlaceholder')} />
            </Field>

            <Field label={t('phone')}>
              <input
                type="tel"
                value={form.phone}
                onChange={e => set('phone', e.target.value)}
                required
                style={{
                  ...INPUT_STYLE,
                  borderColor: phoneError ? '#ef4444' : undefined,
                  direction: 'ltr',
                  textAlign: isRtl ? 'right' : 'left'
                }}
                placeholder="+213 xxx xxx xxx"
              />
              {phoneError && (
                <div style={{ color: '#dc2626', fontSize: '0.78rem', marginTop: 5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <AlertCircle size={14} /> {phoneError}
                </div>
              )}
            </Field>

            <Field label={t('email')}>
              <input
                type="email"
                value={form.email}
                onChange={e => set('email', e.target.value)}
                required
                style={{
                  ...INPUT_STYLE,
                  borderColor: emailError ? '#ef4444' : undefined,
                  direction: 'ltr',
                  textAlign: isRtl ? 'right' : 'left'
                }}
                placeholder={t('emailPlaceholder')}
              />
              {emailError ? (
                <div style={{ color: '#dc2626', fontSize: '0.78rem', marginTop: 5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <AlertCircle size={14} /> {emailError}
                </div>
              ) : (
                <div style={{ color: 'var(--ink-light)', fontSize: '0.72rem', marginTop: 4 }}>
                  {language === 'en' ? 'Used for teacher portal login — must be unique.' : language === 'fr' ? 'Utilisé pour la connexion au portail — doit être unique.' : 'يُستخدم لتسجيل دخول الأستاذ للمنصة — يجب أن يكون فريداً.'}
                </div>
              )}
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

        {/* Section 2: Official Documents (ID Card & Certificate) */}
        <div style={sectionStyle}>
          <h3 style={{ margin: '0 0 0.5rem', color: 'var(--navy)', fontSize: '0.95rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
            <FileCheck size={18} color="var(--gold)" /> {t('sectionDocuments')}
          </h3>
          <p style={{ margin: '0 0 1.5rem', color: 'var(--ink-muted)', fontSize: '0.82rem' }}>
            {t('sectionDocumentsDesc')}
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            
            {/* 1. ID Card Upload Box */}
            <div style={{
              background: 'var(--cream)',
              border: idCardFile ? '2px solid var(--gold)' : '1px dashed var(--border)',
              borderRadius: 12, padding: '1.25rem',
              display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
              transition: 'all 0.2s'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <Image size={17} color="var(--gold)" />
                  <strong style={{ fontSize: '0.9rem', color: 'var(--navy)' }}>{t('idCardTitle')}</strong>
                </div>
                <p style={{ margin: '0 0 1rem', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  {t('idCardDesc')}
                </p>
              </div>

              {idCardFile ? (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--white)', padding: '0.65rem', borderRadius: 8, border: '1px solid var(--border)', marginBottom: 10 }}>
                    {isPdfUrl(idCardFile.name) ? (
                      <div style={{ width: 44, height: 44, borderRadius: 6, background: 'rgba(239,68,68,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <FileText size={22} color="#ef4444" />
                      </div>
                    ) : (
                      <img
                        src={idCardPreview}
                        alt="ID Card"
                        style={{ width: 55, height: 44, objectFit: 'cover', borderRadius: 6, cursor: 'zoom-in', border: '1px solid var(--border)' }}
                        onClick={() => setLightboxUrl(idCardPreview)}
                      />
                    )}
                    <div style={{ flex: 1, minWidth: 0, textAlign: isRtl ? 'right' : 'left' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--navy)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {idCardFile.name}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: 600, marginTop: 2 }}>
                        ✓ {lang === 'en' ? 'File ready' : 'تم اختيار الملف'} ({(idCardFile.size / 1024).toFixed(0)} KB)
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    {!isPdfUrl(idCardFile.name) && (
                      <button
                        type="button"
                        onClick={() => setLightboxUrl(idCardPreview)}
                        style={{ flex: 1, padding: '0.45rem', background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--navy)', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
                      >
                        <Eye size={13} /> {lang === 'en' ? 'Preview' : 'معاينة'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => { setIdCardFile(null); setIdCardPreview(''); }}
                      style={{ padding: '0.45rem 0.85rem', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 6, color: '#ef4444', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                    >
                      <Trash2 size={13} /> {lang === 'en' ? 'Remove' : 'حذف'}
                    </button>
                  </div>
                </div>
              ) : (
                <label style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  padding: '1.5rem 1rem', background: 'var(--white)', border: '1px dashed var(--border)',
                  borderRadius: 10, cursor: 'pointer', transition: 'border-color 0.2s', textAlign: 'center'
                }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(196,149,42,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
                    <Upload size={18} color="var(--gold)" />
                  </div>
                  <strong style={{ fontSize: '0.85rem', color: 'var(--navy)', marginBottom: 2 }}>
                    {lang === 'en' ? 'Choose ID Card File' : 'انقر لاختيار بطاقة الهوية'}
                  </strong>
                  <span style={{ fontSize: '0.73rem', color: 'var(--ink-muted)' }}>{t('fileSizeLimit')}</span>
                  <input
                    id="teacher-idcard-input"
                    type="file"
                    accept="image/*,.pdf"
                    style={{ display: 'none' }}
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setIdCardFile(f);
                      if (!isPdfUrl(f.name)) {
                        setIdCardPreview(await fileToBase64(f));
                      } else {
                        setIdCardPreview('pdf:' + f.name);
                      }
                    }}
                  />
                </label>
              )}
            </div>

            {/* 2. Certificate / Degree Upload Box */}
            <div style={{
              background: 'var(--cream)',
              border: certFile ? '2px solid var(--gold)' : '1px dashed var(--border)',
              borderRadius: 12, padding: '1.25rem',
              display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
              transition: 'all 0.2s'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <Award size={17} color="var(--gold)" />
                  <strong style={{ fontSize: '0.9rem', color: 'var(--navy)' }}>{t('certTitle')}</strong>
                </div>
                <p style={{ margin: '0 0 1rem', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  {t('certDesc')}
                </p>
              </div>

              {certFile ? (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--white)', padding: '0.65rem', borderRadius: 8, border: '1px solid var(--border)', marginBottom: 10 }}>
                    {isPdfUrl(certFile.name) ? (
                      <div style={{ width: 44, height: 44, borderRadius: 6, background: 'rgba(239,68,68,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <FileText size={22} color="#ef4444" />
                      </div>
                    ) : (
                      <img
                        src={certPreview}
                        alt="Certificate"
                        style={{ width: 55, height: 44, objectFit: 'cover', borderRadius: 6, cursor: 'zoom-in', border: '1px solid var(--border)' }}
                        onClick={() => setLightboxUrl(certPreview)}
                      />
                    )}
                    <div style={{ flex: 1, minWidth: 0, textAlign: isRtl ? 'right' : 'left' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--navy)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {certFile.name}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: 600, marginTop: 2 }}>
                        ✓ {lang === 'en' ? 'File ready' : 'تم اختيار الملف'} ({(certFile.size / 1024).toFixed(0)} KB)
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    {!isPdfUrl(certFile.name) && (
                      <button
                        type="button"
                        onClick={() => setLightboxUrl(certPreview)}
                        style={{ flex: 1, padding: '0.45rem', background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--navy)', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
                      >
                        <Eye size={13} /> {lang === 'en' ? 'Preview' : 'معاينة'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => { setCertFile(null); setCertPreview(''); }}
                      style={{ padding: '0.45rem 0.85rem', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 6, color: '#ef4444', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                    >
                      <Trash2 size={13} /> {lang === 'en' ? 'Remove' : 'حذف'}
                    </button>
                  </div>
                </div>
              ) : (
                <label style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  padding: '1.5rem 1rem', background: 'var(--white)', border: '1px dashed var(--border)',
                  borderRadius: 10, cursor: 'pointer', transition: 'border-color 0.2s', textAlign: 'center'
                }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(196,149,42,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
                    <Upload size={18} color="var(--gold)" />
                  </div>
                  <strong style={{ fontSize: '0.85rem', color: 'var(--navy)', marginBottom: 2 }}>
                    {lang === 'en' ? 'Choose Certificate File' : 'انقر لاختيار الشهادة الأكاديمية'}
                  </strong>
                  <span style={{ fontSize: '0.73rem', color: 'var(--ink-muted)' }}>{t('fileSizeLimit')}</span>
                  <input
                    id="teacher-cert-input"
                    type="file"
                    accept="image/*,.pdf"
                    style={{ display: 'none' }}
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setCertFile(f);
                      if (!isPdfUrl(f.name)) {
                        setCertPreview(await fileToBase64(f));
                      } else {
                        setCertPreview('pdf:' + f.name);
                      }
                    }}
                  />
                </label>
              )}
            </div>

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

        <div style={{ display: 'flex', gap: 12, justifyContent: isRtl ? 'flex-start' : 'flex-end', flexWrap: 'wrap' }}>
          <button
            type="submit"
            onClick={() => setSubmitIntent('contract')}
            disabled={saving}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--navy, #001326)', border: '1.5px solid var(--gold, #C4952A)', borderRadius: 10,
              color: 'var(--gold, #C4952A)', fontWeight: 800, fontSize: '0.92rem',
              padding: '0.8rem 1.8rem', cursor: saving ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit', boxShadow: '0 4px 14px rgba(0,19,38,0.2)'
            }}
          >
            {saving && submitIntent === 'contract' ? (
              <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <ShieldCheck size={18} />
            )}
            {t('saveAndContract')}
          </button>

          <button
            type="submit"
            onClick={() => setSubmitIntent('save_only')}
            disabled={saving}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--gold, #C4952A)', border: 'none', borderRadius: 10,
              color: 'var(--white)', fontWeight: 700, fontSize: '0.92rem',
              padding: '0.8rem 1.75rem', cursor: saving ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit', boxShadow: 'var(--shadow-sm)'
            }}
          >
            {saving && submitIntent === 'save_only' ? (
              <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <Save size={16} />
            )}
            {t('saveOnly')}
          </button>

          <button
            type="button"
            onClick={() => (isRecep ? navigate('/portal/dashboard') : (window.history.length > 1 ? navigate(-1) : navigate('/portal/teachers')))}
            style={{
              padding: '0.8rem 1.5rem', background: 'var(--white)',
              border: '1px solid var(--border)', borderRadius: 10,
              color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem'
            }}
          >
            {t('cancel')}
          </button>
        </div>
      </form>

      {/* Post-Registration Success Action Dialog */}
      {success && createdTeacher && !showContractModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1200,
          background: 'rgba(0,19,38,0.7)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff', borderRadius: 16, padding: '2rem', maxWidth: 480, width: '100%',
            textAlign: 'center', boxShadow: '0 20px 40px rgba(0,0,0,0.35)', border: '2px solid var(--gold, #C4952A)'
          }}>
            <div style={{
              width: 56, height: 56, borderRadius: '50%', background: 'rgba(22,163,74,0.12)',
              color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem'
            }}>
              <CheckCircle2 size={32} />
            </div>

            <h3 style={{ margin: '0 0 0.5rem', color: 'var(--navy, #001326)', fontSize: '1.25rem', fontWeight: 800 }}>
              {isRtl ? 'تم تسجيل الأستاذ بنجاح في النظام!' : 'Teacher Registered Successfully!'}
            </h3>
            <p style={{ margin: '0 0 1.5rem', color: '#64748b', fontSize: '0.88rem' }}>
              {isRtl
                ? `تم حفظ بيانات ومستندات الأستاذ (${createdTeacher.full_name}). هل ترغب بإصدار وتوقيع عقد العمل التدريسي الآن؟`
                : `Details and documents for (${createdTeacher.full_name}) have been archived. Would you like to issue the teaching contract now?`}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                onClick={() => setShowContractModal(true)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  padding: '0.85rem 1.25rem', borderRadius: 10,
                  background: 'var(--navy, #001326)', color: 'var(--gold, #C4952A)',
                  border: '1.5px solid var(--gold, #C4952A)', fontWeight: 800, fontSize: '0.92rem',
                  cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                }}
              >
                <ShieldCheck size={18} /> {isRtl ? '📄 إصدار وتخصيص عقد العمل الآن' : 'Issue Teaching Contract Now'}
              </button>

              <button
                onClick={() => navigate(`/portal/teachers/${createdTeacher.id}`)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  padding: '0.75rem 1.25rem', borderRadius: 10,
                  background: 'var(--cream, #FDFBF7)', color: 'var(--navy, #001326)',
                  border: '1px solid var(--border)', fontWeight: 700, fontSize: '0.88rem',
                  cursor: 'pointer', fontFamily: 'inherit'
                }}
              >
                <User size={16} /> {isRtl ? '👤 فتح الملف الأكاديمي للأستاذ' : 'View Teacher Profile'}
              </button>

              <button
                onClick={() => (isRecep ? navigate('/portal/dashboard') : navigate('/portal/teachers'))}
                style={{
                  padding: '0.65rem 1rem', background: 'transparent', border: 'none',
                  color: '#64748b', fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit'
                }}
              >
                {isRecep ? (isRtl ? 'العودة للوحة التحكم' : 'Back to Dashboard') : (isRtl ? 'العودة لقائمة الأساتذة' : 'Back to Teachers Directory')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contract Issuance & Customization Modal */}
      {showContractModal && createdTeacher && (
        <TeacherContractModal
          teacher={createdTeacher}
          onClose={() => {
            setShowContractModal(false);
            navigate(`/portal/teachers/${createdTeacher.id}`);
          }}
          onContractSaved={(c) => {
            showToast('تم حفظ وتوثيق العقد بالسجل الأكاديمي الرسمي', 'success');
          }}
        />
      )}

      {/* Lightbox Modal */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(0,19,38,0.85)', backdropFilter: 'blur(5px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '2rem'
          }}
        >
          <div style={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh' }} onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setLightboxUrl(null)}
              style={{
                position: 'absolute', top: -14, right: isRtl ? 'auto' : -14, left: isRtl ? -14 : 'auto',
                width: 32, height: 32, borderRadius: '50%', background: '#ef4444',
                color: '#fff', border: 'none', cursor: 'pointer', display: 'flex',
                alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
              }}
            >
              <X size={18} />
            </button>
            <img src={lightboxUrl} alt="Document Preview" style={{ maxWidth: '85vw', maxHeight: '85vh', objectFit: 'contain', borderRadius: 10, boxShadow: '0 10px 40px rgba(0,0,0,0.5)' }} />
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
