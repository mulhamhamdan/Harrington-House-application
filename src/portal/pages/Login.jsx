import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Shield, Loader2 } from 'lucide-react';

export default function Login() {
  const { signIn, user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate('/portal/dashboard', { replace: true });
    }
  }, [user, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error: err } = await signIn(email, password);
    setLoading(false);
    if (err) {
      setError('بيانات الدخول غير صحيحة. تحقق من البريد الإلكتروني وكلمة المرور.');
    } else {
      navigate('/portal/dashboard', { replace: true });
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--cream)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Cairo', 'Segoe UI', sans-serif",
      position: 'relative',
      overflow: 'hidden',
    }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 6, background: 'var(--gold)' }} />
      <div style={{ position: 'absolute', top: '-10%', right: '-5%', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(196,149,42,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '-10%', left: '-5%', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,33,71,0.04) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <div style={{
        width: '100%',
        maxWidth: 440,
        margin: '0 1rem',
        background: 'var(--white)',
        border: '1px solid var(--border)',
        borderRadius: 4,
        padding: '3rem 2.5rem',
        boxShadow: 'var(--shadow-lg)',
        position: 'relative',
      }}>
        {/* Logo / Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ width: 120, height: 'auto', margin: '0 auto 1.5rem', background: 'var(--navy)', padding: '1rem', borderRadius: 4 }}>
            <img src="/logo.png" alt="Harrington House Logo" style={{ width: '100%', display: 'block', objectFit: 'contain' }} />
          </div>
          <h1 style={{ color: 'var(--navy)', fontSize: '1.4rem', fontWeight: 700, margin: '0 0 0.4rem', fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>
            بوابة المعهد الإدارية
          </h1>
          <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem', margin: 0, fontFamily: 'var(--font-ui)' }}>
            Harrington House — Staff Portal
          </p>
        </div>

        {/* Gold divider */}
        <div style={{ height: 2, background: 'var(--gold)', width: 40, margin: '0 auto 2.5rem' }} />

        {/* Login Form */}
        <form onSubmit={handleSubmit}>
          {/* Email */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', color: 'var(--ink)', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.5rem', textTransform: 'uppercase' }}>
              البريد الإلكتروني
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-light)', pointerEvents: 'none' }} />
              <input
                id="portal-email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="example@harrington.org"
                style={{
                  width: '100%', boxSizing: 'border-box',
                  padding: '0.8rem 1rem 0.8rem 2.75rem',
                  background: 'var(--white)',
                  border: '1.5px solid var(--border)',
                  color: 'var(--ink)',
                  fontSize: '0.95rem', outline: 'none',
                  transition: 'border-color 0.2s',
                  fontFamily: 'inherit',
                  direction: 'ltr',
                }}
                onFocus={e => e.target.style.borderColor = 'var(--gold)'}
                onBlur={e => e.target.style.borderColor = 'var(--border)'}
              />
            </div>
          </div>

          {/* Password */}
          <div style={{ marginBottom: '1.75rem' }}>
            <label style={{ display: 'block', color: 'var(--ink)', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.5rem', textTransform: 'uppercase' }}>
              كلمة المرور
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-light)', pointerEvents: 'none' }} />
              <input
                id="portal-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                style={{
                  width: '100%', boxSizing: 'border-box',
                  padding: '0.8rem 3rem 0.8rem 2.75rem',
                  background: 'var(--white)',
                  border: '1.5px solid var(--border)',
                  color: 'var(--ink)',
                  fontSize: '0.95rem', outline: 'none',
                  transition: 'border-color 0.2s',
                  fontFamily: 'inherit',
                  direction: 'ltr',
                  letterSpacing: showPassword ? 'normal' : '0.1em',
                }}
                onFocus={e => e.target.style.borderColor = 'var(--gold)'}
                onBlur={e => e.target.style.borderColor = 'var(--border)'}
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} style={{
                position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-light)', padding: 4,
              }}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Error message */}
          {error && (
            <div style={{
              background: '#FEE2E2', border: '1px solid #FCA5A5',
              padding: '0.75rem 1rem', marginBottom: '1.25rem',
              color: '#B91C1C', fontSize: '0.9rem', textAlign: 'center', direction: 'rtl',
            }}>
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            id="portal-login-btn"
            type="submit"
            disabled={loading}
            style={{
              width: '100%', padding: '1rem',
              background: loading ? 'var(--gold-light)' : 'var(--navy)',
              border: 'none', color: 'var(--white)',
              fontWeight: 700, fontSize: '0.95rem', cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              transition: 'all 0.2s var(--ease)',
              fontFamily: 'var(--font-ui)', textTransform: 'uppercase', letterSpacing: '0.05em'
            }}
            onMouseEnter={e => { if(!loading) e.currentTarget.style.background = 'var(--gold)' }}
            onMouseLeave={e => { if(!loading) e.currentTarget.style.background = 'var(--navy)' }}
          >
            {loading ? (
              <><Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> جاري التحقق...</>
            ) : (
              'تسجيل الدخول إلى البوابة'
            )}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.75rem', color: 'var(--ink-light)', fontSize: '0.8rem', fontFamily: 'var(--font-body)' }}>
          للحصول على حساب، تواصل مع مسؤول النظام
        </p>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); }}`}</style>
    </div>
  );
}
