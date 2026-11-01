import React, { useEffect, useState } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useNavigate } from 'react-router-dom';
import EmptyState from '../../components/EmptyState';
import { BookMarked, Plus, Search, Users, Clock, ChevronRight, Filter } from 'lucide-react';

const AUDIENCE_LABELS = {
  ar: { children: 'أطفال', teens: 'مراهقون', adults: 'بالغون', corporate: 'شركات', kids: 'أطفال', companies: 'شركات' },
  en: { children: 'Children', teens: 'Teens', adults: 'Adults', corporate: 'Corporate', kids: 'Children', companies: 'Corporate' },
  fr: { children: 'Enfants', teens: 'Adolescents', adults: 'Adultes', corporate: 'Entreprises', kids: 'Enfants', companies: 'Entreprises' },
};

const AUDIENCE_COLORS = {
  children: '#ec4899',
  teens: '#8b5cf6',
  adults: '#3b82f6',
  corporate: '#10b981',
  kids: '#ec4899',
  companies: '#10b981',
};

const STATUS_CONFIG = {
  draft:  { label: { ar: 'مسودة', en: 'Draft', fr: 'Brouillon' }, bg: '#f1f5f9', color: '#64748b', border: '#cbd5e1' },
  open:   { label: { ar: 'مفتوح', en: 'Open', fr: 'Ouvert' },     bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  full:   { label: { ar: 'ممتلئ', en: 'Full', fr: 'Complet' },     bg: '#fff7ed', color: '#ea580c', border: '#fed7aa' },
  closed: { label: { ar: 'مغلق', en: 'Closed', fr: 'Fermé' },     bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
};

const MODE_LABELS = {
  ar: { in_person: 'حضوري', online: 'أونلاين', blended: 'مدمج' },
  en: { in_person: 'In-person', online: 'Online', blended: 'Blended' },
  fr: { in_person: 'Présentiel', online: 'En ligne', blended: 'Hybride' },
};

const FORMAT_LABELS = {
  ar: { group: 'جماعي', individual: 'فردي', intensive: 'مكثف' },
  en: { group: 'Group', individual: 'Individual', intensive: 'Intensive' },
  fr: { group: 'Groupe', individual: 'Individuel', intensive: 'Intensif' },
};

export default function CourseList() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { language, isRtl } = useLanguage();
  const isTeacher = profile?.role === 'teacher';
  const canManage = ['admin', 'receptionist'].includes(profile?.role);

  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterAudience, setFilterAudience] = useState('');
  // Teacher courses loaded state
  const [isTeacherFiltered, setIsTeacherFiltered] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      // 1. If user is a teacher, resolve all course IDs assigned to their specific teacher ID
      let teacherAllowedCourseIds = null;
      if (isTeacher && profile) {
        let targetTeacherId = profile.linked_teacher_id;
        if (!targetTeacherId && profile.email) {
          const { data: tData } = await portalClient.database
            .from('academy_teachers')
            .select('id')
            .eq('email', profile.email)
            .maybeSingle();
          targetTeacherId = tData?.id;
        }

        if (targetTeacherId) {
          const { data: groups } = await portalClient.database
            .from('course_groups')
            .select('course_id')
            .eq('teacher_id', targetTeacherId);

          teacherAllowedCourseIds = [...new Set((groups || []).map(g => g.course_id).filter(Boolean))];
        } else {
          teacherAllowedCourseIds = [];
        }
      }

      // 2. Fetch categories and courses
      const [{ data: cats }, { data: crs }] = await Promise.all([
        portalClient.database.from('course_categories').select('*'),
        portalClient.database
          .from('courses')
          .select('*, course_categories(name_ar, slug), course_subjects(name_ar), course_groups(id, status, enrolled_count, max_students, teacher_id)')
          .order('created_at', { ascending: false }),
      ]);
      const orderMap = { school_support: 1, languages: 2, it: 3, other: 4 };
      const sortedCats = (cats || []).sort((a, b) => (orderMap[a.slug] || 99) - (orderMap[b.slug] || 99));
      setCategories(sortedCats);

      let rows = crs || [];
      // Teacher: strictly filter BEFORE setting state so all courses never flash on screen
      if (isTeacher) {
        rows = rows.filter(c => (teacherAllowedCourseIds || []).includes(c.id));
      }
      if (filterCat) rows = rows.filter(c => c.category_id === filterCat);
      if (filterStatus) rows = rows.filter(c => c.status === filterStatus);
      if (filterAudience) {
        rows = rows.filter(c => {
          if (!c.target_audience) return false;
          const parts = c.target_audience.split(',').map(s => s.trim());
          return parts.includes(filterAudience) || (filterAudience === 'children' && parts.includes('kids')) || (filterAudience === 'corporate' && parts.includes('companies'));
        });
      }
      if (search.trim()) {
        const s = search.toLowerCase();
        rows = rows.filter(c =>
          c.title_ar?.toLowerCase().includes(s) ||
          c.title_en?.toLowerCase().includes(s) ||
          c.level?.toLowerCase().includes(s)
        );
      }
      setCourses(rows);
      setIsTeacherFiltered(true);
    } catch (e) {
      console.warn('CourseList load error:', e);
    } finally {
      setLoading(false);
    }
  }

  // Load data on filter changes or profile initialization
  useEffect(() => {
    loadData();
  }, [filterCat, filterStatus, filterAudience, search, profile?.linked_teacher_id, profile?.email]);

  const langAudience = AUDIENCE_LABELS[language] || AUDIENCE_LABELS.ar;
  const langFormat = FORMAT_LABELS[language] || FORMAT_LABELS.ar;

  return (
    <div style={{ padding: '2rem', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {isTeacher
              ? (language === 'en' ? 'My Courses & Groups' : language === 'fr' ? 'Mes Cours & Groupes' : 'كورساتي ومجموعاتي')
              : (language === 'en' ? 'Course & Group Management' : language === 'fr' ? 'Gestion des cours & groupes' : 'إدارة الكورسات')}
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            {isTeacher
              ? (language === 'en'
                ? `Your assigned courses and groups (${courses.length} course${courses.length !== 1 ? 's' : ''})`
                : language === 'fr'
                ? `Vos cours assignés (${courses.length} cours)`
                : `كورساتك وفصولك المسندة إليك (${courses.length} كورس)`)
              : (language === 'en'
                ? `Course catalog and groups (${courses.length} courses)`
                : language === 'fr'
                ? `Catalogue des cours et groupes (${courses.length} cours)`
                : `كتالوج الدورات التعليمية ومجموعاتها (${courses.length} كورس)`)}
          </p>
        </div>
        {canManage && (
          <button
            onClick={() => navigate('/portal/courses/create')}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--gold)', border: 'none', borderRadius: 10,
              color: '#fff', fontWeight: 700, fontSize: '0.875rem',
              padding: '0.65rem 1.25rem', cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            <Plus size={16} /> {language === 'en' ? 'Create New Course' : language === 'fr' ? 'Créer un nouveau cours' : 'إنشاء كورس جديد'}
          </button>
        )}
      </div>

      {/* Teacher scoped notice */}
      {isTeacher && (
        <div style={{
          background: 'rgba(217,119,6,0.08)', border: '1px solid rgba(217,119,6,0.25)',
          borderRadius: 10, padding: '0.7rem 1.1rem', marginBottom: '1.25rem',
          display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.84rem',
          color: 'var(--gold)', fontWeight: 600, direction: isRtl ? 'rtl' : 'ltr',
        }}>
          <BookMarked size={16} style={{ flexShrink: 0 }} />
          {language === 'en'
            ? 'You are viewing only the courses and groups assigned to you.'
            : language === 'fr'
            ? 'Vous voyez uniquement les cours et groupes qui vous sont assignés.'
            : 'أنت ترى فقط الكورسات والمجموعات المسندة إليك.'}
        </div>
      )}

      {/* Filters Bar */}
      <div style={{
        background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 12,
        padding: '1rem 1.25rem', marginBottom: '1.5rem',
        display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center',
      }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={15} style={{
            position: 'absolute',
            right: isRtl ? 12 : 'auto',
            left: isRtl ? 'auto' : 12,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--ink-light)'
          }} />
          <input
            type="text"
            placeholder={
              language === 'en' ? 'Search by course title or level...' :
              language === 'fr' ? 'Rechercher par titre ou niveau...' :
              'ابحث بعنوان الكورس أو المستوى...'
            }
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%', boxSizing: 'border-box',
              padding: isRtl ? '0.65rem 2.5rem 0.65rem 1rem' : '0.65rem 1rem 0.65rem 2.5rem',
              background: 'var(--cream)', border: '1px solid var(--border)',
              borderRadius: 8, fontSize: '0.875rem', outline: 'none', fontFamily: 'inherit',
            }}
          />
        </div>

        <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
          style={{ padding: '0.65rem 1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, fontSize: '0.875rem', cursor: 'pointer', fontFamily: 'inherit' }}>
          <option value="">{language === 'en' ? 'All Categories' : language === 'fr' ? 'Toutes les catégories' : 'كل التصنيفات'}</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c['name_' + language] || c.name_ar}</option>)}
        </select>

        <select value={filterAudience} onChange={e => setFilterAudience(e.target.value)}
          style={{ padding: '0.65rem 1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, fontSize: '0.875rem', cursor: 'pointer', fontFamily: 'inherit' }}>
          <option value="">{language === 'en' ? 'All Audiences' : language === 'fr' ? 'Tous les publics' : 'كل الفئات'}</option>
          <option value="children">{langAudience.children}</option>
          <option value="teens">{langAudience.teens}</option>
          <option value="adults">{langAudience.adults}</option>
          <option value="corporate">{langAudience.corporate}</option>
        </select>

        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          style={{ padding: '0.65rem 1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, fontSize: '0.875rem', cursor: 'pointer', fontFamily: 'inherit' }}>
          <option value="">{language === 'en' ? 'All Statuses' : language === 'fr' ? 'Tous les statuts' : 'كل الحالات'}</option>
          <option value="draft">{STATUS_CONFIG.draft.label[language] || STATUS_CONFIG.draft.label.ar}</option>
          <option value="open">{STATUS_CONFIG.open.label[language] || STATUS_CONFIG.open.label.ar}</option>
          <option value="closed">{STATUS_CONFIG.closed.label[language] || STATUS_CONFIG.closed.label.ar}</option>
        </select>
      </div>

      {/* Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>
          {language === 'en' ? 'Loading courses...' : language === 'fr' ? 'Chargement en cours...' : 'جاري التحميل...'}
        </div>
      ) : courses.length === 0 ? (
        <EmptyState
          title={language === 'en' ? 'No courses found' : language === 'fr' ? 'Aucun cours trouvé' : 'لم يتم العثور على أي كورسات'}
          description={search ? (language === 'en' ? `No courses match "${search}". Try adjusting your filters.` : language === 'fr' ? `Aucun cours ne correspond à "${search}".` : `لا توجد نتائج مطابقة لـ "${search}". جرب تعديل البحث.`) : (language === 'en' ? 'Start your academic curriculum by creating your first course.' : language === 'fr' ? 'Commencez par créer votre premier cours.' : 'ابدأ المنهج الأكاديمي بإنشاء أول كورس في الأكاديمية.')}
          icon={BookMarked}
          actionLabel={canManage ? (language === 'en' ? 'Create First Course' : language === 'fr' ? 'Créer le premier cours' : 'إنشاء أول كورس') : null}
          onAction={canManage ? () => navigate('/portal/courses/create') : null}
        />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
          {courses.map(course => {
            const statusCfg = STATUS_CONFIG[course.status] || STATUS_CONFIG.draft;
            const statusLabel = statusCfg.label[language] || statusCfg.label.ar;
            const groups = course.course_groups || [];
            const openGroups = groups.filter(g => g.status === 'open').length;
            const totalEnrolled = groups.reduce((a, g) => a + (g.enrolled_count || 0), 0);

            const primaryTitle = course[`title_${language}`] || course.title_en || course.title_ar;
            const subTitle = language === 'ar' ? course.title_en : course.title_ar;

            return (
              <div
                key={course.id}
                onClick={() => navigate(`/portal/courses/${course.id}`)}
                style={{
                  background: 'var(--white)', border: '1px solid var(--border)',
                  borderRadius: 14, padding: '1.25rem',
                  cursor: 'pointer', transition: 'transform 0.15s, box-shadow 0.15s',
                  display: 'flex', flexDirection: 'column', gap: '0.9rem',
                  boxShadow: 'var(--shadow-sm)',
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}
              >
                {/* Top row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)', lineHeight: 1.3 }}>
                      {primaryTitle}
                    </h3>
                    {subTitle && subTitle !== primaryTitle && (
                      <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--ink-light)', textAlign: isRtl ? 'left' : 'right' }}>
                        {subTitle}
                      </p>
                    )}
                  </div>
                  <span style={{
                    flexShrink: 0, padding: '3px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700,
                    background: statusCfg.bg, color: statusCfg.color, border: `1px solid ${statusCfg.border}`,
                  }}>
                    {statusLabel}
                  </span>
                </div>

                {/* Tags */}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {course.course_categories && (
                    <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'var(--cream)', color: 'var(--navy)', border: '1px solid var(--border)' }}>
                      {course.course_categories[`name_${language}`] || course.course_categories.name_ar}
                    </span>
                  )}
                  {course.level && (
                    <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(196,149,42,0.1)', color: 'var(--gold)', border: '1px solid rgba(196,149,42,0.2)' }}>
                      {course.level}
                    </span>
                  )}
                  {course.target_audience && (
                    course.target_audience.split(',').map(rawAud => {
                      const k = rawAud.trim();
                      const col = AUDIENCE_COLORS[k] || '#6b7280';
                      const label = langAudience[k] || k;
                      return (
                        <span key={k} style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: `${col}15`, color: col, border: `1px solid ${col}30` }}>
                          {label}
                        </span>
                      );
                    })
                  )}
                  {course.class_format && (
                    <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 600, background: 'var(--cream)', color: 'var(--ink-muted)', border: '1px solid var(--border)' }}>
                      {langFormat[course.class_format] || course.class_format}
                    </span>
                  )}
                </div>

                {/* Description */}
                {course.description_short && (
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)', lineHeight: 1.5, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                    {course.description_short}
                  </p>
                )}

                {/* Footer stats */}
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.81rem', color: 'var(--ink-muted)', marginTop: 'auto' }}>
                  <div style={{ display: 'flex', gap: 14 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <BookMarked size={13} style={{ color: 'var(--gold)' }} />
                      {groups.length} {language === 'en' ? 'groups' : language === 'fr' ? 'groupes' : 'مجموعة'}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Users size={13} style={{ color: 'var(--gold)' }} />
                      {totalEnrolled} {language === 'en' ? 'enrolled' : language === 'fr' ? 'inscrits' : 'مسجّل'}
                    </span>
                    {openGroups > 0 && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#16a34a', fontWeight: 600 }}>
                        {openGroups} {language === 'en' ? 'open' : language === 'fr' ? 'ouverts' : 'مفتوحة'}
                      </span>
                    )}
                  </div>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--gold)', fontWeight: 700 }}>
                    {language === 'en' ? 'Details' : language === 'fr' ? 'Détails' : 'التفاصيل'}
                    <ChevronRight size={14} style={{ transform: isRtl ? 'rotate(180deg)' : 'none' }} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

