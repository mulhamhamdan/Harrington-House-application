import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Bell, Search, Globe, ChevronDown, Check, AlertTriangle, Clock, Calendar, ArrowLeft, ArrowRight, LogOut, Settings } from 'lucide-react';
import { portalClient } from '../../lib/portalClient';

const PAGE_TITLES = {
  '/portal/dashboard': { ar: 'لوحة التحكم الرئيسية', en: 'Dashboard Overview', fr: 'Vue d\'ensemble' },
  '/portal/students/add': { ar: 'إضافة طالب جديد', en: 'Add New Student', fr: 'Ajouter un étudiant' },
  '/portal/students': { ar: 'إدارة الطلاب', en: 'Student Management', fr: 'Gestion des étudiants' },
  '/portal/placement': { ar: 'اختبارات القبول', en: 'Placement Exams', fr: 'Tests de niveau' },
  '/portal/courses/create': { ar: 'إنشاء كورس جديد', en: 'Create New Course', fr: 'Créer un cours' },
  '/portal/courses': { ar: 'إدارة الكورسات والمجموعات', en: 'Course & Group Management', fr: 'Gestion des cours et groupes' },
  '/portal/teachers/add': { ar: 'إضافة أستاذ جديد', en: 'Add Teacher', fr: 'Ajouter un enseignant' },
  '/portal/teachers': { ar: 'إدارة المعلمين', en: 'Teacher Management', fr: 'Gestion des enseignants' },
  '/portal/finance': { ar: 'إدارة الماليات', en: 'Finance & Accounts', fr: 'Finances & Comptabilité' },
  '/portal/scheduling': { ar: 'الجدول والحصص', en: 'Schedule & Timetable', fr: 'Planning & Séances' },
  '/portal/virtual-rooms': { ar: 'الغرف الافتراضية', en: 'Virtual Rooms', fr: 'Salles virtuelles' },
  '/portal/attendance': { ar: 'تحضير الحضور والغياب', en: 'Daily Attendance Sheet', fr: 'Feuille de présence quotidienne' },
  '/portal/users': { ar: 'إدارة المستخدمين والصلاحيات', en: 'Staff & Roles Management', fr: 'Gestion des Utilisateurs et Rôles' },
  '/portal/settings/users': { ar: 'إدارة المستخدمين والصلاحيات', en: 'Staff & Roles Management', fr: 'Gestion des Utilisateurs et Rôles' },
  '/portal/account': { ar: 'إعدادات الحساب', en: 'Account Settings', fr: 'Paramètres du compte' },
};

const TOPBAR_I18N = {
  ar: {
    quickSearch: 'بحث سريع...',
    langSwitcherTitle: 'تغيير اللغة',
    notifBtnTitle: 'منبه مستحقات الدفع والتنبيهات',
    notifHeader: 'منبه الدفعات المستحقة',
    dueCount: (count) => `${count} مستحق`,
    emptyNotifTitle: 'لا توجد دفعات متأخرة أو مستحقة حالياً',
    emptyNotifSub: 'جميع الطلاب منتظمون في الدفع',
    overdueDays: (days) => `متأخر ${days} يوم 🔔`,
    dueToday: 'مستحق اليوم! 🔔',
    inDays: (days) => `خلال ${days} يوم`,
    noPhone: 'بدون هاتف',
    viewGroup: 'عرض المجموعة والمتابعة',
    courseFallback: 'الكورس',
    myAccount: 'إعدادات حسابي',
    logOut: 'تسجيل الخروج',
  },
  en: {
    quickSearch: 'Quick search...',
    langSwitcherTitle: 'Switch Language',
    notifBtnTitle: 'Payment Due Alerts & Reminders',
    notifHeader: 'Payment Due Alerts',
    dueCount: (count) => `${count} Due`,
    emptyNotifTitle: 'No overdue or pending payments',
    emptyNotifSub: 'All student installment payments are up to date',
    overdueDays: (days) => `${days} days overdue 🔔`,
    dueToday: 'Due today! 🔔',
    inDays: (days) => `In ${days} days`,
    noPhone: 'No phone',
    viewGroup: 'View group & follow up',
    courseFallback: 'Course',
    myAccount: 'My Account Settings',
    logOut: 'Log Out',
  },
  fr: {
    quickSearch: 'Recherche rapide...',
    langSwitcherTitle: 'Changer de langue',
    notifBtnTitle: 'Alertes de paiement et rappels',
    notifHeader: 'Alertes d\'échéances de paiement',
    dueCount: (count) => `${count} en attente`,
    emptyNotifTitle: 'Aucun paiement en retard ou exigible',
    emptyNotifSub: 'Tous les règlements des étudiants sont à jour',
    overdueDays: (days) => `En retard de ${days} j 🔔`,
    dueToday: 'Exigible aujourd\'hui ! 🔔',
    inDays: (days) => `Dans ${days} jours`,
    noPhone: 'Sans téléphone',
    viewGroup: 'Voir le groupe et suivre',
    courseFallback: 'Cours',
    myAccount: 'Paramètres de mon compte',
    logOut: 'Déconnexion',
  }
};

function getNow(lang) {
  const now = new Date();
  const localeMap = { ar: 'ar-DZ', en: 'en-US', fr: 'fr-FR' };
  return now.toLocaleDateString(localeMap[lang] || 'ar-DZ', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: lang === 'en',
    timeZone: 'Africa/Algiers',
  });
}

export default function Topbar({ onOpenSearch }) {
  const navigate = useNavigate();
  const { profile, role, isTeacher, isStudent, signOut } = useAuth();
  const userIsTeacher = isTeacher || role === 'teacher' || profile?.role === 'teacher';
  const userIsStudent = isStudent || role === 'student' || profile?.role === 'student';
  const { language, setLanguage, t, isRtl } = useLanguage();
  const tr = TOPBAR_I18N[language] || TOPBAR_I18N.en;
  const location = useLocation();
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef(null);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const avatarMenuRef = useRef(null);

  const [alarmNotifications, setAlarmNotifications] = useState([]);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const notifMenuRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target)) {
        setLangMenuOpen(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(event.target)) {
        setNotifMenuOpen(false);
      }
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(event.target)) {
        setAvatarMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch upcoming and overdue payment alarms (only for admin / staff, NOT for teachers or students)
  useEffect(() => {
    if (userIsTeacher || userIsStudent) {
      setAlarmNotifications([]);
      return;
    }

    async function loadAlarms() {
      try {
        const { data, error } = await portalClient.database
          .from('course_enrollments')
          .select('id, student_name, student_phone, payment_due_date, payment_status, remaining_balance, group_id, status, course_groups(course_id, group_name, courses(title_ar, title_en))')
          .neq('payment_status', 'paid')
          .neq('payment_status', 'refunded')
          .not('payment_due_date', 'is', null)
          .not('status', 'in', '("cancelled","refunded")')
          .order('payment_due_date', { ascending: true })
          .limit(25);

        if (data) {
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          const list = data.map(item => {
            const due = new Date(item.payment_due_date);
            due.setHours(0, 0, 0, 0);
            const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            return {
              ...item,
              diffDays,
              isOverdue: diffDays < 0,
              isToday: diffDays === 0,
            };
          }).filter(item => item.diffDays <= 3);

          setAlarmNotifications(list);
        }
      } catch (e) {
        console.warn('Topbar alarms load error:', e);
      }
    }

    loadAlarms();
  }, [location.pathname, userIsTeacher]);

  // Find best matching title
  let titleObj = null;
  if (/^\/portal\/students\/[^/]+$/.test(location.pathname) && location.pathname !== '/portal/students/add') {
    titleObj = { ar: 'ملف الطالب', en: 'Student Profile', fr: 'Profil de l\'étudiant' };
  } else if (/^\/portal\/teachers\/[^/]+$/.test(location.pathname) && location.pathname !== '/portal/teachers/add') {
    titleObj = { ar: 'ملف الأستاذ', en: 'Teacher Profile', fr: 'Profil de l\'enseignant' };
  } else if (location.pathname.includes('/groups/')) {
    titleObj = { ar: 'تفاصيل المجموعة', en: 'Group Details', fr: 'Détails du groupe' };
  } else if (/^\/portal\/courses\/[^/]+$/.test(location.pathname) && location.pathname !== '/portal/courses/create') {
    titleObj = { ar: 'تفاصيل الكورس', en: 'Course Details', fr: 'Détails du cours' };
  } else {
    const pathKey = Object.keys(PAGE_TITLES)
      .sort((a, b) => b.length - a.length)
      .find(key => location.pathname.startsWith(key));
    titleObj = PAGE_TITLES[pathKey] || { ar: 'البوابة الإدارية', en: 'Admin Portal', fr: 'Portail Admin' };
  }
  const pageTitle = titleObj[language] || titleObj.ar;

  const languages = [
    { code: 'ar', label: 'العربية', flag: '🇩🇿' },
    { code: 'en', label: 'English', flag: '🇬🇧' },
    { code: 'fr', label: 'Français', flag: '🇫🇷' },
  ];

  const currentLang = languages.find(l => l.code === language) || languages[0];

  return (
    <header style={{
      height: 66,
      background: 'var(--white)',
      borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center',
      padding: '0 1.5rem',
      justifyContent: 'space-between',
      direction: isRtl ? 'rtl' : 'ltr',
      gap: '1rem',
      fontFamily: isRtl ? "'Cairo', 'Segoe UI', sans-serif" : "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      flexShrink: 0,
      position: 'relative',
      zIndex: 110,
    }}>
      {/* Page title */}
      <div>
        <h2 style={{ color: 'var(--navy)', margin: 0, fontWeight: 700, fontSize: '1.25rem', letterSpacing: '-0.01em', fontFamily: 'var(--font-display)' }}>
          {pageTitle}
        </h2>
        <p style={{ color: 'var(--ink-muted)', margin: 0, fontSize: '0.75rem', marginTop: 1, fontFamily: 'var(--font-body)' }}>
          {getNow(language)}
        </p>
      </div>

      {/* Right side: search + language switcher + notifications + profile */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {/* Quick search pill (hidden for students) */}
        {!userIsStudent && (
          <div
            onClick={onOpenSearch}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--cream)', border: '1px solid var(--border)',
              borderRadius: 100, padding: '0.4rem 0.9rem', cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--navy)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
          >
            <Search size={14} color="var(--ink-light)" />
            <span style={{ color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
              {tr.quickSearch}
            </span>
            <kbd style={{
              background: 'var(--white)',
              border: '1px solid var(--border)',
              borderRadius: 4,
              padding: '1px 6px',
              fontSize: '0.7rem',
              fontWeight: 700,
              color: 'var(--ink-muted)',
              fontFamily: 'monospace',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
            }}>
              Ctrl K
            </kbd>
          </div>
        )}

        {/* Language Switcher Dropdown */}
        <div style={{ position: 'relative' }} ref={langMenuRef}>
          <button
            onClick={() => setLangMenuOpen(!langMenuOpen)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'var(--cream)', border: '1px solid var(--border)',
              borderRadius: 100, padding: '0.4rem 0.85rem', cursor: 'pointer',
              color: 'var(--navy)', fontSize: '0.825rem', fontWeight: 600,
              transition: 'all 0.2s', fontFamily: 'inherit',
            }}
            title={tr.langSwitcherTitle}
          >
            <Globe size={15} color="var(--gold)" />
            <span>{currentLang.flag} {currentLang.label}</span>
            <ChevronDown size={14} color="var(--ink-muted)" style={{ transform: langMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
          </button>

          {langMenuOpen && (
            <div style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              left: isRtl ? 0 : 'auto',
              right: isRtl ? 'auto' : 0,
              width: 140,
              background: 'var(--white)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.05)',
              padding: '4px',
              zIndex: 1000,
              direction: isRtl ? 'rtl' : 'ltr',
            }}>
              {languages.map(l => (
                <button
                  key={l.code}
                  onClick={() => {
                    setLanguage(l.code);
                    setLangMenuOpen(false);
                  }}
                  style={{
                    width: '100%',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '8px 12px',
                    border: 'none',
                    borderRadius: 8,
                    background: language === l.code ? 'rgba(196,149,42,0.1)' : 'transparent',
                    color: language === l.code ? 'var(--gold-dark)' : 'var(--ink)',
                    fontWeight: language === l.code ? 700 : 500,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    transition: 'background 0.15s',
                    textAlign: isRtl ? 'right' : 'left',
                    fontFamily: 'inherit',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span>{l.flag}</span>
                    <span>{l.label}</span>
                  </span>
                  {language === l.code && <Check size={14} color="var(--gold)" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications bell (Payment Due Alerts — hidden for teachers) */}
        {!userIsTeacher && (
          <div style={{ position: 'relative' }} ref={notifMenuRef}>
            <button
              onClick={() => setNotifMenuOpen(!notifMenuOpen)}
              style={{
                width: 38, height: 38, borderRadius: '50%',
                background: notifMenuOpen ? 'var(--navy)' : 'var(--cream)',
                border: '1px solid var(--border)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer',
                color: notifMenuOpen ? 'var(--white)' : (alarmNotifications.some(a => a.isOverdue) ? '#ef4444' : 'var(--ink-muted)'),
                position: 'relative',
                transition: 'all 0.2s',
              }}
              title={tr.notifBtnTitle}
            >
              <Bell size={16} />
              {alarmNotifications.length > 0 && (
                <span style={{
                  position: 'absolute', top: -3, right: -3,
                  minWidth: 18, height: 18, borderRadius: 100,
                  background: alarmNotifications.some(a => a.isOverdue) ? '#ef4444' : '#d97706',
                  color: '#fff', fontSize: '0.65rem', fontWeight: 800,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  padding: '0 4px', border: '2px solid var(--white)',
                }}>
                  {alarmNotifications.length}
                </span>
              )}
            </button>

            {/* Notifications Dropdown */}
            {notifMenuOpen && (
              <div style={{
                position: 'absolute', top: 'calc(100% + 8px)',
                left: isRtl ? 0 : 'auto',
                right: isRtl ? 'auto' : 0,
                width: 330,
                maxWidth: 'calc(100vw - 32px)',
                background: 'var(--white)', border: '1px solid var(--border)',
                borderRadius: 14, boxShadow: '0 12px 30px -5px rgba(0,0,0,0.15)', zIndex: 1000,
                overflow: 'hidden', direction: isRtl ? 'rtl' : 'ltr',
                fontFamily: 'inherit',
              }}>
                <div style={{ padding: '0.85rem 1rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--cream)' }}>
                  <strong style={{ fontSize: '0.85rem', color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Bell size={14} color="var(--gold)" /> {tr.notifHeader}
                  </strong>
                  <span style={{ fontSize: '0.72rem', background: alarmNotifications.some(a => a.isOverdue) ? 'rgba(239,68,68,0.1)' : 'rgba(217,119,6,0.1)', color: alarmNotifications.some(a => a.isOverdue) ? '#ef4444' : '#d97706', padding: '2px 8px', borderRadius: 100, fontWeight: 700 }}>
                    {tr.dueCount(alarmNotifications.length)}
                  </span>
                </div>

                <div style={{ maxHeight: 330, overflowY: 'auto' }}>
                  {alarmNotifications.length === 0 ? (
                    <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--ink-light)', fontSize: '0.82rem' }}>
                      <Check size={22} style={{ color: '#16a34a', marginBottom: 6, display: 'inline-block' }} />
                      <p style={{ margin: 0, fontWeight: 600 }}>{tr.emptyNotifTitle}</p>
                      <p style={{ margin: '4px 0 0', fontSize: '0.72rem' }}>{tr.emptyNotifSub}</p>
                    </div>
                  ) : (
                    alarmNotifications.map(a => {
                      const cTitle = language === 'ar'
                        ? (a.course_groups?.courses?.title_ar || a.course_groups?.courses?.title_en || tr.courseFallback)
                        : (a.course_groups?.courses?.title_en || a.course_groups?.courses?.title_ar || tr.courseFallback);
                      let gName = a.course_groups?.group_name || '';
                      if (language !== 'ar' && gName.startsWith('مجموعة ')) {
                        const rest = gName.replace('مجموعة ', '');
                        gName = language === 'fr' ? `Groupe ${rest}` : `Group ${rest}`;
                      }
                      const cId = a.course_groups?.course_id;

                      return (
                        <div
                          key={a.id}
                          onClick={() => {
                            setNotifMenuOpen(false);
                            if (cId && a.group_id) {
                              navigate(`/portal/courses/${cId}/groups/${a.group_id}`);
                            }
                          }}
                          style={{
                            padding: '0.75rem 1rem', borderBottom: '1px solid var(--border)',
                            cursor: 'pointer', transition: 'background 0.15s',
                            background: a.isOverdue ? 'rgba(239,68,68,0.04)' : 'transparent',
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = 'var(--cream)'}
                          onMouseLeave={e => e.currentTarget.style.background = a.isOverdue ? 'rgba(239,68,68,0.04)' : 'transparent'}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 2 }}>
                            <strong style={{ fontSize: '0.85rem', color: 'var(--navy)' }}>{a.student_name}</strong>
                            <span style={{
                              fontSize: '0.68rem', fontWeight: 700,
                              padding: '1px 6px', borderRadius: 4,
                              background: a.isOverdue ? 'rgba(239,68,68,0.1)' : 'rgba(217,119,6,0.1)',
                              color: a.isOverdue ? '#ef4444' : '#d97706',
                            }}>
                              {a.isOverdue ? tr.overdueDays(Math.abs(a.diffDays)) : a.isToday ? tr.dueToday : tr.inDays(a.diffDays)}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                            {cTitle} — {gName}
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, fontSize: '0.72rem' }}>
                            <span style={{ color: 'var(--ink-light)', direction: 'ltr' }}>{a.student_phone || tr.noPhone}</span>
                            <span style={{ color: 'var(--gold)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 3 }}>
                              {tr.viewGroup} {isRtl ? <ArrowLeft size={11} /> : <ArrowRight size={11} />}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* User avatar + dropdown */}
        {profile && (
          <div style={{ position: 'relative' }} ref={avatarMenuRef}>
            <div
              onClick={() => setAvatarMenuOpen(o => !o)}
              style={{
                width: 38, height: 38, borderRadius: '50%',
                background: avatarMenuOpen ? 'var(--gold)' : 'var(--navy)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--white)', fontWeight: 700, fontSize: '0.9rem', flexShrink: 0,
                border: '2px solid var(--gold)',
                cursor: 'pointer',
                transition: 'background 0.2s',
              }}
              title={profile.full_name}
            >
              {profile.full_name?.[0]?.toUpperCase() || '?'}
            </div>

            {avatarMenuOpen && (
              <div style={{
                position: 'absolute',
                top: 'calc(100% + 10px)',
                left: isRtl ? 0 : 'auto',
                right: isRtl ? 'auto' : 0,
                width: 220,
                background: 'var(--white)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                boxShadow: '0 12px 30px -5px rgba(0,0,0,0.15)',
                zIndex: 1000,
                overflow: 'hidden',
                direction: isRtl ? 'rtl' : 'ltr',
                fontFamily: 'inherit',
              }}>
                {/* User info header */}
                <div style={{ padding: '0.85rem 1rem', borderBottom: '1px solid var(--border)', background: 'var(--cream)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 2 }}>
                    <div style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '0.88rem' }}>
                      {profile.full_name}
                    </div>
                    {profile.student_code && (
                      <span style={{ background: 'rgba(196,149,42,0.15)', color: 'var(--gold)', padding: '1px 6px', borderRadius: 100, fontSize: '0.68rem', fontWeight: 800, fontFamily: 'monospace' }}>
                        {profile.student_code}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', direction: 'ltr' }}>
                    {profile.email || ''}
                  </div>
                </div>

                {/* Menu items */}
                <div style={{ padding: '4px' }}>
                  <button
                    onClick={() => { setAvatarMenuOpen(false); navigate('/portal/account'); }}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                      padding: '0.6rem 0.85rem', borderRadius: 8,
                      background: 'none', border: 'none',
                      color: 'var(--navy)', fontSize: '0.85rem', fontWeight: 700,
                      cursor: 'pointer', fontFamily: 'inherit',
                      textAlign: isRtl ? 'right' : 'left',
                      transition: 'background 0.15s',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--cream)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'none'}
                  >
                    <Settings size={15} color="var(--gold)" />
                    {tr.myAccount}
                  </button>

                  <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />

                  <button
                    onClick={async () => { setAvatarMenuOpen(false); await signOut(); navigate('/portal/login'); }}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                      padding: '0.6rem 0.85rem', borderRadius: 8,
                      background: 'none', border: 'none',
                      color: '#ef4444', fontSize: '0.85rem', fontWeight: 700,
                      cursor: 'pointer', fontFamily: 'inherit',
                      textAlign: isRtl ? 'right' : 'left',
                      transition: 'background 0.15s',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.06)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'none'}
                  >
                    <LogOut size={15} />
                    {tr.logOut}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

