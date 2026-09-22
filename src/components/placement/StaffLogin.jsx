import React, { useState } from 'react';
import { Lock, UserCheck, ShieldCheck } from 'lucide-react';

export default function StaffLogin({ onLoginSuccess, isRtl }) {
  const [email, setEmail] = useState('staff@harrington.edu.dz');
  const [pinCode, setPinCode] = useState('2026');
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    // Fast Invigilator Access Verification
    setTimeout(() => {
      if (pinCode === '2026' || pinCode === '1234') {
        onLoginSuccess({
          email,
          invigilatorName: email.includes('admin') ? 'Dr. Nadir Kateb (Director)' : 'Reception Staff Invigilator',
          role: email.includes('admin') ? 'admin' : 'staff'
        });
      } else {
        setErrorMsg(isRtl ? 'رمز الدخول الخاص بالموظفين غير صحيح.' : 'Invalid Invigilator PIN Code. Try default: 2026');
      }
      setIsLoading(false);
    }, 400);
  };

  return (
    <div style={{ maxWidth: '460px', margin: '3rem auto 0', padding: '0 1rem', direction: isRtl ? 'rtl' : 'ltr' }}>
      <div className="card" style={{ padding: '2.5rem 2rem', boxShadow: 'var(--shadow-lg)', borderTop: '4px solid var(--gold)' }}>
        
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'var(--cream)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', border: '1px solid var(--border)' }}>
            <ShieldCheck size={28} style={{ color: 'var(--gold)' }} />
          </div>
          <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
            {isRtl ? 'بوابة الموظفين والمعلمين' : 'Staff & Invigilator Access'}
          </span>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--navy)', marginTop: '4px' }}>
            {isRtl ? 'تسجيل دخول المشرف' : 'Placement Exam Portal'}
          </h2>
        </div>

        {errorMsg && (
          <div style={{ background: '#FEE2E2', border: '1px solid #FCA5A5', color: '#B91C1C', padding: '0.75rem 1rem', borderRadius: '4px', fontSize: '0.85rem', marginBottom: '1.5rem', textAlign: 'center' }}>
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">
              {isRtl ? 'بريد الموظف / اسم المشرف' : 'Staff Email / Username'}
            </label>
            <input 
              type="text" 
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              {isRtl ? 'رمز الدخول (PIN Code)' : 'Invigilator PIN Code (Default: 2026)'}
            </label>
            <input 
              type="password" 
              className="form-input"
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value)}
              placeholder="e.g. 2026"
              required
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-navy w-full mt-3"
            disabled={isLoading}
            style={{ padding: '0.85rem' }}
          >
            {isLoading 
              ? (isRtl ? 'جاري التحقق...' : 'Authenticating...') 
              : (isRtl ? 'دخول لوحة الاختبارات' : 'Access Placement Control')}
          </button>
        </form>

        <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)', textAlign: 'center', fontSize: '0.75rem', color: 'var(--ink-light)' }}>
          Harrington House Academic Testing Security • Sidi Bel Abbes
        </div>

      </div>
    </div>
  );
}
