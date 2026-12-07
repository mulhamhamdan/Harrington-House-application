import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import {
  ArrowRight, User, Phone, Mail, Award, DollarSign, Calendar,
  Clock, Edit2, Save, X, Loader2, MapPin, Upload, Image, FileText,
  Trash2, Eye, Download, CheckCircle2, AlertTriangle, FileCheck,
  ExternalLink, Printer, ShieldCheck, Plus, Key, EyeOff, MessageCircle, Check, Copy, Sparkles, Star
} from 'lucide-react';
import { useTeacherReviews } from '../../hooks/useTeacherReviews';

import {
  TEACHER_SPECIALIZATION_GROUPS,
  getSpecializationLabel,
  getSpecializationColor,
  TEACHER_SPECIALIZATIONS_MAP
} from '../../constants/teacherSpecializations';
import { uploadTeacherDocument, isPdfUrl, fileToBase64 } from '../../utils/teacherStorageEngine';
import TeacherCertificateModal from '../../components/teachers/TeacherCertificateModal';
import TeacherContractModal from '../../components/teachers/TeacherContractModal';
import {
  generateTeacherLoginEmail,
  generateSuggestedTeacherPassword,
  printTeacherAccessSlip,
  getTeacherWhatsAppMessage
} from '../../utils/teacherAccessSlip';
import { sanitizePhoneInput } from '../../../utils/phoneInput';
import {
  fetchTeacherById,
  updateTeacher,
  fetchTeacherSchedules,
  fetchTeacherCertificates,
  fetchTeacherContracts,
  fetchTeacherLinkedAccount,
  syncTeacherProfile,
  checkDuplicateTeacherEmail,
  checkDuplicateTeacherPhone,
  adminSetTeacherAccount,
} from '../../repositories/teacherRepository';

export default function TeacherProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile, isAdmin, isTeacher, isAcademicDirector } = useAuth();
  const { language, isRtl } = useLanguage();
  const { showToast } = useToast();

  const [teacher, setTeacher] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Reviews Controller Hook (Strict role-based privacy)
  const { reviews: teacherReviews, metrics: reviewMetrics, loading: loadingReviews } = useTeacherReviews({
    teacherId: id,
    viewerRole: profile?.role || role
  });
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [customSpec, setCustomSpec] = useState('');

  // Password reset state (admin)
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [lastGeneratedPassword, setLastGeneratedPassword] = useState('');
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  // 1-Step Account Activation state
  const [showActivateModal, setShowActivateModal] = useState(false);
  const [activateEmail, setActivateEmail] = useState('');
  const [activatePassword, setActivatePassword] = useState('');
  const [showActivatePassword, setShowActivatePassword] = useState(false);
  const [activating, setActivating] = useState(false);

  // Attached files edit state
  const [idCardFile, setIdCardFile] = useState(null);
  const [idCardPreview, setIdCardPreview] = useState('');
  const [certFile, setCertFile] = useState(null);
  const [certPreview, setCertPreview] = useState('');

  // Modals state
  const [lightboxUrl, setLightboxUrl] = useState(null);
  const [showCertModal, setShowCertModal] = useState(false);
  const [selectedCert, setSelectedCert] = useState(null);
  const [showContractModal, setShowContractModal] = useState(false);
  const [selectedContract, setSelectedContract] = useState(null);
  const [linkedAccount, setLinkedAccount] = useState(null);

  async function loadData() {
    setLoading(true);
    try {
      const tData = await fetchTeacherById(id);
      setTeacher(tData);
      initEditState(tData);

      const [sData, certData, contractData, profileRow] = await Promise.all([
        fetchTeacherSchedules(id),
        fetchTeacherCertificates(id),
        fetchTeacherContracts(id),
        fetchTeacherLinkedAccount(id),
      ]);

      setSchedules(sData);
      setCertificates(certData);
      setContracts(contractData);
      setLinkedAccount(profileRow);
    } catch (e) {
      console.warn('Teacher load error:', e);
    } finally {
      setLoading(false);
    }
  }

  function initEditState(t) {
    if (!t) return;
    const isKnown = t.specialization && TEACHER_SPECIALIZATIONS_MAP[t.specialization];
    setEditForm({
      ...t,
      specializationSelect: isKnown ? t.specialization : (t.specialization ? 'custom_other' : '')
    });
    setCustomSpec(isKnown ? '' : (t.specialization || ''));
    setIdCardFile(null);
    setIdCardPreview('');
    setCertFile(null);
    setCertPreview('');
  }

  function startEditing() {
    initEditState(teacher);
    setEditing(true);
  }

  useEffect(() => {
    loadData();
  }, [id]);

  async function handleSave() {
    const cleanFullName = editForm.full_name?.trim();
    const cleanPhone = editForm.phone?.trim();
    const cleanEmail = editForm.email?.trim().toLowerCase();

    if (!cleanFullName || !cleanPhone || !cleanEmail) {
      showToast(
        language === 'en' ? 'Full name, phone, and email are required' : language === 'fr' ? 'Le nom, téléphone et e-mail sont obligatoires' : 'الاسم الكامل ورقم الهاتف والبريد الإلكتروني حقول مطلوبة',
        'warning'
      );
      return;
    }

    setSaving(true);
    try {
      // 1. Check duplicate email against other teachers
      const dupEmail = await checkDuplicateTeacherEmail(cleanEmail, id);

      if (dupEmail) {
        showToast(
          language === 'en'
            ? `⚠️ Email is already registered to ${dupEmail.full_name}. Email must be unique.`
            : language === 'fr'
            ? `⚠️ Cet e-mail est déjà utilisé par ${dupEmail.full_name}.`
            : `⚠️ هذا البريد الإلكتروني مسجل بالفعل لأستاذ آخر (${dupEmail.full_name}). يجب أن يكون البريد فريداً.`,
          'warning'
        );
        setSaving(false);
        return;
      }

      // 2. Check duplicate phone against other teachers
      const dupPhone = await checkDuplicateTeacherPhone(cleanPhone, id);

      if (dupPhone) {
        showToast(
          language === 'en'
            ? `⚠️ Phone number is already registered to ${dupPhone.full_name}. Phone must be unique.`
            : language === 'fr'
            ? `⚠️ Ce numéro est déjà utilisé par ${dupPhone.full_name}.`
            : `⚠️ رقم الهاتف مسجل بالفعل لأستاذ آخر (${dupPhone.full_name}). يجب أن يكون رقم الهاتف فريداً.`,
          'warning'
        );
        setSaving(false);
        return;
      }

      const finalSpec = editForm.specializationSelect === 'custom_other'
        ? (customSpec || '').trim()
        : (editForm.specializationSelect || '');

      let finalIdCardUrl = editForm.id_card_url !== undefined ? editForm.id_card_url : (teacher?.id_card_url || null);
      let finalIdCardKey = editForm.id_card_key !== undefined ? editForm.id_card_key : (teacher?.id_card_key || null);
      if (idCardFile) {
        const uploadRes = await uploadTeacherDocument(idCardFile, 'id_card', cleanPhone || id);
        finalIdCardUrl = uploadRes.url;
        finalIdCardKey = uploadRes.key;
      }

      let finalCertUrl = editForm.certificate_url !== undefined ? editForm.certificate_url : (teacher?.certificate_url || null);
      let finalCertKey = editForm.certificate_key !== undefined ? editForm.certificate_key : (teacher?.certificate_key || null);
      if (certFile) {
        const uploadRes = await uploadTeacherDocument(certFile, 'certificate', cleanPhone || id);
        finalCertUrl = uploadRes.url;
        finalCertKey = uploadRes.key;
      }

      const payload = {
        full_name: cleanFullName,
        phone: cleanPhone,
        email: cleanEmail,
        specialization: finalSpec || null,
        hourly_rate: isAdmin ? parseFloat(editForm.hourly_rate || 0) : (teacher?.hourly_rate || 0),
        status: editForm.status || 'active',
        address: editForm.address?.trim() || null,
        date_of_birth: editForm.date_of_birth || null,
        notes: isAdmin ? (editForm.notes?.trim() || null) : (teacher?.notes || null),
        id_card_url: finalIdCardUrl,
        id_card_key: finalIdCardKey,
        certificate_url: finalCertUrl,
        certificate_key: finalCertKey
      };

      await updateTeacher(id, payload);

      // Keep user_profiles name and phone in sync, but do NOT overwrite portal login email!
      try {
        await syncTeacherProfile(id, { full_name: cleanFullName, phone: cleanPhone });
      } catch (profileErr) {
        console.warn('Could not sync user profile:', profileErr);
      }

      setTeacher(prev => ({ ...prev, ...payload }));
      setEditing(false);
      showToast(
        language === 'en' ? 'Teacher updated successfully' : language === 'fr' ? 'Enseignant mis à jour avec succès' : 'تم تحديث بيانات المعلم ومستنداته بنجاح',
        'success'
      );
    } catch (e) {
      showToast(e.message || (language === 'en' ? 'Error updating teacher details' : language === 'fr' ? 'Erreur lors de la mise à jour' : 'خطأ أثناء تحديث بيانات المعلم'), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleResetTeacherPassword(e) {
    e.preventDefault();
    const targetEmail = linkedAccount?.email || teacher?.email || generateTeacherLoginEmail(teacher?.full_name);
    if (!newPassword || newPassword.trim().length < 6) {
      showToast(
        language === 'en' ? 'Password must be at least 6 characters' : language === 'fr' ? '6 caractères minimum requis' : 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل',
        'warning'
      );
      return;
    }

    setResettingPassword(true);
    try {
      const rpcRes = await adminSetTeacherAccount({
        teacherId: id,
        loginEmail: targetEmail,
        password: newPassword.trim()
      });

      if (rpcRes && rpcRes.success === false) {
        throw new Error(rpcRes?.error || 'Failed to update password');
      }

      setLastGeneratedPassword(newPassword.trim());
      showToast(
        language === 'en' ? 'Password updated successfully' : language === 'fr' ? 'Mot de passe mis à jour avec succès' : 'تم تحديث كلمة المرور لحساب الأستاذ بنجاح',
        'success'
      );
      setShowPasswordModal(false);
      setNewPassword('');
      loadData();
    } catch (err) {
      showToast(err.message || (language === 'en' ? 'Error resetting password' : 'حدث خطأ أثناء تحديث كلمة المرور'), 'error');
    } finally {
      setResettingPassword(false);
    }
  }

  async function handleActivateTeacherAccount(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (!activatePassword || activatePassword.trim().length < 6) {
      showToast(
        language === 'en' ? 'Password must be at least 6 characters' : 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل',
        'warning'
      );
      return;
    }

    let cleanEmail = (activateEmail || generateTeacherLoginEmail(teacher?.full_name)).trim().toLowerCase();
    if (!cleanEmail.includes('@')) {
      cleanEmail = cleanEmail + '@harrington.org';
    }

    setActivating(true);
    try {
      const rpcRes = await adminSetTeacherAccount({
        teacherId: id,
        loginEmail: cleanEmail,
        password: activatePassword.trim()
      });

      if (rpcRes && rpcRes.success === false) {
        throw new Error(rpcRes?.error || 'Failed to activate teacher account');
      }

      setLastGeneratedPassword(activatePassword.trim());
      showToast(
        language === 'en' ? 'Teacher login account activated successfully!' : 'تم تفعيل وإنشاء حساب الدخول للأستاذ بنجاح!',
        'success'
      );
      setShowActivateModal(false);
      loadData();
    } catch (err) {
      showToast(err.message || 'Error activating teacher account', 'error');
    } finally {
      setActivating(false);
    }
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)', direction: isRtl ? 'rtl' : 'ltr' }}>
        {language === 'en' ? 'Loading teacher profile...' : language === 'fr' ? 'Chargement du profil...' : 'جاري تحميل ملف المعلم...'}
      </div>
    );
  }

  if (!teacher) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)', direction: isRtl ? 'rtl' : 'ltr' }}>
        <p>{language === 'en' ? 'Teacher not found' : language === 'fr' ? 'Enseignant non trouvé' : 'المعلم غير موجود في القاعدة'}</p>
        <button onClick={() => navigate(isTeacher ? '/portal' : '/portal/teachers')} style={{ padding: '0.5rem 1rem', background: 'var(--gold)', border: 'none', color: '#fff', borderRadius: 8, cursor: 'pointer' }}>
          {language === 'en' ? 'Back' : language === 'fr' ? 'Retour' : 'العودة'}
        </button>
      </div>
    );
  }

  // Scoping restriction: If logged in as an instructor, allow viewing only their own profile
  if (isTeacher) {
    if (!profile?.linked_teacher_id) {
      return (
        <div style={{ textAlign: 'center', padding: '4rem 1.5rem', direction: isRtl ? 'rtl' : 'ltr' }}>
          <div style={{ maxWidth: 480, margin: '0 auto', background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 16, padding: '2rem', boxShadow: 'var(--shadow-sm)' }}>
            <AlertTriangle size={48} color="#eab308" style={{ margin: '0 auto 1rem', display: 'block' }} />
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--navy)', marginBottom: '0.5rem' }}>
              {language === 'en' ? 'Instructor Profile Unlinked' : 'الحساب غير مرتبط بملف أستاذ بعد'}
            </h2>
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.85rem', lineHeight: 1.6, margin: 0 }}>
              {language === 'en'
                ? 'Your user account is not linked to an instructor profile yet. Please contact the academy administration.'
                : 'لم يتم ربط حساب المستخدم الخاص بك بملف أستاذ بعد. يرجى التواصل مع إدارة الأكاديمية لربطه من لوحة المستخدمين.'}
            </p>
          </div>
        </div>
      );
    }

    if (String(profile.linked_teacher_id) !== String(id)) {
      return (
        <div style={{ textAlign: 'center', padding: '4rem 1.5rem', direction: isRtl ? 'rtl' : 'ltr' }}>
          <div style={{ maxWidth: 480, margin: '0 auto', background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 16, padding: '2rem', boxShadow: 'var(--shadow-sm)' }}>
            <ShieldCheck size={48} color="var(--gold)" style={{ margin: '0 auto 1rem', display: 'block' }} />
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--navy)', marginBottom: '0.5rem' }}>
              {language === 'en' ? 'Access Restricted' : 'عذراً، الوصول مقتصر على ملفك الشخصي'}
            </h2>
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.85rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
              {language === 'en'
                ? 'As an instructor, you can only access your own profile, verified documents, teaching contracts, and schedules.'
                : 'بصفتك أستاذاً في الأكاديمية، يمكنك فقط استعراض ملفك الأكاديمي، شهاداتك المعتمدة، عقودك التدريسية، وجداولك الخاصة.'}
            </p>
            <button
              onClick={() => navigate(`/portal/teachers/${profile.linked_teacher_id}`)}
              style={{ padding: '0.65rem 1.4rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}
            >
              {language === 'en' ? 'Go to My Profile' : 'الانتقال إلى ملفي الشخصي ومستنداتي'}
            </button>
          </div>
        </div>
      );
    }
  }

  const specColor = getSpecializationColor(teacher.specialization);
  const specLabel = getSpecializationLabel(teacher.specialization, language);

  return (
    <div style={{ padding: '2rem', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>
      {/* ── Page Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {!isTeacher && (
            <button
              onClick={() => navigate('/portal/teachers')}
              style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--navy)', flexShrink: 0 }}
            >
              <ArrowRight size={16} style={{ transform: isRtl ? 'none' : 'rotate(180deg)' }} />
            </button>
          )}
          <div>
            <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
              {language === 'en' ? `Teacher Profile: ${teacher.full_name}` : language === 'fr' ? `Profil Enseignant: ${teacher.full_name}` : `ملف الأستاذ: ${teacher.full_name}`}
            </h1>
            <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.85rem' }}>
              {language === 'en' ? 'Academic details, verified documents, employment contracts, and assigned schedules' : language === 'fr' ? 'Détails académiques, documents vérifiés, contrats de travail et plannings' : 'المعلومات المهنية، الوثائق المرفقة، عقود العمل، وجداول الحصص المنسوبة'}
            </p>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: '1.5rem', alignItems: 'start' }}>
        {/* Left Column: Teacher Identity & Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Main Card */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
              <div style={{
                width: 76, height: 76, borderRadius: '50%',
                background: `${specColor}15`, border: `3px solid ${specColor}35`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: specColor, fontWeight: 800, fontSize: '1.85rem', margin: '0 auto 1rem'
              }}>
                {teacher.full_name?.[0]?.toUpperCase() || '?'}
              </div>

              <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
                {teacher.full_name}
              </h2>

              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                <span style={{ background: `${specColor}15`, border: `1px solid ${specColor}40`, color: specColor, padding: '3px 12px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 700 }}>
                  {specLabel}
                </span>
                <span style={{ background: teacher.status === 'active' ? 'rgba(22,163,74,0.1)' : 'rgba(100,116,139,0.1)', color: teacher.status === 'active' ? '#16a34a' : '#64748b', padding: '3px 12px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 700 }}>
                  {teacher.status === 'active' ? (language === 'en' ? 'Active' : language === 'fr' ? 'Actif' : 'نشط') : (language === 'en' ? 'Inactive' : language === 'fr' ? 'Inactif' : 'متوقف')}
                </span>
              </div>
            </div>

            {isAdmin && !editing && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: '1.5rem' }}>
                <button
                  onClick={startEditing}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', padding: '0.65rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--gold)', cursor: 'pointer', fontWeight: 700, fontSize: '0.88rem', fontFamily: 'inherit' }}
                >
                  <Edit2 size={15} /> {language === 'en' ? 'Edit Details & Documents' : language === 'fr' ? 'Modifier profil et documents' : 'تعديل بيانات ومستندات الأستاذ'}
                </button>

                <button
                  onClick={() => {
                    setNewPassword('');
                    setShowNewPassword(false);
                    setShowPasswordModal(true);
                  }}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', padding: '0.6rem 1.25rem', background: 'rgba(196,149,42,0.08)', border: '1px solid rgba(196,149,42,0.3)', borderRadius: 8, color: 'var(--navy)', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', fontFamily: 'inherit' }}
                >
                  <Key size={15} color="var(--gold)" />
                  {language === 'en' ? 'Change Login Password' : language === 'fr' ? 'Changer mot de passe' : 'تغيير كلمة المرور للحساب'}
                </button>
              </div>
            )}

            {editing ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                    {language === 'en' ? 'Full Name *' : language === 'fr' ? 'Nom Complet *' : 'الاسم الكامل *'}
                  </label>
                  <input
                    type="text"
                    value={editForm.full_name || ''}
                    onChange={e => setEditForm({ ...editForm, full_name: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 7, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                    {language === 'en' ? 'Phone Number *' : language === 'fr' ? 'Téléphone *' : 'رقم الهاتف *'}
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={editForm.phone || ''}
                    onChange={e => setEditForm({ ...editForm, phone: sanitizePhoneInput(e.target.value) })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 7, border: '1px solid var(--border)', boxSizing: 'border-box', direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                    {language === 'en' ? 'Contact / Personal Email *' : language === 'fr' ? 'Email de contact / personnel *' : 'البريد الشخصي للتواصل والمراسلات *'}
                  </label>
                  <input
                    type="email"
                    value={editForm.email || ''}
                    onChange={e => setEditForm({ ...editForm, email: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 7, border: '1px solid var(--border)', boxSizing: 'border-box', direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }}
                  />
                  <div style={{ fontSize: '0.7rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                    {language === 'en'
                      ? 'ℹ️ Used for personal contact. The portal login username is managed in User Management.'
                      : language === 'fr'
                      ? 'ℹ️ Utilisé pour les contacts personnels. L’identifiant de connexion est géré dans la Gestion des utilisateurs.'
                      : 'ℹ️ مخصص للمراسلات والتواصل الشخصي. بريد تسجيل الدخول للنظام مُدار ومحمي في إدارة المستخدمين.'}
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                    {language === 'en' ? 'Specialization' : language === 'fr' ? 'Spécialité' : 'مجال التخصص'}
                  </label>
                  <select
                    value={editForm.specializationSelect || ''}
                    onChange={e => setEditForm({ ...editForm, specializationSelect: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 7, border: '1px solid var(--border)', boxSizing: 'border-box', background: 'var(--white)' }}
                  >
                    <option value="">{language === 'en' ? '-- Select Specialization --' : language === 'fr' ? '-- Choisir une spécialité --' : '-- اختر التخصص --'}</option>
                    {TEACHER_SPECIALIZATION_GROUPS.map((grp) => (
                      <optgroup key={grp.id} label={grp.label[language] || grp.label.ar}>
                        {grp.options.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label[language] || opt.label.ar}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  {editForm.specializationSelect === 'custom_other' && (
                    <input
                      type="text"
                      value={customSpec}
                      onChange={e => setCustomSpec(e.target.value)}
                      placeholder={language === 'en' ? 'Type custom specialization...' : language === 'fr' ? 'Saisir la spécialité...' : 'اكتب التخصص يدوياً هنا...'}
                      style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid var(--gold)', marginTop: 6, boxSizing: 'border-box' }}
                    />
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: isAdmin ? '1fr 1fr' : '1fr', gap: 10 }}>
                  {isAdmin && (
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                        {language === 'en' ? 'Hourly Rate (DZD)' : language === 'fr' ? 'Taux Horaire (DZD)' : 'الأجر بالساعة (د.ج)'}
                      </label>
                      <input
                        type="number"
                        value={editForm.hourly_rate ?? ''}
                        onChange={e => setEditForm({ ...editForm, hourly_rate: e.target.value })}
                        style={{ width: '100%', padding: '0.6rem', borderRadius: 7, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                      />
                    </div>
                  )}
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                      {language === 'en' ? 'Status' : language === 'fr' ? 'Statut' : 'الحالة'}
                    </label>
                    <select
                      value={editForm.status || 'active'}
                      onChange={e => setEditForm({ ...editForm, status: e.target.value })}
                      style={{ width: '100%', padding: '0.6rem', borderRadius: 7, border: '1px solid var(--border)', boxSizing: 'border-box', background: 'var(--white)' }}
                    >
                      <option value="active">{language === 'en' ? 'Active' : language === 'fr' ? 'Actif' : 'نشط'}</option>
                      <option value="inactive">{language === 'en' ? 'Inactive' : language === 'fr' ? 'Inactif' : 'متوقف'}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                    {language === 'en' ? 'Address / Location' : language === 'fr' ? 'Adresse' : 'عنوان السكن والإقامة'}
                  </label>
                  <input
                    type="text"
                    value={editForm.address || ''}
                    onChange={e => setEditForm({ ...editForm, address: e.target.value })}
                    placeholder={language === 'en' ? 'City, district...' : language === 'fr' ? 'Ville, quartier...' : 'المدينة، الحي...'}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 7, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                  />
                </div>

                {isAdmin && (
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                      {language === 'en' ? 'Internal Notes' : language === 'fr' ? 'Notes Internes' : 'ملاحظات إدارية'}
                    </label>
                    <textarea
                      rows={2}
                      value={editForm.notes || ''}
                      onChange={e => setEditForm({ ...editForm, notes: e.target.value })}
                      placeholder={language === 'en' ? 'Notes on experience or contracts...' : language === 'fr' ? 'Notes administratives...' : 'ملاحظات حول الخبرة، العقود، أو التوفر...'}
                      style={{ width: '100%', padding: '0.6rem', borderRadius: 7, border: '1px solid var(--border)', boxSizing: 'border-box', resize: 'vertical', fontFamily: 'inherit' }}
                    />
                  </div>
                )}

                {/* Document replacement inputs in edit mode */}
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.85rem', marginTop: '0.5rem' }}>
                  <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.85rem', color: 'var(--navy)', fontWeight: 800 }}>
                    {language === 'en' ? 'Manage Attached Documents' : language === 'fr' ? 'Gérer les documents attachés' : 'إدارة الوثائق والمستندات المرفقة'}
                  </h4>

                  {/* ID Card in edit mode */}
                  <div style={{ marginBottom: '1rem', background: 'var(--cream)', borderRadius: 9, padding: '0.75rem', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 6 }}>
                      🪪 {language === 'en' ? 'ID Card / Passport' : language === 'fr' ? "Carte d'identité" : 'بطاقة الهوية الوطنية أو جواز السفر'}
                    </div>

                    {(idCardPreview || editForm.id_card_url) ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {isPdfUrl(idCardPreview || editForm.id_card_url) ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(239,68,68,0.1)', padding: '4px 8px', borderRadius: 6, color: '#ef4444', fontSize: '0.75rem', fontWeight: 700 }}>
                              <FileText size={15} /> PDF
                            </div>
                          ) : (
                            <img
                              src={idCardPreview || editForm.id_card_url}
                              alt="ID"
                              style={{ width: 48, height: 34, objectFit: 'cover', borderRadius: 5, border: '1px solid var(--border)' }}
                            />
                          )}
                          <span style={{ fontSize: '0.78rem', color: 'var(--ink)' }}>
                            {idCardFile ? idCardFile.name : (language === 'en' ? 'Uploaded document' : 'مستند مرفق مسبقاً')}
                          </span>
                        </div>

                        <div style={{ display: 'flex', gap: 6 }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 8px', borderRadius: 6, background: 'var(--white)', border: '1px solid var(--border)', fontSize: '0.72rem', cursor: 'pointer', fontWeight: 600 }}>
                            <Upload size={12} /> {language === 'en' ? 'Replace' : 'استبدال'}
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              style={{ display: 'none' }}
                              onChange={async e => {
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
                          <button
                            type="button"
                            onClick={() => {
                              setIdCardFile(null);
                              setIdCardPreview('');
                              setEditForm(p => ({ ...p, id_card_url: '', id_card_key: '' }));
                            }}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 8px', borderRadius: 6, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', fontSize: '0.72rem', cursor: 'pointer' }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, cursor: 'pointer', padding: '0.6rem', borderRadius: 7, background: 'var(--white)', border: '1px dashed var(--gold)', fontSize: '0.78rem', color: 'var(--gold)', fontWeight: 600 }}>
                        <Upload size={14} /> {language === 'en' ? 'Upload ID Card (Image or PDF)' : 'رفع صورة أو PDF لبطاقة الهوية'}
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          style={{ display: 'none' }}
                          onChange={async e => {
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

                  {/* Certificate in edit mode */}
                  <div style={{ background: 'var(--cream)', borderRadius: 9, padding: '0.75rem', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 6 }}>
                      🎓 {language === 'en' ? 'Degree / Academic Certificate' : language === 'fr' ? 'Diplôme' : 'الشهادة الأكاديمية / المؤهل العلمي'}
                    </div>

                    {(certPreview || editForm.certificate_url) ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {isPdfUrl(certPreview || editForm.certificate_url) ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(239,68,68,0.1)', padding: '4px 8px', borderRadius: 6, color: '#ef4444', fontSize: '0.75rem', fontWeight: 700 }}>
                              <FileText size={15} /> PDF
                            </div>
                          ) : (
                            <img
                              src={certPreview || editForm.certificate_url}
                              alt="Certificate"
                              style={{ width: 48, height: 34, objectFit: 'cover', borderRadius: 5, border: '1px solid var(--border)' }}
                            />
                          )}
                          <span style={{ fontSize: '0.78rem', color: 'var(--ink)' }}>
                            {certFile ? certFile.name : (language === 'en' ? 'Uploaded document' : 'مستند مرفق مسبقاً')}
                          </span>
                        </div>

                        <div style={{ display: 'flex', gap: 6 }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 8px', borderRadius: 6, background: 'var(--white)', border: '1px solid var(--border)', fontSize: '0.72rem', cursor: 'pointer', fontWeight: 600 }}>
                            <Upload size={12} /> {language === 'en' ? 'Replace' : 'استبدال'}
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              style={{ display: 'none' }}
                              onChange={async e => {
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
                          <button
                            type="button"
                            onClick={() => {
                              setCertFile(null);
                              setCertPreview('');
                              setEditForm(p => ({ ...p, certificate_url: '', certificate_key: '' }));
                            }}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 8px', borderRadius: 6, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', fontSize: '0.72rem', cursor: 'pointer' }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, cursor: 'pointer', padding: '0.6rem', borderRadius: 7, background: 'var(--white)', border: '1px dashed var(--gold)', fontSize: '0.78rem', color: 'var(--gold)', fontWeight: 600 }}>
                        <Upload size={14} /> {language === 'en' ? 'Upload Certificate (Image or PDF)' : 'رفع صورة أو PDF للشهادة الأكاديمية'}
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          style={{ display: 'none' }}
                          onChange={async e => {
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

                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    style={{ flex: 1, padding: '0.65rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 7, cursor: saving ? 'not-allowed' : 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontFamily: 'inherit' }}
                  >
                    {saving ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
                    {saving ? (language === 'en' ? 'Saving...' : 'جاري الحفظ...') : (language === 'en' ? 'Save Changes' : 'حفظ التعديلات')}
                  </button>
                  <button
                    onClick={() => { setEditing(false); initEditState(teacher); }}
                    style={{ padding: '0.65rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 7, cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    {language === 'en' ? 'Cancel' : language === 'fr' ? 'Annuler' : 'إلغاء'}
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', borderTop: '1px solid var(--border)', paddingTop: '1rem', fontSize: '0.88rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Phone size={14} /> {language === 'en' ? 'Phone:' : language === 'fr' ? 'Téléphone:' : 'رقم الهاتف:'}
                  </span>
                  <span style={{ fontWeight: 700, color: 'var(--navy)', direction: 'ltr' }}>{teacher.phone || '—'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Mail size={14} /> {language === 'en' ? 'Contact Email:' : language === 'fr' ? 'Email de contact:' : 'البريد الشخصي للتواصل:'}
                  </span>
                  <span style={{ fontWeight: 600, color: 'var(--navy)', direction: 'ltr' }}>{teacher.email || '—'}</span>
                </div>
                {isAdmin && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <DollarSign size={14} /> {language === 'en' ? 'Hourly Rate:' : language === 'fr' ? 'Taux Horaire:' : 'الأجر بالساعة:'}
                    </span>
                    <span style={{ fontWeight: 800, color: 'var(--gold)' }}>
                      {teacher.hourly_rate ? `${teacher.hourly_rate} ${language === 'en' ? 'DZD' : language === 'fr' ? 'DZD' : 'د.ج'}` : '—'}
                    </span>
                  </div>
                )}
                {teacher.address && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={14} /> {language === 'en' ? 'Address:' : 'العنوان:'}
                    </span>
                    <span style={{ fontWeight: 600, color: 'var(--navy)' }}>{teacher.address}</span>
                  </div>
                )}
                {isAdmin && teacher.notes && (
                  <div style={{ marginTop: 6, padding: '0.6rem 0.85rem', background: 'var(--cream)', borderRadius: 8, border: '1px solid var(--border)', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                    <span style={{ fontWeight: 700, display: 'block', color: 'var(--navy)', marginBottom: 2 }}>{language === 'en' ? 'Notes:' : 'ملاحظات إدارية:'}</span>
                    {teacher.notes}
                  </div>
                )}

                {/* ── Dedicated Portal Login Account Card ── */}
                <div style={{
                  marginTop: '0.75rem',
                  padding: '0.85rem',
                  borderRadius: 10,
                  background: linkedAccount ? 'rgba(23, 37, 84, 0.04)' : 'rgba(234, 179, 8, 0.06)',
                  border: `1px solid ${linkedAccount ? 'rgba(23, 37, 84, 0.12)' : 'rgba(234, 179, 8, 0.25)'}`
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Key size={13} color="var(--gold)" />
                      {language === 'en' ? 'Portal Login Account' : language === 'fr' ? 'Compte de Connexion Portail' : 'حساب الدخول للمنظومة'}
                    </span>
                    {linkedAccount ? (
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#16a34a', background: 'rgba(22,163,74,0.1)', padding: '2px 7px', borderRadius: 100 }}>
                        {language === 'en' ? 'Active' : language === 'fr' ? 'Actif' : 'مفعل'}
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#b45309', background: 'rgba(245,158,11,0.12)', padding: '2px 7px', borderRadius: 100 }}>
                        {language === 'en' ? 'Unlinked' : 'غير مفعل بعد'}
                      </span>
                    )}
                  </div>

                  {linkedAccount ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.8rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
                        <span style={{ color: 'var(--ink-muted)', fontSize: '0.74rem' }}>
                          {language === 'en' ? 'Login Email (@harrington.org):' : language === 'fr' ? 'E-mail de connexion :' : 'بريد الدخول الرسمي:'}
                        </span>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#002147', direction: 'ltr', background: 'var(--white)', padding: '2px 8px', borderRadius: 5, border: '1px solid var(--border)', fontSize: '0.76rem' }}>
                          {linkedAccount.email}
                        </span>
                      </div>

                      {(teacher.teacher_code || linkedAccount.teacher_code) && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
                          <span style={{ color: 'var(--ink-muted)', fontSize: '0.74rem' }}>
                            {language === 'en' ? 'Teacher Code:' : 'الرمز الأكاديمي:'}
                          </span>
                          <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--navy)', background: 'var(--white)', padding: '2px 8px', borderRadius: 5, border: '1px solid var(--border)', fontSize: '0.74rem' }}>
                            {teacher.teacher_code || linkedAccount.teacher_code}
                          </span>
                        </div>
                      )}

                      {/* Action buttons: Change Password, Print Slip, Copy WhatsApp */}
                      {isAdmin && (
                        <div style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setNewPassword('');
                              setShowNewPassword(false);
                              setShowPasswordModal(true);
                            }}
                            style={{
                              flex: 1, minWidth: 90, padding: '0.4rem 0.6rem',
                              borderRadius: 6, background: 'var(--white)',
                              border: '1px solid var(--border)', color: 'var(--navy)',
                              fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer',
                              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4
                            }}
                          >
                            <Key size={12} color="var(--gold)" />
                            {isRtl ? 'تغيير كلمة المرور' : 'Password'}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              printTeacherAccessSlip({
                                teacherName: teacher.full_name,
                                loginEmail: linkedAccount.email,
                                password: lastGeneratedPassword || 'مسجلة مسبقاً',
                                teacherCode: teacher.teacher_code || linkedAccount.teacher_code || 'TCH-1001',
                                specialization: teacher.specialization,
                                phone: teacher.phone
                              });
                            }}
                            style={{
                              flex: 1, minWidth: 90, padding: '0.4rem 0.6rem',
                              borderRadius: 6, background: 'var(--white)',
                              border: '1px solid var(--border)', color: 'var(--navy)',
                              fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer',
                              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4
                            }}
                          >
                            <Printer size={12} color="var(--gold)" />
                            {isRtl ? 'طباعة الوصل' : 'Print Slip'}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const text = getTeacherWhatsAppMessage({
                                teacherName: teacher.full_name,
                                loginEmail: linkedAccount.email,
                                password: lastGeneratedPassword || 'مسجلة مسبقاً',
                                teacherCode: teacher.teacher_code || linkedAccount.teacher_code
                              });
                              navigator.clipboard.writeText(text);
                              setCopiedWhatsApp(true);
                              showToast(isRtl ? 'تم نسخ رسالة الواتساب ✓' : 'Copied WhatsApp message ✓', 'success');
                              setTimeout(() => setCopiedWhatsApp(false), 3000);
                            }}
                            style={{
                              flex: 1, minWidth: 90, padding: '0.4rem 0.6rem',
                              borderRadius: 6, background: copiedWhatsApp ? 'rgba(22,163,74,0.15)' : 'var(--white)',
                              border: `1px solid ${copiedWhatsApp ? '#16a34a' : 'var(--border)'}`,
                              color: copiedWhatsApp ? '#16a34a' : '#16a34a',
                              fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer',
                              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4
                            }}
                          >
                            {copiedWhatsApp ? <Check size={12} /> : <MessageCircle size={12} />}
                            {copiedWhatsApp ? (isRtl ? 'تم النسخ!' : 'Copied!') : (isRtl ? 'نسخ للواتساب' : 'WhatsApp')}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.76rem', color: '#92400e', lineHeight: 1.5 }}>
                      <p style={{ margin: '0 0 8px', fontSize: '0.76rem' }}>
                        {language === 'en'
                          ? 'This teacher does not have an active portal login account yet.'
                          : 'لم يتم تفعيل حساب تسجيل دخول لهذا الأستاذ حتى الآن.'}
                      </p>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setActivateEmail(generateTeacherLoginEmail(teacher.full_name));
                            setActivatePassword(generateSuggestedTeacherPassword());
                            setShowActivatePassword(false);
                            setShowActivateModal(true);
                          }}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 6,
                            padding: '0.5rem 0.85rem', borderRadius: 8,
                            background: 'var(--gold, #C4952A)', color: '#fff',
                            border: 'none', fontWeight: 800, cursor: 'pointer',
                            fontSize: '0.78rem', fontFamily: 'inherit',
                            boxShadow: '0 2px 8px rgba(196,149,42,0.25)'
                          }}
                        >
                          <Sparkles size={14} />
                          {isRtl ? '⚡ تفعيل حساب الدخول ببريد @harrington.org' : '⚡ Activate @harrington.org Account'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Official Documents Card in View Mode */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileCheck size={18} color="var(--gold)" />
                <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>
                  {language === 'en' ? 'Official Documents & Degree' : language === 'fr' ? 'Documents officiels et diplôme' : 'الوثائق الرسمية والمؤهلات الأكاديمية'}
                </h3>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* ID Card Display */}
              <div style={{ background: 'rgba(196,149,42,0.04)', border: '1px solid rgba(196,149,42,0.2)', borderRadius: 12, padding: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Image size={15} color="var(--gold)" />
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--navy)' }}>
                      {language === 'en' ? 'National ID Card / Passport' : language === 'fr' ? "Carte d'identité" : 'بطاقة الهوية الوطنية / جواز السفر'}
                    </span>
                  </div>
                  {teacher.id_card_url ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'rgba(22,163,74,0.1)', color: '#16a34a', padding: '2px 8px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700 }}>
                      <CheckCircle2 size={12} /> {language === 'en' ? 'Verified' : 'مرفقة'}
                    </span>
                  ) : (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: '2px 8px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700 }}>
                      <AlertTriangle size={12} /> {language === 'en' ? 'Missing' : 'غير مرفوعة'}
                    </span>
                  )}
                </div>

                {teacher.id_card_url ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    {isPdfUrl(teacher.id_card_url) ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '0.6rem 0.9rem' }}>
                        <FileText size={22} color="#ef4444" />
                        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink)' }}>مستند PDF</span>
                      </div>
                    ) : (
                      <img
                        src={teacher.id_card_url}
                        alt="بطاقة الهوية"
                        style={{ width: 110, height: 72, objectFit: 'cover', borderRadius: 8, border: '2px solid var(--border)', cursor: 'zoom-in', boxShadow: 'var(--shadow-sm)' }}
                        onClick={() => setLightboxUrl(teacher.id_card_url)}
                      />
                    )}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {!isPdfUrl(teacher.id_card_url) && (
                        <button
                          type="button"
                          onClick={() => setLightboxUrl(teacher.id_card_url)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 7, background: 'var(--cream)', border: '1px solid var(--border)', fontSize: '0.78rem', cursor: 'pointer', fontWeight: 600, fontFamily: 'inherit', color: 'var(--navy)' }}
                        >
                          <Eye size={13} /> {language === 'en' ? 'Preview & Zoom' : 'معاينة وتكبير'}
                        </button>
                      )}
                      <a
                        href={teacher.id_card_url}
                        target="_blank"
                        rel="noreferrer"
                        download
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 7, background: 'rgba(22,163,74,0.08)', border: '1px solid rgba(22,163,74,0.2)', fontSize: '0.78rem', fontWeight: 700, color: '#16a34a', textDecoration: 'none', fontFamily: 'inherit' }}
                      >
                        <Download size={13} /> {language === 'en' ? 'Open / Download' : 'تحميل / فتح المستند'}
                      </a>
                    </div>
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                    {language === 'en' ? 'No ID card on file. Click edit to upload.' : 'لم يتم إرفاق بطاقة الهوية بعد. اضغط على زر التعديل لرفعها.'}
                  </p>
                )}
              </div>

              {/* Certificate Display */}
              <div style={{ background: 'rgba(59,130,246,0.04)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 12, padding: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Award size={16} color="#3b82f6" />
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--navy)' }}>
                      {language === 'en' ? 'Degree / Academic Qualification' : language === 'fr' ? 'Diplôme académique' : 'الشهادة الأكاديمية والمؤهل العلمي'}
                    </span>
                  </div>
                  {teacher.certificate_url ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'rgba(22,163,74,0.1)', color: '#16a34a', padding: '2px 8px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700 }}>
                      <CheckCircle2 size={12} /> {language === 'en' ? 'Verified' : 'مرفقة'}
                    </span>
                  ) : (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: '2px 8px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700 }}>
                      <AlertTriangle size={12} /> {language === 'en' ? 'Missing' : 'غير مرفوعة'}
                    </span>
                  )}
                </div>

                {teacher.certificate_url ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    {isPdfUrl(teacher.certificate_url) ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '0.6rem 0.9rem' }}>
                        <FileText size={22} color="#ef4444" />
                        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink)' }}>مستند PDF</span>
                      </div>
                    ) : (
                      <img
                        src={teacher.certificate_url}
                        alt="الشهادة الأكاديمية"
                        style={{ width: 110, height: 72, objectFit: 'cover', borderRadius: 8, border: '2px solid var(--border)', cursor: 'zoom-in', boxShadow: 'var(--shadow-sm)' }}
                        onClick={() => setLightboxUrl(teacher.certificate_url)}
                      />
                    )}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {!isPdfUrl(teacher.certificate_url) && (
                        <button
                          type="button"
                          onClick={() => setLightboxUrl(teacher.certificate_url)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 7, background: 'var(--cream)', border: '1px solid var(--border)', fontSize: '0.78rem', cursor: 'pointer', fontWeight: 600, fontFamily: 'inherit', color: 'var(--navy)' }}
                        >
                          <Eye size={13} /> {language === 'en' ? 'Preview & Zoom' : 'معاينة وتكبير'}
                        </button>
                      )}
                      <a
                        href={teacher.certificate_url}
                        target="_blank"
                        rel="noreferrer"
                        download
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 7, background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', fontSize: '0.78rem', fontWeight: 700, color: '#2563eb', textDecoration: 'none', fontFamily: 'inherit' }}
                      >
                        <Download size={13} /> {language === 'en' ? 'Open / Download' : 'تحميل / فتح المستند'}
                      </a>
                    </div>
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                    {language === 'en' ? 'No certificate on file. Click edit to upload.' : 'لم يتم إرفاق الشهادة الأكاديمية بعد. اضغط على زر التعديل لرفعها.'}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Contracts, Certificates & Schedules */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Card 0: Official Employment & Teaching Contracts Registry */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: 1, minWidth: 0 }}>
                <ShieldCheck size={22} color="var(--gold)" style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.05rem', fontWeight: 800, fontFamily: 'var(--font-display)', lineHeight: 1.3 }}>
                    {language === 'en' ? `Employment Contracts (${contracts.length})` : language === 'fr' ? `Contrats de travail (${contracts.length})` : `عقود العمل والاتفاقيات الأكاديمية الرسمية (${contracts.length})`}
                  </h3>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: 2, lineHeight: 1.4 }}>
                    {language === 'en'
                      ? 'Binding contracts covering teacher rights, ethics, classroom delivery, and attrition penalties'
                      : language === 'fr'
                      ? 'Contrats officiels couvrant les droits, éthique, gestion de cours et pénalités de déperdition'
                      : 'عقود رسمية ملزمة تضمن حقوق المدرس، مهنيته، إدارة الحصص، وغرامات تسرب الطلاب'}
                  </div>
                </div>
              </div>

              {isAdmin && (
                <button
                  onClick={() => { setSelectedContract(null); setShowContractModal(true); }}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '0.5rem 1.1rem', borderRadius: 8,
                    background: 'var(--navy, #001326)', color: 'var(--gold, #C4952A)',
                    border: '1px solid var(--gold, #C4952A)',
                    fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit',
                    flexShrink: 0, whiteSpace: 'nowrap'
                  }}
                >
                  <Plus size={15} />
                  {language === 'en' ? 'Issue Contract' : language === 'fr' ? 'Établir un contrat' : 'إصدار عقد جديد'}
                </button>
              )}
            </div>

            {contracts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--ink-light)', background: 'var(--cream)', borderRadius: 12, border: '1px solid var(--border)' }}>
                <FileText size={38} style={{ marginBottom: 8, opacity: 0.35, color: 'var(--gold)' }} />
                <p style={{ margin: 0, fontWeight: 700, fontSize: '0.9rem', color: 'var(--navy)' }}>
                  {language === 'en' ? 'No employment contracts generated for this teacher yet' : 'لم يتم تحرير أو حفظ عقد عمل رسمي لهذا الأستاذ بعد'}
                </p>
                <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  {language === 'en'
                    ? 'You can create a professional contract with customizable clauses across 3 languages (Arabic, English, French) at any time.'
                    : 'يمكنك إصدار عقد مهني فوري قابل للترجمة لثلاث لغات مع إمكانية تعديل البنود وإضافة بنود وغرامات جديدة.'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {contracts.map(contract => (
                  <div key={contract.id} style={{
                    background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 10,
                    padding: '0.9rem 1.1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10
                  }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--navy)', fontSize: '0.9rem' }}>
                          {contract.contract_number}
                        </span>
                        <span style={{
                          fontSize: '0.7rem', padding: '2px 8px', borderRadius: 100, fontWeight: 700,
                          background: contract.status === 'signed' ? 'rgba(22,163,74,0.1)' : 'rgba(234,179,8,0.15)',
                          color: contract.status === 'signed' ? '#16a34a' : '#ca8a04',
                          border: `1px solid ${contract.status === 'signed' ? 'rgba(22,163,74,0.3)' : 'rgba(234,179,8,0.3)'}`
                        }}>
                          {contract.status === 'signed' ? '✓ معتمد وموقع' : 'قيد المراجعة'}
                        </span>
                        <span style={{
                          fontSize: '0.7rem', padding: '2px 8px', borderRadius: 100, fontWeight: 700,
                          background: 'rgba(0,19,38,0.06)', color: 'var(--navy)', border: '1px solid var(--border)'
                        }}>
                          {contract.language === 'en' ? '🇬🇧 English' : contract.language === 'fr' ? '🇫🇷 Français' : '🇩🇿 العربية'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                        {isAdmin && (
                          <>
                            <strong style={{ color: 'var(--gold)' }}>{Number(contract.hourly_rate || 0).toLocaleString()} د.ج/ساعة</strong> &bull;{' '}
                          </>
                        )}
                        <span>{contract.custom_clauses?.length || 6} بنود تعاقدية</span> &bull;{' '}
                        <span style={{ color: 'var(--navy)', fontWeight: 600 }}>{contract.issue_date || contract.created_at?.split('T')[0]}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {isAdmin && (
                        <button
                          onClick={() => { setSelectedContract(contract); setShowContractModal(true); }}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            padding: '0.45rem 0.85rem', borderRadius: 7,
                            background: 'var(--white)', border: '1px solid var(--border)',
                            color: 'var(--navy)', fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit'
                          }}
                        >
                          <Edit2 size={13} /> {language === 'en' ? 'Edit Terms' : 'تخصيص البنود'}
                        </button>
                      )}
                      <button
                        onClick={() => { setSelectedContract(contract); setShowContractModal(true); }}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          padding: '0.45rem 0.95rem', borderRadius: 7,
                          background: 'var(--navy)', color: '#fff', border: 'none',
                          fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit'
                        }}
                      >
                        <Printer size={13} /> {language === 'en' ? 'View & Print' : 'معاينة وطباعة'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card 1: Official Issued Teaching Certificates Archive */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: 1, minWidth: 0 }}>
                <Award size={20} color="var(--gold)" style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.05rem', fontWeight: 800, fontFamily: 'var(--font-display)', lineHeight: 1.3 }}>
                    {language === 'en' ? `Issued Teaching Certificates (${certificates.length})` : language === 'fr' ? `Attestations d'enseignement (${certificates.length})` : `سجل شهادات التدريس والاعتماد الصادرة (${certificates.length})`}
                  </h3>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: 2, lineHeight: 1.4 }}>
                    مقبولة ومعتمدة رسمياً لدى الإدارات والسفارات والقنصليات
                  </div>
                </div>
              </div>

              {(isAdmin || isAcademicDirector) && (
                <button
                  onClick={() => { setSelectedCert(null); setShowCertModal(true); }}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '0.5rem 1.1rem', borderRadius: 8,
                    background: 'var(--gold)', color: '#fff', border: 'none',
                    fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit',
                    flexShrink: 0, whiteSpace: 'nowrap'
                  }}
                >
                  <Award size={15} />
                  {language === 'en' ? 'Issue Certificate' : 'إصدار شهادة جديدة'}
                </button>
              )}
            </div>

            {certificates.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--ink-light)', background: 'var(--cream)', borderRadius: 12, border: '1px solid var(--border)' }}>
                <Award size={38} style={{ marginBottom: 8, opacity: 0.35, color: 'var(--gold)' }} />
                <p style={{ margin: 0, fontWeight: 700, fontSize: '0.9rem', color: 'var(--navy)' }}>
                  {language === 'en' ? 'No official certificates issued for this instructor yet' : 'لم يتم إصدار شهادة تدريس رسمية لهذا الأستاذ بعد'}
                </p>
                <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  {language === 'en' ? 'You can generate an official teaching certificate accepted by embassies and ministries at any time.' : 'يمكنك إنشاء وطباعة شهادة خبرة وتدريس معتمدة ومقبولة لدى السفارات والإدارات فوراً.'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {certificates.map(cert => (
                  <div key={cert.id} style={{
                    background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 10,
                    padding: '0.9rem 1.1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10
                  }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--navy)', fontSize: '0.9rem' }}>
                          {cert.certificate_number}
                        </span>
                        <span style={{
                          fontSize: '0.7rem', padding: '2px 8px', borderRadius: 100, fontWeight: 700,
                          background: 'rgba(196,149,42,0.15)', color: 'var(--gold)', border: '1px solid rgba(196,149,42,0.3)'
                        }}>
                          {cert.language === 'en' ? '🇬🇧 English' : cert.language === 'fr' ? '🇫🇷 Français' : cert.language === 'ar' ? '🇩🇿 العربية' : '🌐 Bilingual'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                        <strong style={{ color: 'var(--gold)' }}>{cert.total_hours}</strong> {language === 'en' ? 'Hours' : 'ساعة معتمدة'} &bull;{' '}
                        <span>{cert.addressed_to}</span> &bull;{' '}
                        <span style={{ color: 'var(--navy)', fontWeight: 600 }}>{cert.issue_date}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <a
                        href={`/verify/teacher/${cert.certificate_number}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          padding: '0.45rem 0.85rem', borderRadius: 7,
                          background: 'var(--white)', border: '1px solid var(--border)',
                          color: 'var(--navy)', fontSize: '0.76rem', fontWeight: 600, textDecoration: 'none'
                        }}
                      >
                        <ExternalLink size={13} /> {language === 'en' ? 'Verify Link' : 'رابط التحقق'}
                      </a>
                      <button
                        onClick={() => { setSelectedCert(cert); setShowCertModal(true); }}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          padding: '0.45rem 0.95rem', borderRadius: 7,
                          background: 'var(--navy)', color: '#fff', border: 'none',
                          fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit'
                        }}
                      >
                        <Printer size={13} /> {language === 'en' ? 'View & Print' : 'معاينة وطباعة'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card 2: Assigned Classes & Schedules */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
            <h3 style={{ margin: '0 0 1.25rem', color: 'var(--navy)', fontSize: '1.1rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>
              {language === 'en' ? `Assigned Schedules (${schedules.length})` : language === 'fr' ? `Plannings Attribués (${schedules.length})` : `جداول الحصص المنسوبة للمعلم (${schedules.length})`}
            </h3>

            {schedules.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--ink-light)', background: 'var(--cream)', borderRadius: 12, border: '1px solid var(--border)' }}>
                <Calendar size={40} style={{ marginBottom: 10, opacity: 0.35, color: 'var(--gold)' }} />
                <p style={{ margin: 0, fontWeight: 600, fontSize: '0.92rem' }}>
                  {language === 'en' ? 'No schedules currently assigned to this teacher' : language === 'fr' ? 'Aucun cours attribué à cet enseignant actuellement' : 'لا توجد حصص جدولية منسوبة لهذا المعلم حالياً'}
                </p>
                <p style={{ margin: '6px 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  {language === 'en' ? 'Classes can be linked via the Schedule Management page.' : 'يمكن ربط المعلم بالحصص الدراسية عبر صفحة إدارة الجداول والقاعات.'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {schedules.map((s, idx) => (
                  <div key={idx} style={{ background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 10, padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h4 style={{ margin: 0, color: 'var(--navy)', fontSize: '0.98rem', fontWeight: 800 }}>
                        {s.course_name} ({s.level})
                      </h4>
                      <div style={{ display: 'flex', gap: 14, marginTop: 6, fontSize: '0.82rem', color: 'var(--ink-muted)', flexWrap: 'wrap' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={13} color="var(--gold)" /> {s.day_of_week}</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={13} color="var(--gold)" /> {s.time_start} - {s.time_end}</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={13} color="var(--gold)" /> {s.academy_classrooms?.room_name || (language === 'en' ? 'Unassigned Room' : language === 'fr' ? 'Salle non définie' : 'قاعة غير محددة')}</span>
                      </div>
                    </div>

                    <span style={{ background: 'var(--gold)', color: '#fff', padding: '4px 12px', borderRadius: 100, fontSize: '0.78rem', fontWeight: 700 }}>
                      {getSpecializationLabel(s.language, language)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card 3: Student Reviews & Evaluations Archive */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.05rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Star size={18} color="var(--gold)" fill="var(--gold)" />
                  <span>
                    {language === 'en' ? `Student Reviews & Evaluations (${reviewMetrics.count})` : language === 'fr' ? `Avis et Évaluations des Étudiants (${reviewMetrics.count})` : `سجل تقييمات وآراء الطلاب (${reviewMetrics.count})`}
                  </span>
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  {language === 'en' ? 'Direct feedback submitted by enrolled students across classes' : 'تقييمات وملاحظات الطلاب المسجلين في الأفواج الدراسية'}
                </p>
              </div>

              {reviewMetrics.count > 0 && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  background: 'rgba(196,149,42,0.1)', border: '1px solid rgba(196,149,42,0.3)',
                  padding: '4px 12px', borderRadius: 100, fontSize: '0.85rem', fontWeight: 800, color: 'var(--gold)'
                }}>
                  <Star size={15} fill="var(--gold)" color="var(--gold)" />
                  <span>{reviewMetrics.overallAverage} / 5.0</span>
                </div>
              )}
            </div>

            {loadingReviews ? (
              <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--ink-light)' }}>
                <Loader2 size={24} className="spin" style={{ display: 'inline-block', marginBottom: 6 }} />
                <p style={{ margin: 0, fontSize: '0.85rem' }}>{language === 'en' ? 'Loading reviews...' : 'جارٍ تحميل التقييمات...'}</p>
              </div>
            ) : reviewMetrics.count === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--ink-light)', background: 'var(--cream)', borderRadius: 12, border: '1px solid var(--border)' }}>
                <Star size={36} style={{ marginBottom: 8, opacity: 0.3, color: 'var(--gold)' }} />
                <p style={{ margin: 0, fontWeight: 600, fontSize: '0.9rem' }}>
                  {language === 'en' ? 'No student reviews recorded for this instructor yet' : 'لم تُسجل تقييمات من الطلاب لهذا الأستاذ بعد'}
                </p>
                <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  {language === 'en' ? 'Reviews submitted in virtual rooms will automatically appear here.' : 'التقييمات المقدمة من الطلاب في الغرف الافتراضية ستظهر هنا تلقائياً.'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Metrics Breakdown Card */}
                <div style={{
                  background: 'var(--cream)', border: '1px solid var(--border)',
                  borderRadius: 12, padding: '1rem 1.25rem'
                }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                    <div>
                      <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', display: 'block' }}>{language === 'en' ? 'Clarity of Explanation' : 'وضوح الشرح والأسلوب'}</span>
                      <strong style={{ fontSize: '1rem', color: 'var(--navy)' }}>{reviewMetrics.clarityAverage > 0 ? `${reviewMetrics.clarityAverage} ★` : '—'}</strong>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', display: 'block' }}>{language === 'en' ? 'Punctuality & Commitment' : 'الالتزام بالمواعيد والحصص'}</span>
                      <strong style={{ fontSize: '1rem', color: 'var(--navy)' }}>{reviewMetrics.punctualityAverage > 0 ? `${reviewMetrics.punctualityAverage} ★` : '—'}</strong>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', display: 'block' }}>{language === 'en' ? 'Interaction & Support' : 'التفاعل والدعم والتحفيز'}</span>
                      <strong style={{ fontSize: '1rem', color: 'var(--navy)' }}>{reviewMetrics.engagementAverage > 0 ? `${reviewMetrics.engagementAverage} ★` : '—'}</strong>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', display: 'block' }}>{language === 'en' ? 'Materials Quality' : 'جودة المذكرات والتمارين'}</span>
                      <strong style={{ fontSize: '1rem', color: 'var(--navy)' }}>{reviewMetrics.materialsAverage > 0 ? `${reviewMetrics.materialsAverage} ★` : '—'}</strong>
                    </div>
                  </div>
                </div>

                {/* Reviews List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {teacherReviews.map(rev => (
                    <div
                      key={rev.id}
                      style={{
                        background: '#fff', border: '1px solid var(--border)',
                        borderRadius: 10, padding: '0.9rem 1.1rem'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, flexWrap: 'wrap', gap: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{
                            fontSize: '0.84rem', fontWeight: 800,
                            color: rev.is_deanonymized ? 'var(--navy)' : 'var(--ink-muted)'
                          }}>
                            {rev.student_display_name}
                          </span>
                          {rev.is_deanonymized && rev.student_code && (
                            <span style={{
                              background: 'rgba(34,197,94,0.1)', color: '#15803d',
                              padding: '1px 6px', borderRadius: 4, fontSize: '0.7rem',
                              fontFamily: 'monospace', fontWeight: 700
                            }}>
                              🛡️ خاص بالأدمن: {rev.student_code}
                            </span>
                          )}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ display: 'flex', gap: 2, direction: 'ltr' }}>
                            {[1, 2, 3, 4, 5].map(s => (
                              <Star
                                key={s}
                                size={14}
                                color={s <= rev.rating ? '#eab308' : '#cbd5e1'}
                                fill={s <= rev.rating ? '#eab308' : 'none'}
                              />
                            ))}
                          </div>
                          <span style={{ fontSize: '0.72rem', color: 'var(--ink-light)' }}>
                            {new Date(rev.created_at).toLocaleDateString(language === 'en' ? 'en-US' : 'ar-DZ')}
                          </span>
                        </div>
                      </div>

                      {rev.comment && (
                        <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: 'var(--ink)', lineHeight: 1.5, background: 'var(--cream)', padding: '0.55rem 0.75rem', borderRadius: 6 }}>
                          "{rev.comment}"
                        </p>
                      )}

                      {rev.course_groups?.group_name && (
                        <div style={{ marginTop: 6, fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                          {language === 'en' ? 'Group: ' : 'الفوج: '}
                          <strong>{rev.course_groups.group_name}</strong>
                          {rev.course_groups.courses?.title_ar && ` • ${rev.course_groups.courses.title_ar}`}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── LIGHTBOX MODAL ── */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(0,0,0,0.88)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', cursor: 'zoom-out' }}
        >
          <img
            src={lightboxUrl}
            alt="معاينة المستند"
            style={{ maxWidth: '92vw', maxHeight: '92vh', objectFit: 'contain', borderRadius: 10, boxShadow: '0 10px 50px rgba(0,0,0,0.7)' }}
            onClick={ev => ev.stopPropagation()}
          />
          <button
            onClick={() => setLightboxUrl(null)}
            style={{ position: 'absolute', top: 16, right: 16, background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%', width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff' }}
          >
            <X size={20} />
          </button>
          <a
            href={lightboxUrl}
            download
            onClick={ev => ev.stopPropagation()}
            style={{ position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.55rem 1.25rem', background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 9, color: '#fff', fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}
          >
            <Download size={15} /> {language === 'en' ? 'Download Image' : 'تحميل الصورة'}
          </a>
        </div>
      )}

      {/* ── TEACHER CERTIFICATE ISSUANCE & PRINT MODAL ── */}
      {showCertModal && (
        <TeacherCertificateModal
          teacher={teacher}
          schedules={schedules}
          existingCertificate={selectedCert}
          onClose={() => { setShowCertModal(false); setSelectedCert(null); }}
          onCertificateIssued={() => {
            loadData();
          }}
        />
      )}

      {/* ── TEACHER EMPLOYMENT CONTRACT ISSUANCE & PRINT MODAL ── */}
      {showContractModal && (
        <TeacherContractModal
          teacher={teacher}
          existingContract={selectedContract}
          onClose={() => { setShowContractModal(false); setSelectedContract(null); }}
          onContractSaved={() => {
            loadData();
          }}
        />
      )}
      {/* ── Admin Reset Password Modal ── */}
      {showPasswordModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1200,
          background: 'rgba(0,19,38,0.65)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
          direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left'
        }}>
          <div style={{
            background: 'var(--white)', borderRadius: 14, width: '100%', maxWidth: 440,
            padding: '1.75rem', boxShadow: 'var(--shadow-xl)', border: '1px solid var(--border)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Key size={18} color="var(--gold)" />
                <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.05rem', fontWeight: 800 }}>
                  {language === 'en' ? `Set Password: ${teacher.full_name}` : `تعيين كلمة مرور جديدة: ${teacher.full_name}`}
                </h3>
              </div>
              <button
                onClick={() => setShowPasswordModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--ink-muted)', cursor: 'pointer', fontSize: '1.1rem' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleResetTeacherPassword}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ background: 'rgba(196,149,42,0.08)', border: '1px solid rgba(196,149,42,0.25)', borderRadius: 8, padding: '0.75rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  <div style={{ fontWeight: 800, color: 'var(--navy)', marginBottom: 2, fontFamily: 'monospace', direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }}>
                    {linkedAccount?.email || teacher.email}
                  </div>
                  <div>
                    {language === 'en'
                      ? 'As an administrator, you can set a new login password directly for this instructor.'
                      : 'بصفتك مديراً للنظام، يمكنك تعيين كلمة مرور جديدة مباشرة لتسجيل دخول هذا الأستاذ.'}
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)' }}>
                      {language === 'ar' ? 'كلمة المرور الجديدة *' : 'New Password *'}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const randomPass = generateSuggestedTeacherPassword();
                        setNewPassword(randomPass);
                        setShowNewPassword(true);
                      }}
                      style={{
                        background: 'none', border: 'none', color: 'var(--gold)',
                        fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer', padding: 0
                      }}
                    >
                      ⚡ {language === 'ar' ? 'توليد كلمة مرور مقترحة' : 'Generate password'}
                    </button>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      style={{
                        width: '100%',
                        padding: isRtl ? '0.6rem 2.4rem 0.6rem 0.75rem' : '0.6rem 0.75rem 0.6rem 2.4rem',
                        borderRadius: 7, border: '1px solid var(--border)',
                        boxSizing: 'border-box', fontSize: '0.9rem',
                        fontFamily: 'monospace', fontWeight: 700, direction: 'ltr'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      tabIndex={-1}
                      style={{
                        position: 'absolute',
                        left: isRtl ? 'auto' : 8,
                        right: isRtl ? 8 : 'auto',
                        top: '50%', transform: 'translateY(-50%)',
                        background: 'none', border: 'none', color: 'var(--ink-muted)', cursor: 'pointer',
                        padding: 4, display: 'flex', alignItems: 'center'
                      }}
                    >
                      {showNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                  <button
                    type="submit"
                    disabled={resettingPassword}
                    style={{
                      flex: 1, padding: '0.65rem', borderRadius: 8,
                      background: 'var(--gold)', color: '#fff', border: 'none',
                      fontWeight: 800, fontSize: '0.85rem', cursor: resettingPassword ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
                    }}
                  >
                    {resettingPassword && <Loader2 size={15} className="spin" />}
                    {resettingPassword ? (language === 'ar' ? 'جاري التحديث...' : 'Updating...') : (language === 'ar' ? 'تحديث كلمة المرور' : 'Update Password')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPasswordModal(false)}
                    style={{ padding: '0.65rem 1.25rem', borderRadius: 8, background: 'var(--cream)', border: '1px solid var(--border)', cursor: 'pointer' }}
                  >
                    {language === 'ar' ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Admin 1-Step Activate Teacher Account Modal ── */}
      {showActivateModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1200,
          background: 'rgba(0,19,38,0.65)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
          direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left'
        }}>
          <div style={{
            background: 'var(--white)', borderRadius: 14, width: '100%', maxWidth: 460,
            padding: '1.75rem', boxShadow: 'var(--shadow-xl)', border: '1.5px solid var(--gold)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={18} color="var(--gold)" />
                <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.05rem', fontWeight: 800 }}>
                  {language === 'en' ? `Activate Login Account: ${teacher.full_name}` : `تفعيل حساب الدخول: ${teacher.full_name}`}
                </h3>
              </div>
              <button
                onClick={() => setShowActivateModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--ink-muted)', cursor: 'pointer', fontSize: '1.1rem' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleActivateTeacherAccount}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b', lineHeight: 1.5 }}>
                  {isRtl
                    ? 'سيتم إنشاء حساب مصادقة رسمي للأستاذ بنطاق @harrington.org وربطه فوراً بملفه الأكاديمي، وتفعيل وصوله للحصص والجداول.'
                    : 'An official @harrington.org authentication account will be provisioned and linked to this faculty profile.'}
                </p>

                {/* Login Email */}
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 4 }}>
                    {isRtl ? 'بريد الدخول الرسمي للمنظومة *' : 'Official Portal Login Email *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={activateEmail}
                    onChange={e => setActivateEmail(e.target.value)}
                    style={{
                      width: '100%', padding: '0.6rem 0.75rem',
                      borderRadius: 7, border: '1px solid var(--border)',
                      boxSizing: 'border-box', direction: 'ltr',
                      fontFamily: 'monospace', fontWeight: 700
                    }}
                  />
                </div>

                {/* Initial Password */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)' }}>
                      {isRtl ? 'كلمة المرور الأولية للدخول *' : 'Initial Password *'}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const randomPass = generateSuggestedTeacherPassword();
                        setActivatePassword(randomPass);
                        setShowActivatePassword(true);
                      }}
                      style={{
                        background: 'none', border: 'none', color: 'var(--gold)',
                        fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer', padding: 0
                      }}
                    >
                      ⚡ {isRtl ? 'توليد كلمة مرور' : 'Suggest password'}
                    </button>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showActivatePassword ? 'text' : 'password'}
                      required
                      value={activatePassword}
                      onChange={e => setActivatePassword(e.target.value)}
                      placeholder="••••••••"
                      style={{
                        width: '100%',
                        padding: isRtl ? '0.6rem 2.4rem 0.6rem 0.75rem' : '0.6rem 0.75rem 0.6rem 2.4rem',
                        borderRadius: 7, border: '1px solid var(--border)',
                        boxSizing: 'border-box', fontSize: '0.9rem',
                        fontFamily: 'monospace', fontWeight: 700, direction: 'ltr'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowActivatePassword(!showActivatePassword)}
                      tabIndex={-1}
                      style={{
                        position: 'absolute',
                        left: isRtl ? 'auto' : 8,
                        right: isRtl ? 8 : 'auto',
                        top: '50%', transform: 'translateY(-50%)',
                        background: 'none', border: 'none', color: 'var(--ink-muted)', cursor: 'pointer',
                        padding: 4, display: 'flex', alignItems: 'center'
                      }}
                    >
                      {showActivatePassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                  <button
                    type="submit"
                    disabled={activating}
                    style={{
                      flex: 1, padding: '0.7rem', borderRadius: 8,
                      background: 'var(--navy, #001326)', color: 'var(--gold, #C4952A)',
                      border: '1.5px solid var(--gold, #C4952A)',
                      fontWeight: 800, fontSize: '0.85rem', cursor: activating ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                      fontFamily: 'inherit', boxShadow: '0 4px 12px rgba(0,19,38,0.15)'
                    }}
                  >
                    {activating && <Loader2 size={15} className="spin" />}
                    {activating ? (isRtl ? 'جاري التفعيل...' : 'Activating...') : (isRtl ? 'تفعيل الحساب فوراً' : 'Activate Account Now')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowActivateModal(false)}
                    style={{ padding: '0.7rem 1.25rem', borderRadius: 8, background: 'var(--cream)', border: '1px solid var(--border)', cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    {isRtl ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
