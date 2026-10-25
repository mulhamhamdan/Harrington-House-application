import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import { portalClient } from '../../../lib/portalClient';
import {
  User, Mail, Phone, Lock, Shield, CheckCircle2,
  Save, Eye, EyeOff, Loader2, KeyRound, Edit3, AlertTriangle
} from 'lucide-react';
import { ROLE_CONFIG } from './UserManagement';

export default function AccountSettings() {
  const { user, profile, loadProfile } = useAuth();
  const { isRtl } = useLanguage();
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
      showToast('الاسم الكامل مطلوب', 'warning');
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
      showToast('تم تحديث معلوماتك الشخصية بنجاح ✓', 'success');
      setProfileEditing(false);
    } catch (err) {
      showToast('حدث خطأ أثناء الحفظ: ' + (err.message || ''), 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  /* ── Send reset password email ── */
  async function handleSendResetEmail() {
    const email = profile?.email || user?.email;
    if (!email) {
      showToast('لا يوجد بريد إلكتروني مرتبط بالحساب', 'error');
      return;
    }
    setSavingPw(true);
    try {
      const { data, error } = await portalClient.auth.sendResetPasswordEmail({ email });
      if (error) throw error;
      setResetSent(true);
      showToast('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني', 'success');
    } catch (err) {
      showToast('فشل إرسال البريد: ' + (err.message || ''), 'error');
    } finally {
      setSavingPw(false);
    }
  }

  /* ── Direct password change via API ── */
  async function handleDirectPasswordChange(e) {
    e.preventDefault();
    if (pwForm.newPassword.length < 6) {
      showToast('كلمة المرور يجب أن تكون 6 خانات على الأقل', 'warning');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      showToast('كلمة المرور وتأكيدها غير متطابقتين', 'warning');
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
        showToast('تم تغيير كلمة المرور بنجاح ✓', 'success');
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
      fontFamily: "'Cairo', 'Segoe UI', sans-serif",
      direction: isRtl ? 'rtl' : 'ltr',
    }}>
      {/* ── Page Header ── */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.5rem', fontWeight: 800 }}>
          إعدادات الحساب الشخصي
        </h1>
        <p style={{ margin: '4px 0 0', color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
          إدارة معلوماتك الشخصية وأمان حسابك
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
            {profile?.full_name || 'المستخدم'}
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
            {roleInfo.labelAr}
          </span>
        </div>
        {profile?.is_active !== false ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#4ade80', fontSize: '0.8rem', fontWeight: 700 }}>
            <CheckCircle2 size={16} /> حساب نشط
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#f87171', fontSize: '0.8rem', fontWeight: 700 }}>
            <AlertTriangle size={16} /> حساب معطل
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
              المعلومات الشخصية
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
              <Edit3 size={13} /> تعديل
            </button>
          )}
        </div>

        <div style={{ padding: '1.5rem' }}>
          {!profileEditing ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem' }}>
              {[
                { label: 'الاسم الكامل', value: profile?.full_name || '—', icon: User },
                { label: 'البريد الإلكتروني', value: email, icon: Mail, ltr: true },
                { label: 'رقم الهاتف', value: profile?.phone || '—', icon: Phone, ltr: true },
                { label: 'الدور الوظيفي', value: roleInfo.labelAr, icon: Shield },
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
                    الاسم الكامل *
                  </label>
                  <input
                    required
                    value={profileForm.full_name}
                    onChange={e => setProfileForm({ ...profileForm, full_name: e.target.value })}
                    placeholder="الاسم الكامل"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 8, border: '1px solid var(--border)', boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.88rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 5 }}>
                    البريد الإلكتروني
                  </label>
                  <input
                    disabled
                    value={email}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 8, border: '1px solid var(--border)', boxSizing: 'border-box', background: 'var(--cream)', color: 'var(--ink-muted)', direction: 'ltr', fontSize: '0.88rem', cursor: 'not-allowed' }}
                  />
                  <div style={{ fontSize: '0.68rem', color: 'var(--ink-muted)', marginTop: 3 }}>
                    تواصل مع المدير العام لتغيير البريد
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 5 }}>
                    رقم الهاتف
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
                  {savingProfile ? 'جاري الحفظ...' : 'حفظ التغييرات'}
                </button>
                <button
                  type="button"
                  onClick={() => { setProfileEditing(false); setProfileForm({ full_name: profile?.full_name || '', phone: profile?.phone || '' }); }}
                  style={{ padding: '0.55rem 1.1rem', borderRadius: 8, background: 'var(--cream)', border: '1px solid var(--border)', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700, fontSize: '0.85rem' }}
                >
                  إلغاء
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
            الأمان وكلمة المرور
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
                  تم إرسال البريد الإلكتروني
                </div>
                <div style={{ fontSize: '0.82rem', color: '#166534', lineHeight: 1.6 }}>
                  تحقق من بريدك <strong>{email}</strong> واتبع التعليمات.
                  إذا لم يصل البريد، تحقق من مجلد الرسائل غير المرغوب فيها.
                </div>
                <button
                  onClick={() => setResetSent(false)}
                  style={{ marginTop: 10, fontSize: '0.78rem', color: 'var(--gold)', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}
                >
                  إعادة المحاولة
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleDirectPasswordChange}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxWidth: 400 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 5 }}>
                    كلمة المرور الجديدة *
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
                      <span style={{ fontSize: '0.68rem', color: pwForm.newPassword.length >= 8 ? '#16a34a' : '#d97706', fontWeight: 700, marginRight: 4 }}>
                        {pwForm.newPassword.length >= 8 ? 'قوية' : pwForm.newPassword.length >= 4 ? 'متوسطة' : 'ضعيفة'}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 5 }}>
                    تأكيد كلمة المرور *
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
                      ⚠ كلمتا المرور غير متطابقتين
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
                    {savingPw ? 'جاري التغيير...' : 'تغيير كلمة المرور'}
                  </button>
                  <span style={{ color: 'var(--ink-muted)', fontSize: '0.78rem' }}>أو</span>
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
                    <Mail size={14} /> إرسال رابط عبر البريد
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
