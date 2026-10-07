import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { ArrowRight, User, Phone, Mail, Award, DollarSign, Calendar, Clock, Edit2, Save, X, Loader2, MapPin } from 'lucide-react';

const LANG_MAP = { english: 'الإنجليزية', french: 'الفرنسية', german: 'الألمانية', spanish: 'الإسبانية' };
const LANG_COLORS = { english: '#3b82f6', french: '#8b5cf6', german: '#f59e0b', spanish: '#ec4899' };

export default function TeacherProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  const [teacher, setTeacher] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({});

  async function loadData() {
    setLoading(true);
    try {
      const { data: tData, error: tErr } = await portalClient.database
        .from('academy_teachers')
        .select('*')
        .eq('id', id)
        .single();

      if (tErr) throw tErr;
      setTeacher(tData);
      setEditForm(tData);

      // Load assigned schedules
      const { data: sData } = await portalClient.database
        .from('academy_schedules')
        .select('*, academy_classrooms(room_name)')
        .eq('teacher_id', id);

      setSchedules(sData || []);
    } catch (e) {
      console.warn('Teacher load error:', e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [id]);

  async function handleSave() {
    setSaving(true);
    try {
      const payload = {
        full_name: editForm.full_name,
        phone: editForm.phone,
        email: editForm.email,
        specialization: editForm.specialization,
        hourly_rate: parseFloat(editForm.hourly_rate || 0),
        status: editForm.status
      };

      const { error } = await portalClient.database
        .from('academy_teachers')
        .update(payload)
        .eq('id', id);

      if (error) throw error;

      setTeacher({ ...teacher, ...payload });
      setEditing(false);
    } catch (e) {
      alert(e.message || 'خطأ أثناء تحديث بيانات المعلم');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)', direction: 'rtl' }}>جاري تحميل ملف المعلم...</div>;
  }

  if (!teacher) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)', direction: 'rtl' }}>
        <p>المعلم غير موجود في القاعدة</p>
        <button onClick={() => navigate('/portal/teachers')} style={{ padding: '0.5rem 1rem', background: 'var(--gold)', border: 'none', color: '#fff', borderRadius: 8, cursor: 'pointer' }}>العودة للقائمة</button>
      </div>
    );
  }

  const langColor = LANG_COLORS[teacher.specialization] || 'var(--gold)';

  return (
    <div style={{ padding: '2rem', direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '2rem' }}>
        <button
          onClick={() => navigate('/portal/teachers')}
          style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--navy)', flexShrink: 0 }}
        >
          <ArrowRight size={16} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            ملف المعلم: {teacher.full_name}
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.85rem' }}>المعلومات الأكاديمية وجداول الحصص المنسوبة</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem', alignItems: 'start' }}>
        {/* Left Column: Teacher Card */}
        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <div style={{
              width: 70, height: 70, borderRadius: '50%',
              background: `${langColor}15`, border: `3px solid ${langColor}30`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: langColor, fontWeight: 800, fontSize: '1.75rem', margin: '0 auto 1rem'
            }}>
              {teacher.full_name?.[0]?.toUpperCase() || '?'}
            </div>

            <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
              {teacher.full_name}
            </h2>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 8 }}>
              <span style={{ background: `${langColor}10`, border: `1px solid ${langColor}30`, color: langColor, padding: '3px 12px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 700 }}>
                {LANG_MAP[teacher.specialization] || teacher.specialization}
              </span>
              <span style={{ background: teacher.status === 'active' ? 'rgba(22,163,74,0.1)' : 'rgba(100,116,139,0.1)', color: teacher.status === 'active' ? '#16a34a' : '#64748b', padding: '3px 12px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 700 }}>
                {teacher.status === 'active' ? 'نشط' : 'متوقف'}
              </span>
            </div>
          </div>

          {isAdmin && !editing && (
            <button
              onClick={() => setEditing(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 auto 1.5rem', padding: '0.55rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--gold)', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem', fontFamily: 'inherit' }}
            >
              <Edit2 size={14} /> تعديل بيانات المعلم
            </button>
          )}

          {editing ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>الاسم الكامل</label>
                <input type="text" value={editForm.full_name} onChange={e => setEditForm({ ...editForm, full_name: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid var(--border)' }} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>الهاتف</label>
                <input type="text" value={editForm.phone} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid var(--border)' }} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>الأجر بالساعة (د.ج)</label>
                <input type="number" value={editForm.hourly_rate} onChange={e => setEditForm({ ...editForm, hourly_rate: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid var(--border)' }} />
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button onClick={handleSave} disabled={saving} style={{ flex: 1, padding: '0.5rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 700 }}>حفظ</button>
                <button onClick={() => setEditing(false)} style={{ padding: '0.5rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 6, cursor: 'pointer' }}>إلغاء</button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', borderTop: '1px solid var(--border)', paddingTop: '1rem', fontSize: '0.88rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>رقم الهاتف:</span>
                <span style={{ fontWeight: 700, color: 'var(--navy)', direction: 'ltr' }}>{teacher.phone || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>البريد الإلكتروني:</span>
                <span style={{ fontWeight: 600, color: 'var(--navy)', direction: 'ltr' }}>{teacher.email || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>معدل الأجر بالساعة:</span>
                <span style={{ fontWeight: 800, color: 'var(--gold)' }}>{teacher.hourly_rate ? `${teacher.hourly_rate} د.ج` : '—'}</span>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Assigned Classes */}
        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
          <h3 style={{ margin: '0 0 1.25rem', color: 'var(--navy)', fontSize: '1.05rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>
            جداول الحصص المنسوبة للمعلم ({schedules.length})
          </h3>

          {schedules.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--ink-light)', background: 'var(--cream)', borderRadius: 10, border: '1px border var(--border)' }}>
              <Calendar size={36} style={{ marginBottom: 8, opacity: 0.3 }} />
              <p style={{ margin: 0 }}>لا توجد حصص جدولية منسوبة لهذا المعلم حالياً</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {schedules.map((s, idx) => (
                <div key={idx} style={{ background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 10, padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4 style={{ margin: 0, color: 'var(--navy)', fontSize: '0.95rem', fontWeight: 700 }}>
                      {s.course_name} ({s.level})
                    </h4>
                    <div style={{ display: 'flex', gap: 12, marginTop: 4, fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={12} /> {s.day_of_week}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={12} /> {s.time_start} - {s.time_end}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={12} /> {s.academy_classrooms?.room_name || 'قاعة غير حددة'}</span>
                    </div>
                  </div>

                  <span style={{ background: 'var(--gold)', color: '#fff', padding: '3px 10px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700 }}>
                    {LANG_MAP[s.language] || s.language}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
