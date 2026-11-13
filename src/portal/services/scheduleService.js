// scheduleConflictEngine.js
// Harrington House - Comprehensive Course Scheduling & Conflict Detection Engine

export const DAYS_KEY_MAP = {
  sunday:    { key: 'sunday',    ar: 'الأحد',   en: 'Sunday',    fr: 'Dimanche' },
  monday:    { key: 'monday',    ar: 'الاثنين', en: 'Monday',    fr: 'Lundi' },
  tuesday:   { key: 'tuesday',   ar: 'الثلاثاء', en: 'Tuesday',   fr: 'Mardi' },
  wednesday: { key: 'wednesday', ar: 'الأربعاء', en: 'Wednesday', fr: 'Mercredi' },
  thursday:  { key: 'thursday',  ar: 'الخميس',  en: 'Thursday',  fr: 'Jeudi' },
  friday:    { key: 'friday',    ar: 'الجمعة',  en: 'Friday',    fr: 'Vendredi' },
  saturday:  { key: 'saturday',  ar: 'السبت',   en: 'Saturday',  fr: 'Samedi' },
};

export const ALL_DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/**
 * Normalizes day string from English, Arabic, or French into standard day key ('monday', etc.)
 */
export function normalizeDay(day) {
  if (!day) return '';
  const d = String(day).trim().toLowerCase().replace(/[إأآ]/g, 'ا');
  for (const [k, obj] of Object.entries(DAYS_KEY_MAP)) {
    if (k === d) return k;
    const arNorm = obj.ar.replace(/[إأآ]/g, 'ا');
    if (arNorm === d) return k;
    if (obj.en.toLowerCase() === d) return k;
    if (obj.fr.toLowerCase() === d) return k;
  }
  return d;
}

/**
 * Converts "HH:MM" or "HH:MM:SS" string to total minutes from midnight
 */
export function timeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const parts = String(timeStr).split(':');
  const h = parseInt(parts[0], 10) || 0;
  const m = parseInt(parts[1], 10) || 0;
  return h * 60 + m;
}

/**
 * Converts minutes from midnight into "HH:MM"
 */
export function minutesToTime(totalMins) {
  const norm = ((totalMins % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Calculates end time string from start time and duration in hours
 */
export function calculateEndTime(startTime, durationHours = 1.5) {
  if (!startTime) return '';
  const startMins = timeToMinutes(startTime);
  const addMins = Math.round((parseFloat(durationHours) || 1.5) * 60);
  return minutesToTime(startMins + addMins);
}

/**
 * Formats time range nicely e.g. "15:00 - 16:30"
 */
export function formatTimeRange(start, end) {
  if (!start) return '—';
  const s = String(start).slice(0, 5);
  const e = end ? String(end).slice(0, 5) : '';
  return e ? `${s} — ${e}` : s;
}

/**
 * Checks if two date ranges overlap
 */
export function doDateRangesOverlap(startA, endA, startB, endB) {
  if (!startA || !endA || !startB || !endB) return true;
  const sA = new Date(startA).getTime();
  const eA = new Date(endA).getTime();
  const sB = new Date(startB).getTime();
  const eB = new Date(endB).getTime();
  if (isNaN(sA) || isNaN(eA) || isNaN(sB) || isNaN(eB)) return true;
  return sA <= eB && eA >= sB;
}

/**
 * Normalizes location/room string for clean matching
 */
export function normalizeLocation(loc) {
  if (!loc) return '';
  return String(loc).trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Extracts normalized session slots from a course_groups record
 */
export function extractSlotsFromGroup(group) {
  if (Array.isArray(group.schedule_slots) && group.schedule_slots.length > 0) {
    return group.schedule_slots.map(s => {
      const day = normalizeDay(s.day || s.day_ar);
      const start_time = (s.start_time || '10:00').slice(0, 5);
      const duration_hours = parseFloat(s.duration_hours || group.session_duration_hours || 1.5);
      const end_time = (s.end_time ? s.end_time.slice(0, 5) : calculateEndTime(start_time, duration_hours));
      return {
        day,
        day_ar: DAYS_KEY_MAP[day]?.ar || day,
        start_time,
        end_time,
        duration_hours,
      };
    });
  }

  // Fallback to days_of_week and session_time
  const days = Array.isArray(group.days_of_week) ? group.days_of_week : [];
  const start_time = group.session_time ? group.session_time.slice(0, 5) : '10:00';
  const duration_hours = parseFloat(group.session_duration_hours || 1.5);
  const end_time = calculateEndTime(start_time, duration_hours);

  return days.map(d => {
    const day = normalizeDay(d);
    return {
      day,
      day_ar: DAYS_KEY_MAP[day]?.ar || day,
      start_time,
      end_time,
      duration_hours,
    };
  });
}

/**
 * Extracts normalized session slots from academy_schedules
 */
export function extractSlotsFromSchedule(s) {
  const day = normalizeDay(s.day_of_week);
  const start_time = (s.time_start || '09:00').slice(0, 5);
  const end_time = (s.time_end || calculateEndTime(start_time, 1.5)).slice(0, 5);
  const startMins = timeToMinutes(start_time);
  const endMins = timeToMinutes(end_time);
  const duration_hours = Math.max(0.5, (endMins - startMins) / 60);

  return [{
    day,
    day_ar: DAYS_KEY_MAP[day]?.ar || day,
    start_time,
    end_time,
    duration_hours,
  }];
}

/**
 * Checks two time intervals on the same day for overlap
 */
export function doTimesOverlap(startA, endA, startB, endB) {
  const sA = timeToMinutes(startA);
  const eA = timeToMinutes(endA);
  const sB = timeToMinutes(startB);
  const eB = timeToMinutes(endB);
  return sA < eB && eA > sB;
}

/**
 * Comprehensive Conflict Detection Function
 * Inspects all candidate slots against existing course_groups and academy_schedules.
 */
export function detectScheduleConflicts({
  slots = [],              // Candidate slots: [{ day, start_time, duration_hours, end_time }, ...]
  teacherId = null,
  teacherName = '',
  location = '',
  startDate = '',
  endDate = '',
  excludeGroupId = null,
  existingGroups = [],
  existingSchedules = [],
  classrooms = [],
  teachers = [],
}) {
  const conflicts = [];
  const bookedSlotsByDay = {};

  const normTargetLoc = normalizeLocation(location);

  // Initialize booked slots dictionary for all standard days
  ALL_DAYS.forEach(d => {
    bookedSlotsByDay[d] = [];
  });

  // Helper to resolve teacher name
  const getTeacherName = (tId, fallbackName) => {
    if (fallbackName) return fallbackName;
    const found = teachers.find(t => t.id === tId);
    return found?.full_name || 'المعلم';
  };

  // Helper to resolve room name
  const getRoomName = (cId, fallbackLoc) => {
    if (cId) {
      const cr = classrooms.find(c => c.id === cId);
      if (cr) return cr.room_name;
    }
    return fallbackLoc || 'القاعة';
  };

  // 1. Process existing course_groups
  existingGroups.forEach(grp => {
    if (excludeGroupId && grp.id === excludeGroupId) return;
    if (grp.status === 'cancelled' || grp.status === 'closed') return;

    // Check date range overlap
    const datesOverlap = doDateRangesOverlap(startDate, endDate, grp.start_date, grp.end_date);
    if (!datesOverlap) return;

    const grpTeacherId = grp.teacher_id;
    const grpTeacherName = grp.academy_teachers?.full_name || getTeacherName(grpTeacherId);
    const grpLocation = grp.location || '';
    const normGrpLoc = normalizeLocation(grpLocation);
    const grpCourseTitle = grp.courses?.title_ar || grp.courses?.title_en || grp.group_name || 'كورس';

    const grpSlots = extractSlotsFromGroup(grp);

    grpSlots.forEach(gSlot => {
      if (!gSlot.day) return;

      const isSameTeacher = teacherId && grpTeacherId && teacherId === grpTeacherId;
      const isSameRoom = normTargetLoc && normGrpLoc && normTargetLoc === normGrpLoc;

      // Register into bookedSlotsByDay if it matches the current teacher or room
      if (isSameTeacher || isSameRoom) {
        if (!bookedSlotsByDay[gSlot.day]) bookedSlotsByDay[gSlot.day] = [];
        bookedSlotsByDay[gSlot.day].push({
          source: 'course_group',
          groupId: grp.id,
          courseTitle: grpCourseTitle,
          groupName: grp.group_name,
          teacherName: grpTeacherName,
          location: grpLocation,
          isTeacherBusy: isSameTeacher,
          isRoomBusy: isSameRoom,
          start_time: gSlot.start_time,
          end_time: gSlot.end_time,
          duration_hours: gSlot.duration_hours,
        });
      }

      // Check conflict against each candidate slot
      slots.forEach((cSlot, slotIdx) => {
        if (normalizeDay(cSlot.day) !== gSlot.day) return;

        const candidateEnd = cSlot.end_time || calculateEndTime(cSlot.start_time, cSlot.duration_hours);
        const overlaps = doTimesOverlap(cSlot.start_time, candidateEnd, gSlot.start_time, gSlot.end_time);

        if (overlaps) {
          if (isSameTeacher) {
            conflicts.push({
              slotIndex: slotIdx,
              day: cSlot.day,
              day_ar: DAYS_KEY_MAP[cSlot.day]?.ar || cSlot.day,
              type: 'teacher',
              title: `تعارض في جدول المعلم (${grpTeacherName})`,
              detail: `المعلم لديه حصة أخرى في كورس "${grpCourseTitle}" (${grp.group_name}) من ${gSlot.start_time} إلى ${gSlot.end_time}`,
              conflictingEntity: grpTeacherName,
              conflictingItemName: grpCourseTitle,
              timeRange: `${cSlot.start_time} — ${candidateEnd}`,
              conflictingTime: `${gSlot.start_time} — ${gSlot.end_time}`,
            });
          }

          if (isSameRoom) {
            conflicts.push({
              slotIndex: slotIdx,
              day: cSlot.day,
              day_ar: DAYS_KEY_MAP[cSlot.day]?.ar || cSlot.day,
              type: 'room',
              title: `تعارض في القاعة (${grpLocation})`,
              detail: `القاعة محجوزة لكورس "${grpCourseTitle}" (${grp.group_name} - المعلم: ${grpTeacherName}) من ${gSlot.start_time} إلى ${gSlot.end_time}`,
              conflictingEntity: grpLocation,
              conflictingItemName: grpCourseTitle,
              timeRange: `${cSlot.start_time} — ${candidateEnd}`,
              conflictingTime: `${gSlot.start_time} — ${gSlot.end_time}`,
            });
          }
        }
      });
    });
  });

  // 2. Process existing academy_schedules
  existingSchedules.forEach(sch => {
    if (sch.status === 'cancelled') return;

    const schTeacherId = sch.teacher_id;
    const schTeacherName = sch.academy_teachers?.full_name || getTeacherName(schTeacherId);
    const schRoomName = sch.academy_classrooms?.room_name || getRoomName(sch.classroom_id);
    const normSchLoc = normalizeLocation(schRoomName);
    const schCourseTitle = sch.course_name || 'حصة أسبوعية';

    const schSlots = extractSlotsFromSchedule(sch);

    schSlots.forEach(sSlot => {
      if (!sSlot.day) return;

      const isSameTeacher = teacherId && schTeacherId && teacherId === schTeacherId;
      const isSameRoom = normTargetLoc && normSchLoc && normTargetLoc === normSchLoc;

      if (isSameTeacher || isSameRoom) {
        if (!bookedSlotsByDay[sSlot.day]) bookedSlotsByDay[sSlot.day] = [];
        bookedSlotsByDay[sSlot.day].push({
          source: 'academy_schedule',
          scheduleId: sch.id,
          courseTitle: schCourseTitle,
          groupName: schCourseTitle,
          teacherName: schTeacherName,
          location: schRoomName,
          isTeacherBusy: isSameTeacher,
          isRoomBusy: isSameRoom,
          start_time: sSlot.start_time,
          end_time: sSlot.end_time,
          duration_hours: sSlot.duration_hours,
        });
      }

      slots.forEach((cSlot, slotIdx) => {
        if (normalizeDay(cSlot.day) !== sSlot.day) return;

        const candidateEnd = cSlot.end_time || calculateEndTime(cSlot.start_time, cSlot.duration_hours);
        const overlaps = doTimesOverlap(cSlot.start_time, candidateEnd, sSlot.start_time, sSlot.end_time);

        if (overlaps) {
          if (isSameTeacher) {
            conflicts.push({
              slotIndex: slotIdx,
              day: cSlot.day,
              day_ar: DAYS_KEY_MAP[cSlot.day]?.ar || cSlot.day,
              type: 'teacher',
              title: `تعارض في جدول المعلم (${schTeacherName})`,
              detail: `المعلم لديه حصة في الجدول الأسبوعي: "${schCourseTitle}" من ${sSlot.start_time} إلى ${sSlot.end_time}`,
              conflictingEntity: schTeacherName,
              conflictingItemName: schCourseTitle,
              timeRange: `${cSlot.start_time} — ${candidateEnd}`,
              conflictingTime: `${sSlot.start_time} — ${sSlot.end_time}`,
            });
          }

          if (isSameRoom) {
            conflicts.push({
              slotIndex: slotIdx,
              day: cSlot.day,
              day_ar: DAYS_KEY_MAP[cSlot.day]?.ar || cSlot.day,
              type: 'room',
              title: `تعارض في القاعة (${schRoomName})`,
              detail: `القاعة محجوزة في الجدول الأسبوعي: "${schCourseTitle}" (المعلم: ${schTeacherName}) من ${sSlot.start_time} إلى ${sSlot.end_time}`,
              conflictingEntity: schRoomName,
              conflictingItemName: schCourseTitle,
              timeRange: `${cSlot.start_time} — ${candidateEnd}`,
              conflictingTime: `${sSlot.start_time} — ${sSlot.end_time}`,
            });
          }
        }
      });
    });
  });

  return {
    hasConflict: conflicts.length > 0,
    conflicts,
    bookedSlotsByDay,
  };
}
