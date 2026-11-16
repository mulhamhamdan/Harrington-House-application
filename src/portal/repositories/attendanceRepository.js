/**
 * attendanceRepository.js — Data Layer
 * All database queries related to attendance records and session management.
 */
import { portalClient } from '../../lib/portalClient';

/** Fetch all active course groups with schedule and enrolled students for attendance */
export async function fetchGroupsForAttendance({ teacherId } = {}) {
  let query = portalClient.database
    .from('course_groups')
    .select(`
      id, group_name, status, schedule_slots, days_of_week, session_time, location, teacher_id, start_date, end_date, enrolled_count,
      courses ( id, title_ar, title_en, teaching_language ),
      academy_teachers ( id, full_name ),
      course_enrollments (
        id, status, absence_count, late_count, total_late_minutes,
        exam_score, exam_status, certificate_status,
        academy_students ( id, student_name, phone, student_code )
      )
    `)
    .in('status', ['open', 'ongoing']);

  if (teacherId) query = query.eq('teacher_id', teacherId);

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

/** Fetch classrooms */
export async function fetchClassrooms() {
  const { data, error } = await portalClient.database
    .from('classrooms')
    .select('id, room_name, capacity')
    .order('room_name');

  if (error) throw error;
  return data || [];
}

/** Save attendance records for a session — bulk update enrollments */
export async function saveAttendanceSession(attendanceUpdates) {
  // attendanceUpdates = array of { enrollmentId, status, lateMinutes, notes, absenceCount, lateCount, totalLateMinutes }
  const promises = attendanceUpdates.map(({ enrollmentId, ...updates }) =>
    portalClient.database
      .from('course_enrollments')
      .update(updates)
      .eq('id', enrollmentId)
  );

  const results = await Promise.all(promises);
  const failed = results.filter(r => r.error);
  if (failed.length > 0) throw new Error(`${failed.length} attendance update(s) failed`);
  return true;
}

/** Log an attendance session record */
export async function logAttendanceSession(payload) {
  const { data, error } = await portalClient.database
    .from('attendance_sessions')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Fetch enrollments for a group (confirmed only) */
export async function fetchGroupEnrollments(groupId) {
  const { data, error } = await portalClient.database
    .from('course_enrollments')
    .select('*')
    .eq('group_id', groupId)
    .eq('status', 'confirmed')
    .order('student_name', { ascending: true });

  if (error) throw error;
  return data || [];
}

/** Fetch existing attendance records for a group on a specific date */
export async function fetchAttendanceForDate(groupId, date) {
  const { data, error } = await portalClient.database
    .from('student_attendance')
    .select('*')
    .eq('group_id', groupId)
    .eq('attendance_date', date);

  if (error) throw error;
  return data || [];
}

/** Delete existing attendance records for a group on a specific date (before re-inserting) */
export async function deleteAttendanceForDate(groupId, date) {
  const { error } = await portalClient.database
    .from('student_attendance')
    .delete()
    .eq('group_id', groupId)
    .eq('attendance_date', date);

  if (error) throw error;
}

/** Bulk-insert attendance records */
export async function insertAttendanceRecords(records) {
  const { error } = await portalClient.database
    .from('student_attendance')
    .insert(records);

  if (error) throw error;
}

/** Fetch all attendance records for a single enrollment (for absence/late aggregation) */
export async function fetchEnrollmentAttendance(enrollmentId) {
  const { data, error } = await portalClient.database
    .from('student_attendance')
    .select('status, late_minutes')
    .eq('enrollment_id', enrollmentId);

  if (error) throw error;
  return data || [];
}

/** Update enrollment attendance stats */
export async function updateEnrollmentStats(enrollmentId, stats) {
  const { error } = await portalClient.database
    .from('course_enrollments')
    .update(stats)
    .eq('id', enrollmentId);

  if (error) throw error;
}

/** Fetch full attendance history for a group (all dates, for session history panel) */
export async function fetchGroupAttendanceHistory(groupId) {
  const { data, error } = await portalClient.database
    .from('student_attendance')
    .select('attendance_date, session_number, status, late_minutes')
    .eq('group_id', groupId)
    .order('attendance_date', { ascending: false });
  if (error) throw error;
  return data || [];
}

/** Fetch attendance records for a student within a group (for refund/transfer modal) */
export async function fetchStudentGroupAttendance(gid, enrollmentId, studentId) {
  let query = portalClient.database
    .from('student_attendance')
    .select('attendance_date, session_number, status, late_minutes')
    .eq('group_id', gid);

  if (enrollmentId && studentId) {
    query = query.or(`enrollment_id.eq.${enrollmentId},student_id.eq.${studentId}`);
  } else if (enrollmentId) {
    query = query.eq('enrollment_id', enrollmentId);
  } else if (studentId) {
    query = query.eq('student_id', studentId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

