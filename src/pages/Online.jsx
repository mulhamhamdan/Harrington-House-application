import React from 'react';
import { ChevronRight, Globe, Award, BookOpen, Code, MessageSquare } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Online({ setTab }) {
  const { language, t, isRtl } = useLanguage();

  const onlineCourses = [
    {
      icon: <BookOpen size={22} />,
      title: t('online.courses_list.english.title'),
      desc: t('online.courses_list.english.desc'),
      badges: language === 'ar' ? ['كل المستويات', 'جلسات مباشرة', 'معتمد'] : ['All Levels', 'Live Sessions', 'Certified'],
    },
    {
      icon: <Code size={22} />,
      title: t('online.courses_list.it.title'),
      desc: t('online.courses_list.it.desc'),
      badges: language === 'ar' ? ['مبني على المشاريع', 'تقييم من المدرب', 'ملف مشاريع'] : ['Project-Based', 'Tutor Feedback', 'Portfolio'],
    },
    {
      icon: <MessageSquare size={22} />,
      title: t('online.courses_list.speaking.title'),
      desc: t('online.courses_list.speaking.desc'),
      badges: language === 'ar' ? ['شهادة دولية', 'تدريس مصغر', 'معتمد'] : ['International Certificate', 'Micro-Teaching', 'Certified'],
    },
  ];

  const steps = [
    { step: isRtl ? '٠١' : '01', title: language === 'ar' ? 'التسجيل الرقمي' : 'Apply Online', desc: language === 'ar' ? 'املأ استمارة التسجيل وحدد المسار الدراسي الرقمي المفضل لديك.' : 'Complete the registration form and select your preferred online programme.' },
    { step: isRtl ? '٠٢' : '02', title: language === 'ar' ? 'التقييم والمستوى' : 'Assessment', desc: language === 'ar' ? 'خض تقييماً سريعاً لتحديد المستوى المناسب لانطلاق دراستك.' : 'Take a short placement assessment to determine the ideal starting level.' },
    { step: isRtl ? '٠٣' : '03', title: language === 'ar' ? 'التسجيل والدراسة' : 'Enrol & Study', desc: language === 'ar' ? 'ادخل لحسابك الدراسي والتحق بالمحاضرات المباشرة والمواد المنهجية.' : 'Access your course dashboard, live sessions, and learning materials.' },
    { step: isRtl ? '٠٤' : '04', title: language === 'ar' ? 'التخرج والشهادة' : 'Graduate', desc: language === 'ar' ? 'احصل على شهادتك المعتمدة المشتركة من هارينغتون هاوس ومايندتس دبي.' : 'Earn your joint Harrington House & Mindots Dubai certification.' },
  ];

  return (
    <>
      {/* Page header */}
      <section 
        style={{ 
          position: 'relative', 
          background: 'url("/online-header-bg.png") center/cover no-repeat', 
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
          <span className="eyebrow" style={{ color: 'var(--gold)' }}>{t('online.header_eyebrow')}</span>
          <h1 className="heading-xl" style={{ color: 'white', marginTop: '0.5rem', maxWidth: 600 }}>
            {t('online.header_title')}
          </h1>
          <span className="rule-gold" style={{ marginTop: '1.5rem', [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
          <p style={{ color: 'rgba(255,255,255,0.7)', maxWidth: 540, marginTop: '1.25rem', fontSize: '1rem' }}>
            {t('online.header_desc')}
          </p>
        </div>
      </section>

      {/* Partnership section */}
      <section className="section" style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container">
          <div className="grid-2" style={{ gap: '5rem', alignItems: 'start' }}>
            <div>
              <span className="eyebrow">{isRtl ? 'شراكة استراتيجية' : 'Strategic Partnership'}</span>
              <h2 className="heading-lg" style={{ marginBottom: '1.25rem' }}>
                {t('online.mindots_title')}
              </h2>
              <span className="rule-gold" style={{ [isRtl ? 'marginRight' : 'marginLeft']: '0' }} />
              <p className="drop-cap" style={{ marginTop: '1.5rem', textAlign: 'justify' }}>
                {t('online.intro_dropcap')}
              </p>
              <p style={{ textAlign: 'justify', color: 'var(--ink-muted)' }}>
                {t('online.intro_p1')}
              </p>
              <p style={{ textAlign: 'justify', color: 'var(--ink-muted)' }}>
                {t('online.intro_p2')}
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className="card-navy" style={{ padding: '2.5rem', textAlign: isRtl ? 'right' : 'left' }}>
                <Globe size={28} style={{ color: 'var(--gold)', marginBottom: '1rem', float: isRtl ? 'right' : 'none' }} />
                <div style={{ clear: 'both' }} />
                <h3 className="heading-sm" style={{ color: 'white', marginBottom: '0.75rem' }}>{language === 'ar' ? '٦,٠٠٠+ طالب حول العالم' : '6,000+ Global Learners'}</h3>
                <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.925rem', margin: 0, textAlign: 'justify' }}>
                  {t('online.mindots_desc')}
                </p>
              </div>
              <div className="card-cream" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                <Award size={24} style={{ color: 'var(--gold)', marginBottom: '0.75rem', float: isRtl ? 'right' : 'none' }} />
                <div style={{ clear: 'both' }} />
                <h4 className="heading-sm" style={{ marginBottom: '0.5rem' }}>{t('online.feature_1.title')}</h4>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', margin: 0, textAlign: 'justify' }}>
                  {t('online.feature_1.desc')}
                </p>
              </div>
              <div className="card-cream" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                <h4 className="heading-sm" style={{ marginBottom: '0.5rem', color: 'var(--gold)' }}>{language === 'ar' ? 'تتوفر منح دراسية' : 'Scholarship Available'}</h4>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', marginBottom: '1rem', textAlign: 'justify' }}>
                  {t('online.feature_3.desc')}
                </p>
                <a href="/enrol" className="btn btn-navy" onClick={(e) => { e.preventDefault(); setTab('enrol'); }} style={{ textDecoration: 'none', fontSize: '0.65rem', padding: '0.6rem 1.25rem', display: 'inline-flex', alignItems: 'center', gap: 4, flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                  {language === 'ar' ? 'قدّم على منحة رقمية' : 'Apply for Online Scholarship'} <ChevronRight size={13} className={isRtl ? 'rtl-flip' : ''} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <hr className="section-divider" />

      {/* Online disciplines */}
      <section className="section" style={{ background: 'var(--cream)', direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container">
          <div className="text-center mb-4">
            <span className="eyebrow">{t('online.courses_title')}</span>
            <h2 className="heading-lg">{language === 'ar' ? 'المسارات التعليمية الرقمية' : 'Online Disciplines'}</h2>
            <span className="rule-gold center" />
          </div>
          <div className="grid-3" style={{ marginTop: '2.5rem' }}>
            {onlineCourses.map((c, i) => (
              <div key={i} className="card" style={{ background: 'white', display: 'flex', flexDirection: 'column', alignItems: isRtl ? 'flex-start' : 'flex-start' }}>
                <div style={{ color: 'var(--gold)', marginBottom: '1rem' }}>{c.icon}</div>
                <h3 className="heading-sm" style={{ marginBottom: '0.75rem', textAlign: isRtl ? 'right' : 'left' }}>{c.title}</h3>
                <p style={{ fontSize: '0.925rem', color: 'var(--ink-muted)', marginBottom: '1.25rem', textAlign: 'justify', flexGrow: 1 }}>{c.desc}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
                  {c.badges.map(b => <span key={b} className="badge">{b}</span>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section" style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
        <div className="container">
          <div className="text-center mb-4">
            <span className="eyebrow">{t('enrol.guide_title')}</span>
            <h2 className="heading-lg">{t('online.enrol_title')}</h2>
            <span className="rule-gold center" />
          </div>
          <div style={{ display: 'flex', gap: '2rem', marginTop: '2.5rem', flexWrap: 'wrap', justifyContent: 'center', flexDirection: isRtl ? 'row-reverse' : 'row' }}>
            {steps.map((s, i) => (
              <div key={i} style={{ flex: '1 1 200px', maxWidth: 250, textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 700, color: 'var(--gold)', lineHeight: 1, marginBottom: '0.75rem' }}>{s.step}</div>
                <h4 className="heading-sm" style={{ marginBottom: '0.5rem' }}>{s.title}</h4>
                <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)', margin: 0 }}>{s.desc}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-4">
            <a href="/enrol" className="btn btn-navy" onClick={(e) => { e.preventDefault(); setTab('enrol'); }} style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4, flexDirection: isRtl ? 'row-reverse' : 'row' }}>
              {language === 'ar' ? 'سجل للدراسة عن بعد' : 'Register for Online Study'} <ChevronRight size={14} className={isRtl ? 'rtl-flip' : ''} />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
