import React, { useState, useEffect } from 'react';
import { KeyRound, User, Phone, Mail, ArrowRight, ShieldAlert, Sparkles, Layers } from 'lucide-react';
import { createClient } from '@insforge/sdk';
import { LEVEL_LABELS } from '../../lib/adaptivePlacementEngine';

const insforgeUrl = import.meta.env.VITE_INSFORGE_URL || 'https://67zrw32e.eu-central.insforge.app';
const insforgeKey = import.meta.env.VITE_INSFORGE_API_KEY || 'ik_32eb4cc6e9e9870471e8a0f655468b7f';
const insforgeClient = createClient({ baseUrl: insforgeUrl, anonKey: insforgeKey });

export default function StudentSessionJoin({ 
  onJoinSuccess, 
  onSwitchToStaff, 
  isRtl 
}) {
  const [sessionCode, setSessionCode] = useState('');
  const [studentName, setStudentName] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('A2');
  const [subjectLanguage, setSubjectLanguage] = useState('english');
  const [errorMsg, setErrorMsg] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  // Read URL query parameter ?code=HH-XXXX if present
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const codeParam = urlParams.get('code');
    if (codeParam) {
      setSessionCode(codeParam.toUpperCase());
    }
  }, []);

  const handleJoinSessionSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const formattedCode = sessionCode.trim().toUpperCase();
    if (!formattedCode || !studentName.trim() || !studentPhone.trim()) {
      setErrorMsg(isRtl ? 'يرجى إدخال رمز الجلسة والاسم ورقم الهاتف كاملاً.' : 'Please enter Session Code, Full Name, and Phone Number.');
      return;
    }

    try {
      setIsVerifying(true);
      // Validate Session Code in InsForge DB
      const { data, error } = await insforgeClient.database
        .from('exam_sessions')
        .select('*')
        .eq('session_code', formattedCode)
        .single();

      if (error || !data) {
        setErrorMsg(isRtl ? 'رمز الجلسة غير صحيح أو انتهت صلاحيته. يرجى التأكد من المشرف.' : 'Invalid or expired Session Code. Please verify with your invigilator.');
        return;
      }

      if (data.status !== 'ACTIVE') {
        setErrorMsg(isRtl ? 'هذه الجلسة غير نشطة حالياً.' : 'This exam session is currently closed.');
        return;
      }

      // Session Validated! Proceed candidate to exam with selected level and language
      onJoinSuccess({
        sessionCode: data.session_code,
        sessionTitle: data.title,
        invigilatorName: data.invigilator_name,
        initialLevel: (subjectLanguage === 'english') ? (selectedLevel || data.default_level || 'A2') : 'A2',
        subjectLanguage: subjectLanguage,
        studentName: studentName.trim(),
        studentPhone: studentPhone.trim(),
        studentEmail: studentEmail.trim()
      });

    } catch (err) {
      setErrorMsg(isRtl ? 'تعذر الاتصال بالخادم. يرجى المحاولة مرة أخرى.' : 'Network error verifying session. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div style={{ maxWidth: '540px', margin: '0 auto', direction: isRtl ? 'rtl' : 'ltr' }}>
      <div className="card" style={{ padding: '2.5rem', boxShadow: 'var(--shadow-lg)' }}>
        
        {/* Header Icon & Title */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: 60,
            height: 60,
            borderRadius: '50%',
            background: 'var(--cream)',
            border: '2px solid var(--gold)',
            color: 'var(--navy)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1rem'
          }}>
            <Sparkles size={28} style={{ color: 'var(--gold)' }} />
          </div>

          <h2 className="heading-lg" style={{ color: 'var(--navy)', margin: 0 }}>
            {isRtl ? 'الانضمام لاختبار تحديد المستوى' : 'Join Placement Test Session'}
          </h2>
          <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem', marginTop: '0.4rem' }}>
            {isRtl ? 'أدخل رمز الجلسة، اختر مستوى البداية، وأدخل بياناتك للبدء' : 'Enter your Session Code, select starting level, and enter details'}
          </p>
        </div>

        {errorMsg && (
          <div style={{
            background: '#FEE2E2',
            color: '#DC2626',
            padding: '0.85rem 1rem',
            borderRadius: '6px',
            fontSize: '0.85rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <ShieldAlert size={18} style={{ flexShrink: 0 }} />
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleJoinSessionSubmit}>
          
          {/* 6-Digit Session Code Input */}
          <div className="form-group">
            <label className="form-label" style={{ fontWeight: 700, color: 'var(--navy)' }}>
              {isRtl ? 'رمز الجلسة (Session Code) *' : 'Session Access Code *'}
            </label>
            <div style={{ position: 'relative' }}>
              <input 
                type="text"
                className="form-input"
                placeholder="e.g. HH-8921"
                value={sessionCode}
                onChange={(e) => setSessionCode(e.target.value.toUpperCase())}
                style={{ 
                  textTransform: 'uppercase', 
                  fontFamily: 'monospace', 
                  fontSize: '1.25rem', 
                  fontWeight: 700, 
                  letterSpacing: '0.1em',
                  paddingLeft: isRtl ? '1rem' : '2.75rem',
                  paddingRight: isRtl ? '2.75rem' : '1rem'
                }}
                required
              />
              <KeyRound size={20} style={{ 
                position: 'absolute', 
                top: '50%', 
                transform: 'translateY(-50%)', 
                [isRtl ? 'right' : 'left']: '0.85rem',
                color: 'var(--gold)' 
              }} />
            </div>
          </div>

          {/* Exam Subject Language Selector */}
          <div className="form-group">
            <label className="form-label" style={{ fontWeight: 700, color: 'var(--navy)' }}>
              {isRtl ? 'لغة الاختبار *' : 'Exam Language *'}
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setSubjectLanguage('english')}
                style={{
                  flex: 1, minWidth: '80px',
                  padding: '0.65rem 0.5rem',
                  borderRadius: '8px',
                  border: subjectLanguage === 'english' ? '2px solid var(--gold)' : '2px solid var(--border)',
                  background: subjectLanguage === 'english' ? 'rgba(212,175,55,0.10)' : 'var(--white)',
                  color: subjectLanguage === 'english' ? 'var(--navy)' : 'var(--ink-muted)',
                  fontWeight: subjectLanguage === 'english' ? 700 : 500,
                  cursor: 'pointer', fontSize: '0.9rem', transition: 'all 0.2s'
                }}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setSubjectLanguage('spanish')}
                style={{
                  flex: 1, minWidth: '80px',
                  padding: '0.65rem 0.5rem',
                  borderRadius: '8px',
                  border: subjectLanguage === 'spanish' ? '2px solid var(--gold)' : '2px solid var(--border)',
                  background: subjectLanguage === 'spanish' ? 'rgba(212,175,55,0.10)' : 'var(--white)',
                  color: subjectLanguage === 'spanish' ? 'var(--navy)' : 'var(--ink-muted)',
                  fontWeight: subjectLanguage === 'spanish' ? 700 : 500,
                  cursor: 'pointer', fontSize: '0.9rem', transition: 'all 0.2s'
                }}
              >
                Español
              </button>
              <button
                type="button"
                onClick={() => setSubjectLanguage('german')}
                style={{
                  flex: 1, minWidth: '80px',
                  padding: '0.65rem 0.5rem',
                  borderRadius: '8px',
                  border: subjectLanguage === 'german' ? '2px solid var(--gold)' : '2px solid var(--border)',
                  background: subjectLanguage === 'german' ? 'rgba(212,175,55,0.10)' : 'var(--white)',
                  color: subjectLanguage === 'german' ? 'var(--navy)' : 'var(--ink-muted)',
                  fontWeight: subjectLanguage === 'german' ? 700 : 500,
                  cursor: 'pointer', fontSize: '0.9rem', transition: 'all 0.2s'
                }}
              >
                Deutsch
              </button>
              <button
                type="button"
                onClick={() => setSubjectLanguage('french')}
                style={{
                  flex: 1, minWidth: '80px',
                  padding: '0.65rem 0.5rem',
                  borderRadius: '8px',
                  border: subjectLanguage === 'french' ? '2px solid var(--gold)' : '2px solid var(--border)',
                  background: subjectLanguage === 'french' ? 'rgba(212,175,55,0.10)' : 'var(--white)',
                  color: subjectLanguage === 'french' ? 'var(--navy)' : 'var(--ink-muted)',
                  fontWeight: subjectLanguage === 'french' ? 700 : 500,
                  cursor: 'pointer', fontSize: '0.9rem', transition: 'all 0.2s'
                }}
              >
                Français
              </button>
            </div>
          </div>

          {/* Starting Level — only for English adaptive test */}
          {subjectLanguage === 'english' && (
            <div className="form-group">
              <label className="form-label" style={{ fontWeight: 700, color: 'var(--navy)' }}>
                {isRtl ? 'اختر مستوى بداية الاختبار *' : 'Select Starting Assessment Level *'}
              </label>
              <div style={{ position: 'relative' }}>
                <select
                  className="form-input"
                  value={selectedLevel}
                  onChange={(e) => setSelectedLevel(e.target.value)}
                  style={{
                    fontWeight: 600,
                    paddingLeft: isRtl ? '1rem' : '2.75rem',
                    paddingRight: isRtl ? '2.75rem' : '1rem',
                    cursor: 'pointer'
                  }}
                >
                  <option value="A2">A2</option>
                  <option value="B1">B1</option>
                  <option value="B2">B2</option>
                  <option value="C1">C1</option>
                </select>
                <Layers size={18} style={{ 
                  position: 'absolute', 
                  top: '50%', 
                  transform: 'translateY(-50%)', 
                  [isRtl ? 'right' : 'left']: '0.85rem',
                  color: 'var(--gold)' 
                }} />
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--ink-light)', marginTop: '4px', display: 'block' }}>
                {isRtl ? 'ملاحظة: النظام يتكيف تلقائياً بالترقية أو التخفيض بناءً على نتيجتك.' : 'Note: System automatically adapts level based on your score.'}
              </span>
            </div>
          )}

          {/* Student Full Name */}
          <div className="form-group">
            <label className="form-label">{isRtl ? 'اسم الطالب الكامل *' : 'Student Full Name *'}</label>
            <div style={{ position: 'relative' }}>
              <input 
                type="text"
                className="form-input"
                placeholder={isRtl ? 'مثال: سارة أحمد' : 'e.g. Sarah Jenkins'}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                style={{
                  paddingLeft: isRtl ? '1rem' : '2.75rem',
                  paddingRight: isRtl ? '2.75rem' : '1rem'
                }}
                required
              />
              <User size={18} style={{ 
                position: 'absolute', 
                top: '50%', 
                transform: 'translateY(-50%)', 
                [isRtl ? 'right' : 'left']: '0.85rem',
                color: 'var(--ink-light)' 
              }} />
            </div>
          </div>

          {/* Student Phone */}
          <div className="form-group">
            <label className="form-label">{isRtl ? 'رقم الهاتف *' : 'Phone Number *'}</label>
            <div style={{ position: 'relative' }}>
              <input 
                type="tel"
                className="form-input"
                placeholder="05 / 06 / 07..."
                value={studentPhone}
                onChange={(e) => setStudentPhone(e.target.value)}
                style={{
                  paddingLeft: isRtl ? '1rem' : '2.75rem',
                  paddingRight: isRtl ? '2.75rem' : '1rem'
                }}
                required
              />
              <Phone size={18} style={{ 
                position: 'absolute', 
                top: '50%', 
                transform: 'translateY(-50%)', 
                [isRtl ? 'right' : 'left']: '0.85rem',
                color: 'var(--ink-light)' 
              }} />
            </div>
          </div>

          {/* Student Email (Optional) */}
          <div className="form-group mb-4">
            <label className="form-label">{isRtl ? 'البريد الإلكتروني (اختياري)' : 'Email Address (Optional)'}</label>
            <div style={{ position: 'relative' }}>
              <input 
                type="email"
                className="form-input"
                placeholder="student@gmail.com"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                style={{
                  paddingLeft: isRtl ? '1rem' : '2.75rem',
                  paddingRight: isRtl ? '2.75rem' : '1rem'
                }}
              />
              <Mail size={18} style={{ 
                position: 'absolute', 
                top: '50%', 
                transform: 'translateY(-50%)', 
                [isRtl ? 'right' : 'left']: '0.85rem',
                color: 'var(--ink-light)' 
              }} />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isVerifying}
            className="btn btn-gold w-full"
            style={{ padding: '0.85rem', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            {isVerifying 
              ? (isRtl ? 'جاري التحقق من الرمز...' : 'Verifying Code...') 
              : subjectLanguage === 'english'
                ? (isRtl ? `بدء اختبار مستوى ${selectedLevel}` : `Launch Level ${selectedLevel} Test`)
                : (isRtl 
                  ? `بدء اختبار ${subjectLanguage === 'french' ? 'الفرنسية' : subjectLanguage === 'german' ? 'الألمانية' : 'الإسبانية'}`
                  : `Launch ${ subjectLanguage === 'french' ? 'French' : subjectLanguage === 'german' ? 'German' : 'Spanish'} Test`)}
            <ArrowRight size={18} className={isRtl ? 'rtl-flip' : ''} />
          </button>

        </form>

        {/* Staff Switch Link */}
        <div style={{ marginTop: '2rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border)', textAlign: 'center' }}>
          <button
            onClick={onSwitchToStaff}
            style={{ background: 'none', border: 'none', color: 'var(--navy)', cursor: 'pointer', fontSize: '0.85rem', textDecoration: 'underline', fontWeight: 600 }}
          >
            {isRtl ? 'هل أنت مشرف أو موظف؟ اضغط هنا للدخول للوحة التحكّم' : 'Are you a staff member/teacher? Login to Invigilator Portal'}
          </button>
        </div>

      </div>
    </div>
  );
}
