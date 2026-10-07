import React, { useEffect, useState } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { Calendar, Clock, MapPin, Plus, User, AlertTriangle, CheckCircle2, X, Trash2, Filter } from 'lucide-react';

const DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const LANG_MAP = { english: 'الإنجليزية', french: 'الفرنسية', german: 'الألمانية', spanish: 'الإسبانية' };
const LANG_COLORS = { english: '#3b82f6', french: '#8b5cf6', german: '#f59e0b', spanish: '#ec4899' };

export default function ScheduleManager() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  const [schedules, setSchedules] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals & Forms
  const [showAddModal, setShowAddModal] = useState(false);
  const [conflictWarning, setConflictWarning] = useState('');
  const [form, setForm] = useState({
    course_name: 'دورة اللغة الإنجليزية المكثفة',
    language: 'english',
    level: 'A1',
    teacher_id: '',
    classroom_id: '',
    day_of_week: 'الأحد',
    time_start: '09:00',
    time_end: '11:00',
    notes: ''
  });

  async function loadData() {
    setLoading(true);
    try {
      const { data: sData } = await portalClient.database
        .from('academy_schedules')
        .select('*, academy_teachers(full_name), academy_classrooms(room_name)')
        .order('created_at', { ascending: false });

      const { data: tData } = await portalClient.database
        .from('academy_teachers')
        .select('id, full_name, specialization')
        .eq('status', 'active');

      const { data: cData } = await portalClient.database
        .from('academy_classrooms')
        .select('*');

      setSchedules(sData || []);
      setTeachers(tData || []);
      setClassrooms(cData || []);

      if (tData?.length > 0) {
        setForm(prev => ({ ...prev, teacher_id: tData[0].id }));
      }
      if (cData?.length > 0) {
        setForm(prev => ({ ...prev, classroom_id: cData[0].id }));
      }
    } catch (e) {
      console.warn('Schedule load error:', e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function checkConflict(teacherId, roomId, day, start, end) {
    return schedules.find(s => {
      if (s.day_of_week !== day) return false;
      const isSameTeacher = s.teacher_id === teacherId;
      const isSameRoom = s.classroom_id === roomId;
      if (!isSameTeacher && !isSameRoom) return false;

      // Time overlap check
      const [sH, sM] = s.time_start.split(':').map(Number);
      const [eH, eM] = s.time_end.split(':').map(Number);
      const [nHStartH, nHStartM] = start.split(':').map(Number);
      const [nHEndH, nHEndM] = end.split(':').map(Number);

      const existingStart = sH * 60 + sM;
      const existingEnd = eH * 60 + eM;
      const newStart = nHStartH * 60 + nHStartM;
      const newEnd = nHEndH * 60 + nHEndM;

      return (newStart < existingEnd && newEnd > existingStart);
    });
  }

  async function handleAddSchedule(e) {
    e.preventDefault();
    setConflictWarning('');

    const conflict = checkConflict(form.teacher_id, form.classroom_id, form.day_of_week, form.time_start, form.time_end);
    if (conflict) {
      setConflictWarning(`تعارض في الجدول! القاعة أو المعلم لديه حصة بنفس الوقت (${conflict.course_name} الساعة ${conflict.time_start}-${conflict.time_end})`);
      return;
    }

    try {
      const payload = {
        course_name: form.course_name,
        language: form.language,
        level: form.level,
        teacher_id: form.teacher_id || null,
        classroom_id: form.classroom_id || null,
        day_of_week: form.day_of_week,
        time_start: form.time_start,
        time_end: form.time_end,
        notes: form.notes,
        status: 'active'
      };

      const { error } = await portalClient.database
        .from('academy_schedules')
        .insert([payload]);

      if (error) throw error;

      setShowAddModal(false);
      loadData();
    } catch (err) {
      alert(err.message || 'خطأ أثناء إضافة الحصة');
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('هل أنت تأكد من حذف هذه الحصة من الجدول؟')) return;
    try {
      await portalClient.database.from('academy_schedules').delete().eq('id', id);
      loadData();
    } catch (e) {
      alert(e.message || 'خطأ في الحذف');
    }
  }

  return (
    <div style={{ padding: '2rem', direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            إدارة الجداول الحصصية والقاعات
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            مصفوفة أوقات الدروس الأسبوعية وتوزيع القاعات دون تعارضات
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setShowAddModal(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--gold)', border: 'none', borderRadius: 10,
              color: 'var(--white)', fontWeight: 700, fontSize: '0.875rem',
              padding: '0.65rem 1.25rem', cursor: 'pointer', fontFamily: 'inherit', boxShadow: 'var(--shadow-sm)'
            }}
          >
            <Plus size={16} /> إضافة حصة جديدة للجدول
          </button>
        )}
      </div>

      {/* DAYS MATRIX */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
        {DAYS.map(day => {
          const daySchedules = schedules.filter(s => s.day_of_week === day);
          return (
            <div key={day} style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ padding: '0.85rem 1.25rem', background: 'var(--cream)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>{day}</h3>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, background: 'var(--gold)', color: '#fff', padding: '2px 8px', borderRadius: 100 }}>
                  {daySchedules.length} حصة
                </span>
              </div>

              <div style={{ padding: '1rem', minHeight: 120, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {daySchedules.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'var(--ink-light)', fontSize: '0.82rem', padding: '1.5rem 0' }}>
                    لا توجد حصص في هذا اليوم
                  </div>
                ) : (
                  daySchedules.map(s => {
                    const langColor = LANG_COLORS[s.language] || 'var(--gold)';
                    return (
                      <div key={s.id} style={{ border: `1px solid ${langColor}40`, borderRight: `4px solid ${langColor}`, borderRadius: 10, padding: '0.85rem', background: 'var(--white)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                          <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: 'var(--navy)' }}>{s.course_name}</h4>
                          <span style={{ fontSize: '0.7rem', fontWeight: 800, color: langColor, background: `${langColor}15`, padding: '1px 6px', borderRadius: 4 }}>
                            {s.level}
                          </span>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 6 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Clock size={12} style={{ color: 'var(--gold)' }} />
                            <span>{s.time_start} - {s.time_end}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <User size={12} style={{ color: 'var(--gold)' }} />
                            <span>{s.academy_teachers?.full_name || 'غير محدد'}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <MapPin size={12} style={{ color: 'var(--gold)' }} />
                            <span>{s.academy_classrooms?.room_name || 'قاعة غير محددة'}</span>
                          </div>
                        </div>

                        {isAdmin && (
                          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
                            <button onClick={() => handleDelete(s.id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: 2 }}><Trash2 size={13} /></button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ADD SCHEDULE MODAL */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 520, padding: '1.5rem', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.1rem', fontWeight: 800 }}>إضافة حصة أسبوعية للجدول</h3>
              <button onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            {conflictWarning && (
              <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', borderRadius: 8, padding: '0.75rem', marginBottom: '1rem', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={16} /> {conflictWarning}
              </div>
            )}

            <form onSubmit={handleAddSchedule} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>عنوان المادة / الدورة</label>
                <input type="text" required value={form.course_name} onChange={e => setForm({ ...form, course_name: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box' }} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>اللغة</label>
                  <select value={form.language} onChange={e => setForm({ ...form, language: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)' }}>
                    <option value="english">الإنجليزية</option>
                    <option value="french">الفرنسية</option>
                    <option value="german">الألمانية</option>
                    <option value="spanish">الإسبانية</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>المستوى</label>
                  <select value={form.level} onChange={e => setForm({ ...form, level: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)' }}>
                    {['A1','A2','B1','B2','C1','C2'].map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>المعلم المحاضر</label>
                  <select value={form.teacher_id} onChange={e => setForm({ ...form, teacher_id: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)' }}>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>القاعة الدراسية</label>
                  <select value={form.classroom_id} onChange={e => setForm({ ...form, classroom_id: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)' }}>
                    {classrooms.map(c => <option key={c.id} value={c.id}>{c.room_name} (سعة {c.capacity})</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>اليوم</label>
                  <select value={form.day_of_week} onChange={e => setForm({ ...form, day_of_week: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)' }}>
                    {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>وقت البداية</label>
                  <input type="time" value={form.time_start} onChange={e => setForm({ ...form, time_start: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>وقت النهاية</label>
                  <input type="time" value={form.time_end} onChange={e => setForm({ ...form, time_end: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)' }} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: '1rem' }}>
                <button type="submit" style={{ flex: 1, padding: '0.75rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>تثبيت الحصة في الجدول</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
