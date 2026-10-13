import React, { useEffect, useState } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Plus, Users, Calendar, DollarSign, Check, X, Search, UserCheck, Edit2 } from 'lucide-react';
import ScheduleSlotsEditor from '../../components/scheduling/ScheduleSlotsEditor';
import { DAYS_KEY_MAP } from '../../utils/scheduleConflictEngine';

const DAYS_AR = { sunday:'الأحد', monday:'الاثنين', tuesday:'الثلاثاء', wednesday:'الأربعاء', thursday:'الخميس', friday:'الجمعة', saturday:'السبت' };
const DAYS_ALL = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const ENROLL_STATUS = { pending:'بانتظار التأكيد', confirmed:'مؤكد', cancelled:'ملغى' };
const ENROLL_COLORS = { pending:'#f59e0b', confirmed:'#16a34a', cancelled:'#ef4444' };
const PAY_STATUS = { unpaid:'لم يُدفع', partial:'دفع جزئي', paid:'مدفوع' };

const IS = {
  width: '100%', boxSizing: 'border-box',
  padding: '0.65rem 0.9rem', borderRadius: 8,
  border: '1px solid var(--border)', background: 'var(--cream)',
  fontSize: '0.875rem', fontFamily: "'Cairo','Segoe UI',sans-serif", outline: 'none',
};

export default function CourseGroupDetail() {
  const { id: courseId, gid } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const canManage = ['admin', 'receptionist'].includes(profile?.role);

  const [group, setGroup] = useState(null);
  const [course, setCourse] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showEditGroup, setShowEditGroup] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingGroupEdit, setSavingGroupEdit] = useState(false);

  // Conflicts
  const [editHasConflict, setEditHasConflict] = useState(false);
  const [editConflicts, setEditConflicts] = useState([]);

  const [editGroupForm, setEditGroupForm] = useState({
    group_name: '', teacher_id: '',
    start_date: '', end_date: '',
    days_of_week: [], session_time: '', session_duration_hours: 1.5,
    schedule_slots: [],
    total_sessions: '', location: '',
    min_students: 3, max_students: 15,
    price: '', currency: 'DZD', status: 'open',
  });

  // Enrollment form
  const [eForm, setEForm] = useState({
    search: '', studentId: null,
    student_name: '', student_phone: '',
    guardian_name: '', guardian_phone: '',
    status: 'confirmed', payment_status: 'unpaid', notes: '',
  });
  const [studentSuggestions, setStudentSuggestions] = useState([]);
  const [guardianRequired, setGuardianRequired] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [{ data: g }, { data: c }, { data: t }, { data: cls }] = await Promise.all([
        portalClient.database.from('course_groups')
          .select('*, academy_teachers(full_name), courses(title_ar, extra_fields, course_categories(slug))')
          .eq('id', gid).single(),
        portalClient.database.from('courses').select('title_ar, extra_fields, course_categories(slug)').eq('id', courseId).single(),
        portalClient.database.from('academy_teachers').select('id, full_name').eq('status','active').order('full_name'),
        portalClient.database.from('academy_classrooms').select('*').order('room_name'),
      ]);
      setGroup(g);
      setCourse(c);
      setTeachers(t || []);
      setClassrooms(cls || []);

      // check if guardian is required
      const extra = (g?.courses?.extra_fields || c?.extra_fields || {});
      setGuardianRequired(!!extra.guardian_required);

      const { data: enr } = await portalClient.database
        .from('course_enrollments').select('*').eq('group_id', gid).order('created_at', { ascending: false });
      setEnrollments(enr || []);
    } catch (e) { console.warn(e); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [gid]);

  function handleOpenEditGroup() {
    let initialSlots = [];
    if (Array.isArray(group?.schedule_slots) && group.schedule_slots.length > 0) {
      initialSlots = group.schedule_slots;
    } else if (Array.isArray(group?.days_of_week) && group.days_of_week.length > 0) {
      initialSlots = group.days_of_week.map(d => ({
        day: d,
        start_time: group.session_time || '09:00',
        duration_hours: group.session_duration_hours || 1.5,
        day_ar: DAYS_KEY_MAP[d]?.ar || d,
      }));
    }

    setEditGroupForm({
      group_name: group.group_name || '',
      teacher_id: group.teacher_id || '',
      start_date: group.start_date || '',
      end_date: group.end_date || '',
      days_of_week: group.days_of_week || [],
      session_time: group.session_time || '',
      session_duration_hours: group.session_duration_hours || 1.5,
      schedule_slots: initialSlots,
      total_sessions: group.total_sessions || '',
      location: group.location || '',
      min_students: group.min_students || 3,
      max_students: group.max_students || 15,
      price: group.price || '',
      currency: group.currency || 'DZD',
      status: group.status || 'open',
    });
    setShowEditGroup(true);
  }

  const toggleDayEdit = (day) => setEditGroupForm(prev => ({
    ...prev,
    days_of_week: prev.days_of_week.includes(day)
      ? prev.days_of_week.filter(d => d !== day)
      : [...prev.days_of_week, day]
  }));

  async function handleSaveGroupEdit(e) {
    e.preventDefault();
    if (editHasConflict) {
      alert('لا يمكن حفظ التعديل لوجود تعارض في جدول المعلم أو القاعة المختارة! يرجى مراجعة الأوقات.');
      return;
    }
    setSavingGroupEdit(true);
    try {
      const effectiveSlots = editGroupForm.schedule_slots || [];
      const effectiveDays = effectiveSlots.length > 0 ? effectiveSlots.map(s => s.day) : editGroupForm.days_of_week;
      const effectiveTime = effectiveSlots[0]?.start_time || editGroupForm.session_time || null;
      const effectiveDuration = parseFloat(effectiveSlots[0]?.duration_hours || editGroupForm.session_duration_hours) || 1.5;

      const payload = {
        group_name: editGroupForm.group_name,
        teacher_id: editGroupForm.teacher_id || null,
        start_date: editGroupForm.start_date || null,
        end_date: editGroupForm.end_date || null,
        days_of_week: effectiveDays,
        session_time: effectiveTime,
        session_duration_hours: effectiveDuration,
        schedule_slots: effectiveSlots,
        total_sessions: parseInt(editGroupForm.total_sessions) || 0,
        location: editGroupForm.location || null,
        min_students: parseInt(editGroupForm.min_students) || 3,
        max_students: parseInt(editGroupForm.max_students) || 15,
        price: parseFloat(editGroupForm.price) || 0,
        currency: editGroupForm.currency,
        status: editGroupForm.status,
      };
      const { error } = await portalClient.database
        .from('course_groups')
        .update(payload)
        .eq('id', gid);
      if (error) throw error;
      setShowEditGroup(false);
      load();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingGroupEdit(false);
    }
  }

  // Student search autocomplete
  async function searchStudents(q) {
    if (!q || q.length < 2) { setStudentSuggestions([]); return; }
    const { data } = await portalClient.database.from('academy_students')
      .select('id, full_name, phone, guardian_name, guardian_phone')
      .or(`full_name.ilike.%${q}%,phone.ilike.%${q}%`)
      .limit(6);
    setStudentSuggestions(data || []);
  }

  function pickStudent(s) {
    setEForm(prev => ({
      ...prev,
      studentId: s.id,
      student_name: s.full_name || '',
      student_phone: s.phone || '',
      // Auto-fill guardian from emergency contact
      guardian_name: s.guardian_name || '',
      guardian_phone: s.guardian_phone || '',
      search: s.full_name,
    }));
    setStudentSuggestions([]);
  }

  async function handleEnroll(e) {
    e.preventDefault();
    if (!eForm.student_name) { alert('يرجى إدخال أو اختيار اسم الطالب'); return; }
    setSaving(true);
    try {
      const payload = {
        group_id: gid,
        student_id: eForm.studentId || null,
        student_name: eForm.student_name,
        student_phone: eForm.student_phone,
        guardian_name: eForm.guardian_name,
        guardian_phone: eForm.guardian_phone,
        status: eForm.status,
        payment_status: eForm.payment_status,
        notes: eForm.notes,
        enrolled_by: profile?.full_name || 'موظف',
      };
      const { error } = await portalClient.database.from('course_enrollments').insert([payload]);
      if (error) throw error;

      // increment enrolled_count
      await portalClient.database.from('course_groups')
        .update({ enrolled_count: (group?.enrolled_count || 0) + 1 })
        .eq('id', gid);

      setShowEnrollModal(false);
      setEForm({ search:'', studentId:null, student_name:'', student_phone:'', guardian_name:'', guardian_phone:'', status:'confirmed', payment_status:'unpaid', notes:'' });
      load();
    } catch (err) { alert(err.message); }
    finally { setSaving(false); }
  }

  async function changeEnrollStatus(enrollId, status) {
    await portalClient.database.from('course_enrollments').update({ status }).eq('id', enrollId);
    load();
  }

  if (loading) return <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--ink-light)', fontFamily: "'Cairo',sans-serif" }}>جاري التحميل...</div>;
  if (!group) return <div style={{ padding: '4rem', textAlign: 'center', color: '#ef4444', fontFamily: "'Cairo',sans-serif" }}>لم يُعثر على المجموعة</div>;

  const pct = group.max_students > 0 ? Math.min(100, Math.round((group.enrolled_count || 0) / group.max_students * 100)) : 0;
  const totalHours = (group.session_duration_hours || 0) * (group.total_sessions || 0);

  return (
    <div style={{ padding: '2rem', direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>

      {/* Back nav */}
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: 16, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
        <button onClick={() => navigate('/portal/courses')} style={{ background: 'none', border: 'none', color: 'var(--gold)', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700, fontSize: '0.82rem', padding: 0 }}>الكورسات</button>
        <ChevronLeft size={13} />
        <button onClick={() => navigate(`/portal/courses/${courseId}`)} style={{ background: 'none', border: 'none', color: 'var(--gold)', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700, fontSize: '0.82rem', padding: 0 }}>
          {group.courses?.title_ar || 'الكورس'}
        </button>
        <ChevronLeft size={13} />
        <span>{group.group_name}</span>
      </div>

      {/* Group Header */}
      <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 16, padding: '1.5rem', marginBottom: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy)' }}>{group.group_name}</h1>
            {group.academy_teachers?.full_name && (
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                المعلم: <strong style={{ color: 'var(--navy)' }}>{group.academy_teachers.full_name}</strong>
              </p>
            )}
          </div>
          {canManage && (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button onClick={handleOpenEditGroup}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.65rem 1.1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, color: 'var(--navy)', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem' }}>
                <Edit2 size={15} color="var(--gold)" /> تعديل المجموعة والمعلم
              </button>
              <button onClick={() => setShowEnrollModal(true)}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.65rem 1.25rem', background: 'var(--gold)', border: 'none', borderRadius: 9, color: '#fff', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem' }}>
                <Plus size={15} /> تسجيل طالب جديد
              </button>
            </div>
          )}
        </div>

        {/* Info grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: '0.75rem', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
          {[
            group.schedule_slots && group.schedule_slots.length > 0 ? {
              label: 'مواعيد الحصص الأسبوعية',
              val: group.schedule_slots.map(s => `${DAYS_AR[s.day] || s.day_ar || s.day} (${s.start_time?.slice(0,5)})`).join(' • ')
            } : {
              label: 'الأيام',
              val: group.days_of_week?.map(d => DAYS_AR[d] || d).join('، ') || '—'
            },
            ...(group.schedule_slots && group.schedule_slots.length > 0 ? [] : [{
              label: 'الوقت',
              val: group.session_time ? group.session_time.slice(0,5) : '—'
            }]),
            { label: 'البداية', val: group.start_date ? new Date(group.start_date).toLocaleDateString('ar-DZ') : '—' },
            { label: 'النهاية', val: group.end_date ? new Date(group.end_date).toLocaleDateString('ar-DZ') : '—' },
            { label: 'المكان', val: group.location || '—' },
            { label: 'مدة الحصة', val: `${group.session_duration_hours} ساعة` },
            { label: 'عدد الحصص', val: group.total_sessions || '—' },
            { label: 'إجمالي الساعات', val: totalHours > 0 ? `${totalHours} ساعة` : '—' },
            { label: 'السعر', val: group.price > 0 ? `${parseFloat(group.price).toLocaleString()} ${group.currency}` : 'مجاني' },
            { label: 'رسوم التسجيل', val: group.registration_fee > 0 ? `${parseFloat(group.registration_fee).toLocaleString()} ${group.currency}` : '—' },
          ].map(({ label, val }) => (
            <div key={label} style={{ background: 'var(--cream)', borderRadius: 8, padding: '0.6rem 0.85rem' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--ink-light)', fontWeight: 600, marginBottom: 2 }}>{label}</div>
              <div style={{ fontWeight: 700, color: 'var(--navy)' }}>{val}</div>
            </div>
          ))}
        </div>

        {/* Capacity progress */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--ink-muted)', marginBottom: 6, fontWeight: 600 }}>
            <span>سعة المجموعة</span>
            <span>{group.enrolled_count || 0} / {group.max_students} مقعد ({pct}%)</span>
          </div>
          <div style={{ height: 10, background: '#e5e7eb', borderRadius: 100, overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: pct >= 100 ? '#ef4444' : pct >= 80 ? '#f59e0b' : '#16a34a', borderRadius: 100, transition: 'width 0.4s' }} />
          </div>
        </div>
      </div>

      {/* Enrollments List */}
      <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' }}>
        <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontWeight: 800, fontSize: '1rem', color: 'var(--navy)' }}>قائمة المسجّلين ({enrollments.length})</h3>
        </div>
        {enrollments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--ink-light)' }}>
            <Users size={32} style={{ marginBottom: 8, opacity: 0.3 }} />
            <p style={{ margin: 0 }}>لا يوجد طلاب مسجّلون بعد</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ background: 'var(--cream)', borderBottom: '1px solid var(--border)' }}>
                  {['اسم الطالب', 'الهاتف', 'ولي الأمر', 'حالة التسجيل', 'حالة الدفع', 'تاريخ التسجيل', 'إجراءات'].map(h => (
                    <th key={h} style={{ padding: '0.85rem 1rem', textAlign: 'right', color: 'var(--ink-muted)', fontWeight: 600, fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {enrollments.map(e => (
                  <tr key={e.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'var(--navy)' }}>{e.student_name}</td>
                    <td style={{ padding: '0.85rem 1rem', direction: 'ltr', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{e.student_phone || '—'}</td>
                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                      {e.guardian_name ? <span><strong>{e.guardian_name}</strong><br /><small style={{ direction: 'ltr' }}>{e.guardian_phone}</small></span> : '—'}
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: `${ENROLL_COLORS[e.status]}15`, color: ENROLL_COLORS[e.status], border: `1px solid ${ENROLL_COLORS[e.status]}30` }}>
                        {ENROLL_STATUS[e.status] || e.status}
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                      {PAY_STATUS[e.payment_status] || e.payment_status}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.78rem', color: 'var(--ink-light)' }}>{e.enrollment_date ? new Date(e.enrollment_date).toLocaleDateString('ar-DZ') : '—'}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      {e.status === 'pending' && canManage && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button onClick={() => changeEnrollStatus(e.id, 'confirmed')}
                            style={{ padding: '3px 10px', borderRadius: 6, border: 'none', background: 'rgba(22,163,74,0.1)', color: '#16a34a', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700 }}>تأكيد</button>
                          <button onClick={() => changeEnrollStatus(e.id, 'cancelled')}
                            style={{ padding: '3px 10px', borderRadius: 6, border: 'none', background: 'rgba(239,68,68,0.1)', color: '#ef4444', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700 }}>إلغاء</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── ENROLLMENT MODAL ── */}
      {showEnrollModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 500, maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem', boxShadow: 'var(--shadow-md)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)' }}>تسجيل طالب في المجموعة</h3>
              <button onClick={() => setShowEnrollModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleEnroll} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>

              {/* Student search */}
              <div style={{ position: 'relative' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>البحث عن طالب موجود في السجل</label>
                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-light)' }} />
                  <input
                    style={{ ...IS, paddingRight: '2.2rem' }}
                    placeholder="ابحث بالاسم أو الهاتف..."
                    value={eForm.search}
                    onChange={e => { setEForm(p => ({ ...p, search: e.target.value, studentId: null })); searchStudents(e.target.value); }}
                  />
                </div>
                {studentSuggestions.length > 0 && (
                  <div style={{ position: 'absolute', zIndex: 10, top: '100%', right: 0, left: 0, background: '#fff', border: '1px solid var(--border)', borderRadius: 8, boxShadow: 'var(--shadow-md)', overflow: 'hidden' }}>
                    {studentSuggestions.map(s => (
                      <div key={s.id} onClick={() => pickStudent(s)}
                        style={{ padding: '0.65rem 1rem', cursor: 'pointer', borderBottom: '1px solid var(--border)', fontSize: '0.85rem', transition: 'background 0.1s' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--cream)'}
                        onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                        <strong>{s.full_name}</strong> <span style={{ color: 'var(--ink-muted)', fontSize: '0.78rem', direction: 'ltr' }}>{s.phone}</span>
                        {eForm.studentId === s.id && <UserCheck size={14} style={{ float: 'left', color: '#16a34a', marginTop: 2 }} />}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {eForm.studentId && (
                <div style={{ background: 'rgba(22,163,74,0.07)', border: '1px solid rgba(22,163,74,0.2)', borderRadius: 8, padding: '0.5rem 0.85rem', fontSize: '0.82rem', color: '#16a34a', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Check size={14} /> جاري التسجيل بمعلومات الطالب من السجل
                </div>
              )}

              <div style={{ height: 1, background: 'var(--border)', margin: '0.25rem 0' }} />
              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--ink-light)', fontWeight: 600 }}>— أو أدخل بيانات يدوياً —</p>

              <div style={{ display: 'flex', gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>اسم الطالب *</label>
                  <input required style={IS} value={eForm.student_name} onChange={e => setEForm(p => ({ ...p, student_name: e.target.value }))} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>رقم الهاتف</label>
                  <input style={{ ...IS, direction: 'ltr' }} value={eForm.student_phone} onChange={e => setEForm(p => ({ ...p, student_phone: e.target.value }))} />
                </div>
              </div>

              {/* Guardian (auto-filled or required for school support) */}
              {(guardianRequired || eForm.guardian_name) && (
                <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '0.85rem', border: '1px solid var(--border)' }}>
                  <p style={{ margin: '0 0 0.65rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)' }}>
                    {guardianRequired ? '⚠️ بيانات ولي الأمر (إلزامي لهذا الكورس)' : 'بيانات ولي الأمر (اختياري)'}
                  </p>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>اسم ولي الأمر</label>
                      <input required={guardianRequired} style={IS} value={eForm.guardian_name} onChange={e => setEForm(p => ({ ...p, guardian_name: e.target.value }))} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>هاتف ولي الأمر</label>
                      <input required={guardianRequired} style={{ ...IS, direction: 'ltr' }} value={eForm.guardian_phone} onChange={e => setEForm(p => ({ ...p, guardian_phone: e.target.value }))} />
                    </div>
                  </div>
                </div>
              )}

              {!guardianRequired && !eForm.guardian_name && (
                <button type="button" onClick={() => setEForm(p => ({ ...p, guardian_name: ' ' }))}
                  style={{ alignSelf: 'flex-start', background: 'none', border: '1px dashed var(--border)', borderRadius: 7, padding: '4px 12px', fontSize: '0.75rem', color: 'var(--ink-muted)', cursor: 'pointer' }}>
                  + إضافة بيانات ولي الأمر
                </button>
              )}

              <div style={{ display: 'flex', gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>حالة التسجيل</label>
                  <select style={IS} value={eForm.status} onChange={e => setEForm(p => ({ ...p, status: e.target.value }))}>
                    <option value="confirmed">مؤكد</option>
                    <option value="pending">بانتظار التأكيد</option>
                    <option value="cancelled">ملغى</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>حالة الدفع</label>
                  <select style={IS} value={eForm.payment_status} onChange={e => setEForm(p => ({ ...p, payment_status: e.target.value }))}>
                    <option value="unpaid">لم يُدفع بعد</option>
                    <option value="partial">دفع جزئي</option>
                    <option value="paid">مدفوع بالكامل</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>ملاحظات</label>
                <textarea style={{ ...IS, minHeight: 60, resize: 'vertical' }} value={eForm.notes} onChange={e => setEForm(p => ({ ...p, notes: e.target.value }))} placeholder="أي ملاحظات إضافية..." />
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: '0.5rem' }}>
                <button type="submit" disabled={saving} style={{ flex: 1, padding: '0.75rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', opacity: saving ? 0.7 : 1 }}>
                  {saving ? 'جاري التسجيل...' : 'تأكيد التسجيل'}
                </button>
                <button type="button" onClick={() => setShowEnrollModal(false)} style={{ padding: '0.75rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer' }}>إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── EDIT GROUP MODAL ── */}
      {showEditGroup && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 600, maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem', boxShadow: 'var(--shadow-md)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)', fontSize: '1.1rem' }}>تعديل تفاصيل المجموعة والمعلم</h3>
              <button onClick={() => setShowEditGroup(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveGroupEdit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>اسم المجموعة *</label>
                  <input required style={IS} value={editGroupForm.group_name} onChange={e => setEditGroupForm(p => ({ ...p, group_name: e.target.value }))} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>المعلم المخصص</label>
                  <select style={IS} value={editGroupForm.teacher_id} onChange={e => setEditGroupForm(p => ({ ...p, teacher_id: e.target.value }))}>
                    <option value="">بدون معلم محدد حالياً</option>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>حالة المجموعة</label>
                  <select style={IS} value={editGroupForm.status} onChange={e => setEditGroupForm(p => ({ ...p, status: e.target.value }))}>
                    <option value="open">مفتوحة للتسجيل</option>
                    <option value="full">مكتمِـلة</option>
                    <option value="closed">مغلقة / انتهت</option>
                    <option value="draft">مسودة</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>المكان / القاعة / رابط</label>
                  <input
                    style={IS}
                    value={editGroupForm.location}
                    onChange={e => setEditGroupForm(p => ({ ...p, location: e.target.value }))}
                    placeholder="اختر القاعة أو اكتب اسماً..."
                    list="edit-group-classrooms-list"
                  />
                  <datalist id="edit-group-classrooms-list">
                    {classrooms.map(c => (
                      <option key={c.id} value={c.room_name} label={`${c.room_name} (${c.building_floor || ''} - سعة ${c.capacity})`} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>تاريخ البداية</label>
                  <input type="date" style={{ ...IS, direction: 'ltr' }} value={editGroupForm.start_date} onChange={e => setEditGroupForm(p => ({ ...p, start_date: e.target.value }))} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>تاريخ النهاية</label>
                  <input type="date" style={{ ...IS, direction: 'ltr' }} value={editGroupForm.end_date} onChange={e => setEditGroupForm(p => ({ ...p, end_date: e.target.value }))} />
                </div>
              </div>

              <div>
                <ScheduleSlotsEditor
                  slots={editGroupForm.schedule_slots}
                  onChange={(newSlots) => {
                    setEditGroupForm(prev => ({
                      ...prev,
                      schedule_slots: newSlots,
                      days_of_week: newSlots.map(s => s.day),
                      session_time: newSlots[0]?.start_time || prev.session_time,
                      session_duration_hours: newSlots[0]?.duration_hours || prev.session_duration_hours,
                    }));
                  }}
                  teacherId={editGroupForm.teacher_id}
                  teacherName={teachers.find(t => t.id === editGroupForm.teacher_id)?.full_name || ''}
                  location={editGroupForm.location}
                  startDate={editGroupForm.start_date}
                  endDate={editGroupForm.end_date}
                  excludeGroupId={gid}
                  onConflictChange={(hasConflict, conflicts) => {
                    setEditHasConflict(hasConflict);
                    setEditConflicts(conflicts);
                  }}
                  isRtl={true}
                  lang="ar"
                  defaultDuration={parseFloat(editGroupForm.session_duration_hours) || 1.5}
                />
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>السعر (د.ج)</label>
                  <input type="number" min={0} style={IS} value={editGroupForm.price} onChange={e => setEditGroupForm(p => ({ ...p, price: e.target.value }))} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>الحد الأقصى للطلاب</label>
                  <input type="number" min={1} style={IS} value={editGroupForm.max_students} onChange={e => setEditGroupForm(p => ({ ...p, max_students: e.target.value }))} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
                <button type="submit" disabled={savingGroupEdit} style={{ flex: 1, padding: '0.75rem', background: 'var(--navy)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: savingGroupEdit ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
                  {savingGroupEdit ? 'جاري الحفظ...' : 'تحديث تفاصيل المجموعة'}
                </button>
                <button type="button" onClick={() => setShowEditGroup(false)} style={{ padding: '0.75rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer' }}>إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
