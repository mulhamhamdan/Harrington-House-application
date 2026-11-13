/**
 * scheduleRepository.js — Data Layer
 * All database queries related to timetables, schedule slots, and classrooms.
 */
import { portalClient } from '../../lib/portalClient';

/** Fetch all schedule entries (general timetable + course groups with schedules) */
export async function fetchScheduleEntries() {
  const { data, error } = await portalClient.database
    .from('schedule_entries')
    .select(`
      *,
      academy_teachers ( id, full_name ),
      classrooms ( id, room_name, capacity )
    `)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Fetch all active course groups that have schedule_slots (for timetable view) */
export async function fetchScheduledCourseGroups() {
  const { data, error } = await portalClient.database
    .from('course_groups')
    .select(`
      id, group_name, status, schedule_slots, classroom_id, teacher_id,
      courses ( id, title_ar, title_en, teaching_language ),
      academy_teachers ( id, full_name )
    `)
    .in('status', ['open', 'ongoing']);

  if (error) throw error;
  return data || [];
}

/** Fetch all teachers for schedule assignment dropdown */
export async function fetchTeachersForSchedule() {
  const { data, error } = await portalClient.database
    .from('academy_teachers')
    .select('id, full_name, specialization')
    .eq('status', 'active')
    .order('full_name');

  if (error) throw error;
  return data || [];
}

/** Fetch all classrooms for schedule assignment dropdown */
export async function fetchClassroomsForSchedule() {
  const { data, error } = await portalClient.database
    .from('classrooms')
    .select('id, room_name, capacity')
    .order('room_name');

  if (error) throw error;
  return data || [];
}

/** Create a new schedule entry */
export async function createScheduleEntry(payload) {
  const { data, error } = await portalClient.database
    .from('schedule_entries')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Delete a schedule entry */
export async function deleteScheduleEntry(id) {
  const { error } = await portalClient.database
    .from('schedule_entries')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

/** Fetch all academy_schedules entries (page timetable) */
export async function fetchAcademySchedules() {
  const { data, error } = await portalClient.database
    .from('academy_schedules')
    .select('*, academy_teachers(full_name), academy_classrooms(room_name)')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Fetch active teachers for schedule (from academy_teachers) */
export async function fetchActiveTeachers() {
  const { data, error } = await portalClient.database
    .from('academy_teachers')
    .select('id, full_name, specialization')
    .eq('status', 'active');

  if (error) throw error;
  return data || [];
}

/** Fetch all academy_classrooms */
export async function fetchAcademyClassrooms() {
  const { data, error } = await portalClient.database
    .from('academy_classrooms')
    .select('*');

  if (error) throw error;
  return data || [];
}

/** Fetch course groups with schedule slots (for ScheduleManager) */
export async function fetchCourseGroupsForSchedule() {
  const { data, error } = await portalClient.database
    .from('course_groups')
    .select('*, courses(id, title_ar, title_en), academy_teachers(full_name)')
    .in('status', ['open', 'in_progress', 'full']);

  if (error) throw error;
  return data || [];
}

/** Create a new academy_schedule entry */
export async function createAcademySchedule(payload) {
  const { data, error } = await portalClient.database
    .from('academy_schedules')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Delete an academy_schedule entry */
export async function deleteAcademySchedule(id) {
  const { error } = await portalClient.database
    .from('academy_schedules')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

/** Update schedule_slots on a course group */
export async function updateCourseGroupSlots(groupId, scheduleSlots) {
  const { data, error } = await portalClient.database
    .from('course_groups')
    .update({ schedule_slots: scheduleSlots })
    .eq('id', groupId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

