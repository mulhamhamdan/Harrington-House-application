import React, { useEffect, useState } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { 
  ClipboardCheck, Calendar, Users, Check, X, Clock, AlertTriangle, 
  Search, CheckCircle2, ChevronRight, UserCheck, BookOpen, AlertOctagon, 
  Sparkles, Save, ShieldAlert, Award
} from 'lucide-react';
import { ABSENCE_LIMIT, getAbsenceStatus, getTardinessStatus, calculateCertificateEligibility } from '../../utils/attendanceEngine';

const DAYS_KEY_MAP = {
  sunday: 'الأحد', monday: 'الاثنين', tuesday: 'الثلاثاء', wednesday: 'الأربعاء',
  thursday: 'الخميس', friday: 'الجمعة', saturday: 'السبت'
};

const DAY_NAMES_EN = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export default function AttendanceManager() {
  const { profile, isTeacher } = useAuth();
  const navigate = useNavigate();

  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [groups, setGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(true);

  // Active selected group for attendance
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);

  // Attendance state: { [enrollmentId]: { status: 'present'|'absent'|'excused', notes: '' } }
  const [attendanceMap, setAttendanceMap] = useState({});
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [saveSuccessNotice, setSaveSuccessNotice] = useState(false);

  // Past attendance for selected group on selected date
  const [existingAttendance, setExistingAttendance] = useState([]);

  // Calculate day of week for selected date
  const selectedDayEn = DAY_NAMES_EN[new Date(selectedDate).getDay()];
  const selectedDayAr = DAYS_KEY_MAP[selectedDayEn] || '';

  // Load all groups
  async function loadGroups() {
    setLoadingGroups(true);
    try {
      const { data, error } = await portalClient.database
        .from('course_groups')
        .select('*, courses(title_ar, level), academy_teachers(full_name)')
        .in('status', ['open', 'full', 'active'])
        .order('session_time', { ascending: true });

      if (data) {
        if (isTeacher) {
          const teacherGroups = data.filter(g =>
            (profile?.linked_teacher_id && String(g.teacher_id) === String(profile.linked_teacher_id)) ||
            (profile?.full_name && g.academy_teachers?.full_name?.trim().toLowerCase() === profile.full_name?.trim().toLowerCase())
          );
          setGroups(teacherGroups);
        } else {
          setGroups(data);
        }
      }
    } catch (err) {
      console.warn('Error loading groups for attendance:', err);
    } finally {
      setLoadingGroups(false);
    }
  }

  useEffect(() => {
    loadGroups();
  }, [profile?.linked_teacher_id, isTeacher]);

  // Filter groups that have class on the selected day
  const todayGroups = groups.filter(g => {
    if (Array.isArray(g.days_of_week) && g.days_of_week.includes(selectedDayEn)) return true;
    if (Array.isArray(g.schedule_slots) && g.schedule_slots.some(s => s.day === selectedDayEn)) return true;
    return false;
  });

  const otherGroups = groups.filter(g => !todayGroups.includes(g));

  // When a group is selected, load its enrollments and existing attendance
  async function pickGroup(group) {
    setSelectedGroup(group);
    setLoadingEnrollments(true);
    setSaveSuccessNotice(false);
    try {
      const [{ data: enrs }, { data: atts }] = await Promise.all([
        portalClient.database
          .from('course_enrollments')
          .select('*')
          .eq('group_id', group.id)
          .eq('status', 'confirmed')
          .order('student_name', { ascending: true }),
        portalClient.database
          .from('student_attendance')
          .select('*')
          .eq('group_id', group.id)
          .eq('attendance_date', selectedDate),
      ]);

      const currentEnrs = enrs || [];
      const currentAtts = atts || [];
      setEnrollments(currentEnrs);
      setExistingAttendance(currentAtts);

      // Pre-fill attendance map
      const initialMap = {};
      currentEnrs.forEach(e => {
        const found = currentAtts.find(a => a.enrollment_id === e.id);
        if (found) {
          initialMap[e.id] = { 
            status: found.status, 
            late_minutes: found.late_minutes !== null && found.late_minutes !== undefined ? found.late_minutes : 15,
            notes: found.notes || '' 
          };
        } else {
          // Default to present for ultra-fast check
          initialMap[e.id] = { status: 'present', late_minutes: 15, notes: '' };
        }
      });
      setAttendanceMap(initialMap);

    } catch (err) {
      console.warn('Error loading group enrollments:', err);
    } finally {
      setLoadingEnrollments(false);
    }
  }

  // Fast Receptionist Action: Mark All Present
  function handleMarkAllPresent() {
    setAttendanceMap(prev => {
      const updated = { ...prev };
      enrollments.forEach(e => {
        updated[e.id] = { ...(updated[e.id] || {}), status: 'present' };
      });
      return updated;
    });
  }

  // Toggle single student status
  function setStudentStatus(enrollmentId, status, defaultMinutes = null) {
    setAttendanceMap(prev => {
      const prevStudent = prev[enrollmentId] || {};
      return {
        ...prev,
        [enrollmentId]: { 
          ...prevStudent, 
          status,
          late_minutes: defaultMinutes !== null ? defaultMinutes : (prevStudent.late_minutes || 15)
        }
      };
    });
  }

  // Set late minutes for student
  function setStudentLateMinutes(enrollmentId, minutes) {
    const parsed = parseInt(minutes, 10);
    setAttendanceMap(prev => ({
      ...prev,
      [enrollmentId]: { 
        ...(prev[enrollmentId] || {}), 
        late_minutes: isNaN(parsed) ? 0 : Math.max(0, parsed) 
      }
    }));
  }

  // Set note for single student
  function setStudentNote(enrollmentId, notes) {
    setAttendanceMap(prev => ({
      ...prev,
      [enrollmentId]: { ...(prev[enrollmentId] || {}), notes }
    }));
  }

  // Save Attendance to Database
  async function handleSaveAttendance() {
    if (!selectedGroup || enrollments.length === 0) return;
    setSavingAttendance(true);
    setSaveSuccessNotice(false);
    try {
      // 1. Delete existing attendance records for this group and date to allow clean overwrite/update
      await portalClient.database
        .from('student_attendance')
        .delete()
        .eq('group_id', selectedGroup.id)
        .eq('attendance_date', selectedDate);

      // 2. Prepare new records
      const recordsToInsert = enrollments.map(e => ({
        group_id: selectedGroup.id,
        enrollment_id: e.id,
        student_id: e.student_id || null,
        student_name: e.student_name,
        teacher_id: selectedGroup.teacher_id || null,
        attendance_date: selectedDate,
        status: attendanceMap[e.id]?.status || 'present',
        late_minutes: attendanceMap[e.id]?.status === 'late' 
          ? (parseInt(attendanceMap[e.id]?.late_minutes, 10) || 15) 
          : 0,
        notes: attendanceMap[e.id]?.notes || '',
        recorded_by: profile?.full_name || 'موظف الاستقبال',
      }));

      const { error: insError } = await portalClient.database
        .from('student_attendance')
        .insert(recordsToInsert);

      if (insError) throw insError;

      // 3. Update absence_count, late_count, and total_late_minutes for each student
      for (const e of enrollments) {
        const { data: stAtts } = await portalClient.database
          .from('student_attendance')
          .select('status, late_minutes')
          .eq('enrollment_id', e.id);

        let totalAbsences = 0;
        let totalLates = 0;
        let totalLateMinutes = 0;

        (stAtts || []).forEach(att => {
          if (att.status === 'absent') totalAbsences++;
          if (att.status === 'late') {
            totalLates++;
            totalLateMinutes += (parseInt(att.late_minutes, 10) || 0);
          }
        });

        const isDisqualified = totalAbsences >= ABSENCE_LIMIT;

        await portalClient.database
          .from('course_enrollments')
          .update({
            absence_count: totalAbsences,
            late_count: totalLates,
            total_late_minutes: totalLateMinutes,
            certificate_status: isDisqualified ? 'ineligible_absence' : (e.certificate_status === 'ineligible_absence' ? 'pending' : e.certificate_status)
          })
          .eq('id', e.id);
      }

      setSaveSuccessNotice(true);
      // Refresh enrollments to reflect updated absence count & late stats
      const { data: updatedEnrs } = await portalClient.database
        .from('course_enrollments')
        .select('*')
        .eq('group_id', selectedGroup.id)
        .eq('status', 'confirmed')
        .order('student_name', { ascending: true });

      setEnrollments(updatedEnrs || []);
      setTimeout(() => setSaveSuccessNotice(false), 4000);

    } catch (err) {
      alert(err.message || 'حدث خطأ أثناء حفظ الحضور والغياب');
    } finally {
      setSavingAttendance(false);
    }
  }

  // Count metrics for current sheet
  const presentCount = Object.values(attendanceMap).filter(v => v.status === 'present').length;
  const lateCount = Object.values(attendanceMap).filter(v => v.status === 'late').length;
  const absentCount = Object.values(attendanceMap).filter(v => v.status === 'absent').length;
  const excusedCount = Object.values(attendanceMap).filter(v => v.status === 'excused').length;

  return (
    <div style={{ padding: '2rem', direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.75rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--navy)', color: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ClipboardCheck size={24} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
                {isTeacher ? 'سجل الحضور والغياب لأفواجي التعليمية' : 'تحضير الحضور والغياب اليومي'}
              </h1>
              <p style={{ margin: '3px 0 0', color: 'var(--ink-muted)', fontSize: '0.88rem' }}>
                {isTeacher
                  ? 'تسجيل حضور وغياب طلاب أفواجك الدراسية ومتابعة التزامهم الأكاديمي'
                  : 'تسجيل حضور وغياب الطلاب بنقرة واحدة قبل بدء الحصص وتطبيق قاعدة الحرمان (3 غيابات)'}
              </p>
            </div>
          </div>
        </div>

        {/* Date Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 12, padding: '0.5rem 1rem', boxShadow: 'var(--shadow-sm)' }}>
          <Calendar size={18} color="var(--gold)" />
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--ink-light)', fontWeight: 600 }}>تاريخ جلسة التحضير</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="date"
                value={selectedDate}
                onChange={e => {
                  setSelectedDate(e.target.value);
                  setSelectedGroup(null);
                }}
                style={{
                  border: 'none', background: 'transparent', fontWeight: 800,
                  fontSize: '0.95rem', color: 'var(--navy)', fontFamily: 'inherit',
                  outline: 'none', cursor: 'pointer'
                }}
              />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--gold)' }}>
                ({selectedDayAr})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Groups Column + Attendance Sheet Column */}
      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '1.5rem', alignItems: 'flex-start' }}>

        {/* Column 1: Groups List */}
        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border)', background: 'var(--cream)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '0.9rem', color: 'var(--navy)' }}>
              حصص يوم {selectedDayAr} ({todayGroups.length})
            </strong>
          </div>

          <div style={{ maxHeight: '72vh', overflowY: 'auto', padding: '0.75rem' }}>
            {loadingGroups ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--ink-light)', fontSize: '0.85rem' }}>جاري تحميل المجموعات...</div>
            ) : todayGroups.length === 0 && otherGroups.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--ink-light)', fontSize: '0.85rem' }}>لا توجد مجموعات مسجلة</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {todayGroups.map(g => {
                  const isPicked = selectedGroup?.id === g.id;
                  return (
                    <div
                      key={g.id}
                      onClick={() => pickGroup(g)}
                      style={{
                        padding: '0.85rem 1rem', borderRadius: 10, cursor: 'pointer',
                        border: `1.5px solid ${isPicked ? 'var(--gold)' : 'var(--border)'}`,
                        background: isPicked ? 'rgba(196,149,42,0.08)' : 'var(--white)',
                        transition: 'all 0.15s',
                      }}
                      onMouseEnter={e => { if (!isPicked) e.currentTarget.style.borderColor = 'var(--gold)'; }}
                      onMouseLeave={e => { if (!isPicked) e.currentTarget.style.borderColor = 'var(--border)'; }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <strong style={{ fontSize: '0.9rem', color: 'var(--navy)' }}>{g.courses?.title_ar}</strong>
                        <span style={{ fontSize: '0.72rem', background: 'var(--cream)', padding: '2px 8px', borderRadius: 6, fontWeight: 700, color: 'var(--navy)' }}>
                          {g.session_time || '09:00'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                        {g.group_name} • {g.academy_teachers?.full_name || 'بدون أستاذ'}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, fontSize: '0.72rem' }}>
                        <span style={{ color: 'var(--gold)', fontWeight: 700 }}>
                          {g.location || 'القاعة الرئيسية'}
                        </span>
                        <span style={{ color: 'var(--ink-light)' }}>
                          {g.enrolled_count || 0} طالب
                        </span>
                      </div>
                    </div>
                  );
                })}

                {/* Other groups if receptionist wants to take attendance on non-scheduled day */}
                {otherGroups.length > 0 && (
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-light)', marginBottom: 6, padding: '0 4px' }}>
                      مجموعات أخرى (أيام بديلة):
                    </div>
                    {otherGroups.map(g => {
                      const isPicked = selectedGroup?.id === g.id;
                      return (
                        <div
                          key={g.id}
                          onClick={() => pickGroup(g)}
                          style={{
                            padding: '0.65rem 0.85rem', borderRadius: 8, cursor: 'pointer', marginBottom: 6,
                            border: `1px solid ${isPicked ? 'var(--gold)' : 'var(--border)'}`,
                            background: isPicked ? 'rgba(196,149,42,0.08)' : 'var(--cream)',
                            fontSize: '0.8rem', opacity: isPicked ? 1 : 0.75
                          }}
                        >
                          <strong>{g.courses?.title_ar}</strong> — {g.group_name}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Column 2: Attendance Sheet */}
        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
          {!selectedGroup ? (
            <div style={{ textAlign: 'center', padding: '5rem 2rem', color: 'var(--ink-light)' }}>
              <ClipboardCheck size={48} style={{ opacity: 0.3, marginBottom: 12 }} />
              <h3 style={{ margin: 0, color: 'var(--navy)', fontWeight: 800 }}>اختر المجموعة من القائمة الجانبية</h3>
              <p style={{ margin: '6px 0 0', fontSize: '0.88rem' }}>
                انقر على أي حصة لبدء تحضير طلابها وتسجيل الغيابات بضغطة زر
              </p>
            </div>
          ) : (
            <div>
              {/* Sheet Header */}
              <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)', background: 'var(--cream)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: 'var(--navy)' }}>
                        {selectedGroup.courses?.title_ar} — {selectedGroup.group_name}
                      </h2>
                      <span style={{ background: 'var(--white)', border: '1px solid var(--border)', padding: '2px 8px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 700 }}>
                        {selectedGroup.session_time} • {selectedGroup.location || 'القاعة الدراسية'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                      المعلم: <strong>{selectedGroup.academy_teachers?.full_name || 'بدون أستاذ'}</strong> • تاريخ التحضير: <strong>{selectedDate} ({selectedDayAr})</strong>
                    </div>
                  </div>

                  {/* Ultra-Fast Action Button */}
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      type="button"
                      onClick={handleMarkAllPresent}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 6,
                        padding: '0.6rem 1.1rem', borderRadius: 8,
                        background: '#16a34a', color: '#fff', border: 'none',
                        fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
                        fontFamily: 'inherit', boxShadow: '0 2px 4px rgba(22,163,74,0.2)'
                      }}
                    >
                      <Sparkles size={15} /> تحديد الكل حاضر (نقرة واحدة)
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/portal/courses/${selectedGroup.course_id}/groups/${selectedGroup.id}`)}
                      style={{
                        padding: '0.6rem 1rem', borderRadius: 8,
                        background: 'var(--white)', color: 'var(--navy)',
                        border: '1px solid var(--border)', fontSize: '0.82rem',
                        fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit'
                      }}
                    >
                      تفاصيل المجموعة <ChevronRight size={14} style={{ display: 'inline', marginRight: 4 }} />
                    </button>
                  </div>
                </div>

                {/* Counters row */}
                <div style={{ display: 'flex', gap: 10, marginTop: 12, fontSize: '0.82rem', flexWrap: 'wrap' }}>
                  <span style={{ background: 'rgba(22,163,74,0.1)', color: '#16a34a', padding: '3px 10px', borderRadius: 6, fontWeight: 700 }}>
                    🟢 حاضرون: {presentCount}
                  </span>
                  <span style={{ background: 'rgba(234,88,12,0.1)', color: '#ea580c', padding: '3px 10px', borderRadius: 6, fontWeight: 700 }}>
                    🟠 متأخرون: {lateCount}
                  </span>
                  <span style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: '3px 10px', borderRadius: 6, fontWeight: 700 }}>
                    🔴 غائبون: {absentCount}
                  </span>
                  {excusedCount > 0 && (
                    <span style={{ background: 'rgba(217,119,6,0.1)', color: '#d97706', padding: '3px 10px', borderRadius: 6, fontWeight: 700 }}>
                      🟡 معذورون: {excusedCount}
                    </span>
                  )}
                  <span style={{ color: 'var(--ink-light)', marginRight: 'auto' }}>
                    إجمالي المسجلين: {enrollments.length} طالب
                  </span>
                </div>
              </div>

              {/* Success alert banner */}
              {saveSuccessNotice && (
                <div style={{ background: 'rgba(22,163,74,0.1)', borderBottom: '1px solid rgba(22,163,74,0.3)', padding: '0.75rem 1.5rem', color: '#16a34a', display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', fontWeight: 700 }}>
                  <CheckCircle2 size={18} /> تم حفظ سجل الحضور والتأخير بنجاح وتحديث إحصائيات الغياب والأهلية للشهادة!
                </div>
              )}

              {/* Students List */}
              <div style={{ padding: '1rem 1.5rem' }}>
                {loadingEnrollments ? (
                  <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--ink-light)' }}>جاري تحميل الطلاب...</div>
                ) : enrollments.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--ink-light)' }}>
                    <Users size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
                    <p style={{ margin: 0 }}>لا يوجد طلاب مسجلون ومؤكدون في هذه المجموعة بعد</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {enrollments.map((e, idx) => {
                      const curStatus = attendanceMap[e.id]?.status || 'present';
                      const curLateMin = attendanceMap[e.id]?.late_minutes !== undefined ? attendanceMap[e.id]?.late_minutes : 15;
                      const curNotes = attendanceMap[e.id]?.notes || '';
                      const absenceInfo = getAbsenceStatus(e.absence_count || 0);
                      const isDisqualified = (e.absence_count || 0) >= ABSENCE_LIMIT;

                      return (
                        <div
                          key={e.id}
                          style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            padding: '0.85rem 1.25rem', borderRadius: 10,
                            border: `1.5px solid ${curStatus === 'absent' ? 'rgba(239,68,68,0.4)' : curStatus === 'late' ? 'rgba(234,88,12,0.4)' : isDisqualified ? 'rgba(239,68,68,0.25)' : 'var(--border)'}`,
                            background: curStatus === 'absent' ? 'rgba(239,68,68,0.03)' : curStatus === 'late' ? 'rgba(234,88,12,0.03)' : isDisqualified ? 'rgba(239,68,68,0.02)' : 'var(--white)',
                            flexWrap: 'wrap', gap: 10
                          }}
                        >
                          {/* Student Info */}
                          <div style={{ minWidth: 230 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--cream)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem', fontWeight: 700 }}>
                                {idx + 1}
                              </span>
                              <strong style={{ fontSize: '0.95rem', color: 'var(--navy)' }}>{e.student_name}</strong>
                              
                              {/* Absence Status Badge */}
                              <span style={{
                                padding: '2px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 700,
                                background: absenceInfo.bg, color: absenceInfo.color, border: `1px solid ${absenceInfo.border}`
                              }} title={absenceInfo.desc}>
                                {absenceInfo.label}
                              </span>

                              {/* Prior Lateness Badge if any */}
                              {(e.late_count > 0 || (e.total_late_minutes || 0) > 0) && (
                                <span style={{
                                  padding: '2px 7px', borderRadius: 6, fontSize: '0.7rem', fontWeight: 700,
                                  background: 'rgba(234,88,12,0.09)', color: '#ea580c', border: '1px solid rgba(234,88,12,0.25)'
                                }} title={`إجمالي التأخيرات السابقة: ${e.late_count || 0} مرات (${e.total_late_minutes || 0} دقيقة)`}>
                                  ⏰ {e.late_count || 0} تأخير ({e.total_late_minutes || 0} د)
                                </span>
                              )}
                            </div>

                            <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: 3, paddingRight: 30, direction: 'ltr', textAlign: 'right' }}>
                              {e.student_phone || 'بدون هاتف'}
                            </div>
                          </div>

                          {/* Attendance Status Buttons */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            {/* Present Button */}
                            <button
                              type="button"
                              onClick={() => setStudentStatus(e.id, 'present')}
                              style={{
                                padding: '0.45rem 0.95rem', borderRadius: 8,
                                border: curStatus === 'present' ? '2px solid #16a34a' : '1px solid var(--border)',
                                background: curStatus === 'present' ? '#16a34a' : 'var(--cream)',
                                color: curStatus === 'present' ? '#fff' : 'var(--ink)',
                                fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer',
                                display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit'
                              }}
                            >
                              <Check size={14} /> حاضر
                            </button>

                            {/* Late Button */}
                            <button
                              type="button"
                              onClick={() => setStudentStatus(e.id, 'late', curLateMin || 15)}
                              style={{
                                padding: '0.45rem 0.95rem', borderRadius: 8,
                                border: curStatus === 'late' ? '2px solid #ea580c' : '1px solid var(--border)',
                                background: curStatus === 'late' ? '#ea580c' : 'var(--cream)',
                                color: curStatus === 'late' ? '#fff' : '#c2410c',
                                fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer',
                                display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit'
                              }}
                            >
                              <Clock size={14} /> متأخر
                            </button>

                            {/* Absent Button */}
                            <button
                              type="button"
                              onClick={() => setStudentStatus(e.id, 'absent')}
                              style={{
                                padding: '0.45rem 0.95rem', borderRadius: 8,
                                border: curStatus === 'absent' ? '2px solid #ef4444' : '1px solid var(--border)',
                                background: curStatus === 'absent' ? '#ef4444' : 'var(--cream)',
                                color: curStatus === 'absent' ? '#fff' : 'var(--ink)',
                                fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer',
                                display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit'
                              }}
                            >
                              <X size={14} /> غائب
                            </button>

                            {/* Excused Button */}
                            <button
                              type="button"
                              onClick={() => setStudentStatus(e.id, 'excused')}
                              style={{
                                padding: '0.45rem 0.85rem', borderRadius: 8,
                                border: curStatus === 'excused' ? '2px solid #d97706' : '1px solid var(--border)',
                                background: curStatus === 'excused' ? '#d97706' : 'var(--cream)',
                                color: curStatus === 'excused' ? '#fff' : 'var(--ink-muted)',
                                fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer',
                                display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'inherit'
                              }}
                            >
                              معذور
                            </button>
                          </div>

                          {/* If Late: Duration picker */}
                          {curStatus === 'late' && (
                            <div style={{
                              display: 'flex', alignItems: 'center', gap: 6,
                              background: 'rgba(234,88,12,0.08)', border: '1px solid rgba(234,88,12,0.25)',
                              borderRadius: 8, padding: '4px 8px', flexWrap: 'wrap'
                            }}>
                              <span style={{ fontSize: '0.72rem', color: '#c2410c', fontWeight: 800 }}>تأخر:</span>
                              {[10, 15, 20, 30, 45].map(min => (
                                <button
                                  key={min}
                                  type="button"
                                  onClick={() => setStudentLateMinutes(e.id, min)}
                                  style={{
                                    padding: '2px 6px', borderRadius: 5, border: 'none',
                                    background: parseInt(curLateMin, 10) === min ? '#ea580c' : '#fff',
                                    color: parseInt(curLateMin, 10) === min ? '#fff' : '#c2410c',
                                    fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer'
                                  }}
                                >
                                  {min}د
                                </button>
                              ))}
                              <input
                                type="number"
                                min="1"
                                max="180"
                                value={curLateMin}
                                onChange={ev => setStudentLateMinutes(e.id, ev.target.value)}
                                style={{
                                  width: 44, padding: '2px 4px', borderRadius: 5,
                                  border: '1px solid rgba(234,88,12,0.3)', textAlign: 'center',
                                  fontSize: '0.72rem', fontWeight: 800, color: '#c2410c', background: '#fff'
                                }}
                                title="أو حدد عدد الدقائق يدوياً"
                              />
                              <span style={{ fontSize: '0.7rem', color: '#c2410c' }}>دقيقة</span>
                            </div>
                          )}

                          {/* Quick Note input */}
                          <div style={{ flex: '1 1 180px' }}>
                            <input
                              type="text"
                              placeholder="ملاحظة سريعة (سبب التأخير أو الغياب)..."
                              value={curNotes}
                              onChange={ev => setStudentNote(e.id, ev.target.value)}
                              style={{
                                width: '100%', boxSizing: 'border-box',
                                padding: '0.4rem 0.75rem', borderRadius: 7,
                                border: '1px solid var(--border)', background: 'var(--cream)',
                                fontSize: '0.78rem', outline: 'none', fontFamily: 'inherit'
                              }}
                            />
                          </div>

                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Save Bar */}
                {enrollments.length > 0 && (
                  <div style={{ marginTop: '1.75rem', borderTop: '1px solid var(--border)', paddingTop: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                      ℹ️ حفظ التحضير يحدث تلقائياً سجل الغياب لكل طالب ويطبق قاعدة الحرمان من الشهادة فور بلوغ 3 غيابات.
                    </div>

                    <button
                      type="button"
                      onClick={handleSaveAttendance}
                      disabled={savingAttendance}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 8,
                        padding: '0.75rem 2.25rem', borderRadius: 10,
                        background: 'var(--navy)', color: '#fff', border: 'none',
                        fontWeight: 800, fontSize: '0.95rem', cursor: savingAttendance ? 'not-allowed' : 'pointer',
                        fontFamily: 'inherit', boxShadow: 'var(--shadow-sm)', opacity: savingAttendance ? 0.7 : 1
                      }}
                    >
                      <Save size={18} color="var(--gold)" />
                      {savingAttendance ? 'جاري الحفظ...' : 'حفظ سجل حضور الجلسة'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
