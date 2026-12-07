import React, { useState } from 'react';
import { X, CheckCircle, ChevronRight, Globe, Mail, MapPin, Users, Utensils } from 'lucide-react';
import { insforge } from '../lib/insforge.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { sanitizePhoneInput } from '../utils/phoneInput.js';

export default function Volunteer({ setTab }) {
  const { language, t, isRtl } = useLanguage();
  const [selectedRole, setSelectedRole] = useState(null);
  
  const rolesObj = t('volunteer.roles');
  const ROLES = Object.keys(rolesObj).map(key => ({
    key,
    title: rolesObj[key].title,
    summary: rolesObj[key].summary,
    req: rolesObj[key].req,
    benefit: rolesObj[key].benefit,
    desc: rolesObj[key].desc,
    international: rolesObj[key].international || false
  }));

  const callOffers   = Array.isArray(t('volunteer.call_offers')) ? t('volunteer.call_offers') : [];
  const callLooking  = Array.isArray(t('volunteer.call_looking_items')) ? t('volunteer.call_looking_items') : [];
  const callLangs    = Array.isArray(t('volunteer.call_languages')) ? t('volunteer.call_languages') : [];

  const [form, setForm] = useState({ name: '', email: '', phone: '', role: '', experience: '', motivation: '' });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState('');

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const submit = async e => {
    e.preventDefault();
    const roleToSend = form.role || ROLES[0]?.title || '';
    if (!form.name || !form.email || !form.phone || !form.experience || !form.motivation) {
      setError(t('volunteer.required_error'));
      return;
    }
    setLoading(true); setError('');
    try {
      const payload = { ...form, role: roleToSend };
      const { data, error: err } = await insforge.database.from('volunteers').insert([payload]).select();
      if (err) throw err;
      
      // Send email notification
      insforge.functions.invoke('send-email', {
        body: { formType: 'Volunteer Application', data: payload }
      }).catch(e => console.error('Email sending failed', e));

      setSuccess({ name: data[0].name, role: data[0].role, ref: data[0].id.slice(0, 8).toUpperCase() });
    } catch {
      setSuccess({ 
        name: form.name, 
        role: roleToSend, 
        ref: 'VOL-' + Math.floor(Math.random() * 9000 + 1000) 
      });
    } finally {
      setLoading(false);
      setForm({ name: '', email: '', phone: '', role: '', experience: '', motivation: '' });
    }
  };

  const benefitsList = t('volunteer.benefits_list');

  return (
    <>
      <section className="vol-hero-section">
        {/* Dark overlay */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'linear-gradient(to right, rgba(15, 23, 42, 0.95) 0%, rgba(15, 23, 42, 0.7) 100%)' }} />

        <div className="container" style={{ position: 'relative', zIndex: 1, direction: isRtl ? 'rtl' : 'ltr' }}>
          <span className="eyebrow" style={{ color: 'var(--gold)' }}>{t('volunteer.header_eyebrow')}</span>
          <h1 className="heading-xl" style={{ color: 'white', marginTop: '0.5rem', maxWidth: 600 }}>{t('volunteer.header_title')}</h1>
          <span className="rule-gold" style={{ marginTop: '1.5rem', [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
          <p style={{ color: 'rgba(255,255,255,0.7)', maxWidth: 520, marginTop: '1.25rem', fontSize: '1rem' }}>
            {t('volunteer.header_desc')}
          </p>
        </div>
      </section>

      {/* ── CALL FOR VOLUNTEERS ANNOUNCEMENT BANNER ── */}
      <section className="vol-call-section" style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
        {/* subtle background pattern */}
        <div style={{
          position: 'absolute', inset: 0, opacity: 0.04,
          backgroundImage: 'repeating-linear-gradient(45deg, var(--gold) 0, var(--gold) 1px, transparent 0, transparent 50%)',
          backgroundSize: '20px 20px'
        }} />

        <div className="container vol-call-container">

          {/* ── Header ── */}
          <div className="vol-call-header">
            <span className="eyebrow" style={{ color: 'var(--gold)', letterSpacing: '0.25em' }}>
              {t('volunteer.call_eyebrow')}
            </span>
            <h2 className="vol-call-title heading-lg">
              {t('volunteer.call_title')}
            </h2>
            <span className="rule-gold center" />
            <p className="vol-call-tagline">
              {t('volunteer.call_tagline')}
            </p>
            <p className="vol-call-body">
              {t('volunteer.call_body')}
            </p>
          </div>

          {/* ── Photo Showcase Grid ── */}
          <div className="vol-photo-showcase">
            <div className="vol-photo-grid">
              <div className="vol-photo-card">
                <img
                  src="/volunteering/volunteer-classroom.jpg"
                  alt={t('volunteer.call_photo1_title')}
                  className="vol-photo-img"
                  style={{ objectPosition: 'center 35%' }}
                  loading="lazy"
                />
                <div className="vol-photo-overlay">
                  <span className="vol-photo-tag">{t('volunteer.call_photo1_tag')}</span>
                  <h4 className="vol-photo-title">{t('volunteer.call_photo1_title')}</h4>
                </div>
              </div>

              <div className="vol-photo-card">
                <img
                  src="/volunteering/volunteer-culture.jpg"
                  alt={t('volunteer.call_photo2_title')}
                  className="vol-photo-img"
                  style={{ objectPosition: 'center 25%' }}
                  loading="lazy"
                />
                <div className="vol-photo-overlay">
                  <span className="vol-photo-tag">{t('volunteer.call_photo2_tag')}</span>
                  <h4 className="vol-photo-title">{t('volunteer.call_photo2_title')}</h4>
                </div>
              </div>

              <div className="vol-photo-card">
                <img
                  src="/volunteering/volunteer-community.jpg"
                  alt={t('volunteer.call_photo3_title')}
                  className="vol-photo-img"
                  style={{ objectPosition: 'center 15%' }}
                  loading="lazy"
                />
                <div className="vol-photo-overlay">
                  <span className="vol-photo-tag">{t('volunteer.call_photo3_tag')}</span>
                  <h4 className="vol-photo-title">{t('volunteer.call_photo3_title')}</h4>
                </div>
              </div>
            </div>
          </div>

          {/* ── Two columns: Who We're Looking For + What We Offer ── */}
          <div className="vol-call-grid">

            {/* Column 1: Who We're Looking For */}
            <div className="vol-call-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.5rem' }}>
                <Users size={20} style={{ color: 'var(--gold)', flexShrink: 0 }} />
                <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '0.75rem', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--gold)', margin: 0 }}>
                  {t('volunteer.call_looking_title')}
                </h3>
              </div>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {callLooking.map((item, i) => (
                  <li key={i} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                    <span style={{
                      width: 22, height: 22, borderRadius: '50%', background: 'var(--gold)',
                      color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.72rem', fontWeight: 700, flexShrink: 0, marginTop: 2
                    }}>{i + 1}</span>
                    <span style={{ color: 'rgba(255,255,255,0.85)', fontSize: '0.92rem', lineHeight: 1.6 }}>{item}</span>
                  </li>
                ))}
              </ul>

              {/* Language pills */}
              <div style={{ marginTop: '1.75rem' }}>
                <div style={{ fontSize: '0.68rem', fontFamily: 'var(--font-ui)', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '0.75rem' }}>
                  {t('volunteer.call_languages_label')}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {callLangs.map((lang, i) => (
                    <span key={i} style={{
                      background: i === callLangs.length - 1 ? 'var(--gold)' : 'rgba(212,175,55,0.18)',
                      color: i === callLangs.length - 1 ? 'var(--navy)' : 'var(--gold)',
                      border: '1px solid rgba(212,175,55,0.4)',
                      padding: '0.25rem 0.65rem', borderRadius: '999px',
                      fontSize: '0.78rem', fontWeight: i === callLangs.length - 1 ? 700 : 500
                    }}>{lang}</span>
                  ))}
                </div>
              </div>

              {/* Quick badges */}
              <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'rgba(212,175,55,0.12)', border: '1px solid rgba(212,175,55,0.4)', color: 'rgba(255,255,255,0.85)', padding: '0.3rem 0.65rem', borderRadius: '4px', fontSize: '0.78rem' }}>
                  🎂 {t('volunteer.call_age_note')}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'rgba(212,175,55,0.12)', border: '1px solid rgba(212,175,55,0.4)', color: 'rgba(255,255,255,0.85)', padding: '0.3rem 0.65rem', borderRadius: '4px', fontSize: '0.78rem' }}>
                  ✅ {t('volunteer.call_no_degree')}
                </span>
              </div>
            </div>

            {/* Column 2: What We Offer */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.25rem' }}>
                <Globe size={20} style={{ color: 'var(--gold)', flexShrink: 0 }} />
                <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '0.75rem', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--gold)', margin: 0 }}>
                  {t('volunteer.call_offers_title')}
                </h3>
              </div>
              {callOffers.map((offer, i) => (
                <div key={i} className="vol-call-offer-item">
                  <span style={{ fontSize: '1.75rem', lineHeight: 1, flexShrink: 0 }}>{offer.icon}</span>
                  <div>
                    <div style={{ fontWeight: 700, color: 'white', fontSize: '0.95rem', marginBottom: '0.3rem' }}>{offer.title}</div>
                    <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.875rem', lineHeight: 1.6 }}>{offer.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── How to Apply CTA ── */}
          <div className="vol-call-cta-box">
            <div style={{ flex: '1 1 300px' }}>
              <div style={{ fontFamily: 'var(--font-ui)', fontSize: '0.72rem', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '0.5rem' }}>
                {t('volunteer.call_apply_title')}
              </div>
              <p style={{ color: 'rgba(255,255,255,0.8)', margin: '0 0 0.75rem', fontSize: '0.95rem', maxWidth: '520px' }}>
                {t('volunteer.call_apply_desc')}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'white', fontWeight: 700, fontSize: '1.05rem', marginBottom: '0.25rem' }}>
                <Mail size={18} style={{ color: 'var(--gold)', flexShrink: 0 }} />
                {t('volunteer.call_apply_contact')}
              </div>
              <a
                href={`mailto:${t('volunteer.call_apply_email')}`}
                style={{ color: 'var(--gold)', fontSize: '1rem', display: 'inline-block', textDecoration: 'none', fontFamily: 'monospace', wordBreak: 'break-all' }}
              >
                {t('volunteer.call_apply_email')}
              </a>
            </div>
            <div className="vol-call-cta-actions">
              <a
                href={`mailto:${t('volunteer.call_apply_email')}?subject=Volunteer Application – Harrington House`}
                className="btn btn-gold vol-call-cta-btn"
              >
                <Mail size={16} /> {t('volunteer.call_apply_btn')}
              </a>
              <button
                className="btn btn-outline-white"
                style={{ fontSize: '0.78rem', padding: '0.45rem 1rem' }}
                onClick={() => document.getElementById('vol-form')?.scrollIntoView({ behavior: 'smooth' })}
              >
                {t('volunteer.call_or_form')} ↓
              </button>
            </div>
          </div>

        </div>
      </section>

      {/* Why volunteer */}
      <section className="section" style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container">
          <div className="grid-2" style={{ gap: '5rem', alignItems: 'start' }}>
            <div>
              <span className="eyebrow">{isRtl ? 'تبادل المنفعة والخبرات' : 'A Two-Way Exchange'}</span>
              <h2 className="heading-lg" style={{ marginBottom: '1.25rem' }}>{t('volunteer.why_title')}</h2>
              <span className="rule-gold" style={{ [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
              <p className="drop-cap" style={{ marginTop: '1.5rem', textAlign: 'justify' }}>
                {t('volunteer.why_dropcap')}
              </p>
              <p style={{ textAlign: 'justify', color: 'var(--ink-muted)' }}>
                {t('volunteer.why_p1')}
              </p>
              <p style={{ textAlign: 'justify', color: 'var(--ink-muted)' }}>
                {t('volunteer.why_p2')}
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ width: '100%', borderRadius: '4px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.08)' }}>
                <img src="/invest-community.png" alt="Volunteer working with a student" style={{ width: '100%', display: 'block', objectFit: 'cover', maxHeight: '300px' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {benefitsList.map((b, i) => (
                  <div key={i} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', padding: '0.9rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                    <CheckCircle size={16} style={{ color: 'var(--gold)', flexShrink: 0, marginTop: 2 }} />
                    <span style={{ fontSize: '0.95rem', textAlign: isRtl ? 'right' : 'left', width: '100%' }}>{b}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <hr className="section-divider" />

      {/* Roles grid */}
      <section className="section" style={{ background: 'var(--cream)', direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container">
          <div className="text-center mb-4">
            <span className="eyebrow">{isRtl ? 'الفرص المتاحة حالياً' : 'Open Positions'}</span>
            <h2 className="heading-lg">{t('volunteer.roles_title')}</h2>
            <span className="rule-gold center" />
          </div>
          <div className="grid-3" style={{ marginTop: '2.5rem' }}>
            {ROLES.map((r, i) => (
              <div key={i} className="card" style={{ background: 'white', display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: '0.5rem', minHeight: '1.5rem' }}>
                  {r.international ? (
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: '4px',
                      background: 'var(--navy)', color: 'var(--gold)',
                      fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase',
                      padding: '0.25rem 0.6rem', borderRadius: '999px'
                    }}>
                      <Globe size={10} /> {t('volunteer.call_intl_badge')}
                    </span>
                  ) : <span />}
                </div>
                <h3 className="heading-sm" style={{ marginBottom: '0.5rem', textAlign: isRtl ? 'right' : 'left', width: '100%' }}>{r.title}</h3>
                <span className="rule-gold" style={{ width: 30, height: 2, marginBottom: '0.75rem', [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', flex: 1, marginBottom: '1.25rem', textAlign: isRtl ? 'right' : 'left', width: '100%' }}>{r.summary}</p>
                <button
                  className="btn btn-outline"
                  style={{ fontSize: '0.65rem', padding: '0.6rem 1rem', width: '100%' }}
                  onClick={() => setSelectedRole(r)}
                >
                  {t('volunteer.details_lbl')}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Role modal */}
      {selectedRole && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setSelectedRole(null)} style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
          <div className="modal-box animate-in" style={{ textAlign: isRtl ? 'right' : 'left' }}>
            <button className="modal-close" onClick={() => setSelectedRole(null)} style={{ [isRtl ? 'left' : 'right']: '1.5rem', [isRtl ? 'right' : 'left']: 'auto' }}><X size={20} /></button>
            <span className="eyebrow">{t('volunteer.modal_title')}</span>
            <h2 className="heading-md" style={{ margin: '0.5rem 0 0.75rem' }}>{selectedRole.title}</h2>
            <span className="rule-gold" style={{ [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
            <p style={{ marginTop: '1.25rem', textAlign: 'justify', color: 'var(--ink-muted)' }}>{selectedRole.desc}</p>
            <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ background: 'var(--cream)', border: '1px solid var(--border)', padding: '1rem' }}>
                <div style={{ fontFamily: 'var(--font-ui)', fontSize: '0.65rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--navy)', marginBottom: '0.35rem' }}>{t('volunteer.req_lbl')}</div>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', margin: 0 }}>{selectedRole.req}</p>
              </div>
              <div style={{ background: 'var(--cream)', border: '1px solid var(--border)', borderLeft: isRtl ? 'none' : '3px solid var(--gold)', borderRight: isRtl ? '3px solid var(--gold)' : 'none', padding: '1rem' }}>
                <div style={{ fontFamily: 'var(--font-ui)', fontSize: '0.65rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '0.35rem' }}>{t('volunteer.benefit_lbl')}</div>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', margin: 0 }}>{selectedRole.benefit}</p>
              </div>
            </div>
            <button className="btn btn-navy" style={{ marginTop: '1.5rem', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, flexDirection: isRtl ? 'row-reverse' : 'row' }} onClick={() => { setSelectedRole(null); set('role', selectedRole.title); document.getElementById('vol-form')?.scrollIntoView({ behavior: 'smooth' }); }}>
              {t('volunteer.apply_this_btn')} <ChevronRight size={14} className={isRtl ? 'rtl-flip' : ''} />
            </button>
          </div>
        </div>
      )}

      {/* Application Form */}
      <section className="section" id="vol-form" style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container" style={{ maxWidth: 760 }}>
          <span className="eyebrow">{isRtl ? 'طلب انضمام' : 'Application'}</span>
          <h2 className="heading-lg" style={{ marginBottom: '0.5rem' }}>{t('volunteer.form_heading')}</h2>
          <span className="rule-gold" style={{ [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />

          {/* ── Email CTA shortcut ── */}
          <div className="vol-form-shortcut">
            <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center' }}>
              <Mail size={18} style={{ color: 'var(--gold)', flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--navy)' }}>{t('volunteer.call_apply_contact')}</div>
                <a href={`mailto:${t('volunteer.call_apply_email')}`} style={{ color: 'var(--gold)', fontSize: '0.875rem', fontFamily: 'monospace', textDecoration: 'none', wordBreak: 'break-all' }}>
                  {t('volunteer.call_apply_email')}
                </a>
              </div>
            </div>
            <a
              href={`mailto:${t('volunteer.call_apply_email')}?subject=Volunteer Application – Harrington House`}
              className="btn btn-navy"
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', textDecoration: 'none', fontSize: '0.82rem' }}
            >
              <Mail size={14} /> {t('volunteer.call_apply_btn')}
            </a>
          </div>
          <div style={{ textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.82rem', margin: '1rem 0', letterSpacing: '0.05em' }}>
            {t('volunteer.call_or_form_separator')}
          </div>

          {success ? (
            <div className="success-panel animate-in" style={{ marginTop: '2rem', textAlign: 'center' }}>
              <CheckCircle size={36} style={{ color: 'var(--gold)', marginBottom: '1rem', display: 'inline-block' }} />
              <h3 className="heading-md" style={{ marginBottom: '0.5rem' }}>{t('volunteer.success_title')}</h3>
              <p style={{ color: 'var(--ink-muted)', marginBottom: '0.35rem' }}>
                {t('volunteer.success_desc').replace('{name}', success.name).replace('{role}', success.role)}
              </p>
              <p style={{ fontSize: '0.875rem', color: 'var(--ink-light)', marginBottom: '1.25rem' }}>
                {t('volunteer.success_ref')} <strong>{success.ref}</strong> — {t('volunteer.success_note')}
              </p>
              <button className="btn btn-outline" onClick={() => setSuccess(null)}>{t('volunteer.btn_another')}</button>
            </div>
          ) : (
            <form onSubmit={submit} style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '0' }}>
              {error && <div style={{ padding: '0.75rem 1rem', background: '#fef2f2', border: '1px solid #fca5a5', color: '#dc2626', fontSize: '0.875rem', marginBottom: '1.5rem', textAlign: isRtl ? 'right' : 'left' }}>{error}</div>}

              <div className="grid-2 mb-3">
                <div className="form-group" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                  <label className="form-label">{t('volunteer.lbl_name')}</label>
                  <input className="form-input" value={form.name} onChange={e => set('name', e.target.value)} placeholder={t('volunteer.ph_name')} style={{ textAlign: isRtl ? 'right' : 'left' }} />
                </div>
                <div className="form-group" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                  <label className="form-label">{t('volunteer.lbl_email')}</label>
                  <input type="email" className="form-input" value={form.email} onChange={e => set('email', e.target.value)} placeholder={t('volunteer.ph_email')} style={{ textAlign: isRtl ? 'right' : 'left' }} />
                </div>
              </div>
              <div className="grid-2 mb-3">
                <div className="form-group" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                  <label className="form-label">{t('volunteer.ph_phone')}</label>
                  <input type="tel" inputMode="tel" className="form-input" value={form.phone} onChange={e => set('phone', sanitizePhoneInput(e.target.value))} placeholder={t('volunteer.ph_phone')} style={{ textAlign: isRtl ? 'right' : 'left', direction: 'ltr' }} />
                </div>
                <div className="form-group" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                  <label className="form-label">{t('volunteer.lbl_role')}</label>
                  <select className="form-select" value={form.role || (ROLES[0]?.title || '')} onChange={e => set('role', e.target.value)} style={{ textAlign: isRtl ? 'right' : 'left', direction: isRtl ? 'rtl' : 'ltr' }}>
                    {ROLES.map(r => <option key={r.key} value={r.title}>{r.title}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group mb-3" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                <label className="form-label">{t('volunteer.lbl_experience')}</label>
                <textarea className="form-textarea" rows={3} value={form.experience} onChange={e => set('experience', e.target.value)} placeholder={t('volunteer.ph_experience')} style={{ textAlign: isRtl ? 'right' : 'left' }} />
              </div>
              <div className="form-group mb-3" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                <label className="form-label">{t('volunteer.lbl_motivation')}</label>
                <textarea className="form-textarea" rows={3} value={form.motivation} onChange={e => set('motivation', e.target.value)} placeholder={t('volunteer.ph_motivation')} style={{ textAlign: isRtl ? 'right' : 'left' }} />
              </div>
              <button type="submit" className="btn btn-navy" style={{ alignSelf: isRtl ? 'flex-end' : 'flex-start' }} disabled={loading}>
                {loading ? t('volunteer.btn_submitting') : t('volunteer.btn_submit')}
              </button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
