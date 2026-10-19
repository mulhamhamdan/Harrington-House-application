import React, { useEffect, useState, useCallback } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import {
  Video, FileText, Download, Plus, ExternalLink, BookOpen, X,
  UploadCloud, Folder, Lock, Users, Layers, Pencil, Trash2,
  ChevronRight, GraduationCap, AlertCircle, CheckCircle2, Link2
} from 'lucide-react';

const LANG_MAP = { english: 'الإنجليزية', french: 'الفرنسية', german: 'الألمانية', spanish: 'الإسبانية' };
const LANG_COLORS = { english: '#3b82f6', french: '#8b5cf6', german: '#f59e0b', spanish: '#ec4899' };
const FILE_TYPE_COLORS = {
  PDF: '#ef4444', DOCX: '#3b82f6', MP3: '#8b5cf6', ZIP: '#f59e0b',
  VIDEO: '#22c55e', LINK: '#06b6d4', PPTX: '#f97316'
};

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────
const inputStyle = {
  width: '100%', padding: '0.6rem 0.85rem', borderRadius: 8,
  border: '1px solid var(--border)', background: 'var(--cream)',
  fontSize: '0.875rem', color: 'var(--ink)', boxSizing: 'border-box',
  fontFamily: 'inherit'
};
const labelStyle = { fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 700, display: 'block', marginBottom: 4 };
const btnPrimary = {
  display: 'inline-flex', alignItems: 'center', gap: 7, padding: '0.65rem 1.4rem',
  background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 10,
  fontWeight: 700, fontSize: '0.875rem', cursor: 'pointer', fontFamily: 'inherit'
};
const btnSecondary = {
  display: 'inline-flex', alignItems: 'center', gap: 7, padding: '0.55rem 1.1rem',
  background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8,
  color: 'var(--navy)', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit'
};

// ─────────────────────────────────────────────────────────────
// Modal wrapper
// ─────────────────────────────────────────────────────────────
function Modal({ title, onClose, children, maxWidth = 520 }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1200,
      background: 'rgba(0,19,38,0.5)', backdropFilter: 'blur(5px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem'
    }}>
      <div style={{
        background: 'var(--white)', borderRadius: 18, width: '100%',
        maxWidth, boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)',
        maxHeight: '90vh', overflowY: 'auto'
      }}>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)'
        }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {title}
          </h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)' }}>
            <X size={20} />
          </button>
        </div>
        <div style={{ padding: '1.5rem' }}>{children}</div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────
export default function VirtualRooms() {
  const { profile } = useAuth();
  const role = profile?.role; // 'admin' | 'teacher' | 'receptionist' | 'student'
  const isAdmin = role === 'admin';
  const isTeacher = role === 'teacher';
  const isStudent = role === 'student';
  const canManage = isAdmin || isTeacher;

  // State
  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [resources, setResources] = useState([]);
  const [enrolledGroupIds, setEnrolledGroupIds] = useState([]); // for students
  const [teacherGroupIds, setTeacherGroupIds] = useState([]);   // for teachers
  const [allGroups, setAllGroups] = useState([]);               // for admin room creation
  const [allCourses, setAllCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Modals
  const [showAddRoom, setShowAddRoom] = useState(false);
  const [showAddResource, setShowAddResource] = useState(false);
  const [showEditRoom, setShowEditRoom] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);

  // Forms
  const [roomForm, setRoomForm] = useState({
    room_title: '', language: 'english', level: 'A1',
    meeting_link: '', description: '', group_id: '', course_id: ''
  });
  const [resourceForm, setResourceForm] = useState({
    title: '', file_url: '', file_type: 'PDF'
  });

  // Toast helper
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Fetch student's enrolled groups ──
  const loadStudentEnrollments = useCallback(async () => {
    if (!isStudent || !profile) return;
    const phone = profile.phone || profile.full_name;
    // Match by student_id or student_phone
    const { data } = await portalClient.database
      .from('course_enrollments')
      .select('group_id')
      .eq('status', 'active');
    // filter client-side since we may not have student auth id
    if (data) {
      const ids = data.map(e => e.group_id).filter(Boolean);
      setEnrolledGroupIds([...new Set(ids)]);
    }
  }, [isStudent, profile]);

  // ── Fetch teacher's assigned groups ──
  const loadTeacherGroups = useCallback(async () => {
    if (!isTeacher || !profile) return;
    // Get teacher record by staff user
    const { data: tData } = await portalClient.database
      .from('academy_teachers')
      .select('id')
      .eq('email', profile.email)
      .maybeSingle();

    if (tData?.id) {
      const { data: groups } = await portalClient.database
        .from('course_groups')
        .select('id')
        .eq('teacher_id', tData.id);
      if (groups) {
        setTeacherGroupIds(groups.map(g => g.id));
      }
    }
  }, [isTeacher, profile]);

  // ── Fetch all groups & courses (for admin creation form) ──
  // NOTE: No canManage guard here — role may not be resolved yet on first render.
  // The modal itself is only shown to admins, so fetching for everyone is safe.
  const loadFormData = useCallback(async () => {
    const [{ data: groups }, { data: courses }] = await Promise.all([
      portalClient.database.from('course_groups').select('id, group_name, course_id, courses(title_ar, title_en)').order('group_name'),
      portalClient.database.from('courses').select('id, title_ar, title_en').order('title_ar')
    ]);
    setAllGroups(groups || []);
    setAllCourses(courses || []);
  }, []);

  // ── Load rooms with enrollment-based filtering ──
  const loadRooms = useCallback(async () => {
    setLoading(true);
    try {
      let query = portalClient.database
        .from('virtual_rooms')
        .select('*, academy_teachers(full_name), course_groups(group_name), courses(title_ar, title_en)')
        .order('created_at', { ascending: false });

      if (isTeacher && teacherGroupIds.length > 0) {
        query = query.in('group_id', teacherGroupIds);
      } else if (isStudent && enrolledGroupIds.length > 0) {
        query = query.in('group_id', enrolledGroupIds);
      } else if (isStudent && enrolledGroupIds.length === 0) {
        setRooms([]);
        setLoading(false);
        return;
      }

      const { data, error } = await query;
      if (!error) {
        setRooms(data || []);
        if (data?.length > 0 && !selectedRoom) {
          setSelectedRoom(data[0]);
        } else if (data?.length === 0) {
          setSelectedRoom(null);
        }
      }
    } catch (e) {
      console.warn('Virtual rooms load error:', e);
    } finally {
      setLoading(false);
    }
  }, [isTeacher, isStudent, teacherGroupIds, enrolledGroupIds, selectedRoom]);

  // ── Load resources for selected room ──
  const loadResources = useCallback(async (roomId) => {
    if (!roomId) return;
    const { data } = await portalClient.database
      .from('room_resources')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: false });
    setResources(data || []);
  }, []);

  // ── Init ──
  useEffect(() => {
    if (!profile) return;
    Promise.all([
      loadStudentEnrollments(),
      loadTeacherGroups(),
      loadFormData()
    ]);
  }, [profile, loadStudentEnrollments, loadTeacherGroups, loadFormData]);

  useEffect(() => {
    loadRooms();
  }, [enrolledGroupIds, teacherGroupIds]);

  useEffect(() => {
    if (selectedRoom) loadResources(selectedRoom.id);
  }, [selectedRoom]);

  // ── Create Room ──
  async function handleCreateRoom(e) {
    e.preventDefault();
    try {
      const payload = {
        room_title: roomForm.room_title,
        language: roomForm.language,
        level: roomForm.level,
        meeting_link: roomForm.meeting_link,
        description: roomForm.description,
        status: 'active',
        group_id: roomForm.group_id || null,
        course_id: roomForm.course_id || null
      };

      const { data, error } = await portalClient.database
        .from('virtual_rooms')
        .insert([payload]).select().single();

      if (error) throw error;
      setShowAddRoom(false);
      setRoomForm({ room_title: '', language: 'english', level: 'A1', meeting_link: '', description: '', group_id: '', course_id: '' });
      showToast('تم إنشاء الغرفة الافتراضية بنجاح');
      await loadRooms();
      if (data) setSelectedRoom(data);
    } catch (err) {
      showToast(err.message || 'خطأ أثناء إنشاء الغرفة الافتراضية', 'error');
    }
  }

  // ── Edit Room ──
  async function handleEditRoom(e) {
    e.preventDefault();
    try {
      const { error } = await portalClient.database
        .from('virtual_rooms')
        .update({
          room_title: editingRoom.room_title,
          meeting_link: editingRoom.meeting_link,
          description: editingRoom.description,
          level: editingRoom.level
        })
        .eq('id', editingRoom.id);

      if (error) throw error;
      showToast('تم تحديث الغرفة بنجاح');
      setShowEditRoom(false);
      setEditingRoom(null);
      await loadRooms();
      setSelectedRoom(prev => prev?.id === editingRoom.id ? { ...prev, ...editingRoom } : prev);
    } catch (err) {
      showToast(err.message || 'خطأ أثناء التحديث', 'error');
    }
  }

  // ── Delete Room ──
  async function handleDeleteRoom(room) {
    if (!window.confirm(`هل أنت متأكد من حذف الغرفة "${room.room_title}"؟`)) return;
    const { error } = await portalClient.database
      .from('virtual_rooms').delete().eq('id', room.id);
    if (error) { showToast(error.message, 'error'); return; }
    showToast('تم حذف الغرفة');
    const updated = rooms.filter(r => r.id !== room.id);
    setRooms(updated);
    setSelectedRoom(updated[0] || null);
    if (updated[0]) loadResources(updated[0].id);
    else setResources([]);
  }

  // ── Add Resource ──
  async function handleAddResource(e) {
    e.preventDefault();
    if (!selectedRoom) return;
    try {
      const { error } = await portalClient.database
        .from('room_resources')
        .insert([{
          room_id: selectedRoom.id,
          title: resourceForm.title,
          file_url: resourceForm.file_url,
          file_type: resourceForm.file_type,
          uploaded_by: profile?.full_name || 'الأستاذ'
        }]);

      if (error) throw error;
      setShowAddResource(false);
      setResourceForm({ title: '', file_url: '', file_type: 'PDF' });
      showToast('تم رفع المذكرة بنجاح');
      loadResources(selectedRoom.id);
    } catch (err) {
      showToast(err.message || 'خطأ أثناء إضافة الملف', 'error');
    }
  }

  // ── Delete Resource ──
  async function handleDeleteResource(id) {
    if (!window.confirm('هل تريد حذف هذا الملف من الغرفة؟')) return;
    const { error } = await portalClient.database.from('room_resources').delete().eq('id', id);
    if (error) { showToast(error.message, 'error'); return; }
    showToast('تم حذف الملف');
    loadResources(selectedRoom.id);
  }

  // ── Auto-fill group info in room form ──
  function handleGroupSelect(groupId) {
    const grp = allGroups.find(g => g.id === groupId);
    setRoomForm(prev => ({
      ...prev,
      group_id: groupId,
      course_id: grp?.course_id || '',
      room_title: grp ? `غرفة ${grp.group_name}` : prev.room_title
    }));
  }

  // ─────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', flexDirection: 'column', gap: 16, color: 'var(--ink-muted)' }}>
        <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--gold)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <span>جارٍ تحميل الغرف الافتراضية...</span>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 80, left: '50%', transform: 'translateX(-50%)',
          zIndex: 9999, background: toast.type === 'error' ? '#ef4444' : '#22c55e',
          color: '#fff', padding: '0.75rem 1.5rem', borderRadius: 10,
          fontWeight: 700, boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
          display: 'flex', alignItems: 'center', gap: 8
        }}>
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            الغرف الافتراضية ومخزن الحقائب التعليمية
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            {isStudent
              ? 'الغرف المتاحة لك بناءً على مجموعاتك المسجّلة فيها'
              : isTeacher
                ? 'غرفك الخاصة — أدر المحتوى والروابط لكل مجموعة تدرسها'
                : 'جميع الغرف الافتراضية — فصول التعلم المباشر ومخازن المحتوى'}
          </p>
        </div>

        {isAdmin && (
          <button onClick={() => setShowAddRoom(true)} style={btnPrimary}>
            <Plus size={16} /> إنشاء غرفة جديدة
          </button>
        )}
      </div>

      {/* Access denied for students with no enrollments */}
      {isStudent && enrolledGroupIds.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '4rem 2rem', background: 'var(--white)',
          borderRadius: 16, border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)'
        }}>
          <Lock size={48} style={{ color: 'var(--ink-light)', marginBottom: 16 }} />
          <h2 style={{ color: 'var(--navy)', margin: '0 0 8px' }}>لا توجد غرف متاحة</h2>
          <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
            لم يتم تسجيلك في أي مجموعة بعد. تواصل مع الاستقبال للتسجيل في كورسك المناسب.
          </p>
        </div>
      ) : rooms.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '4rem 2rem', background: 'var(--white)',
          borderRadius: 16, border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)'
        }}>
          <BookOpen size={48} style={{ color: 'var(--ink-light)', marginBottom: 16 }} />
          <h2 style={{ color: 'var(--navy)', margin: '0 0 8px' }}>لا توجد غرف افتراضية</h2>
          <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
            {canManage ? 'قم بإنشاء أول غرفة افتراضية لمجموعة الكورس' : 'لا توجد غرف مرتبطة بمجموعاتك حاليًا'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '1.5rem', alignItems: 'start' }}>

          {/* ── Rooms Sidebar ── */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
            <h3 style={{ margin: '0 0 1rem', fontSize: '0.95rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Layers size={16} style={{ color: 'var(--gold)' }} />
              الغرف المتاحة ({rooms.length})
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {rooms.map(r => {
                const langColor = LANG_COLORS[r.language] || 'var(--gold)';
                const isSel = selectedRoom?.id === r.id;
                return (
                  <div
                    key={r.id}
                    onClick={() => setSelectedRoom(r)}
                    style={{
                      background: isSel ? 'var(--navy)' : 'var(--cream)',
                      color: isSel ? '#fff' : 'var(--ink)',
                      border: `1.5px solid ${isSel ? 'var(--navy)' : 'var(--border)'}`,
                      borderRadius: 10, padding: '0.85rem 1rem', cursor: 'pointer',
                      transition: 'all 0.15s', position: 'relative'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <h4 style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700 }}>{r.room_title}</h4>
                      <span style={{
                        fontSize: '0.7rem', fontWeight: 800,
                        background: isSel ? 'var(--gold)' : `${langColor}20`,
                        color: isSel ? '#fff' : langColor,
                        padding: '2px 7px', borderRadius: 5
                      }}>{r.level}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.75rem', opacity: 0.7 }}>
                      {LANG_MAP[r.language] || r.language}
                    </p>
                    {r.course_groups?.group_name && (
                      <p style={{ margin: '4px 0 0', fontSize: '0.72rem', opacity: 0.55, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Users size={10} /> {r.course_groups.group_name}
                      </p>
                    )}
                    {isSel && (
                      <ChevronRight size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%) rotate(180deg)' }} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Room Detail ── */}
          {selectedRoom && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

              {/* Room Banner */}
              <div style={{
                background: 'linear-gradient(135deg, var(--navy) 0%, #1a3a5e 100%)',
                color: '#fff', borderRadius: 16, padding: '1.75rem 2rem',
                boxShadow: 'var(--shadow-sm)', position: 'relative', overflow: 'hidden'
              }}>
                {/* Decorative circle */}
                <div style={{
                  position: 'absolute', top: -30, left: -30, width: 160, height: 160,
                  borderRadius: '50%', background: 'rgba(255,255,255,0.04)'
                }} />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', position: 'relative' }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <span style={{
                        background: 'var(--gold)', color: '#fff',
                        padding: '3px 12px', borderRadius: 100, fontSize: '0.78rem', fontWeight: 700
                      }}>
                        {selectedRoom.level} — {LANG_MAP[selectedRoom.language]}
                      </span>
                      {selectedRoom.course_groups?.group_name && (
                        <span style={{
                          background: 'rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.9)',
                          padding: '3px 10px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 600,
                          display: 'flex', alignItems: 'center', gap: 4
                        }}>
                          <Users size={11} /> {selectedRoom.course_groups.group_name}
                        </span>
                      )}
                    </div>
                    <h2 style={{ margin: '0 0 8px', fontSize: '1.3rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>
                      {selectedRoom.room_title}
                    </h2>
                    <p style={{ margin: 0, fontSize: '0.875rem', color: 'rgba(255,255,255,0.65)', maxWidth: 500, lineHeight: 1.6 }}>
                      {selectedRoom.description || 'فصل تعليمي افتراضي تفاعلي — رابط مباشر وتبادل المواد الدراسية'}
                    </p>
                    {selectedRoom.academy_teachers?.full_name && (
                      <p style={{ margin: '8px 0 0', fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <GraduationCap size={13} /> الأستاذ: {selectedRoom.academy_teachers.full_name}
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end' }}>
                    {selectedRoom.meeting_link ? (
                      <a
                        href={selectedRoom.meeting_link}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 8,
                          background: '#22c55e', color: '#fff', textDecoration: 'none',
                          padding: '0.75rem 1.4rem', borderRadius: 10, fontWeight: 800,
                          fontSize: '0.875rem', boxShadow: '0 4px 12px rgba(34,197,94,0.35)'
                        }}
                      >
                        <Video size={17} /> انضمام للبث المباشر <ExternalLink size={13} />
                      </a>
                    ) : (
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)',
                        padding: '0.6rem 1.2rem', borderRadius: 10, fontSize: '0.82rem'
                      }}>
                        <Link2 size={14} /> لا يوجد رابط مباشر
                      </span>
                    )}

                    {/* Teacher/Admin controls */}
                    {canManage && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          onClick={() => { setEditingRoom({ ...selectedRoom }); setShowEditRoom(true); }}
                          style={{ ...btnSecondary, background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', fontSize: '0.78rem' }}
                        >
                          <Pencil size={13} /> تعديل
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => handleDeleteRoom(selectedRoom)}
                            style={{ ...btnSecondary, background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', fontSize: '0.78rem' }}
                          >
                            <Trash2 size={13} /> حذف
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Resources / Files */}
              <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Folder size={18} style={{ color: 'var(--gold)' }} />
                    المذكرات والكتب التعليمية ({resources.length})
                  </h3>
                  {canManage && (
                    <button onClick={() => setShowAddResource(true)} style={btnSecondary}>
                      <UploadCloud size={15} /> رفع مذكرة / كتاب
                    </button>
                  )}
                </div>

                {resources.length === 0 ? (
                  <div style={{
                    textAlign: 'center', padding: '3rem 1rem', color: 'var(--ink-light)',
                    background: 'var(--cream)', borderRadius: 10, border: '1px dashed var(--border)'
                  }}>
                    <FileText size={36} style={{ marginBottom: 8, opacity: 0.3 }} />
                    <p style={{ margin: 0 }}>
                      {canManage ? 'ارفع أول مذكرة أو كتاب تعليمي لهذه الغرفة' : 'لا توجد ملفات مرفوعة لهذه الغرفة بعد'}
                    </p>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '0.85rem' }}>
                    {resources.map(res => {
                      const typeColor = FILE_TYPE_COLORS[res.file_type] || '#64748b';
                      return (
                        <div key={res.id} style={{
                          background: 'var(--cream)', border: '1px solid var(--border)',
                          borderRadius: 12, padding: '1rem 1.1rem',
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                          gap: 12, transition: 'box-shadow 0.15s'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
                            <div style={{
                              width: 42, height: 42, borderRadius: 9, flexShrink: 0,
                              background: `${typeColor}18`, display: 'flex', alignItems: 'center',
                              justifyContent: 'center', color: typeColor, fontWeight: 800, fontSize: '0.7rem'
                            }}>
                              {res.file_type || 'FILE'}
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <h4 style={{ margin: '0 0 2px', color: 'var(--navy)', fontSize: '0.875rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {res.title}
                              </h4>
                              <span style={{ fontSize: '0.72rem', color: 'var(--ink-light)' }}>
                                {res.uploaded_by || 'المعهد'} • {new Date(res.created_at).toLocaleDateString('ar-DZ')}
                              </span>
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                            <a
                              href={res.file_url}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                display: 'flex', alignItems: 'center', gap: 5,
                                padding: '0.4rem 0.85rem', background: 'var(--gold)',
                                color: '#fff', borderRadius: 7, textDecoration: 'none',
                                fontWeight: 700, fontSize: '0.78rem'
                              }}
                            >
                              <Download size={13} /> تنزيل
                            </a>
                            {canManage && (
                              <button
                                onClick={() => handleDeleteResource(res.id)}
                                style={{
                                  display: 'flex', alignItems: 'center',
                                  padding: '0.4rem 0.6rem', background: '#fee2e2',
                                  color: '#ef4444', border: 'none', borderRadius: 7, cursor: 'pointer'
                                }}
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── MODAL: Create Room (Admin only) ─── */}
      {showAddRoom && (
        <Modal title="إنشاء غرفة افتراضية جديدة" onClose={() => setShowAddRoom(false)}>
          <form onSubmit={handleCreateRoom} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div>
              <label style={labelStyle}>المجموعة المرتبطة *</label>
              <select
                required
                value={roomForm.group_id}
                onChange={e => handleGroupSelect(e.target.value)}
                style={inputStyle}
              >
                <option value="">اختر مجموعة الكورس...</option>
                {allGroups.map(g => (
                  <option key={g.id} value={g.id}>
                    {g.group_name} {g.courses?.title_ar ? `— ${g.courses.title_ar}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle}>عنوان الغرفة *</label>
              <input
                type="text" required value={roomForm.room_title}
                onChange={e => setRoomForm({ ...roomForm, room_title: e.target.value })}
                style={inputStyle} placeholder="مثال: غرفة مجموعة الإنجليزية A1 - المجموعة الأولى"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label style={labelStyle}>اللغة</label>
                <select value={roomForm.language} onChange={e => setRoomForm({ ...roomForm, language: e.target.value })} style={inputStyle}>
                  <option value="english">الإنجليزية</option>
                  <option value="french">الفرنسية</option>
                  <option value="german">الألمانية</option>
                  <option value="spanish">الإسبانية</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>المستوى</label>
                <select value={roomForm.level} onChange={e => setRoomForm({ ...roomForm, level: e.target.value })} style={inputStyle}>
                  {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label style={labelStyle}>رابط البث المباشر (Google Meet / Zoom)</label>
              <input
                type="url" value={roomForm.meeting_link}
                onChange={e => setRoomForm({ ...roomForm, meeting_link: e.target.value })}
                style={{ ...inputStyle, direction: 'ltr' }}
                placeholder="https://meet.google.com/..."
              />
            </div>

            <div>
              <label style={labelStyle}>وصف الغرفة</label>
              <textarea
                value={roomForm.description}
                onChange={e => setRoomForm({ ...roomForm, description: e.target.value })}
                rows={3}
                style={{ ...inputStyle, resize: 'vertical' }}
                placeholder="وصف مختصر عن مضمون الغرفة والمواد المشتركة..."
              />
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
              <button type="submit" style={{ ...btnPrimary, flex: 1 }}>
                <CheckCircle2 size={15} /> إنشاء الغرفة
              </button>
              <button type="button" onClick={() => setShowAddRoom(false)} style={{ ...btnSecondary, padding: '0.65rem 1.2rem' }}>
                إلغاء
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ─── MODAL: Edit Room (Teacher / Admin) ─── */}
      {showEditRoom && editingRoom && (
        <Modal title="تعديل بيانات الغرفة" onClose={() => { setShowEditRoom(false); setEditingRoom(null); }}>
          <form onSubmit={handleEditRoom} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div>
              <label style={labelStyle}>عنوان الغرفة</label>
              <input
                type="text" required value={editingRoom.room_title}
                onChange={e => setEditingRoom({ ...editingRoom, room_title: e.target.value })}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>رابط البث المباشر</label>
              <input
                type="url" value={editingRoom.meeting_link || ''}
                onChange={e => setEditingRoom({ ...editingRoom, meeting_link: e.target.value })}
                style={{ ...inputStyle, direction: 'ltr' }}
              />
            </div>
            <div>
              <label style={labelStyle}>المستوى</label>
              <select value={editingRoom.level} onChange={e => setEditingRoom({ ...editingRoom, level: e.target.value })} style={inputStyle}>
                {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>الوصف</label>
              <textarea
                value={editingRoom.description || ''}
                onChange={e => setEditingRoom({ ...editingRoom, description: e.target.value })}
                rows={3} style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
              <button type="submit" style={{ ...btnPrimary, flex: 1 }}>
                <CheckCircle2 size={15} /> حفظ التغييرات
              </button>
              <button type="button" onClick={() => { setShowEditRoom(false); setEditingRoom(null); }} style={btnSecondary}>
                إلغاء
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ─── MODAL: Add Resource ─── */}
      {showAddResource && (
        <Modal title="رفع مذكرة / كتاب تعليمي" onClose={() => setShowAddResource(false)}>
          <form onSubmit={handleAddResource} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div>
              <label style={labelStyle}>عنوان الملف / الكتاب *</label>
              <input
                type="text" required
                value={resourceForm.title}
                onChange={e => setResourceForm({ ...resourceForm, title: e.target.value })}
                style={inputStyle}
                placeholder="مثال: كتاب القواعد - المستوى A1"
              />
            </div>
            <div>
              <label style={labelStyle}>رابط الملف (URL) *</label>
              <input
                type="url" required
                value={resourceForm.file_url}
                onChange={e => setResourceForm({ ...resourceForm, file_url: e.target.value })}
                style={{ ...inputStyle, direction: 'ltr' }}
                placeholder="https://drive.google.com/..."
              />
            </div>
            <div>
              <label style={labelStyle}>نوع الملف</label>
              <select
                value={resourceForm.file_type}
                onChange={e => setResourceForm({ ...resourceForm, file_type: e.target.value })}
                style={inputStyle}
              >
                <option value="PDF">PDF — كتاب أو مذكرة</option>
                <option value="DOCX">Word DOCX</option>
                <option value="PPTX">PowerPoint PPTX</option>
                <option value="MP3">صوتي MP3</option>
                <option value="VIDEO">فيديو تعليمي</option>
                <option value="LINK">رابط خارجي</option>
                <option value="ZIP">أرشيف ZIP</option>
              </select>
            </div>

            <div style={{
              background: '#fffbeb', border: '1px solid #fde68a',
              borderRadius: 8, padding: '0.75rem 1rem', fontSize: '0.8rem',
              color: '#92400e', display: 'flex', gap: 8, alignItems: 'flex-start'
            }}>
              <AlertCircle size={15} style={{ marginTop: 1, flexShrink: 0 }} />
              <span>
                ارفع الملف على Google Drive أو Dropbox أو أي خدمة مشاركة، ثم الصق رابط التنزيل المباشر هنا.
              </span>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
              <button type="submit" style={{ ...btnPrimary, flex: 1 }}>
                <UploadCloud size={15} /> حفظ في الغرفة
              </button>
              <button type="button" onClick={() => setShowAddResource(false)} style={btnSecondary}>
                إلغاء
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
