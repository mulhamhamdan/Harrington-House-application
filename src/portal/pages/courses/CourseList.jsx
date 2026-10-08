import React, { useEffect, useState } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { BookMarked, Plus, Search, Users, Clock, ChevronRight, Filter } from 'lucide-react';

const AUDIENCE_LABELS = { children: 'أطفال', teens: 'مراهقون', adults: 'بالغون', corporate: 'شركات' };
const AUDIENCE_COLORS = { children: '#f59e0b', teens: '#8b5cf6', adults: '#3b82f6', corporate: '#0d9488' };
const STATUS_CONFIG = {
  draft:  { label: 'مسودة',    bg: '#f1f5f9', color: '#64748b', border: '#cbd5e1' },
  open:   { label: 'مفتوح',    bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  full:   { label: 'ممتلئ',    bg: '#fff7ed', color: '#ea580c', border: '#fed7aa' },
  closed: { label: 'مغلق',     bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
};
const MODE_LABELS = { in_person: 'حضوري', online: 'أونلاين', blended: 'مدمج' };
const FORMAT_LABELS = { group: 'جماعي', individual: 'فردي', intensive: 'مكثف' };

export default function CourseList() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';
  const canManage = ['admin', 'receptionist'].includes(profile?.role);

  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterAudience, setFilterAudience] = useState('');

  async function loadData() {
    setLoading(true);
    try {
      const [{ data: cats }, { data: crs }] = await Promise.all([
        portalClient.database.from('course_categories').select('*').order('name_ar'),
        portalClient.database
          .from('courses')
          .select('*, course_categories(name_ar, slug), course_subjects(name_ar), course_groups(id, status, enrolled_count, max_students)')
          .order('created_at', { ascending: false }),
      ]);
      setCategories(cats || []);
      let rows = crs || [];
      if (filterCat) rows = rows.filter(c => c.category_id === filterCat);
      if (filterStatus) rows = rows.filter(c => c.status === filterStatus);
      if (filterAudience) rows = rows.filter(c => c.target_audience === filterAudience);
      if (search.trim()) {
        const s = search.toLowerCase();
        rows = rows.filter(c =>
          c.title_ar?.toLowerCase().includes(s) ||
          c.title_en?.toLowerCase().includes(s) ||
          c.level?.toLowerCase().includes(s)
        );
      }
      setCourses(rows);
    } catch (e) {
      console.warn('CourseList load error:', e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, [filterCat, filterStatus, filterAudience, search]);

  return (
    <div style={{ padding: '2rem', direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            إدارة الكورسات
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            كتالوج الدورات التعليمية ومجموعاتها ({courses.length} كورس)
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
            <Plus size={16} /> إنشاء كورس جديد
          </button>
        )}
      </div>

      {/* Filters Bar */}
      <div style={{
        background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 12,
        padding: '1rem 1.25rem', marginBottom: '1.5rem',
        display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center',
      }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={15} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-light)' }} />
          <input
            type="text"
            placeholder="ابحث بعنوان الكورس أو المستوى..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%', boxSizing: 'border-box',
              padding: '0.65rem 2.5rem 0.65rem 1rem',
              background: 'var(--cream)', border: '1px solid var(--border)',
              borderRadius: 8, fontSize: '0.875rem', outline: 'none', fontFamily: 'inherit',
            }}
          />
        </div>
        <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
          style={{ padding: '0.65rem 1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, fontSize: '0.875rem', cursor: 'pointer', fontFamily: 'inherit' }}>
          <option value="">كل التصنيفات</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name_ar}</option>)}
        </select>
        <select value={filterAudience} onChange={e => setFilterAudience(e.target.value)}
          style={{ padding: '0.65rem 1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, fontSize: '0.875rem', cursor: 'pointer', fontFamily: 'inherit' }}>
          <option value="">كل الفئات</option>
          <option value="children">أطفال</option>
          <option value="teens">مراهقون</option>
          <option value="adults">بالغون</option>
          <option value="corporate">شركات</option>
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          style={{ padding: '0.65rem 1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, fontSize: '0.875rem', cursor: 'pointer', fontFamily: 'inherit' }}>
          <option value="">كل الحالات</option>
          <option value="draft">مسودة</option>
          <option value="open">مفتوح</option>
          <option value="closed">مغلق</option>
        </select>
      </div>

      {/* Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>جاري التحميل...</div>
      ) : courses.length === 0 ? (
        <div style={{ background: 'var(--white)', border: '1px dashed var(--border)', borderRadius: 14, textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>
          <BookMarked size={42} style={{ marginBottom: 12, opacity: 0.3 }} />
          <p style={{ margin: 0 }}>لا توجد كورسات بعد</p>
          {canManage && (
            <button onClick={() => navigate('/portal/courses/create')}
              style={{ marginTop: 16, padding: '0.6rem 1.5rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
              إنشاء أول كورس
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
          {courses.map(course => {
            const statusCfg = STATUS_CONFIG[course.status] || STATUS_CONFIG.draft;
            const audienceColor = AUDIENCE_COLORS[course.target_audience] || '#6b7280';
            const groups = course.course_groups || [];
            const openGroups = groups.filter(g => g.status === 'open').length;
            const totalEnrolled = groups.reduce((a, g) => a + (g.enrolled_count || 0), 0);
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
                      {course.title_ar}
                    </h3>
                    {course.title_en && (
                      <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--ink-light)', direction: 'ltr', textAlign: 'right' }}>
                        {course.title_en}
                      </p>
                    )}
                  </div>
                  <span style={{
                    flexShrink: 0, padding: '3px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700,
                    background: statusCfg.bg, color: statusCfg.color, border: `1px solid ${statusCfg.border}`,
                  }}>
                    {statusCfg.label}
                  </span>
                </div>

                {/* Tags */}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {course.course_categories?.name_ar && (
                    <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'var(--cream)', color: 'var(--navy)', border: '1px solid var(--border)' }}>
                      {course.course_categories.name_ar}
                    </span>
                  )}
                  {course.level && (
                    <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(196,149,42,0.1)', color: 'var(--gold)', border: '1px solid rgba(196,149,42,0.2)' }}>
                      {course.level}
                    </span>
                  )}
                  {course.target_audience && (
                    <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: `${audienceColor}12`, color: audienceColor, border: `1px solid ${audienceColor}25` }}>
                      {AUDIENCE_LABELS[course.target_audience] || course.target_audience}
                    </span>
                  )}
                  {course.class_format && (
                    <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 600, background: 'var(--cream)', color: 'var(--ink-muted)', border: '1px solid var(--border)' }}>
                      {FORMAT_LABELS[course.class_format] || course.class_format}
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
                      {groups.length} مجموعة
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Users size={13} style={{ color: 'var(--gold)' }} />
                      {totalEnrolled} مسجّل
                    </span>
                    {openGroups > 0 && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#16a34a', fontWeight: 600 }}>
                        {openGroups} مفتوحة
                      </span>
                    )}
                  </div>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--gold)', fontWeight: 700 }}>
                    التفاصيل <ChevronRight size={14} />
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
