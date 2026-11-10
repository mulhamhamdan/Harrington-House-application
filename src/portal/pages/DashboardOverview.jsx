import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { portalClient } from '../../lib/portalClient';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  Users, GraduationCap, DollarSign, ClipboardList, TrendingUp,
  CheckCircle, Clock, UserPlus, BookOpen, BookMarked, CalendarDays,
} from 'lucide-react';

function StatCard({ icon: Icon, label, value, sub, color = '#c4952a', trend, isRtl, language }) {
  return (
    <div style={{
      background: 'var(--white)',
      border: '1px solid var(--border)',
      borderRadius: 14, padding: '1.5rem',
      display: 'flex', flexDirection: 'column', gap: 12,
      transition: 'border-color 0.2s, transform 0.2s, box-shadow 0.2s',
      cursor: 'default',
      boxShadow: 'var(--shadow-sm)',
    }}
    onMouseEnter={e => { e.currentTarget.style.borderColor = color; e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }}
    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ color: 'var(--ink-muted)', fontSize: '0.85rem', fontWeight: 600, fontFamily: 'var(--font-ui)', textTransform: 'uppercase' }}>{label}</span>
        <div style={{
          width: 42, height: 42, borderRadius: 10,
          background: `${color}15`, border: `1px solid ${color}25`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={20} color={color} />
        </div>
      </div>
      <div>
        <div style={{ color: 'var(--navy)', fontWeight: 800, fontSize: '2.2rem', lineHeight: 1, fontFamily: 'var(--font-display)' }}>{value}</div>
        {sub && <div style={{ color: 'var(--ink-light)', fontSize: '0.78rem', marginTop: 4 }}>{sub}</div>}
      </div>
      {trend !== undefined && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <TrendingUp size={13} color={trend >= 0 ? '#4ade80' : '#f87171'} />
          <span style={{ color: trend >= 0 ? '#4ade80' : '#f87171', fontSize: '0.75rem' }}>
            {trend >= 0 ? '+' : ''}{trend}% {language === 'en' ? 'this month' : language === 'fr' ? 'ce mois-ci' : 'هذا الشهر'}
          </span>
        </div>
      )}
    </div>
  );
}

export default function DashboardOverview() {
  const navigate = useNavigate();
  const { language, isRtl } = useLanguage();
  const { profile, role, isAdmin, isReceptionist, isTeacher, isStudent } = useAuth();
  const effectiveRole = role || profile?.role || 'receptionist';
  const isRecep = isReceptionist || effectiveRole === 'receptionist';

  // Automatically redirect students directly to their Virtual Classroom
  useEffect(() => {
    if (isStudent || role === 'student' || profile?.role === 'student') {
      navigate('/portal/virtual-rooms', { replace: true });
    }
  }, [isStudent, role, profile, navigate]);

  // General stats (admin/receptionist)
  const [stats, setStats] = useState({ students: 0, teachers: 0, exams: 0, payments: 0 });
  const [recentExams, setRecentExams] = useState([]);

  // Teacher-specific stats
  const [teacherStats, setTeacherStats] = useState({ courses: 0, groups: 0, students: 0 });
  const [teacherCourses, setTeacherCourses] = useState([]);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        if (isTeacher) {
          // ── Teacher view: only data relevant to this teacher ──────────────
          let targetTeacherId = profile?.linked_teacher_id;
          if (!targetTeacherId && profile?.email) {
            const { data: tData } = await portalClient.database
              .from('academy_teachers')
              .select('id')
              .eq('email', profile.email)
              .maybeSingle();
            targetTeacherId = tData?.id;
          }

          if (!targetTeacherId) {
            setLoading(false);
            return;
          }

          // Fetch groups assigned to this teacher with course info
          const { data: groups } = await portalClient.database
            .from('course_groups')
            .select('id, group_name, course_id, courses(id, title_ar, title_en, teaching_language)')
            .eq('teacher_id', targetTeacherId);

          const safeGroups = groups || [];
          const courseIds = [...new Set(safeGroups.map(g => g.course_id).filter(Boolean))];

          // Fetch enrolled students across all teacher's groups
          let totalStudents = 0;
          if (safeGroups.length > 0) {
            const groupIds = safeGroups.map(g => g.id);
            const { count } = await portalClient.database
              .from('course_enrollments')
              .select('id', { count: 'exact', head: true })
              .in('group_id', groupIds);
            totalStudents = count || 0;
          }

          // Build course summary list
          const coursesMap = {};
          for (const g of safeGroups) {
            const cid = g.course_id;
            if (!cid) continue;
            if (!coursesMap[cid]) {
              const cObj = g.courses;
              const courseTitle = language === 'ar'
                ? (cObj?.title_ar || cObj?.title_en || '—')
                : (cObj?.title_en || cObj?.title_ar || '—');

              coursesMap[cid] = {
                id: cid,
                title: courseTitle,
                language: cObj?.teaching_language || '',
                groups: [],
              };
            }
            coursesMap[cid].groups.push(g.group_name || g.id);
          }

          setTeacherStats({ courses: courseIds.length, groups: safeGroups.length, students: totalStudents });
          setTeacherCourses(Object.values(coursesMap));
        } else {
          // ── Admin / Receptionist view ─────────────────────────────────────
          const fetchPayments = !isRecep;
          const [studRes, teachRes, examRes, payRes, recentExamRes] = await Promise.all([
            portalClient.database.from('academy_students').select('id', { count: 'exact', head: true }),
            portalClient.database.from('academy_teachers').select('id', { count: 'exact', head: true }),
            portalClient.database.from('placement_exams').select('id', { count: 'exact', head: true }).eq('is_completed', true),
            fetchPayments ? portalClient.database.from('academy_payments').select('amount_paid') : Promise.resolve({ data: [] }),
            portalClient.database.from('placement_exams')
              .select('student_name, subject_language, final_level, score, total_questions, created_at, is_completed')
              .order('created_at', { ascending: false })
              .limit(5),
          ]);
          const totalPaid = (payRes?.data || []).reduce((s, r) => s + Number(r.amount_paid || 0), 0);
          setStats({
            students: studRes.count || 0,
            teachers: teachRes.count || 0,
            exams: examRes.count || 0,
            payments: totalPaid,
          });
          setRecentExams(recentExamRes.data || []);
        }
      } catch (e) {
        console.warn('Dashboard load error:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [isTeacher, isRecep, profile?.linked_teacher_id, profile?.email, language]);

  const LANG_MAP = {
    english: { ar: 'الإنجليزية', en: 'English', fr: 'Anglais' },
    french:  { ar: 'الفرنسية',  en: 'French',  fr: 'Français' },
    german:  { ar: 'الألمانية',  en: 'German',  fr: 'Allemand' },
    spanish: { ar: 'الإسبانية',  en: 'Spanish', fr: 'Espagnol' },
  };

  const currencyText = language === 'en' ? 'DZD' : language === 'fr' ? 'DZD' : 'دج';

  // ── Teacher Dashboard ─────────────────────────────────────────────────────
  if (isTeacher) {
    return (
      <div style={{ padding: '2.5rem 2rem', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink)' }}>
        {/* Header — no action buttons for teachers */}
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 700, margin: 0, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {language === 'en'
              ? `Welcome, ${profile?.full_name || 'Teacher'} 👋`
              : language === 'fr'
              ? `Bienvenue, ${profile?.full_name || 'Enseignant'} 👋`
              : `أهلاً، ${profile?.full_name || 'أستاذ'} 👋`}
          </h1>
          <p style={{ color: 'var(--ink-muted)', marginTop: 8, fontSize: '0.95rem' }}>
            {language === 'en'
              ? 'Here is a summary of your courses and students.'
              : language === 'fr'
              ? 'Voici un résumé de vos cours et étudiants.'
              : 'فيما يلي ملخص بكورساتك وطلابك.'}
          </p>
        </div>

        {/* Teacher stat cards — no financial data */}
        {loading ? (
          <div style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: '3rem' }}>
            {language === 'en' ? 'Loading statistics...' : language === 'fr' ? 'Chargement...' : 'جاري التحميل...'}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
            <StatCard
              icon={BookMarked}
              label={language === 'en' ? 'My Courses' : language === 'fr' ? 'Mes cours' : 'كورساتي'}
              value={teacherStats.courses}
              sub={language === 'en' ? 'Assigned courses' : language === 'fr' ? 'Cours assignés' : 'كورس معيّن لي'}
              color="#c4952a"
              isRtl={isRtl}
              language={language}
            />
            <StatCard
              icon={CalendarDays}
              label={language === 'en' ? 'My Groups' : language === 'fr' ? 'Mes groupes' : 'مجموعاتي'}
              value={teacherStats.groups}
              sub={language === 'en' ? 'Active class groups' : language === 'fr' ? 'Groupes actifs' : 'مجموعة دراسية'}
              color="#60a5fa"
              isRtl={isRtl}
              language={language}
            />
            <StatCard
              icon={Users}
              label={language === 'en' ? 'My Students' : language === 'fr' ? 'Mes étudiants' : 'طلابي'}
              value={teacherStats.students}
              sub={language === 'en' ? 'Enrolled in my groups' : language === 'fr' ? 'Inscrits dans mes groupes' : 'مسجلون في مجموعاتي'}
              color="#4ade80"
              isRtl={isRtl}
              language={language}
            />
          </div>
        )}

        {/* My Courses table */}
        <div style={{
          background: 'var(--white)', border: '1px solid var(--border)',
          borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)',
        }}>
          <div style={{
            padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <BookMarked size={18} color="var(--gold)" />
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
              {language === 'en' ? 'My Courses' : language === 'fr' ? 'Mes cours' : 'كورساتي'}
            </h3>
          </div>
          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-light)' }}>
              {language === 'en' ? 'Loading...' : language === 'fr' ? 'Chargement...' : 'جاري التحميل...'}
            </div>
          ) : teacherCourses.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--ink-light)' }}>
              <BookOpen size={36} style={{ opacity: 0.3, marginBottom: 12 }} />
              <div style={{ fontWeight: 600 }}>
                {language === 'en' ? 'No courses assigned yet' : language === 'fr' ? 'Aucun cours assigné' : 'لا توجد كورسات معيّنة لك بعد'}
              </div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ background: 'var(--cream)', borderBottom: '1px solid var(--border)' }}>
                    {[
                      language === 'en' ? 'Course Title' : language === 'fr' ? 'Titre du cours' : 'اسم الكورس',
                      language === 'en' ? 'Language' : language === 'fr' ? 'Langue' : 'اللغة',
                      language === 'en' ? 'Groups' : language === 'fr' ? 'Groupes' : 'المجموعات',
                    ].map(h => (
                      <th key={h} style={{ padding: '0.85rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 600, whiteSpace: 'nowrap', fontFamily: 'var(--font-ui)', fontSize: '0.75rem' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {teacherCourses.map((course, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--cream)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--navy)' }}>{course.title}</td>
                      <td style={{ padding: '0.85rem 1rem', color: 'var(--ink-muted)' }}>
                        {LANG_MAP[course.language]?.[language] || course.language || '—'}
                      </td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {course.groups.map((g, gi) => (
                            <span key={gi} style={{
                              background: 'var(--cream)', border: '1px solid var(--border)',
                              color: 'var(--gold)', padding: '2px 8px', borderRadius: 100,
                              fontWeight: 700, fontSize: '0.78rem',
                            }}>{g}</span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Admin / Receptionist Dashboard ────────────────────────────────────────
  return (
    <div style={{ padding: '2.5rem 2rem', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink)' }}>
      {/* Page header & Quick Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.25rem', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 700, margin: 0, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {language === 'en' ? 'Welcome to the Admin Portal 👋' : language === 'fr' ? 'Bienvenue sur le portail d\'administration 👋' : 'مرحباً بك في البوابة الإدارية 👋'}
          </h1>
          <p style={{ color: 'var(--ink-muted)', marginTop: 8, fontSize: '0.95rem' }}>
            {language === 'en' ? 'Comprehensive overview of institute performance and activities' : language === 'fr' ? 'Aperçu complet des performances et activités de l\'institut' : 'نظرة عامة شاملة على أداء المعهد ونشاطاته'}
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            onClick={() => navigate('/portal/students/add')}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '0.65rem 1.15rem', background: 'var(--navy)', color: '#fff',
              border: 'none', borderRadius: 10, fontWeight: 700, fontSize: '0.85rem',
              cursor: 'pointer', fontFamily: 'inherit', boxShadow: 'var(--shadow-sm)',
            }}
          >
            <UserPlus size={16} />
            {language === 'en' ? '+ Student' : language === 'fr' ? '+ Étudiant' : '+ تسجيل طالب'}
          </button>

          <button
            onClick={() => navigate('/portal/courses/create')}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '0.65rem 1.15rem', background: 'var(--gold)', color: '#fff',
              border: 'none', borderRadius: 10, fontWeight: 700, fontSize: '0.85rem',
              cursor: 'pointer', fontFamily: 'inherit', boxShadow: 'var(--shadow-sm)',
            }}
          >
            <BookOpen size={16} />
            {language === 'en' ? '+ Course' : language === 'fr' ? '+ Cours' : '+ إنشاء كورس'}
          </button>

          {(isAdmin || isRecep || effectiveRole === 'admin' || effectiveRole === 'academic_director' || effectiveRole === 'receptionist') && (
            <button
              onClick={() => navigate('/portal/teachers/add')}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '0.65rem 1.15rem', background: 'var(--white)', color: 'var(--ink)',
                border: '1px solid var(--border)', borderRadius: 10, fontWeight: 700, fontSize: '0.85rem',
                cursor: 'pointer', fontFamily: 'inherit', boxShadow: 'var(--shadow-sm)',
              }}
            >
              <GraduationCap size={16} />
              {language === 'en' ? '+ Teacher' : language === 'fr' ? '+ Enseignant' : '+ إضافة معلم'}
            </button>
          )}
        </div>
      </div>

      {/* Stats grid */}
      {loading ? (
        <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)', padding: '3rem' }}>
          {language === 'en' ? 'Loading statistics...' : language === 'fr' ? 'Chargement des statistiques...' : 'جاري التحميل...'}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
          <StatCard
            icon={Users}
            label={language === 'en' ? 'Total Students' : language === 'fr' ? 'Total Étudiants' : 'إجمالي الطلاب'}
            value={stats.students}
            sub={language === 'en' ? 'Enrolled students' : language === 'fr' ? 'Étudiants inscrits' : 'طالب مسجل'}
            color="#60a5fa"
            trend={12}
            isRtl={isRtl}
            language={language}
          />
          <StatCard
            icon={GraduationCap}
            label={language === 'en' ? 'Active Teachers' : language === 'fr' ? 'Enseignants Actifs' : 'المعلمون النشطون'}
            value={stats.teachers}
            sub={language === 'en' ? 'Faculty members' : language === 'fr' ? 'Enseignants' : 'عضو هيئة تدريسية'}
            color="#4ade80"
            isRtl={isRtl}
            language={language}
          />
          <StatCard
            icon={ClipboardList}
            label={language === 'en' ? 'Exams Completed' : language === 'fr' ? 'Examens Réussis' : 'اختبارات منجزة'}
            value={stats.exams}
            sub={language === 'en' ? 'Placement exams' : language === 'fr' ? 'Examens de niveau' : 'اختبار قبول مكتمل'}
            color="#c4952a"
            trend={8}
            isRtl={isRtl}
            language={language}
          />
          {!isRecep && (
            <StatCard
              icon={DollarSign}
              label={language === 'en' ? 'Total Revenue' : language === 'fr' ? 'Revenu Total' : 'إجمالي المحصلات'}
              value={`${stats.payments.toLocaleString(language === 'ar' ? 'ar-DZ' : 'fr-FR')} ${currencyText}`}
              sub={language === 'en' ? 'Recorded payments' : language === 'fr' ? 'Paiements enregistrés' : 'المدفوعات المسجلة'}
              color="#a78bfa"
              isRtl={isRtl}
              language={language}
            />
          )}
        </div>
      )}

      {/* Recent placement exams */}
      <div style={{
        background: 'var(--white)', border: '1px solid var(--border)',
        borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)',
      }}>
        <div style={{
          padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <ClipboardList size={18} color="var(--gold)" />
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {language === 'en' ? 'Recent Placement Exams' : language === 'fr' ? 'Derniers examens de niveau' : 'آخر اختبارات القبول'}
          </h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ background: 'var(--cream)', borderBottom: '1px solid var(--border)' }}>
                {[
                  language === 'en' ? 'Applicant Name' : language === 'fr' ? 'Nom du candidat' : 'اسم المتقدم',
                  language === 'en' ? 'Language' : language === 'fr' ? 'Langue' : 'اللغة',
                  language === 'en' ? 'Final Level' : language === 'fr' ? 'Niveau final' : 'المستوى النهائي',
                  language === 'en' ? 'Score' : language === 'fr' ? 'Score' : 'النتيجة',
                  language === 'en' ? 'Status' : language === 'fr' ? 'Statut' : 'الحالة',
                  language === 'en' ? 'Date' : language === 'fr' ? 'Date' : 'التاريخ',
                ].map(h => (
                  <th key={h} style={{ padding: '0.85rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 600, whiteSpace: 'nowrap', fontFamily: 'var(--font-ui)', fontSize: '0.75rem' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recentExams.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-light)' }}>
                    {language === 'en' ? 'No exam records yet' : language === 'fr' ? 'Aucun examen enregistré' : 'لا توجد بيانات بعد'}
                  </td>
                </tr>
              ) : recentExams.map((exam, i) => (
                <tr key={i} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--cream)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--navy)' }}>{exam.student_name}</td>
                  <td style={{ padding: '0.85rem 1rem', color: 'var(--ink-muted)' }}>
                    {LANG_MAP[exam.subject_language]?.[language] || exam.subject_language}
                  </td>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <span style={{ background: 'var(--cream)', border: '1px solid var(--border)', color: 'var(--gold)', padding: '2px 10px', borderRadius: 100, fontWeight: 700, fontSize: '0.8rem' }}>
                      {exam.final_level || '—'}
                    </span>
                  </td>
                  <td style={{ padding: '0.85rem 1rem', color: 'var(--ink)', fontFamily: 'monospace', fontWeight: 600 }}>
                    {exam.score != null ? `${exam.score}/${exam.total_questions || '?'}` : '—'}
                  </td>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    {exam.is_completed
                      ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#4ade80', fontSize: '0.8rem' }}>
                          <CheckCircle size={13} /> {language === 'en' ? 'Completed' : language === 'fr' ? 'Terminé' : 'مكتمل'}
                        </span>
                      : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#fbbf24', fontSize: '0.8rem' }}>
                          <Clock size={13} /> {language === 'en' ? 'In Progress' : language === 'fr' ? 'En cours' : 'جارٍ'}
                        </span>
                    }
                  </td>
                  <td style={{ padding: '0.85rem 1rem', color: 'var(--ink-light)', fontSize: '0.8rem' }}>
                    {new Date(exam.created_at).toLocaleDateString(language === 'ar' ? 'ar-DZ' : language === 'fr' ? 'fr-FR' : 'en-US', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

