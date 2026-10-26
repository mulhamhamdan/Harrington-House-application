import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { Calendar, Clock, MapPin, Plus, User, AlertTriangle, CheckCircle2, X, Trash2, Filter, Layers, BookOpen, ExternalLink } from 'lucide-react';
import { extractSlotsFromGroup, DAYS_KEY_MAP, ALL_DAYS, normalizeDay, timeToMinutes, doTimesOverlap } from '../../utils/scheduleConflictEngine';

const LANG_MAP = {
  english: { ar: 'الإنجليزية', en: 'English', fr: 'Anglais' },
  french:  { ar: 'الفرنسية',  en: 'French',  fr: 'Français' },
  german:  { ar: 'الألمانية',  en: 'German',  fr: 'Allemand' },
  spanish: { ar: 'الإسبانية',  en: 'Spanish', fr: 'Espagnol' }
};

const LANG_COLORS = { english: '#3b82f6', french: '#8b5cf6', german: '#f59e0b', spanish: '#ec4899' };

const SCHEDULE_I18N = {
  ar: {
    pageTitle: 'إدارة الجداول الحصصية والقاعات',
    pageSubtitle: 'مصفوفة أوقات الدروس الأسبوعية وتوزيع القاعات دون تعارضات',
    filterAll: (count) => `الكل (${count})`,
    filterCourses: (count) => `مجموعات الكورسات (${count})`,
    filterSchedules: (count) => `الجداول العامة (${count})`,
    myClassesOnlyActive: 'حصصي فقط (مفعل)',
    showMyClassesOnly: 'عرض حصصي فقط',
    btnAddClass: 'إضافة حصة للجدول',
    classesCount: (count) => `${count} حصة`,
    noClassesDay: 'لا توجد حصص في هذا اليوم',
    tagCourse: 'كورس',
    durationSuffix: (h) => `(${h} س)`,
    unassignedTeacher: 'غير محدد',
    unassignedRoom: 'قاعة غير محددة',
    btnViewGroup: 'عرض المجموعة',
    confirmDelete: 'هل أنت متأكد من حذف هذه الحصة من الجدول؟',
    modalTitle: 'إضافة حصة أسبوعية للجدول',
    labelCourseTitle: 'عنوان المادة / الدورة',
    labelLanguage: 'اللغة',
    labelLevel: 'المستوى',
    labelTeacher: 'المعلم المحاضر',
    labelClassroom: 'القاعة الدراسية',
    roomCapacity: (cap) => `(سعة ${cap})`,
    labelDay: 'اليوم',
    labelStartTime: 'وقت البداية',
    labelEndTime: 'وقت النهاية',
    btnSubmitSchedule: 'تثبيت الحصة في الجدول',
    conflictTeacherBusy: 'المعلم مشغول',
    conflictRoomBooked: 'القاعة محجوزة',
    conflictTeacherCourse: 'المعلم لديه حصة كورس',
    conflictRoomCourse: 'القاعة محجوزة لمجموعة كورس',
    conflictBanner: (reason, title, time) => `تعارض في الجدول! (${reason}) في الحصة: ${title} بالوقت (${time})`,
    errAdd: 'خطأ أثناء إضافة الحصة',
    errDelete: 'خطأ في الحذف',
  },
  en: {
    pageTitle: 'Timetable & Classroom Management',
    pageSubtitle: 'Weekly class schedule matrix and conflict-free room allocation',
    filterAll: (count) => `All (${count})`,
    filterCourses: (count) => `Course Groups (${count})`,
    filterSchedules: (count) => `General Timetables (${count})`,
    myClassesOnlyActive: 'My Classes Only (Active)',
    showMyClassesOnly: 'Show My Classes Only',
    btnAddClass: 'Add Class to Timetable',
    classesCount: (count) => `${count} class${count === 1 ? '' : 'es'}`,
    noClassesDay: 'No classes scheduled for this day',
    tagCourse: 'Course',
    durationSuffix: (h) => `(${h} hrs)`,
    unassignedTeacher: 'Not specified',
    unassignedRoom: 'Unassigned classroom',
    btnViewGroup: 'View Group',
    confirmDelete: 'Are you sure you want to remove this class from the schedule?',
    modalTitle: 'Add Weekly Class to Timetable',
    labelCourseTitle: 'Course / Subject Title',
    labelLanguage: 'Language',
    labelLevel: 'Level',
    labelTeacher: 'Instructor / Teacher',
    labelClassroom: 'Classroom',
    roomCapacity: (cap) => `(Capacity: ${cap})`,
    labelDay: 'Day',
    labelStartTime: 'Start Time',
    labelEndTime: 'End Time',
    btnSubmitSchedule: 'Confirm Class on Timetable',
    conflictTeacherBusy: 'Teacher is busy',
    conflictRoomBooked: 'Room is booked',
    conflictTeacherCourse: 'Teacher has a scheduled course group',
    conflictRoomCourse: 'Room is reserved for a course group',
    conflictBanner: (reason, title, time) => `Schedule conflict! (${reason}) with class: ${title} at (${time})`,
    errAdd: 'Error adding class to schedule',
    errDelete: 'Error deleting class',
  },
  fr: {
    pageTitle: 'Gestion du Planning & des Salles',
    pageSubtitle: 'Planning hebdomadaire des cours et attribution des salles sans conflits',
    filterAll: (count) => `Tous (${count})`,
    filterCourses: (count) => `Groupes de cours (${count})`,
    filterSchedules: (count) => `Plannings généraux (${count})`,
    myClassesOnlyActive: 'Mes cours uniquement (Actif)',
    showMyClassesOnly: 'Afficher mes cours uniquement',
    btnAddClass: 'Ajouter un cours au planning',
    classesCount: (count) => `${count} cours`,
    noClassesDay: 'Aucun cours programmé ce jour',
    tagCourse: 'Cours',
    durationSuffix: (h) => `(${h} h)`,
    unassignedTeacher: 'Non spécifié',
    unassignedRoom: 'Salle non assignée',
    btnViewGroup: 'Voir le groupe',
    confirmDelete: 'Êtes-vous sûr de vouloir supprimer ce cours du planning ?',
    modalTitle: 'Ajouter un cours hebdomadaire au planning',
    labelCourseTitle: 'Titre du cours / matière',
    labelLanguage: 'Langue',
    labelLevel: 'Niveau',
    labelTeacher: 'Enseignant formateur',
    labelClassroom: 'Salle de cours',
    roomCapacity: (cap) => `(Capacité : ${cap})`,
    labelDay: 'Jour',
    labelStartTime: 'Heure de début',
    labelEndTime: 'Heure de fin',
    btnSubmitSchedule: 'Valider le cours au planning',
    conflictTeacherBusy: 'Enseignant occupé',
    conflictRoomBooked: 'Salle réservée',
    conflictTeacherCourse: 'L\'enseignant a une séance de cours',
    conflictRoomCourse: 'Salle réservée pour un groupe de cours',
    conflictBanner: (reason, title, time) => `Conflit d'horaire ! (${reason}) avec le cours : ${title} à (${time})`,
    errAdd: 'Erreur lors de l\'ajout du cours',
    errDelete: 'Erreur lors de la suppression',
  }
};

export default function ScheduleManager() {
  const { profile, isAdmin, isAcademicDirector, isTeacher } = useAuth();
  const { language, isRtl } = useLanguage();
  const tr = SCHEDULE_I18N[language] || SCHEDULE_I18N.en;
  const navigate = useNavigate();
  const canManageSchedule = isAdmin || isAcademicDirector;

  const [schedules, setSchedules] = useState([]);
  const [courseGroupSlots, setCourseGroupSlots] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewFilter, setViewFilter] = useState('all'); // 'all', 'courses', 'schedules'
  const [teacherOnly, setTeacherOnly] = useState(isTeacher);

  // Modals & Forms
  const [showAddModal, setShowAddModal] = useState(false);
  const [conflictWarning, setConflictWarning] = useState('');
  const [form, setForm] = useState({
    course_name: 'English for Starters',
    language: 'english',
    level: 'A1',
    teacher_id: '',
    classroom_id: '',
    day_of_week: 'sunday',
    time_start: '09:00',
    time_end: '11:00',
    notes: ''
  });

  async function loadData() {
    setLoading(true);
    try {
      const [{ data: sData }, { data: tData }, { data: cData }, { data: gData }] = await Promise.all([
        portalClient.database
          .from('academy_schedules')
          .select('*, academy_teachers(full_name), academy_classrooms(room_name)')
          .order('created_at', { ascending: false }),
        portalClient.database
          .from('academy_teachers')
          .select('id, full_name, specialization')
          .eq('status', 'active'),
        portalClient.database
          .from('academy_classrooms')
          .select('*'),
        portalClient.database
          .from('course_groups')
          .select('*, courses(id, title_ar, title_en), academy_teachers(full_name)')
          .in('status', ['open', 'in_progress', 'full'])
      ]);

      setSchedules(sData || []);
      setTeachers(tData || []);
      setClassrooms(cData || []);

      // Extract all granular slots from active course groups
      const extractedSlots = (gData || []).flatMap(g => {
        const slots = extractSlotsFromGroup(g);
        return slots.map(slot => {
          const normKey = normalizeDay(slot.day);
          const dayMeta = DAYS_KEY_MAP[normKey];
          const courseTitle = language === 'ar'
            ? (g.courses?.title_ar || g.courses?.title_en || 'كورس مخصص')
            : (g.courses?.title_en || g.courses?.title_ar || 'Custom Course');

          return {
            id: `cg-${g.id}-${slot.day}-${slot.start_time}`,
            isGroupSlot: true,
            groupId: g.id,
            courseId: g.course_id,
            course_name: courseTitle,
            group_name: g.group_name,
            teacher_id: g.teacher_id,
            teacher_name: g.academy_teachers?.full_name || tr.unassignedTeacher,
            classroom_name: g.location || tr.unassignedRoom,
            location: g.location || '',
            day_key: normKey,
            day_of_week: dayMeta?.ar || slot.day,
            time_start: slot.start_time,
            time_end: slot.end_time,
            duration_hours: slot.duration_hours,
            start_date: g.start_date,
            end_date: g.end_date,
          };
        });
      });

      setCourseGroupSlots(extractedSlots);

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
  }, [language]);

  function checkConflict(teacherId, roomId, dayKeyOrAr, start, end) {
    const targetDayKey = normalizeDay(dayKeyOrAr);
    const selectedRoom = classrooms.find(c => c.id === roomId);
    const roomName = selectedRoom?.room_name?.trim().toLowerCase();

    // 1. Check against academy_schedules
    const schedConflict = schedules.find(s => {
      if (normalizeDay(s.day_of_week) !== targetDayKey) return false;
      const isSameTeacher = teacherId && s.teacher_id === teacherId;
      const isSameRoom = roomId && s.classroom_id === roomId;
      if (!isSameTeacher && !isSameRoom) return false;
      return doTimesOverlap(s.time_start, s.time_end, start, end);
    });
    if (schedConflict) {
      return {
        type: 'schedule',
        title: schedConflict.course_name,
        time: `${schedConflict.time_start} - ${schedConflict.time_end}`,
        reason: schedConflict.teacher_id === teacherId ? tr.conflictTeacherBusy : tr.conflictRoomBooked,
      };
    }

    // 2. Check against course group slots
    const groupConflict = courseGroupSlots.find(slot => {
      if (slot.day_key !== targetDayKey) return false;

      const isSameTeacher = teacherId && slot.teacher_id === teacherId;
      const slotLoc = (slot.location || '').trim().toLowerCase();
      const isSameRoom = roomName && (slotLoc.includes(roomName) || roomName.includes(slotLoc));
      if (!isSameTeacher && !isSameRoom) return false;

      return doTimesOverlap(slot.time_start, slot.time_end, start, end);
    });

    if (groupConflict) {
      return {
        type: 'course_group',
        title: `${groupConflict.course_name} (${groupConflict.group_name})`,
        time: `${groupConflict.time_start} - ${groupConflict.time_end}`,
        reason: groupConflict.teacher_id === teacherId ? tr.conflictTeacherCourse : tr.conflictRoomCourse,
      };
    }

    return null;
  }

  async function handleAddSchedule(e) {
    e.preventDefault();
    setConflictWarning('');

    const conflict = checkConflict(form.teacher_id, form.classroom_id, form.day_of_week, form.time_start, form.time_end);
    if (conflict) {
      setConflictWarning(tr.conflictBanner(conflict.reason, conflict.title, conflict.time));
      return;
    }

    try {
      // Store standard Arabic day value in DB for backward compatibility
      const normDay = normalizeDay(form.day_of_week);
      const dbDayValue = DAYS_KEY_MAP[normDay]?.ar || form.day_of_week;

      const payload = {
        course_name: form.course_name,
        language: form.language,
        level: form.level,
        teacher_id: form.teacher_id || null,
        classroom_id: form.classroom_id || null,
        day_of_week: dbDayValue,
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
      alert(err.message || tr.errAdd);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm(tr.confirmDelete)) return;
    try {
      await portalClient.database.from('academy_schedules').delete().eq('id', id);
      loadData();
    } catch (e) {
      alert(e.message || tr.errDelete);
    }
  }

  return (
    <div style={{
      padding: '2rem',
      direction: isRtl ? 'rtl' : 'ltr',
      fontFamily: isRtl ? "'Cairo','Segoe UI',sans-serif" : "'Inter',-apple-system,BlinkMacSystemFont,sans-serif",
      color: 'var(--ink)'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {tr.pageTitle}
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            {tr.pageSubtitle}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* Filter tabs */}
          <div style={{ display: 'flex', background: 'var(--cream)', padding: 4, borderRadius: 10, border: '1px solid var(--border)', gap: 4 }}>
            <button
              onClick={() => setViewFilter('all')}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '0.45rem 0.85rem', borderRadius: 8, border: 'none',
                background: viewFilter === 'all' ? 'var(--navy)' : 'transparent',
                color: viewFilter === 'all' ? '#fff' : 'var(--ink-muted)',
                fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'inherit'
              }}
            >
              <Layers size={14} /> {tr.filterAll(schedules.length + courseGroupSlots.length)}
            </button>
            <button
              onClick={() => setViewFilter('courses')}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '0.45rem 0.85rem', borderRadius: 8, border: 'none',
                background: viewFilter === 'courses' ? 'var(--navy)' : 'transparent',
                color: viewFilter === 'courses' ? '#fff' : 'var(--ink-muted)',
                fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'inherit'
              }}
            >
              <BookOpen size={14} /> {tr.filterCourses(courseGroupSlots.length)}
            </button>
            <button
              onClick={() => setViewFilter('schedules')}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '0.45rem 0.85rem', borderRadius: 8, border: 'none',
                background: viewFilter === 'schedules' ? 'var(--navy)' : 'transparent',
                color: viewFilter === 'schedules' ? '#fff' : 'var(--ink-muted)',
                fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'inherit'
              }}
            >
              <Calendar size={14} /> {tr.filterSchedules(schedules.length)}
            </button>
          </div>

          {isTeacher && (
            <button
              onClick={() => setTeacherOnly(p => !p)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '0.45rem 0.9rem', borderRadius: 8, border: '1px solid var(--border)',
                background: teacherOnly ? 'var(--gold)' : 'var(--cream)',
                color: teacherOnly ? '#fff' : 'var(--navy)',
                fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'inherit'
              }}
            >
              <User size={14} /> {teacherOnly ? tr.myClassesOnlyActive : tr.showMyClassesOnly}
            </button>
          )}

          {canManageSchedule && (
            <button
              onClick={() => setShowAddModal(true)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: 'var(--gold)', border: 'none', borderRadius: 10,
                color: 'var(--white)', fontWeight: 700, fontSize: '0.875rem',
                padding: '0.65rem 1.25rem', cursor: 'pointer', fontFamily: 'inherit', boxShadow: 'var(--shadow-sm)'
              }}
            >
              <Plus size={16} /> {tr.btnAddClass}
            </button>
          )}
        </div>
      </div>

      {/* DAYS MATRIX */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1.25rem' }}>
        {ALL_DAYS.map(dayKey => {
          const dayMeta = DAYS_KEY_MAP[dayKey];
          const dayLabel = dayMeta?.[language] || dayMeta?.en || dayKey;

          let dayItems = [];
          if (viewFilter === 'all' || viewFilter === 'schedules') {
            dayItems.push(...schedules.filter(s => normalizeDay(s.day_of_week) === dayKey));
          }
          if (viewFilter === 'all' || viewFilter === 'courses') {
            dayItems.push(...courseGroupSlots.filter(s => s.day_key === dayKey));
          }
          if (teacherOnly) {
            dayItems = dayItems.filter(item => {
              const matchId = profile?.linked_teacher_id && (String(item.teacher_id) === String(profile.linked_teacher_id));
              const matchName = profile?.full_name && (
                item.teacher_name?.trim().toLowerCase() === profile.full_name?.trim().toLowerCase() ||
                item.academy_teachers?.full_name?.trim().toLowerCase() === profile.full_name?.trim().toLowerCase()
              );
              return matchId || matchName;
            });
          }
          // Sort by start time ascending
          dayItems.sort((a, b) => (a.time_start || '').localeCompare(b.time_start || ''));

          return (
            <div key={dayKey} style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ padding: '0.85rem 1.25rem', background: 'var(--cream)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
                  {dayLabel}
                </h3>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, background: 'var(--gold)', color: '#fff', padding: '2px 8px', borderRadius: 100 }}>
                  {tr.classesCount(dayItems.length)}
                </span>
              </div>

              <div style={{ padding: '1rem', minHeight: 120, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {dayItems.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'var(--ink-light)', fontSize: '0.82rem', padding: '1.5rem 0' }}>
                    {tr.noClassesDay}
                  </div>
                ) : (
                  dayItems.map(item => {
                    if (item.isGroupSlot) {
                      return (
                        <div
                          key={item.id}
                          style={{
                            border: '1px solid rgba(217, 119, 6, 0.3)',
                            [isRtl ? 'borderRight' : 'borderLeft']: '4px solid var(--gold)',
                            borderRadius: 10,
                            padding: '0.85rem',
                            background: '#fffdf9',
                            position: 'relative'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                            <div>
                              <h4 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: 'var(--navy)' }}>
                                {item.course_name}
                              </h4>
                              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--gold-dark)', marginTop: 2 }}>
                                {item.group_name}
                              </div>
                            </div>
                            <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#b45309', background: '#fef3c7', padding: '2px 7px', borderRadius: 4, display: 'flex', alignItems: 'center', gap: 3 }}>
                              <BookOpen size={10} /> {tr.tagCourse}
                            </span>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 6 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Clock size={12} style={{ color: 'var(--gold)' }} />
                              <span style={{ fontWeight: 700, color: 'var(--navy)' }}>{item.time_start} - {item.time_end}</span>
                              {item.duration_hours && <span style={{ fontSize: '0.72rem', color: 'var(--ink-light)' }}>{tr.durationSuffix(item.duration_hours)}</span>}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <User size={12} style={{ color: 'var(--gold)' }} />
                              <span>{item.teacher_name}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <MapPin size={12} style={{ color: 'var(--gold)' }} />
                              <span>{item.classroom_name}</span>
                            </div>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                            <button
                              onClick={() => navigate(`/portal/courses/${item.courseId}/groups/${item.groupId}`)}
                              style={{
                                display: 'inline-flex', alignItems: 'center', gap: 4,
                                background: 'none', border: 'none', color: 'var(--gold-dark)',
                                fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', padding: 0,
                                fontFamily: 'inherit'
                              }}
                            >
                              <span>{tr.btnViewGroup}</span>
                              <ExternalLink size={10} />
                            </button>
                          </div>
                        </div>
                      );
                    }

                    // Standard academy_schedules item
                    const langColor = LANG_COLORS[item.language] || 'var(--gold)';
                    return (
                      <div
                        key={item.id}
                        style={{
                          border: `1px solid ${langColor}40`,
                          [isRtl ? 'borderRight' : 'borderLeft']: `4px solid ${langColor}`,
                          borderRadius: 10,
                          padding: '0.85rem',
                          background: 'var(--white)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                          <h4 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 700, color: 'var(--navy)' }}>{item.course_name}</h4>
                          <span style={{ fontSize: '0.7rem', fontWeight: 800, color: langColor, background: `${langColor}15`, padding: '1px 6px', borderRadius: 4 }}>
                            {item.level}
                          </span>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 6 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Clock size={12} style={{ color: 'var(--gold)' }} />
                            <span>{item.time_start} - {item.time_end}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <User size={12} style={{ color: 'var(--gold)' }} />
                            <span>{item.academy_teachers?.full_name || tr.unassignedTeacher}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <MapPin size={12} style={{ color: 'var(--gold)' }} />
                            <span>{item.academy_classrooms?.room_name || tr.unassignedRoom}</span>
                          </div>
                        </div>

                        {canManageSchedule && (
                          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
                            <button onClick={() => handleDelete(item.id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: 2 }}><Trash2 size={13} /></button>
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
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', direction: isRtl ? 'rtl' : 'ltr' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 520, padding: '1.5rem', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)', fontFamily: 'inherit' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.1rem', fontWeight: 800 }}>{tr.modalTitle}</h3>
              <button onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)' }}><X size={20} /></button>
            </div>

            {conflictWarning && (
              <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', borderRadius: 8, padding: '0.75rem', marginBottom: '1rem', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={16} /> {conflictWarning}
              </div>
            )}

            <form onSubmit={handleAddSchedule} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelCourseTitle}</label>
                <input type="text" required value={form.course_name} onChange={e => setForm({ ...form, course_name: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box', fontFamily: 'inherit' }} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelLanguage}</label>
                  <select value={form.language} onChange={e => setForm({ ...form, language: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', fontFamily: 'inherit' }}>
                    <option value="english">{LANG_MAP.english[language] || 'English'}</option>
                    <option value="french">{LANG_MAP.french[language] || 'Français'}</option>
                    <option value="german">{LANG_MAP.german[language] || 'German'}</option>
                    <option value="spanish">{LANG_MAP.spanish[language] || 'Espagnol'}</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelLevel}</label>
                  <select value={form.level} onChange={e => setForm({ ...form, level: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', fontFamily: 'inherit' }}>
                    {['A1','A2','B1','B2','C1','C2'].map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelTeacher}</label>
                  <select value={form.teacher_id} onChange={e => setForm({ ...form, teacher_id: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', fontFamily: 'inherit' }}>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelClassroom}</label>
                  <select value={form.classroom_id} onChange={e => setForm({ ...form, classroom_id: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', fontFamily: 'inherit' }}>
                    {classrooms.map(c => <option key={c.id} value={c.id}>{c.room_name} {tr.roomCapacity(c.capacity)}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelDay}</label>
                  <select value={form.day_of_week} onChange={e => setForm({ ...form, day_of_week: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', fontFamily: 'inherit' }}>
                    {ALL_DAYS.map(dayKey => {
                      const dm = DAYS_KEY_MAP[dayKey];
                      return (
                        <option key={dayKey} value={dayKey}>
                          {dm?.[language] || dm?.en || dayKey}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelStartTime}</label>
                  <input type="time" value={form.time_start} onChange={e => setForm({ ...form, time_start: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', fontFamily: 'inherit' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelEndTime}</label>
                  <input type="time" value={form.time_end} onChange={e => setForm({ ...form, time_end: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', fontFamily: 'inherit' }} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: '1rem' }}>
                <button type="submit" style={{ flex: 1, padding: '0.75rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                  {tr.btnSubmitSchedule}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
