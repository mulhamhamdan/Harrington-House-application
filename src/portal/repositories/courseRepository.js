/**
 * courseRepository.js — Data Layer
 * All database queries related to courses, course groups, and categories.
 */
import { portalClient } from '../../lib/portalClient';

/** Fetch all courses with their category, subjects, and groups */
export async function fetchAllCourses() {
  const { data, error } = await portalClient.database
    .from('courses')
    .select('*, course_categories(name_ar, slug), course_subjects(name_ar), course_groups(id, status, level, enrolled_count, max_students, teacher_id)')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Fetch all course categories */
export async function fetchCourseCategories() {
  const { data, error } = await portalClient.database
    .from('course_categories')
    .select('*');

  if (error) throw error;
  return data || [];
}

/** Fetch a single course by ID with full details */
export async function fetchCourseById(id) {
  const { data, error } = await portalClient.database
    .from('courses')
    .select('*, course_categories(*), course_subjects(*), course_groups(*, academy_teachers(id, full_name))')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data;
}

/** Fetch course group detail page data: group, course info, teachers, classrooms, enrollments */
export async function fetchCourseGroupDetail(gid, courseId) {
  const [{ data: g }, { data: c }, { data: t }, { data: cls }] = await Promise.all([
    portalClient.database.from('course_groups')
      .select('*, academy_teachers(full_name), courses(title_ar, extra_fields, course_categories(slug))')
      .eq('id', gid).single(),
    portalClient.database.from('courses')
      .select('title_ar, extra_fields, course_categories(slug), teaching_language, level')
      .eq('id', courseId).single(),
    portalClient.database.from('academy_teachers')
      .select('id, full_name').eq('status', 'active').order('full_name'),
    portalClient.database.from('academy_classrooms')
      .select('*').order('room_name'),
  ]);
  return { group: g, course: c, teachers: t || [], classrooms: cls || [] };
}

/** Fetch all enrollments for a group (all statuses, ordered by created_at desc) */
export async function fetchGroupEnrollmentsFull(gid) {
  const { data, error } = await portalClient.database
    .from('course_enrollments')
    .select('*, academy_students(student_code, date_of_birth, id_card_url, id_card_back_url)')
    .eq('group_id', gid)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

/** Fetch other groups for the same course (for transfer modal) */
export async function fetchOtherGroupsForCourse(courseId, excludeGid) {
  const { data, error } = await portalClient.database
    .from('course_groups')
    .select('id, group_name, start_date, end_date, price, currency, enrolled_count, max_students, min_students, status, academy_teachers(full_name)')
    .eq('course_id', courseId)
    .neq('id', excludeGid)
    .order('start_date');
  if (error) throw error;
  return data || [];
}

/**
 * Fetch all available groups across ALL courses for student transfer
 * (includes both incomplete-quorum and complete-quorum groups, excluding closed groups and the current group).
 */
export async function fetchTransferableGroups(excludeGid) {
  let query = portalClient.database
    .from('course_groups')
    .select(`
      id, course_id, group_name, level, start_date, end_date, price, discount_info, currency,
      enrolled_count, max_students, min_students, status,
      academy_teachers ( full_name ),
      courses ( id, title_ar, title_en, title_fr, extra_fields, status )
    `)
    .neq('status', 'closed')
    .order('start_date');

  if (excludeGid) {
    query = query.neq('id', excludeGid);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

/** Update a course group's enrolled count */
export async function updateCourseGroupEnrolledCount(gid, newCount) {
  const { error } = await portalClient.database
    .from('course_groups')
    .update({ enrolled_count: newCount })
    .eq('id', gid);
  if (error) throw error;
}

/** Fetch a single course group by ID with enrolled students */
export async function fetchCourseGroupById(groupId) {
  const { data, error } = await portalClient.database
    .from('course_groups')
    .select(`
      *,
      courses ( id, title_ar, title_en, teaching_language, extra_fields ),
      academy_teachers ( id, full_name, email, specialization ),
      course_enrollments (
        id, status, payment_status, payment_due_date, amount_paid, remaining_balance,
        absence_count, late_count, total_late_minutes, exam_score, exam_status, certificate_status,
        academy_students ( id, student_name, phone, email, date_of_birth, student_code )
      )
    `)
    .eq('id', groupId)
    .single();

  if (error) throw error;
  return data;
}

/** Fetch all open course groups for enrollment */
export async function fetchOpenGroups() {
  const { data, error } = await portalClient.database
    .from('course_groups')
    .select('id, group_name, level, price, discount_info, currency, start_date, courses(id, title_ar, title_en, extra_fields)')
    .eq('status', 'open')
    .order('start_date');

  if (error) throw error;
  return data || [];
}

/** Fetch open + active course groups with full details for AddStudent form */
export async function fetchOpenGroupsForAddStudent() {
  const { data, error } = await portalClient.database
    .from('course_groups')
    .select('id, group_name, level, price, discount_info, currency, start_date, enrolled_count, max_students, courses(id, title_ar, title_en, extra_fields, teaching_language, level)')
    .in('status', ['open', 'active'])
    .order('start_date');

  if (error) throw error;
  return data || [];
}

/** Fetch teacher ID by email */
export async function fetchTeacherIdByEmail(email) {
  const { data } = await portalClient.database
    .from('academy_teachers')
    .select('id')
    .eq('email', email)
    .maybeSingle();
  return data?.id || null;
}

/** Fetch course IDs for a teacher (via their groups) */
export async function fetchTeacherAllowedCourseIds(teacherId) {
  const { data } = await portalClient.database
    .from('course_groups')
    .select('course_id')
    .eq('teacher_id', teacherId);
  return [...new Set((data || []).map(g => g.course_id).filter(Boolean))];
}

/** Fetch all courses with categories and groups */
export async function fetchCoursesWithGroups() {
  const { data, error } = await portalClient.database
    .from('courses')
    .select('*, course_categories(name_ar, slug), course_subjects(name_ar), course_groups(id, status, level, enrolled_count, max_students, teacher_id)')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Create a new course */
export async function createCourse(payload) {
  const { data, error } = await portalClient.database
    .from('courses')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Update a course */
export async function updateCourse(id, updates) {
  const { data, error } = await portalClient.database
    .from('courses')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;

  // Auto-synchronize linked virtual rooms
  try {
    const { data: linkedRooms } = await portalClient.database
      .from('virtual_rooms')
      .select('id, group_id, course_groups(group_name)')
      .eq('course_id', id);

    if (linkedRooms && linkedRooms.length > 0) {
      for (const room of linkedRooms) {
        const groupName = room.course_groups?.group_name || '';
        const titleAr = updates.title_ar ? (groupName ? `${updates.title_ar} — ${groupName}` : updates.title_ar) : undefined;
        const titleEn = (updates.title_en || updates.title_ar) ? (groupName ? `${updates.title_en || updates.title_ar} — ${groupName}` : (updates.title_en || updates.title_ar)) : undefined;
        const titleFr = (updates.title_fr || updates.title_ar) ? (groupName ? `${updates.title_fr || updates.title_ar} — ${groupName}` : (updates.title_fr || updates.title_ar)) : undefined;

        const roomUpdates = {};
        if (titleAr) roomUpdates.room_title = titleAr;
        if (titleEn) roomUpdates.room_title_en = titleEn;
        if (titleFr) roomUpdates.room_title_fr = titleFr;
        if (updates.level) roomUpdates.level = updates.level;
        if (updates.subject_id) roomUpdates.subject_id = updates.subject_id;

        if (Object.keys(roomUpdates).length > 0) {
          await portalClient.database
            .from('virtual_rooms')
            .update(roomUpdates)
            .eq('id', room.id);
        }
      }
    }
  } catch (syncErr) {
    console.warn('Could not sync virtual rooms on course update:', syncErr);
  }

  return data;
}

/** Create a new course group */
export async function createCourseGroup(payload) {
  const { data, error } = await portalClient.database
    .from('course_groups')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Update a course group */
export async function updateCourseGroup(id, updates) {
  const { data, error } = await portalClient.database
    .from('course_groups')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;

  // Auto-synchronize linked virtual room
  try {
    if (updates.group_name || updates.teacher_id || updates.level !== undefined) {
      const { data: linkedRoom } = await portalClient.database
        .from('virtual_rooms')
        .select('id, course_id, courses(title_ar, title_en, title_fr)')
        .eq('group_id', id)
        .maybeSingle();

      if (linkedRoom) {
        const courseTitleAr = linkedRoom.courses?.title_ar || '';
        const courseTitleEn = linkedRoom.courses?.title_en || courseTitleAr;
        const courseTitleFr = linkedRoom.courses?.title_fr || courseTitleAr;

        const roomUpdates = {};
        if (updates.group_name && courseTitleAr) {
          roomUpdates.room_title = `${courseTitleAr} — ${updates.group_name}`;
          roomUpdates.room_title_en = `${courseTitleEn} — ${updates.group_name}`;
          roomUpdates.room_title_fr = `${courseTitleFr} — ${updates.group_name}`;
        }
        if (updates.teacher_id) {
          roomUpdates.teacher_id = updates.teacher_id;
        }
        if (updates.level) {
          roomUpdates.level = updates.level;
        }

        if (Object.keys(roomUpdates).length > 0) {
          await portalClient.database
            .from('virtual_rooms')
            .update(roomUpdates)
            .eq('id', linkedRoom.id);
        }
      }
    }
  } catch (syncErr) {
    console.warn('Could not sync virtual room on group update:', syncErr);
  }

  return data;
}

/** Fetch a course with categories and subjects by ID (for CourseProfile) */
export async function fetchCourseWithDetails(id) {
  const { data, error } = await portalClient.database
    .from('courses')
    .select('*, course_categories(name_ar,slug), course_subjects(name_ar)')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

/** Fetch course groups for a course (for CourseProfile) */
export async function fetchCourseGroupsByCourse(courseId) {
  const { data, error } = await portalClient.database
    .from('course_groups')
    .select('*, academy_teachers(full_name, specialization)')
    .eq('course_id', courseId)
    .order('start_date');
  if (error) throw error;
  return data || [];
}

/** Fetch active teachers for dropdowns */
export async function fetchActiveTeachersForDropdown() {
  const { data, error } = await portalClient.database
    .from('academy_teachers')
    .select('id, full_name, specialization')
    .eq('status', 'active')
    .order('full_name');
  if (error) throw error;
  return data || [];
}

/** Fetch academy_classrooms for dropdowns */
export async function fetchAcademyClassroomsForDropdown() {
  const { data, error } = await portalClient.database
    .from('academy_classrooms')
    .select('*')
    .order('room_name');
  if (error) throw error;
  return data || [];
}

/** Fetch enrollments for a list of group IDs */
export async function fetchEnrollmentsForGroups(groupIds) {
  if (!groupIds || groupIds.length === 0) return [];
  const { data, error } = await portalClient.database
    .from('course_enrollments')
    .select('*, course_groups(group_name)')
    .in('group_id', groupIds)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

/** Fetch course_subjects by category */
export async function fetchSubjectsByCategory(categoryId) {
  const { data, error } = await portalClient.database
    .from('course_subjects')
    .select('*')
    .eq('category_id', categoryId);
  if (error) throw error;
  return data || [];
}

/** Fetch all course_subjects */
export async function fetchAllSubjects() {
  const { data, error } = await portalClient.database
    .from('course_subjects')
    .select('*');
  if (error) throw error;
  return data || [];
}

/** Fetch open course groups with full course info for placement enrollment */
export async function fetchOpenGroupsForPlacement() {
  const { data, error } = await portalClient.database
    .from('course_groups')
    .select('*, courses(id, title_ar, title_en, teaching_language, level, extra_fields, course_categories(slug), course_subjects(slug))')
    .eq('status', 'open')
    .order('start_date');

  if (error) throw error;
  return data || [];
}

