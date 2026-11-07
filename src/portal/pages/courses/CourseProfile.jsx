import React, { useEffect, useState } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ChevronLeft, Plus, Users, Calendar, DollarSign, Clock,
  Edit2, BookMarked, X, Check, AlertCircle, Layers
} from 'lucide-react';
import ScheduleSlotsEditor from '../../components/scheduling/ScheduleSlotsEditor';
import { DAYS_KEY_MAP } from '../../utils/scheduleConflictEngine';
import { serializeGroupPricing, parseGroupPricing } from '../../utils/groupPricingEngine';

const DAYS_AR = { sunday:'الأحد', monday:'الاثنين', tuesday:'الثلاثاء', wednesday:'الأربعاء', thursday:'الخميس', friday:'الجمعة', saturday:'السبت' };
const AUDIENCE_OPTIONS = [
  { key: 'adults', label: 'كبار / بالغون', icon: '👨‍💼', color: '#3b82f6' },
  { key: 'teens', label: 'مراهقون', icon: '🧑', color: '#8b5cf6' },
  { key: 'children', label: 'أطفال', icon: '🧒', color: '#ec4899' },
  { key: 'corporate', label: 'شركات', icon: '🏢', color: '#10b981' },
];
const AUDIENCE_LABELS = {
  adults: 'كبار / بالغون',
  teens: 'مراهقون',
  children: 'أطفال',
  corporate: 'شركات',
  kids: 'أطفال',
  companies: 'شركات',
};
const AUDIENCE_COLORS = {
  adults: '#3b82f6',
  teens: '#8b5cf6',
  children: '#ec4899',
  corporate: '#10b981',
  kids: '#ec4899',
  companies: '#10b981',
};
const STATUS_CFG = {
  draft:  { label: 'مسودة',   bg: '#f1f5f9', color: '#64748b', border: '#cbd5e1' },
  open:   { label: 'مفتوح',   bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  full:   { label: 'ممتلئ',   bg: '#fff7ed', color: '#ea580c', border: '#fed7aa' },
  closed: { label: 'مغلق',    bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
};
const ENROLL_STATUS = {
  pending:   { label:'بانتظار التأكيد', color:'#f59e0b' },
  confirmed: { label:'مؤكد',             color:'#16a34a' },
  refunded:  { label:'مسترد بالكامل',     color:'#8b5cf6' },
  cancelled: { label:'مسترد بالكامل',     color:'#8b5cf6' },
};
const PAY_STATUS = {
  unpaid:   { label:'لم يُدفع', color:'#ef4444' },
  partial:  { label:'دفع جزئي', color:'#f59e0b' },
  paid:     { label:'مدفوع',    color:'#16a34a' },
  refunded: { label:'مسترد بالكامل', color:'#8b5cf6' },
};

const IS = {
  width: '100%', boxSizing: 'border-box',
  padding: '0.65rem 0.9rem', borderRadius: 8,
  border: '1px solid var(--border)', background: 'var(--cream)',
  fontSize: '0.875rem', fontFamily: "'Cairo','Segoe UI',sans-serif", outline: 'none',
};

const DAYS_ALL = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];

export default function CourseProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile, role, isTeacher } = useAuth();
  const userIsTeacher = isTeacher || role === 'teacher' || profile?.role === 'teacher';
  const canViewFinances = !userIsTeacher && ['admin', 'receptionist', 'accountant'].includes(profile?.role || role);
  const canViewPhoneNumbers = !userIsTeacher;
  const canManage = !userIsTeacher && ['admin', 'receptionist'].includes(profile?.role || role);

  const [course, setCourse] = useState(null);
  const [groups, setGroups] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('groups'); // 'groups' | 'enrollments'
  const [allEnrollments, setAllEnrollments] = useState([]);

  // Modals
  const [showAddGroup, setShowAddGroup] = useState(false);
  const [showEditCourse, setShowEditCourse] = useState(false);
  const [savingCourse, setSavingCourse] = useState(false);
  const [editCourseForm, setEditCourseForm] = useState({
    title_ar: '', title_en: '', title_fr: '',
    description_short: '', description_long: '',
    level: '', status: 'draft', teaching_mode: 'in_person', target_audience: ['adults']
  });
  const [selectedGroup, setSelectedGroup] = useState(null);  // for enrollment modal
  const [savingGroup, setSavingGroup] = useState(false);
  const [classrooms, setClassrooms] = useState([]);
  const [groupHasConflict, setGroupHasConflict] = useState(false);
  const [groupConflicts, setGroupConflicts] = useState([]);
  const [groupForm, setGroupForm] = useState({
    group_name: '', teacher_id: '',
    start_date: '', end_date: '',
    days_of_week: [], session_time: '', session_duration_hours: 1.5,
    schedule_slots: [],
    total_sessions: '', location: '',
    min_students: 3, max_students: 15,
    enrollment_deadline: '',
    price: '', currency: 'DZD',
    installment_available: false, registration_fee: '',
    status: 'open',
  });

  async function load() {
    setLoading(true);
    try {
      const [{ data: c }, { data: g }, { data: t }, { data: cls }] = await Promise.all([
        portalClient.database.from('courses')
          .select('*, course_categories(name_ar,slug), course_subjects(name_ar)')
          .eq('id', id).single(),
        portalClient.database.from('course_groups')
          .select('*, academy_teachers(full_name, specialization)')
          .eq('course_id', id).order('start_date'),
        portalClient.database.from('academy_teachers').select('id,full_name').eq('status','active').order('full_name'),
        portalClient.database.from('academy_classrooms').select('*').order('room_name'),
      ]);
      setCourse(c);
      setGroups(g || []);
      setTeachers(t || []);
      setClassrooms(cls || []);

      // load all enrollments for this course's groups
      const gIds = (g || []).map(x => x.id);
      if (gIds.length > 0) {
        const { data: enr } = await portalClient.database
          .from('course_enrollments')
          .select('*, course_groups(group_name)')
          .in('group_id', gIds)
          .order('created_at', { ascending: false });
        setAllEnrollments(enr || []);
      }
    } catch (e) { console.warn(e); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [id]);

  const setGF = (k, v) => setGroupForm(prev => ({ ...prev, [k]: v }));
  const toggleDay = (day) => setGroupForm(prev => ({
    ...prev,
    days_of_week: prev.days_of_week.includes(day)
      ? prev.days_of_week.filter(d => d !== day)
      : [...prev.days_of_week, day]
  }));

  function handleOpenEditCourse() {
    const rawAud = course.target_audience || 'adults';
    const audArray = typeof rawAud === 'string'
      ? rawAud.split(',').map(s => s.trim()).filter(Boolean)
      : (Array.isArray(rawAud) ? rawAud : ['adults']);
    setEditCourseForm({
      title_ar: course.title_ar || '',
      title_en: course.title_en || '',
      title_fr: course.title_fr || '',
      description_short: course.description_short || '',
      description_long: course.description_long || '',
      level: course.level || '',
      status: course.status || 'draft',
      teaching_mode: course.teaching_mode || 'in_person',
      target_audience: audArray.length > 0 ? audArray : ['adults'],
    });
    setShowEditCourse(true);
  }

  async function handleSaveCourse(e) {
    e.preventDefault();
    setSavingCourse(true);
    try {
      const { error } = await portalClient.database
        .from('courses')
        .update({
          title_ar: editCourseForm.title_ar,
          title_en: editCourseForm.title_en || null,
          title_fr: editCourseForm.title_fr || null,
          description_short: editCourseForm.description_short || null,
          description_long: editCourseForm.description_long || null,
          level: editCourseForm.level || null,
          status: editCourseForm.status,
          teaching_mode: editCourseForm.teaching_mode,
          target_audience: Array.isArray(editCourseForm.target_audience)
            ? (editCourseForm.target_audience.length > 0 ? editCourseForm.target_audience.join(',') : 'adults')
            : (editCourseForm.target_audience || 'adults'),
        })
        .eq('id', id);
      if (error) throw error;
      setShowEditCourse(false);
      load();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingCourse(false);
    }
  }

  function handleOpenAddGroup() {
    const coursePricing = parseGroupPricing(null, course);
    setGroupForm({
      group_name: '',
      teacher_id: '',
      start_date: '',
      end_date: '',
      days_of_week: [],
      session_time: '',
      session_duration_hours: 1.5,
      schedule_slots: [],
      total_sessions: '',
      location: '',
      min_students: 3,
      max_students: 15,
      enrollment_deadline: '',
      pricing_mode: coursePricing.pricingMode || 'age_tiered',
      adult_price: coursePricing.adultPrice || '',
      child_price: coursePricing.childPrice || '',
      age_threshold: coursePricing.ageThreshold || 14,
      price: coursePricing.adultPrice || '',
      currency: coursePricing.currency || 'DZD',
      installment_available: false,
      registration_fee: '',
      status: 'open',
    });
    setShowAddGroup(true);
  }

  async function handleSaveGroup(e) {
    e.preventDefault();
    if (groupHasConflict) {
      alert('لا يمكن حفظ المجموعة لوجود تعارض في جدول المعلم أو القاعة المختارة! يرجى مراجعة الأوقات.');
      return;
    }
    setSavingGroup(true);
    try {
      const effectiveSlots = groupForm.schedule_slots || [];
      const effectiveDays = effectiveSlots.length > 0 ? effectiveSlots.map(s => s.day) : groupForm.days_of_week;
      const effectiveTime = effectiveSlots[0]?.start_time || groupForm.session_time || null;
      const effectiveDuration = parseFloat(effectiveSlots[0]?.duration_hours || groupForm.session_duration_hours) || 1.5;

      const isAgeTiered = groupForm.pricing_mode === 'age_tiered';
      const effectiveAdultPrice = parseFloat(isAgeTiered ? (groupForm.adult_price || groupForm.price) : groupForm.price) || 0;
      const effectiveChildPrice = parseFloat(isAgeTiered ? (groupForm.child_price || effectiveAdultPrice) : effectiveAdultPrice) || 0;
      const effectiveThreshold = parseInt(groupForm.age_threshold, 10) || 14;

      const pricingMeta = serializeGroupPricing({
        isAgeTiered,
        adultPrice: effectiveAdultPrice,
        childPrice: effectiveChildPrice,
        ageThreshold: effectiveThreshold,
      });

      const payload = {
        course_id: id,
        teacher_id: groupForm.teacher_id || null,
        group_name: groupForm.group_name || `مجموعة جديدة`,
        start_date: groupForm.start_date || null,
        end_date: groupForm.end_date || null,
        days_of_week: effectiveDays,
        session_time: effectiveTime,
        session_duration_hours: effectiveDuration,
        schedule_slots: effectiveSlots,
        total_sessions: parseInt(groupForm.total_sessions) || 0,
        location: groupForm.location,
        min_students: parseInt(groupForm.min_students) || 3,
        max_students: parseInt(groupForm.max_students) || 15,
        enrollment_deadline: groupForm.enrollment_deadline || null,
        price: effectiveAdultPrice,
        currency: groupForm.currency,
        installment_available: groupForm.installment_available,
        registration_fee: parseFloat(groupForm.registration_fee) || 0,
        discount_info: pricingMeta,
        status: groupForm.status,
      };
      const { error } = await portalClient.database.from('course_groups').insert([payload]);
      if (error) throw error;
      setShowAddGroup(false);
      setGroupForm({ group_name:'',teacher_id:'',start_date:'',end_date:'',days_of_week:[],session_time:'',session_duration_hours:1.5,schedule_slots:[],total_sessions:'',location:'',min_students:3,max_students:15,enrollment_deadline:'',pricing_mode:'age_tiered',adult_price:'',child_price:'',age_threshold:14,price:'',currency:'DZD',installment_available:false,registration_fee:'',status:'open' });
      load();
    } catch (err) { alert(err.message); }
    finally { setSavingGroup(false); }
  }

  if (loading) return <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--ink-light)', fontFamily: "'Cairo',sans-serif" }}>جاري التحميل...</div>;
  if (!course) return <div style={{ padding: '4rem', textAlign: 'center', color: '#ef4444', fontFamily: "'Cairo',sans-serif" }}>لم يُعثر على الكورس</div>;

  const catSlug = course.course_categories?.slug;
  const statusCfg = STATUS_CFG[course.status] || STATUS_CFG.draft;
  const totalEnrolled = groups.reduce((a, g) => a + (g.enrolled_count || 0), 0);

  return (
    <div style={{ padding: '2rem', direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>

      {/* Back */}
      <button onClick={() => navigate('/portal/courses')}
        style={{ background: 'none', border: 'none', color: 'var(--gold)', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.85rem', padding: 0, marginBottom: 16 }}>
        <ChevronLeft size={16} /> العودة إلى الكورسات
      </button>

      {/* Course Header Card */}
      <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 16, padding: '1.5rem 2rem', marginBottom: '1.5rem', boxShadow: 'var(--shadow-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>{course.title_ar}</h1>
            <span style={{ padding: '3px 12px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700, background: statusCfg.bg, color: statusCfg.color, border: `1px solid ${statusCfg.border}` }}>{statusCfg.label}</span>
          </div>
          {course.title_en && <p style={{ margin: '0 0 6px', fontSize: '0.85rem', color: 'var(--ink-light)', direction: 'ltr' }}>{course.title_en}{course.title_fr ? ` / ${course.title_fr}` : ''}</p>}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
            {course.course_categories?.name_ar && <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(0,33,71,0.06)', color: 'var(--navy)' }}>{course.course_categories.name_ar}</span>}
            {course.course_subjects?.name_ar && <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(196,149,42,0.1)', color: 'var(--gold)' }}>{course.course_subjects.name_ar}</span>}
            {course.level && <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'var(--cream)', color: 'var(--ink-muted)', border: '1px solid var(--border)' }}>{course.level}</span>}
            {course.target_audience && (
              course.target_audience.split(',').map(rawAud => {
                const k = rawAud.trim();
                const label = AUDIENCE_LABELS[k] || k;
                const col = AUDIENCE_COLORS[k] || '#6b7280';
                return (
                  <span key={k} style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: `${col}15`, color: col, border: `1px solid ${col}30` }}>
                    {label}
                  </span>
                );
              })
            )}
            {course.teaching_mode && <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 600, background: 'var(--cream)', color: 'var(--ink-muted)', border: '1px solid var(--border)' }}>{course.teaching_mode === 'in_person' ? 'حضوري' : course.teaching_mode === 'online' ? 'أونلاين' : 'مدمج'}</span>}
            {course.certificate_granted && <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(22,163,74,0.08)', color: '#16a34a' }}>✓ شهادة إتمام</span>}
          </div>
          {course.description_short && <p style={{ margin: '10px 0 0', fontSize: '0.875rem', color: 'var(--ink-muted)', lineHeight: 1.6 }}>{course.description_short}</p>}
        </div>

        {/* KPI mini + Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.85rem' }}>
            {[
              { icon: <Layers size={18} />, val: groups.length, lbl: 'مجموعة' },
              { icon: <Users size={18} />, val: totalEnrolled, lbl: 'طالب مسجّل' },
            ].map((k, i) => (
              <div key={i} style={{ textAlign: 'center', background: 'var(--cream)', borderRadius: 10, padding: '0.75rem 1.25rem' }}>
                <div style={{ color: 'var(--gold)', marginBottom: 4 }}>{k.icon}</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)', lineHeight: 1 }}>{k.val}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600, marginTop: 2 }}>{k.lbl}</div>
              </div>
            ))}
          </div>

          {canManage && (
            <button
              onClick={handleOpenEditCourse}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '0.65rem 1.1rem', background: 'var(--cream)',
                border: '1px solid var(--border)', borderRadius: 10,
                color: 'var(--navy)', fontWeight: 700, cursor: 'pointer',
                fontFamily: 'inherit', fontSize: '0.85rem'
              }}
            >
              <Edit2 size={15} color="var(--gold)" /> تعديل الكورس
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 10, marginBottom: '1.25rem', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          {[['groups', `المجموعات (${groups.length})`], ['enrollments', `التسجيلات (${allEnrollments.length})`]].map(([key, lbl]) => (
            <button key={key} onClick={() => setActiveTab(key)}
              style={{ padding: '0.65rem 1.25rem', borderRadius: 9, border: '1px solid var(--border)', background: activeTab === key ? 'var(--navy)' : 'var(--white)', color: activeTab === key ? '#fff' : 'var(--navy)', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem', transition: 'all 0.15s' }}>
              {lbl}
            </button>
          ))}
        </div>
        {canManage && activeTab === 'groups' && (
          <button onClick={handleOpenAddGroup}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.65rem 1.25rem', background: 'var(--gold)', border: 'none', borderRadius: 9, color: '#fff', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem' }}>
            <Plus size={15} /> إنشاء مجموعة جديدة
          </button>
        )}
      </div>

      {/* ── GROUPS TAB ── */}
      {activeTab === 'groups' && (
        groups.length === 0 ? (
          <div style={{ background: 'var(--white)', border: '1px dashed var(--border)', borderRadius: 14, textAlign: 'center', padding: '3.5rem', color: 'var(--ink-light)' }}>
            <Calendar size={36} style={{ marginBottom: 10, opacity: 0.3 }} />
            <p style={{ margin: 0, fontWeight: 600 }}>لا توجد مجموعات بعد</p>
            {canManage && <button onClick={handleOpenAddGroup} style={{ marginTop: 14, padding: '0.6rem 1.5rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>إنشاء المجموعة الأولى</button>}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {groups.map(g => {
              const gStatus = STATUS_CFG[g.status] || STATUS_CFG.draft;
              const pct = g.max_students > 0 ? Math.min(100, Math.round((g.enrolled_count || 0) / g.max_students * 100)) : 0;
              return (
                <div key={g.id} style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem 1.5rem', boxShadow: 'var(--shadow-sm)', cursor: 'pointer', transition: 'box-shadow 0.15s' }}
                  onClick={() => navigate(`/portal/courses/${id}/groups/${g.id}`)}
                  onMouseEnter={e => e.currentTarget.style.boxShadow = 'var(--shadow-md)'}
                  onMouseLeave={e => e.currentTarget.style.boxShadow = 'var(--shadow-sm)'}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.85rem', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)', fontSize: '1rem' }}>{g.group_name || 'مجموعة غير مسماة'}</h3>
                      {g.academy_teachers?.full_name && <p style={{ margin: '3px 0 0', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>المعلم: <strong>{g.academy_teachers.full_name}</strong></p>}
                    </div>
                    <span style={{ padding: '3px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: gStatus.bg, color: gStatus.color, border: `1px solid ${gStatus.border}`, flexShrink: 0 }}>{gStatus.label}</span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))', gap: '0.6rem', fontSize: '0.82rem', color: 'var(--ink-muted)', marginBottom: '1rem' }}>
                    {((g.schedule_slots && g.schedule_slots.length > 0) || (g.days_of_week?.length > 0)) && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 5, gridColumn: '1 / -1' }}>
                        <Calendar size={13} style={{ color: 'var(--gold)', flexShrink: 0 }} />
                        {g.schedule_slots && g.schedule_slots.length > 0 ? (
                          <span>
                            {g.schedule_slots.map(s => `${DAYS_AR[s.day] || s.day_ar || s.day} (${s.start_time?.slice(0,5)})`).join(' • ')}
                          </span>
                        ) : (
                          <span>
                            {g.days_of_week.map(d => DAYS_AR[d] || d).join(' — ')}
                            {g.session_time && ` ${g.session_time.slice(0,5)}`}
                          </span>
                        )}
                      </span>
                    )}
                    {g.start_date && <span><strong>البدء:</strong> {new Date(g.start_date).toLocaleDateString('ar-DZ')}</span>}
                    {g.end_date && <span><strong>النهاية:</strong> {new Date(g.end_date).toLocaleDateString('ar-DZ')}</span>}
                    {(() => {
                      const grpPricing = parseGroupPricing(g, course);
                      return (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--navy)', fontWeight: 700, flexWrap: 'wrap' }}>
                          <DollarSign size={13} style={{ color: 'var(--gold)', flexShrink: 0 }} />
                          {grpPricing.isAgeTiered ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.78rem' }}>
                              <span style={{ color: '#059669', background: 'rgba(5,150,105,0.08)', padding: '2px 7px', borderRadius: 4, border: '1px solid rgba(5,150,105,0.2)' }}>
                                🧒 {grpPricing.childPrice.toLocaleString()} {g.currency} (&lt; {grpPricing.ageThreshold})
                              </span>
                              <span style={{ color: '#2563eb', background: 'rgba(37,99,235,0.08)', padding: '2px 7px', borderRadius: 4, border: '1px solid rgba(37,99,235,0.2)' }}>
                                🧑 {grpPricing.adultPrice.toLocaleString()} {g.currency} (≥ {grpPricing.ageThreshold})
                              </span>
                            </span>
                          ) : (
                            <span>{parseFloat(g.price || 0).toLocaleString()} {g.currency}</span>
                          )}
                        </span>
                      );
                    })()}
                  </div>

                  {/* Capacity bar */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ flex: 1, height: 6, background: '#e5e7eb', borderRadius: 100, overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: pct >= 100 ? '#ef4444' : pct >= 80 ? '#f59e0b' : '#16a34a', borderRadius: 100, transition: 'width 0.4s' }} />
                    </div>
                    <span style={{
                      fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 100,
                      background: (g.enrolled_count || 0) >= (g.min_students || 3) ? 'rgba(22,163,74,0.1)' : 'rgba(245,158,11,0.1)',
                      color: (g.enrolled_count || 0) >= (g.min_students || 3) ? '#16a34a' : '#b45309',
                      whiteSpace: 'nowrap'
                    }}>
                      {(g.enrolled_count || 0) >= (g.min_students || 3) ? '🟢 مكتمل النصاب' : `⏳ بانتظار النصاب (${g.enrolled_count || 0}/${g.min_students || 3})`}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', whiteSpace: 'nowrap', fontWeight: 600 }}>
                      {g.enrolled_count || 0}/{g.max_students} مقعد
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* ── ENROLLMENTS TAB ── */}
      {activeTab === 'enrollments' && (
        allEnrollments.length === 0 ? (
          <div style={{ background: 'var(--white)', border: '1px dashed var(--border)', borderRadius: 14, textAlign: 'center', padding: '3.5rem', color: 'var(--ink-light)' }}>
            <Users size={36} style={{ marginBottom: 10, opacity: 0.3 }} />
            <p style={{ margin: 0 }}>لا توجد تسجيلات بعد</p>
          </div>
        ) : (
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ background: 'var(--cream)', borderBottom: '1px solid var(--border)' }}>
                    {[
                      'اسم الطالب',
                      ...(canViewPhoneNumbers ? ['الهاتف'] : []),
                      'المجموعة',
                      'الحالة',
                      ...(canViewFinances ? ['حالة الدفع'] : []),
                      'تاريخ التسجيل',
                      'مسجّل بواسطة'
                    ].map(h => (
                      <th key={h} style={{ padding: '0.85rem 1rem', textAlign: 'right', color: 'var(--ink-muted)', fontWeight: 600, fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {allEnrollments.map(e => (
                    <tr key={e.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'var(--navy)' }}>{e.student_name}</td>
                      {canViewPhoneNumbers && (
                        <td style={{ padding: '0.85rem 1rem', direction: 'ltr', color: 'var(--ink-muted)', fontSize: '0.82rem' }}>{e.student_phone || '—'}</td>
                      )}
                      <td style={{ padding: '0.85rem 1rem', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{e.course_groups?.group_name || '—'}</td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: `${ENROLL_STATUS[e.status]?.color}15`, color: ENROLL_STATUS[e.status]?.color, border: `1px solid ${ENROLL_STATUS[e.status]?.color}30` }}>
                          {ENROLL_STATUS[e.status]?.label || e.status}
                        </span>
                      </td>
                      {canViewFinances && (
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: `${PAY_STATUS[e.payment_status]?.color}15`, color: PAY_STATUS[e.payment_status]?.color }}>
                            {PAY_STATUS[e.payment_status]?.label || e.payment_status}
                          </span>
                        </td>
                      )}
                      <td style={{ padding: '0.85rem 1rem', fontSize: '0.78rem', color: 'var(--ink-light)' }}>{e.enrollment_date ? new Date(e.enrollment_date).toLocaleDateString('ar-DZ') : '—'}</td>
                      <td style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{e.enrolled_by || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* ── ADD GROUP MODAL ── */}
      {showAddGroup && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 600, maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem', boxShadow: 'var(--shadow-md)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)', fontSize: '1.1rem' }}>إنشاء مجموعة جديدة</h3>
              <button onClick={() => setShowAddGroup(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveGroup} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>اسم المجموعة *</label>
                  <input required style={IS} value={groupForm.group_name} onChange={e => setGF('group_name', e.target.value)} placeholder="مجموعة الاثنين صباحاً" />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>المعلم</label>
                  <select style={IS} value={groupForm.teacher_id} onChange={e => setGF('teacher_id', e.target.value)}>
                    <option value="">اختر المعلم...</option>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>تاريخ البداية</label>
                  <input type="date" style={{ ...IS, direction: 'ltr' }} value={groupForm.start_date} onChange={e => setGF('start_date', e.target.value)} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>تاريخ النهاية</label>
                  <input type="date" style={{ ...IS, direction: 'ltr' }} value={groupForm.end_date} onChange={e => setGF('end_date', e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>المكان / القاعة / الرابط</label>
                  <input
                    style={IS}
                    value={groupForm.location}
                    onChange={e => setGF('location', e.target.value)}
                    placeholder="اختر القاعة أو اكتب اسماً..."
                    list="course-profile-classrooms-list"
                  />
                  <datalist id="course-profile-classrooms-list">
                    {classrooms.map(c => (
                      <option key={c.id} value={c.room_name} label={`${c.room_name} (${c.building_floor || ''} - سعة ${c.capacity})`} />
                    ))}
                  </datalist>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>عدد الحصص</label>
                  <input type="number" min={1} style={IS} value={groupForm.total_sessions} onChange={e => setGF('total_sessions', e.target.value)} />
                </div>
              </div>

              <div>
                <ScheduleSlotsEditor
                  slots={groupForm.schedule_slots}
                  onChange={(newSlots) => {
                    setGroupForm(prev => ({
                      ...prev,
                      schedule_slots: newSlots,
                      days_of_week: newSlots.map(s => s.day),
                      session_time: newSlots[0]?.start_time || prev.session_time,
                      session_duration_hours: newSlots[0]?.duration_hours || prev.session_duration_hours,
                    }));
                  }}
                  teacherId={groupForm.teacher_id}
                  teacherName={teachers.find(t => t.id === groupForm.teacher_id)?.full_name || ''}
                  location={groupForm.location}
                  startDate={groupForm.start_date}
                  endDate={groupForm.end_date}
                  onConflictChange={(hasConflict, conflicts) => {
                    setGroupHasConflict(hasConflict);
                    setGroupConflicts(conflicts);
                  }}
                  isRtl={true}
                  lang="ar"
                  defaultDuration={parseFloat(groupForm.session_duration_hours) || 1.5}
                />
              </div>
              {/* Group Pricing Mode */}
              <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '0.85rem', border: '1px solid var(--border)' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 8 }}>
                  💰 نظام تسعير المجموعة
                </label>
                <div style={{ display: 'flex', gap: 16, marginBottom: 10, flexWrap: 'wrap' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="profile_grp_pricing_mode"
                      value="age_tiered"
                      checked={groupForm.pricing_mode === 'age_tiered'}
                      onChange={() => setGF('pricing_mode', 'age_tiered')}
                      style={{ accentColor: 'var(--gold)' }}
                    />
                    تسعير مرن حسب العمر (صغار / كبار)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="profile_grp_pricing_mode"
                      value="standard"
                      checked={groupForm.pricing_mode === 'standard'}
                      onChange={() => setGF('pricing_mode', 'standard')}
                      style={{ accentColor: 'var(--gold)' }}
                    />
                    سعر موحد لجميع الأعمار
                  </label>
                </div>

                {groupForm.pricing_mode === 'age_tiered' ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8 }}>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>سعر الصغار (&lt; الحد)</label>
                      <input type="number" min={0} style={{ ...IS, background: '#fff' }} value={groupForm.child_price} onChange={e => setGF('child_price', e.target.value)} placeholder="12000" />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>سعر الكبار (≥ الحد)</label>
                      <input type="number" min={0} style={{ ...IS, background: '#fff' }} value={groupForm.adult_price} onChange={e => { setGF('adult_price', e.target.value); setGF('price', e.target.value); }} placeholder="15000" />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>الحد الفاصل (سنة)</label>
                      <input type="number" min={1} max={60} style={{ ...IS, background: '#fff' }} value={groupForm.age_threshold} onChange={e => setGF('age_threshold', e.target.value)} placeholder="14" />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>السعر الموحد (د.ج)</label>
                    <input type="number" min={0} style={{ ...IS, background: '#fff' }} value={groupForm.price} onChange={e => setGF('price', e.target.value)} placeholder="15000" />
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>الحد الأقصى للطلاب</label>
                  <input type="number" min={1} style={IS} value={groupForm.max_students} onChange={e => setGF('max_students', e.target.value)} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>الحد الأدنى للطلاب</label>
                  <input type="number" min={1} style={IS} value={groupForm.min_students} onChange={e => setGF('min_students', e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
                <button type="submit" disabled={savingGroup} style={{ flex: 1, padding: '0.75rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: savingGroup ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
                  {savingGroup ? 'جاري الحفظ...' : 'حفظ المجموعة'}
                </button>
                <button type="button" onClick={() => setShowAddGroup(false)} style={{ padding: '0.75rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer' }}>إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── EDIT COURSE MODAL ── */}
      {showEditCourse && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 550, maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem', boxShadow: 'var(--shadow-md)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)', fontSize: '1.1rem' }}>تعديل بيانات الكورس</h3>
              <button onClick={() => setShowEditCourse(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveCourse} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>اسم الكورس *</label>
                <input
                  required
                  style={IS}
                  value={editCourseForm.title_ar}
                  onChange={e => setEditCourseForm(p => ({
                    ...p,
                    title_ar: e.target.value,
                    title_en: e.target.value,
                    title_fr: e.target.value
                  }))}
                />
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>المستوى</label>
                  <input style={IS} value={editCourseForm.level} onChange={e => setEditCourseForm(p => ({ ...p, level: e.target.value }))} placeholder="مثال: B1 أو مبتدئ" />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>حالة الكورس</label>
                  <select style={IS} value={editCourseForm.status} onChange={e => setEditCourseForm(p => ({ ...p, status: e.target.value }))}>
                    <option value="draft">مسودة</option>
                    <option value="open">مفتوح للمجموعات</option>
                    <option value="full">مكتمِـل</option>
                    <option value="closed">مغلق</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>طريقة التدريس</label>
                <select style={IS} value={editCourseForm.teaching_mode} onChange={e => setEditCourseForm(p => ({ ...p, teaching_mode: e.target.value }))}>
                  <option value="in_person">حضوري</option>
                  <option value="online">أونلاين</option>
                  <option value="hybrid">مدمج</option>
                </select>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)' }}>الفئة المستهدفة</label>
                  <span style={{ fontSize: '0.7rem', color: 'var(--ink-light)' }}>(يمكن اختيار أكثر من فئة)</span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {AUDIENCE_OPTIONS.map(aud => {
                    const curList = Array.isArray(editCourseForm.target_audience)
                      ? editCourseForm.target_audience
                      : (typeof editCourseForm.target_audience === 'string' && editCourseForm.target_audience.trim()
                          ? editCourseForm.target_audience.split(',').map(s => s.trim())
                          : ['adults']);
                    const isSel = curList.includes(aud.key);
                    return (
                      <button
                        key={aud.key}
                        type="button"
                        onClick={() => {
                          let next;
                          if (isSel) {
                            next = curList.length > 1 ? curList.filter(k => k !== aud.key) : curList;
                          } else {
                            next = [...curList, aud.key];
                          }
                          setEditCourseForm(p => ({ ...p, target_audience: next }));
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '0.45rem 0.8rem',
                          borderRadius: 8,
                          border: isSel ? '1.5px solid var(--gold)' : '1px solid var(--border)',
                          background: isSel ? 'rgba(196,149,42,0.12)' : 'var(--cream)',
                          color: isSel ? 'var(--navy)' : 'var(--ink-muted)',
                          fontWeight: isSel ? 700 : 500,
                          fontSize: '0.78rem',
                          fontFamily: 'inherit',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <span style={{
                          width: 14, height: 14, borderRadius: 3,
                          border: isSel ? '1.5px solid var(--gold)' : '1px solid var(--border)',
                          background: isSel ? 'var(--gold)' : 'var(--white)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: '#fff', flexShrink: 0,
                        }}>
                          {isSel && <Check size={10} strokeWidth={3} />}
                        </span>
                        <span>{aud.icon}</span>
                        <span>{aud.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>وصف مختصر</label>
                <input style={IS} value={editCourseForm.description_short} onChange={e => setEditCourseForm(p => ({ ...p, description_short: e.target.value }))} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>وصف مفصل</label>
                <textarea style={{ ...IS, minHeight: 80, resize: 'vertical' }} value={editCourseForm.description_long} onChange={e => setEditCourseForm(p => ({ ...p, description_long: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
                <button type="submit" disabled={savingCourse} style={{ flex: 1, padding: '0.75rem', background: 'var(--navy)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: savingCourse ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
                  {savingCourse ? 'جاري الحفظ...' : 'تحديث البيانات'}
                </button>
                <button type="button" onClick={() => setShowEditCourse(false)} style={{ padding: '0.75rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer' }}>إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
