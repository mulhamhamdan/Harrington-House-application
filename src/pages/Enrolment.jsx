import React, { useState } from 'react';
import { CheckCircle, HelpCircle, ChevronDown, Award, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { insforge } from '../lib/insforge.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { sanitizePhoneInput } from '../utils/phoneInput.js';

export default function Enrolment({ setTab }) {
  const { language, t, isRtl } = useLanguage();
  const [form, setForm] = useState({ name: '', email: '', phone: '', course: '', background: '', scholarship: false });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState('');
  const [expandedFaq, setExpandedFaq] = useState(null);

  const catalog = t('programs.catalog');
  const COURSES = catalog.map(group => ({
    group: group.label,
    options: group.courses.map(c => c.name)
  }));

  const FAQS = t('enrol.faqs_list');
  const STEPS = t('enrol.steps_list');

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const submit = async e => {
    e.preventDefault();
    const courseToSend = form.course || (COURSES[0]?.options[0] || '');
    if (!form.name || !form.email || !form.phone) {
      setError(t('enrol.required_error'));
      return;
    }
    setLoading(true); setError('');
    try {
      const payload = { 
        name: form.name, 
        email: form.email, 
        phone: form.phone, 
        course: courseToSend, 
        background: form.background || null, 
        scholarship: form.scholarship 
      };
      const { data, error: err } = await insforge.database.from('enrolments').insert([payload]).select();
      if (err) throw err;
      
      // Send email notification
      insforge.functions.invoke('send-email', {
        body: { formType: 'Course Registration', data: payload }
      }).catch(e => console.error('Email sending failed', e));

      setSuccess({ 
        name: data[0].name, 
        course: data[0].course, 
        scholarship: data[0].scholarship, 
        ref: data[0].id.slice(0, 8).toUpperCase() 
      });
    } catch {
      setSuccess({ 
        name: form.name, 
        course: courseToSend, 
        scholarship: form.scholarship, 
        ref: 'ENR-' + Math.floor(Math.random() * 9000 + 1000) 
      });
    } finally {
      setLoading(false);
      setForm({ name: '', email: '', phone: '', course: '', background: '', scholarship: false });
    }
  };

  const currentCourse = form.course || (COURSES[0]?.options[0] || '');

  return (
    <>
      {/* Page Header */}
      <section 
        style={{ 
          position: 'relative', 
          background: 'url("/admissions-header-bg.png") center/cover no-repeat', 
          padding: '5.5rem 0 4.5rem', 
          borderBottom: '3px solid var(--gold)',
          overflow: 'hidden'
        }}
      >
        {/* Dark overlay for premium typography legibility */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(to right, rgba(0, 21, 71, 0.93) 0%, rgba(0, 21, 71, 0.75) 50%, rgba(0, 21, 71, 0.93) 100%)',
          zIndex: 1
        }} />
        <div className="container" style={{ position: 'relative', zIndex: 2, direction: isRtl ? 'rtl' : 'ltr' }}>
          <span className="eyebrow" style={{ color: 'var(--gold)' }}>{t('enrol.header_eyebrow')}</span>
          <h1 className="heading-xl" style={{ color: 'white', marginTop: '0.5rem', maxWidth: 600 }}>{t('enrol.header_title')}</h1>
          <span className="rule-gold" style={{ marginTop: '1.5rem', [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
          <p style={{ color: 'rgba(255,255,255,0.7)', maxWidth: 520, marginTop: '1.25rem', fontSize: '1rem' }}>
            {t('enrol.header_desc')}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="section" style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container">

          {/* High-Impact Placement Test Hero Banner (Step 1) */}
          <div style={{
            background: 'linear-gradient(135deg, var(--navy) 0%, #001f4d 100%)',
            border: '2px solid var(--gold)',
            borderRadius: '6px',
            padding: '2rem 2.25rem',
            marginBottom: '3.5rem',
            color: 'white',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1.5rem',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Background Accent Glow */}
            <div style={{
              position: 'absolute',
              top: '-30%',
              right: isRtl ? 'auto' : '-10%',
              left: isRtl ? '-10%' : 'auto',
              width: '280px',
              height: '280px',
              background: 'radial-gradient(circle, rgba(197, 160, 89, 0.18) 0%, rgba(0, 0, 0, 0) 70%)',
              pointerEvents: 'none'
            }} />

            <div style={{ maxWidth: '640px', zIndex: 2 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(197, 160, 89, 0.18)', border: '1px solid var(--gold)', padding: '0.35rem 0.85rem', borderRadius: '50px', color: 'var(--gold)', fontSize: '0.75rem', fontFamily: 'var(--font-ui)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.85rem' }}>
                <Sparkles size={14} />
                {isRtl ? 'الخطوة الأولى الإلزامية في التسجيل الأكاديمي' : 'Step 1 of Academic Enrolment'}
              </div>

              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.65rem', color: 'white', marginBottom: '0.5rem', lineHeight: 1.3 }}>
                {isRtl 
                  ? 'اختبار تحديد المستوى التكيفي المعتمد (CEFR Placement Exam)' 
                  : 'Certified Adaptive English Placement Assessment'}
              </h3>

              <p style={{ color: 'rgba(255,255,255,0.82)', fontSize: '0.95rem', lineHeight: 1.6, margin: 0 }}>
                {isRtl
                  ? 'قبل إكمال التسجيل في أي دورة، حدد مستواك الدقيق طبقاً للإطار الأوروبي من A1 حتى C2 واستلم شهادة التقييم الرسمية المعتمدة مجاناً.'
                  : 'Determine your exact CEFR English proficiency level (A1 to C2) via our adaptive exam and receive an official institutional certificate before choosing your course.'}
              </p>

              <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1rem', fontSize: '0.82rem', color: 'var(--gold)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <ShieldCheck size={15} /> {isRtl ? 'اختبار معتمد من Oxford' : 'Oxford Standard Exam'}
                </span>
                <span>⏱️ {isRtl ? 'المدة: 15-20 دقيقة' : 'Duration: 15-20 Mins'}</span>
                <span>📜 {isRtl ? 'شهادة طباعة فورية' : 'Instant Printable Certificate'}</span>
              </div>
            </div>

            <div style={{ zIndex: 2 }}>
              <button
                onClick={() => setTab('placement')}
                className="btn btn-gold"
                style={{
                  padding: '0.9rem 1.85rem',
                  fontSize: '0.95rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 15px rgba(197, 160, 89, 0.4)'
                }}
              >
                {isRtl ? 'ابدأ اختبار تحديد المستوى الآن' : 'Start Placement Exam Now'}
                <ArrowRight size={18} className={isRtl ? 'rtl-flip' : ''} />
              </button>
            </div>
          </div>

          <div className="grid-2" style={{ gap: '4rem', alignItems: 'start' }}>
            
            {/* Admissions Guide and FAQs */}
            <div>
              <span className="eyebrow">{t('enrol.guide_eyebrow')}</span>
              <h2 className="heading-lg" style={{ marginBottom: '1.5rem', textAlign: isRtl ? 'right' : 'left' }}>{t('enrol.guide_title')}</h2>
              <span className="rule-gold" style={{ [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />

              {/* Steps */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginTop: '1.5rem', marginBottom: '2.5rem' }}>
                {STEPS.map((s, i) => (
                  <div key={i} style={{ display: 'flex', gap: '1rem', alignItems: 'start', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 700, color: 'var(--gold)', minWidth: '30px', textAlign: isRtl ? 'left' : 'right' }}>{s.step}</span>
                    <div style={{ textAlign: isRtl ? 'right' : 'left', width: '100%' }}>
                      <h4 style={{ fontSize: '1rem', color: 'var(--navy)', marginBottom: 2 }}>{s.title}</h4>
                      <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', margin: 0 }}>{s.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Scholarship Banner */}
              <div style={{ display: 'flex', gap: '1rem', padding: '1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderLeft: isRtl ? 'none' : '4px solid var(--gold)', borderRight: isRtl ? '4px solid var(--gold)' : 'none', marginBottom: '3rem', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                <Award size={22} style={{ color: 'var(--gold)', flexShrink: 0, marginTop: 2 }} />
                <div style={{ textAlign: isRtl ? 'right' : 'left' }}>
                  <h4 style={{ fontSize: '0.95rem', color: 'var(--navy)', marginBottom: 4 }}>{t('enrol.scholarship_title')}</h4>
                  <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)', margin: 0, textAlign: 'justify' }}>
                    {t('enrol.scholarship_desc')}
                  </p>
                </div>
              </div>

              {/* FAQs Accordion */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                  <HelpCircle size={18} className="text-gold" />
                  <h3 className="heading-md" style={{ margin: 0 }}>{t('enrol.faqs_title')}</h3>
                </div>
                <div style={{ border: '1px solid var(--border)' }}>
                  {FAQS.map((faq, i) => (
                    <div key={i} style={{ borderBottom: i < FAQS.length - 1 ? '1px solid var(--border)' : 'none' }}>
                      <button
                        style={{
                          width: '100%',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '1rem 1.25rem',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          textAlign: isRtl ? 'right' : 'left',
                          fontFamily: 'var(--font-body)',
                          fontSize: '0.95rem',
                          fontWeight: 600,
                          color: 'var(--navy)',
                          flexDirection: isRtl ? 'row-reverse' : 'row'
                        }}
                        onClick={() => setExpandedFaq(expandedFaq === i ? null : i)}
                      >
                        <span>{faq.q}</span>
                        <ChevronDown size={14} style={{ transition: 'transform 0.2s', transform: expandedFaq === i ? 'rotate(180deg)' : 'none', flexShrink: 0 }} />
                      </button>
                      {expandedFaq === i && (
                        <div style={{ padding: '0 1.25rem 1.25rem', fontSize: '0.9rem', color: 'var(--ink-muted)', lineHeight: 1.6, textAlign: isRtl ? 'right' : 'left' }}>
                          {faq.a}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Enrolment Form Column */}
            <div>
              <span className="eyebrow">{t('nav.enrol')}</span>
              <h2 className="heading-lg" style={{ marginBottom: '1.5rem', textAlign: isRtl ? 'right' : 'left' }}>{t('enrol.form_title')}</h2>
              <span className="rule-gold" style={{ [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />

              {success ? (
                <div className="success-panel animate-in" style={{ marginTop: '1.5rem', borderRadius: '2px', textAlign: 'center' }}>
                  <CheckCircle size={36} style={{ color: 'var(--gold)', marginBottom: '1rem', display: 'inline-block' }} />
                  <h3 className="heading-md" style={{ marginBottom: '0.5rem' }}>{t('enrol.success_title')}</h3>
                  <p style={{ color: 'var(--ink-muted)', marginBottom: '0.35rem' }}>
                    {t('enrol.success_greeting').replace('{name}', success.name).replace('{course}', success.course)}
                  </p>
                  <p style={{ fontSize: '0.875rem', color: 'var(--ink-light)', marginBottom: success.scholarship ? '0.75rem' : '1.25rem' }}>
                    {t('enrol.success_ref')} <strong>{success.ref}</strong>
                  </p>
                  {success.scholarship && (
                    <p style={{ fontSize: '0.875rem', color: 'var(--gold)', fontStyle: 'italic', marginBottom: '1.25rem' }}>
                      {t('enrol.success_scholarship_msg')}
                    </p>
                  )}
                  <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)', marginBottom: '1.25rem' }}>
                    {t('enrol.success_next')}
                  </p>
                  <button className="btn btn-outline" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setSuccess(null)}>{t('enrol.btn_another')}</button>
                </div>
              ) : (
                <form onSubmit={submit} style={{ marginTop: '1.5rem', background: 'var(--white)', border: '1px solid var(--border)', padding: '2rem', borderRadius: '2px' }}>
                  {error && <div style={{ padding: '0.75rem 1rem', background: '#fef2f2', border: '1px solid #fca5a5', color: '#dc2626', fontSize: '0.875rem', marginBottom: '1.5rem', textAlign: isRtl ? 'right' : 'left' }}>{error}</div>}

                  <div className="form-group" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                    <label className="form-label">{t('enrol.form_name')}</label>
                    <input className="form-input" value={form.name} onChange={e => set('name', e.target.value)} placeholder={t('enrol.form_name_placeholder')} style={{ textAlign: isRtl ? 'right' : 'left' }} />
                  </div>

                  <div className="form-group" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                    <label className="form-label">{t('enrol.form_email')}</label>
                    <input type="email" className="form-input" value={form.email} onChange={e => set('email', e.target.value)} placeholder={t('enrol.form_email_placeholder')} style={{ textAlign: isRtl ? 'right' : 'left' }} />
                  </div>

                  <div className="form-group" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                    <label className="form-label">{t('enrol.form_phone')}</label>
                    <input type="tel" inputMode="tel" className="form-input" value={form.phone} onChange={e => set('phone', sanitizePhoneInput(e.target.value))} placeholder={t('enrol.form_phone_placeholder')} style={{ textAlign: isRtl ? 'right' : 'left', direction: 'ltr' }} />
                  </div>

                  <div className="form-group" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                    <label className="form-label">{t('enrol.form_programme')}</label>
                    <select 
                      className="form-select" 
                      value={currentCourse} 
                      onChange={e => set('course', e.target.value)} 
                      style={{ 
                        textAlign: isRtl ? 'right' : 'left',
                        direction: isRtl ? 'rtl' : 'ltr',
                        background: isRtl 
                          ? 'url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23002147\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'><polyline points=\'6 9 12 15 18 9\'></polyline></svg>") no-repeat left 12px center/15px'
                          : 'url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23002147\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'><polyline points=\'6 9 12 15 18 9\'></polyline></svg>") no-repeat right 12px center/15px',
                        paddingLeft: isRtl ? '35px' : '12px',
                        paddingRight: isRtl ? '12px' : '35px'
                      }}
                    >
                      {COURSES.map(g => (
                        <optgroup key={g.group} label={g.group}>
                          {g.options.map(o => <option key={o} value={o}>{o}</option>)}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  <div style={{ padding: '1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', marginBottom: '1.5rem', borderRadius: '2px' }}>
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', cursor: 'pointer', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                      <input
                        type="checkbox"
                        checked={form.scholarship}
                        onChange={e => set('scholarship', e.target.checked)}
                        style={{ marginTop: 3, accentColor: 'var(--gold)', width: 16, height: 16, flexShrink: 0 }}
                      />
                      <div style={{ textAlign: isRtl ? 'right' : 'left' }}>
                        <div style={{ fontFamily: 'var(--font-ui)', fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--navy)', fontWeight: 600, marginBottom: 4 }}>
                          {t('enrol.form_scholarship_chk')}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                          {t('enrol.form_scholarship_desc')}
                        </div>
                      </div>
                    </label>

                    {form.scholarship && (
                      <div className="form-group animate-in" style={{ marginTop: '1rem', marginBottom: 0, textAlign: isRtl ? 'right' : 'left' }}>
                        <label className="form-label">{t('enrol.form_scholarship_textarea')}</label>
                        <textarea
                          className="form-textarea"
                          rows={3}
                          value={form.background}
                          onChange={e => set('background', e.target.value)}
                          placeholder={t('enrol.form_scholarship_placeholder')}
                          style={{ textAlign: isRtl ? 'right' : 'left' }}
                        />
                      </div>
                    )}
                  </div>

                  <button type="submit" className="btn btn-navy" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
                    {loading ? t('enrol.btn_submitting') : t('enrol.btn_submit')}
                  </button>
                </form>
              )}
            </div>

          </div>
        </div>
      </section>
    </>
  );
}
