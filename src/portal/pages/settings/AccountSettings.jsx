import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import { portalClient } from '../../../lib/portalClient';
import {
  User, Mail, Phone, Lock, Shield, CheckCircle2,
  Save, Eye, EyeOff, Loader2, KeyRound, Edit3, AlertTriangle
} from 'lucide-react';
import { ROLE_CONFIG, getRoleLabel } from './UserManagement';

const ACCOUNT_SETTINGS_I18N = {
  ar: {
    pageTitle: 'إعدادات الحساب الشخصي',
    pageSub: 'إدارة معلوماتك الشخصية وأمان حسابك',
    userFallback: 'المستخدم',
    activeAccount: 'حساب نشط',
    disabledAccount: 'حساب معطل',
    sectionPersonal: 'المعلومات الشخصية',
    btnEdit: 'تعديل',
    btnCancel: 'إلغاء',
    btnSave: 'حفظ التغييرات',
    saving: 'جاري الحفظ...',
    lblFullName: 'الاسم الكامل',
    lblFullNameRequired: 'الاسم الكامل *',
    lblEmail: 'البريد الإلكتروني',
    lblPhone: 'رقم الهاتف',
    lblJobRole: 'الدور الوظيفي',
    emailLockedNotice: 'تواصل مع المدير العام لتغيير البريد',
    sectionSecurity: 'الأمان وكلمة المرور',
    resetSentTitle: 'تم إرسال البريد الإلكتروني',
    resetSentBody: (email) => `تحقق من بريدك ${email} واتبع التعليمات. إذا لم يصل البريد، تحقق من مجلد الرسائل غير المرغوب فيها.`,
    btnRetry: 'إعادة المحاولة',
    lblNewPassword: 'كلمة المرور الجديدة *',
    lblConfirmPassword: 'تأكيد كلمة المرور *',
    passwordMismatch: '⚠ كلمتا المرور غير متطابقتين',
    strengthWeak: 'ضعيفة',
    strengthMedium: 'متوسطة',
    strengthStrong: 'قوية',
    btnChangePassword: 'تغيير كلمة المرور',
    changingPassword: 'جاري التغيير...',
    orText: 'أو',
    btnSendResetLink: 'إرسال رابط عبر البريد',
    toastNameRequired: 'الاسم الكامل مطلوب',
    toastProfileSaved: 'تم تحديث معلوماتك الشخصية بنجاح ✓',
    toastSaveError: 'حدث خطأ أثناء الحفظ: ',
    toastNoEmailLinked: 'لا يوجد بريد إلكتروني مرتبط بالحساب',
    toastResetSent: 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني',
    toastEmailFailed: 'فشل إرسال البريد: ',
    toastPassLength: 'كلمة المرور يجب أن تكون 6 خانات على الأقل',
    toastPassMismatch: 'كلمة المرور وتأكيدها غير متطابقتين',
    toastPasswordChanged: 'تم تغيير كلمة المرور بنجاح ✓'
  },
  en: {
    pageTitle: 'Personal Account Settings',
    pageSub: 'Manage your personal profile and account security',
    userFallback: 'User',
    activeAccount: 'Active Account',
    disabledAccount: 'Disabled Account',
    sectionPersonal: 'Personal Information',
    btnEdit: 'Edit',
    btnCancel: 'Cancel',
    btnSave: 'Save Changes',
    saving: 'Saving...',
    lblFullName: 'Full Name',
    lblFullNameRequired: 'Full Name *',
    lblEmail: 'Email Address',
    lblPhone: 'Phone Number',
    lblJobRole: 'Job Role',
    emailLockedNotice: 'Contact system administrator to change work email',
    sectionSecurity: 'Security & Password',
    resetSentTitle: 'Reset Link Sent',
    resetSentBody: (email) => `Check your email inbox at ${email} and follow the reset instructions. If it does not arrive, check your spam folder.`,
    btnRetry: 'Try Again',
    lblNewPassword: 'New Password *',
    lblConfirmPassword: 'Confirm Password *',
    passwordMismatch: '⚠ Passwords do not match',
    strengthWeak: 'Weak',
    strengthMedium: 'Medium',
    strengthStrong: 'Strong',
    btnChangePassword: 'Change Password',
    changingPassword: 'Updating...',
    orText: 'or',
    btnSendResetLink: 'Send Reset Link via Email',
    toastNameRequired: 'Full name is required',
    toastProfileSaved: 'Your personal information has been updated ✓',
    toastSaveError: 'An error occurred while saving: ',
    toastNoEmailLinked: 'No email address linked to this account',
    toastResetSent: 'Password reset link sent to your email address',
    toastEmailFailed: 'Failed to send email: ',
    toastPassLength: 'Password must be at least 6 characters long',
    toastPassMismatch: 'Passwords do not match',
    toastPasswordChanged: 'Password changed successfully ✓'
  },
  fr: {
    pageTitle: 'Paramètres du compte personnel',
    pageSub: 'Gérez vos informations personnelles et la sécurité de votre compte',
    userFallback: 'Utilisateur',
    activeAccount: 'Compte actif',
    disabledAccount: 'Compte désactivé',
    sectionPersonal: 'Informations personnelles',
    btnEdit: 'Modifier',
    btnCancel: 'Annuler',
    btnSave: 'Enregistrer les modifications',
    saving: 'Enregistrement...',
    lblFullName: 'Nom complet',
    lblFullNameRequired: 'Nom complet *',
    lblEmail: 'Adresse e-mail',
    lblPhone: 'Numéro de téléphone',
    lblJobRole: 'Rôle professionnel',
    emailLockedNotice: 'Contactez l\'administrateur pour modifier l\'e-mail',
    sectionSecurity: 'Sécurité et mot de passe',
    resetSentTitle: 'E-mail de réinitialisation envoyé',
    resetSentBody: (email) => `Vérifiez votre boîte de réception à ${email} et suivez les instructions. Pensez à vérifier vos courriers indésirables.`,
    btnRetry: 'Réessayer',
    lblNewPassword: 'Nouveau mot de passe *',
    lblConfirmPassword: 'Confirmer le mot de passe *',
    passwordMismatch: '⚠ Les mots de passe ne correspondent pas',
    strengthWeak: 'Faible',
    strengthMedium: 'Moyen',
    strengthStrong: 'Fort',
    btnChangePassword: 'Changer le mot de passe',
    changingPassword: 'Modification...',
    orText: 'ou',
    btnSendResetLink: 'Envoyer le lien par e-mail',
    toastNameRequired: 'Le nom complet est obligatoire',
    toastProfileSaved: 'Vos informations personnelles ont été mises à jour ✓',
    toastSaveError: 'Une erreur est survenue lors de l\'enregistrement : ',
    toastNoEmailLinked: 'Aucun e-mail associé à ce compte',
    toastResetSent: 'Lien de réinitialisation envoyé à votre adresse e-mail',
    toastEmailFailed: 'Échec de l\'envoi de l\'e-mail : ',
    toastPassLength: 'Le mot de passe doit comporter au moins 6 caractères',
    toastPassMismatch: 'Les mots de passe ne correspondent pas',
    toastPasswordChanged: 'Mot de passe modifié avec succès ✓'
  }
};

export default function AccountSettings() {
  const { user, profile, loadProfile } = useAuth();
  const { language, isRtl } = useLanguage();
  const tr = ACCOUNT_SETTINGS_I18N[language] || ACCOUNT_SETTINGS_I18N.en;
  const { showToast } = useToast();

  // ── Profile form ──
  const [profileForm, setProfileForm] = useState({
    full_name: profile?.full_name || '',
    phone: profile?.phone || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileEditing, setProfileEditing] = useState(false);

  // ── Password change ──
  const [pwForm, setPwForm] = useState({ newPassword: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const roleInfo = ROLE_CONFIG[profile?.role] || ROLE_CONFIG['receptionist'];
  const RoleIcon = roleInfo.icon;

  /* ── Save profile info ── */
  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!profileForm.full_name.trim()) {
      showToast(tr.toastNameRequired, 'warning');
      return;
    }
    setSavingProfile(true);
    try {
      const { error } = await portalClient.database
        .from('user_profiles')
        .update({
          full_name: profileForm.full_name.trim(),
          phone: profileForm.phone.trim() || null,
        })
        .eq('id', profile.id);

      if (error) throw error;
      await loadProfile(user.id, user);
      showToast(tr.toastProfileSaved, 'success');
      setProfileEditing(false);
    } catch (err) {
      showToast(tr.toastSaveError + (err.message || ''), 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  /* ── Send reset password email ── */
  async function handleSendResetEmail() {
    const email = profile?.email || user?.email;
    if (!email) {
      showToast(tr.toastNoEmailLinked, 'error');
      return;
    }
    setSavingPw(true);
    try {
      const { data, error } = await portalClient.auth.sendResetPasswordEmail({ email });
      if (error) throw error;
      setResetSent(true);
      showToast(tr.toastResetSent, 'success');
    } catch (err) {
      showToast(tr.toastEmailFailed + (err.message || ''), 'error');
    } finally {
      setSavingPw(false);
    }
  }

  /* ── Direct password change via API ── */
  async function handleDirectPasswordChange(e) {
    e.preventDefault();
    if (pwForm.newPassword.length < 6) {
      showToast(tr.toastPassLength, 'warning');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      showToast(tr.toastPassMismatch, 'warning');
      return;
    }
    setSavingPw(true);
    try {
      const stagingUrl = import.meta.env.VITE_STAGING_INSFORGE_URL || 'https://67zrw32e-hmi.eu-central.insforge.app';
      const stagingAnonKey = import.meta.env.VITE_STAGING_INSFORGE_ANON_KEY || 'anon_1a7f949914326628a41cd51c80266e9611ed53ab897a45da9e74c325040af746';
      const sessionData = await portalClient.auth.getCurrentUser();
      const accessToken = sessionData?.data?.accessToken || stagingAnonKey;

      const res = await fetch(`${stagingUrl}/api/auth/me/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'apikey': stagingAnonKey,
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ password: pwForm.newPassword }),
      });

      if (res.ok) {
        showToast(tr.toastPasswordChanged, 'success');
        setPwForm({ newPassword: '', confirmPassword: '' });
      } else {
        // Fallback: send reset email
        await handleSendResetEmail();
      }
    } catch (err) {
      await handleSendResetEmail();
    } finally {
      setSavingPw(false);
    }
  }

  const email = profile?.email || user?.email || '—';
  const initials = (profile?.full_name || 'U').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div style={{
      maxWidth: 760, margin: '0 auto', padding: '2rem 1.5rem',
      fontFamily: isRtl ? "'Cairo', 'Segoe UI', sans-serif" : "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      direction: isRtl ? 'rtl' : 'ltr',
    }}>
      {/* ── Page Header ── */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.5rem', fontWeight: 800 }}>
          {tr.pageTitle}
        </h1>
        <p style={{ margin: '4px 0 0', color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
          {tr.pageSub}
        </p>
      </div>

      {/* ── Avatar + Identity Card ── */}
      <div style={{
        background: 'var(--navy)', borderRadius: 16, padding: '1.75rem',
        marginBottom: '1.5rem', display: 'flex', alignItems: 'center',
        gap: '1.5rem', flexWrap: 'wrap',
      }}>
        <div style={{
          width: 72, height: 72, borderRadius: '50%',
          background: 'var(--gold)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', color: '#fff', fontWeight: 900,
          fontSize: '1.6rem', flexShrink: 0, border: '3px solid rgba(255,255,255,0.2)',
        }}>
          {initials}
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ color: '#fff', fontWeight: 800, fontSize: '1.2rem', marginBottom: 4 }}>
            {profile?.full_name || tr.userFallback}
          </div>
          <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.82rem', marginBottom: 8 }}>
            {email}
          </div>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            padding: '3px 12px', borderRadius: 100, fontSize: '0.76rem', fontWeight: 700,
            background: roleInfo.bg, color: roleInfo.color, border: `1px solid ${roleInfo.color}40`,
          }}>
            <RoleIcon size={13} />
            {getRoleLabel(profile?.role, language)}
          </span>
        </div>
        {profile?.is_active !== false ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#4ade80', fontSize: '0.8rem', fontWeight: 700 }}>
            <CheckCircle2 size={16} /> {tr.activeAccount}
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#f87171', fontSize: '0.8rem', fontWeight: 700 }}>
            <AlertTriangle size={16} /> {tr.disabledAccount}
          </div>
        )}
      </div>

      {/* ── Section 1: Personal Info ── */}
      <div style={{
        background: 'var(--white)', borderRadius: 14, border: '1px solid var(--border)',
        marginBottom: '1.5rem', overflow: 'hidden',
      }}>
        <div style={{
          padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)',
          background: 'var(--cream)', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <User size={16} color="var(--gold)" />
            <span style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '0.9rem' }}>
              {tr.sectionPersonal}
            </span>
          </div>
          {!profileEditing && (
            <button
              onClick={() => setProfileEditing(true)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '0.35rem 0.85rem', borderRadius: 8,
                background: 'var(--navy)', color: '#fff',
                border: 'none', fontSize: '0.78rem', fontWeight: 700,
                cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              <Edit3 size={13} /> {tr.btnEdit}
            </button>
          )}
        </div>

        <div style={{ padding: '1.5rem' }}>
          {!profileEditing ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem' }}>
              {[
                { label: tr.lblFullName, value: profile?.full_name || '—', icon: User },
                { label: tr.lblEmail, value: email, icon: Mail, ltr: true },
                { label: tr.lblPhone, value: profile?.phone || '—', icon: Phone, ltr: true },
                { label: tr.lblJobRole, value: getRoleLabel(profile?.role, language), icon: Shield },
              ].map(({ label, value, icon: Icon, ltr }) => (
                <div key={label}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 700, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {label}
                  </div>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 7,
                    color: 'var(--navy)', fontWeight: 600, fontSize: '0.9rem',
                    direction: ltr ? 'ltr' : 'inherit',
                  }}>
                    <Icon size={15} color="var(--gold)" />
                    {value}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <form onSubmit={handleSaveProfile}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 5 }}>
                    {tr.lblFullNameRequired}
                  </label>
                  <input
                    required
                    value={profileForm.full_name}
                    onChange={e => setProfileForm({ ...profileForm, full_name: e.target.value })}
                    placeholder={tr.lblFullName}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 8, border: '1px solid var(--border)', boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.88rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 5 }}>
                    {tr.lblEmail}
                  </label>
                  <input
                    disabled
                    value={email}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 8, border: '1px solid var(--border)', boxSizing: 'border-box', background: 'var(--cream)', color: 'var(--ink-muted)', direction: 'ltr', fontSize: '0.88rem', cursor: 'not-allowed' }}
                  />
                  <div style={{ fontSize: '0.68rem', color: 'var(--ink-muted)', marginTop: 3 }}>
                    {tr.emailLockedNotice}
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 5 }}>
                    {tr.lblPhone}
                  </label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })}
                    placeholder="0550 12 34 56"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 8, border: '1px solid var(--border)', boxSizing: 'border-box', direction: 'ltr', textAlign: isRtl ? 'right' : 'left', fontFamily: 'inherit', fontSize: '0.88rem' }}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="submit"
                  disabled={savingProfile}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '0.55rem 1.25rem', borderRadius: 8,
                    background: 'var(--gold)', color: '#fff', border: 'none',
                    fontWeight: 800, fontSize: '0.85rem',
                    cursor: savingProfile ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                  }}
                >
                  {savingProfile ? <Loader2 size={15} className="spin" /> : <Save size={15} />}
                  {savingProfile ? tr.saving : tr.btnSave}
                </button>
                <button
                  type="button"
                  onClick={() => { setProfileEditing(false); setProfileForm({ full_name: profile?.full_name || '', phone: profile?.phone || '' }); }}
                  style={{ padding: '0.55rem 1.1rem', borderRadius: 8, background: 'var(--cream)', border: '1px solid var(--border)', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700, fontSize: '0.85rem' }}
                >
                  {tr.btnCancel}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* ── Section 2: Password / Security ── */}
      <div style={{
        background: 'var(--white)', borderRadius: 14, border: '1px solid var(--border)',
        overflow: 'hidden',
      }}>
        <div style={{
          padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)',
          background: 'var(--cream)', display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <Lock size={16} color="var(--gold)" />
          <span style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '0.9rem' }}>
            {tr.sectionSecurity}
          </span>
        </div>

        <div style={{ padding: '1.5rem' }}>
          {resetSent ? (
            <div style={{
              display: 'flex', alignItems: 'flex-start', gap: 12,
              background: 'rgba(22,163,74,0.07)', border: '1px solid rgba(22,163,74,0.25)',
              borderRadius: 10, padding: '1rem 1.25rem',
            }}>
              <CheckCircle2 size={22} color="#16a34a" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 800, color: '#166534', marginBottom: 4 }}>
                  {tr.resetSentTitle}
                </div>
                <div style={{ fontSize: '0.82rem', color: '#166534', lineHeight: 1.6 }}>
                  {tr.resetSentBody(email)}
                </div>
                <button
                  onClick={() => setResetSent(false)}
                  style={{ marginTop: 10, fontSize: '0.78rem', color: 'var(--gold)', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}
                >
                  {tr.btnRetry}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleDirectPasswordChange}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxWidth: 400 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 5 }}>
                    {tr.lblNewPassword}
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={pwForm.newPassword}
                      onChange={e => setPwForm({ ...pwForm, newPassword: e.target.value })}
                      placeholder="••••••••"
                      style={{ width: '100%', padding: '0.55rem 2.2rem 0.55rem 0.55rem', borderRadius: 8, border: '1px solid var(--border)', boxSizing: 'border-box', direction: 'ltr', fontSize: '0.9rem' }}
                    />
                    <button type="button" onClick={() => setShowPw(p => !p)} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--ink-muted)', cursor: 'pointer' }}>
                      {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {/* Strength bar */}
                  {pwForm.newPassword && (
                    <div style={{ marginTop: 5, display: 'flex', gap: 4 }}>
                      {[1,2,3,4].map(i => (
                        <div key={i} style={{
                          flex: 1, height: 3, borderRadius: 100,
                          background: pwForm.newPassword.length >= i * 2
                            ? (pwForm.newPassword.length >= 8 ? '#16a34a' : '#d97706')
                            : 'var(--border)',
                          transition: 'background 0.3s',
                        }} />
                      ))}
                      <span style={{ fontSize: '0.68rem', color: pwForm.newPassword.length >= 8 ? '#16a34a' : '#d97706', fontWeight: 700, marginInlineStart: 4 }}>
                        {pwForm.newPassword.length >= 8 ? tr.strengthStrong : pwForm.newPassword.length >= 4 ? tr.strengthMedium : tr.strengthWeak}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 5 }}>
                    {tr.lblConfirmPassword}
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      value={pwForm.confirmPassword}
                      onChange={e => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                      placeholder="••••••••"
                      style={{
                        width: '100%', padding: '0.55rem 2.2rem 0.55rem 0.55rem', borderRadius: 8,
                        border: `1px solid ${pwForm.confirmPassword && pwForm.confirmPassword !== pwForm.newPassword ? '#ef4444' : 'var(--border)'}`,
                        boxSizing: 'border-box', direction: 'ltr', fontSize: '0.9rem',
                      }}
                    />
                    <button type="button" onClick={() => setShowConfirm(p => !p)} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--ink-muted)', cursor: 'pointer' }}>
                      {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {pwForm.confirmPassword && pwForm.confirmPassword !== pwForm.newPassword && (
                    <div style={{ fontSize: '0.72rem', color: '#ef4444', marginTop: 3, fontWeight: 600 }}>
                      {tr.passwordMismatch}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="submit"
                    disabled={savingPw || !pwForm.newPassword}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      padding: '0.55rem 1.25rem', borderRadius: 8,
                      background: 'var(--navy)', color: '#fff', border: 'none',
                      fontWeight: 800, fontSize: '0.85rem',
                      cursor: (savingPw || !pwForm.newPassword) ? 'not-allowed' : 'pointer',
                      opacity: !pwForm.newPassword ? 0.6 : 1, fontFamily: 'inherit',
                    }}
                  >
                    {savingPw ? <Loader2 size={15} className="spin" /> : <KeyRound size={15} />}
                    {savingPw ? tr.changingPassword : tr.btnChangePassword}
                  </button>
                  <span style={{ color: 'var(--ink-muted)', fontSize: '0.78rem' }}>{tr.orText}</span>
                  <button
                    type="button"
                    onClick={handleSendResetEmail}
                    disabled={savingPw}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      padding: '0.55rem 1.1rem', borderRadius: 8,
                      background: 'var(--cream)', color: 'var(--navy)',
                      border: '1px solid var(--border)', fontWeight: 700,
                      fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit',
                    }}
                  >
                    <Mail size={14} /> {tr.btnSendResetLink}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
