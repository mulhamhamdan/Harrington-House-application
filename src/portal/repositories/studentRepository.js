/**
 * studentRepository.js — Data Layer
 * All database queries related to students and their enrollments.
 * No business logic here — only raw data access via portalClient.
 */
import { portalClient } from '../../lib/portalClient';

/** Fetch all students with their full enrollment + course group details */
export async function fetchAllStudents() {
  const { data, error } = await portalClient.database
    .from('academy_students')
    .select(`
      *,
      course_enrollments (
        id, group_id, status, payment_status, payment_due_date, amount_paid, remaining_balance,
        absence_count, late_count, total_late_minutes, exam_score, exam_status, certificate_status,
        course_groups (
          id, group_name, start_date, end_date, price,
          courses ( id, title_ar, title_en, teaching_language )
        )
      )
    `)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Fetch a single student by ID with full enrollment details */
export async function fetchStudentById(id) {
  const { data, error } = await portalClient.database
    .from('academy_students')
    .select(`
      *,
      course_enrollments (
        id, group_id, status, payment_status, payment_due_date, amount_paid, remaining_balance,
        absence_count, late_count, total_late_minutes, exam_score, exam_status, certificate_status,
        notes, receipt_number, created_at,
        course_groups (
          id, course_id, group_name, start_date, end_date, price, discount_info, currency,
          enrolled_count, min_students, max_students, status,
          courses ( id, title_ar, title_en, title_fr, teaching_language, extra_fields )
        )
      )
    `)
    .eq('id', id)
    .single();

  if (error) throw error;
  return data;
}

/** Update a student's profile data */
export async function updateStudent(id, updates) {
  const { data, error } = await portalClient.database
    .from('academy_students')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Check if a student is already enrolled in a specific group.
 * Checks by studentId first, and falls back to normalized studentName when studentId is absent.
 * Returns the existing active enrollment record or null (excludes refunded/cancelled).
 */
export async function checkDuplicateEnrollment(studentId, groupId, { studentName } = {}) {
  if (!groupId) return null;

  if (studentId) {
    const { data, error } = await portalClient.database
      .from('course_enrollments')
      .select('id, student_id, student_name, status, payment_status, receipt_number, created_at')
      .eq('student_id', studentId)
      .eq('group_id', groupId)
      .not('status', 'in', '("refunded","cancelled")')
      .limit(1);

    if (error) {
      console.warn('checkDuplicateEnrollment by studentId error:', error);
      throw error;
    }
    if (data && data.length > 0) return data[0];
  }

  const cleanName = (studentName || '').trim().replace(/\s+/g, ' ');
  if (cleanName) {
    const { data, error } = await portalClient.database
      .from('course_enrollments')
      .select('id, student_id, student_name, student_phone, status, payment_status, receipt_number, created_at')
      .eq('group_id', groupId)
      .ilike('student_name', cleanName)
      .not('status', 'in', '("refunded","cancelled")')
      .limit(1);

    if (error) {
      console.warn('checkDuplicateEnrollment by studentName error:', error);
      throw error;
    }
    if (data && data.length > 0) return data[0];
  }

  return null;
}

/** Enroll a student into a course group */
export async function createEnrollment(payload) {
  const { data, error } = await portalClient.database
    .from('course_enrollments')
    .insert([payload])
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      const dupErr = new Error('هذا الطالب مسجل مسبقاً في هذه المجموعة.');
      dupErr.code = 'DUPLICATE_ENROLLMENT';
      throw dupErr;
    }
    throw error;
  }
  return data;
}

/** Update an existing enrollment record */
export async function updateEnrollment(enrollmentId, updates) {
  const { data, error } = await portalClient.database
    .from('course_enrollments')
    .update(updates)
    .eq('id', enrollmentId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Fetch all placement exam results for a student */
export async function fetchStudentPlacementResults(studentId) {
  const { data, error } = await portalClient.database
    .from('placement_results')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Fetch open groups for enrollment modal (StudentProfile) */
export async function fetchOpenGroupsForEnrollment() {
  const { data, error } = await portalClient.database
    .from('course_groups')
    .select('*, courses(title_ar, title_en, extra_fields, course_categories(slug)), academy_teachers(full_name)')
    .eq('status', 'open')
    .order('start_date');

  if (error) throw error;
  return data || [];
}

/** Fetch placement exams for a student by phone number */
export async function fetchStudentExamsByPhone(phone) {
  const { data, error } = await portalClient.database
    .from('placement_exams')
    .select('*')
    .eq('student_phone', phone)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Update a student's status */
export async function updateStudentStatus(id, status) {
  const { error } = await portalClient.database
    .from('academy_students')
    .update({ status })
    .eq('id', id);

  if (error) throw error;
}

/** Record a payment receipt in academy_payments */
export async function recordPaymentReceipt(payload) {
  const { error } = await portalClient.database
    .from('academy_payments')
    .insert([payload]);

  if (error) throw error;
}

/** Update the enrolled_count on a course group */
export async function updateGroupEnrolledCount(groupId, newCount) {
  const { error } = await portalClient.database
    .from('course_groups')
    .update({ enrolled_count: newCount })
    .eq('id', groupId);

  if (error) throw error;
}

/** Create a new student record */
export async function createStudent(payload) {
  const { data, error } = await portalClient.database
    .from('academy_students')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Delete a student by ID */
export async function deleteStudent(id) {
  const { error } = await portalClient.database
    .from('academy_students')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

/** Search students by name, phone or student_code (autocomplete) */
export async function searchStudents(query) {
  if (!query || !query.trim()) return [];
  const q = query.trim();
  const { data, error } = await portalClient.database
    .from('academy_students')
    .select('id, student_name, student_code, phone, email, address, guardian_name, guardian_phone, date_of_birth, id_card_url, id_card_key, id_card_back_url, id_card_back_key')
    .or(`student_name.ilike.%${q}%,phone.ilike.%${q}%,student_code.ilike.%${q}%`)
    .limit(8);
  if (error) {
    console.error('searchStudents error:', error);
    return [];
  }
  return data || [];
}

/** Find a student by phone number (returns null if not found) */
export async function findStudentByPhone(phone) {
  if (!phone || !phone.trim()) return null;
  const cleanPhone = phone.trim();
  const { data, error } = await portalClient.database
    .from('academy_students')
    .select('id, student_name, student_code, phone, date_of_birth')
    .eq('phone', cleanPhone)
    .limit(1)
    .maybeSingle();
  if (error) {
    console.warn('findStudentByPhone error:', error);
    return null;
  }
  return data || null;
}

/** Update enrollment status (confirmed, refunded, cancelled, etc.) */
export async function updateEnrollmentStatus(enrollmentId, status) {
  const { error } = await portalClient.database
    .from('course_enrollments')
    .update({ status })
    .eq('id', enrollmentId);
  if (error) throw error;
}

/** Update enrollment fields for refund processing */
export async function updateEnrollmentRefund(enrollmentId, updates) {
  const { error } = await portalClient.database
    .from('course_enrollments')
    .update(updates)
    .eq('id', enrollmentId);
  if (error) throw error;
}

/** Fetch all group IDs where a student currently has an active (non-refunded/cancelled) enrollment */
export async function fetchStudentActiveGroupIds(studentId) {
  if (!studentId) return [];
  const { data, error } = await portalClient.database
    .from('course_enrollments')
    .select('group_id')
    .eq('student_id', studentId)
    .not('status', 'in', '("refunded","cancelled")');

  if (error) return [];
  return (data || []).map(r => r.group_id).filter(Boolean);
}

/** Set student status to inactive if they have no other confirmed enrollments */
export async function syncStudentInactiveIfNoActive(studentId, excludeEnrollmentId) {
  if (!studentId) return;
  const { data } = await portalClient.database
    .from('course_enrollments')
    .select('id, status')
    .eq('student_id', studentId)
    .eq('status', 'confirmed');
  const remainingActive = (data || []).filter(e => e.id !== excludeEnrollmentId);
  if (remainingActive.length === 0) {
    await updateStudentStatus(studentId, 'inactive');
  }
}

/** Update enrollment fields for exam score */
export async function updateEnrollmentExamScore(enrollmentId, updates) {
  const { error } = await portalClient.database
    .from('course_enrollments')
    .update(updates)
    .eq('id', enrollmentId);
  if (error) throw error;
}

/** Fetch paginated placement exams with optional language and level filters */
export async function fetchPlacementExamsPaged({ page = 0, pageSize = 25, filterLang, filterLevel } = {}) {
  let query = portalClient.database
    .from('placement_exams')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(page * pageSize, (page + 1) * pageSize - 1);

  if (filterLang) query = query.eq('subject_language', filterLang);
  if (filterLevel) query = query.eq('final_level', filterLevel);

  const { data, count, error } = await query;
  if (error) throw error;
  return { data: data || [], count: count || 0 };
}

/** Fetch the next student code preview (e.g. STU-1013) */
export async function fetchNextStudentCodePreview() {
  try {
    const { data, error } = await portalClient.database.rpc('get_next_student_code_preview');
    if (!error && data) return data;
  } catch (_) {}

  // Fallback: query highest student_code from academy_students
  try {
    const { data } = await portalClient.database
      .from('academy_students')
      .select('student_code')
      .order('created_at', { ascending: false })
      .limit(10);

    const codes = (data || []).map(s => s.student_code).filter(Boolean);
    const nums = codes
      .map(c => parseInt(String(c).replace(/\D/g, ''), 10))
      .filter(n => !isNaN(n));
    if (nums.length > 0) {
      const max = Math.max(...nums);
      return `STU-${max + 1}`;
    }
  } catch (_) {}

  return 'STU-1013';
}

/** Provision or update student portal account via RPC */
export async function adminSetStudentAccount({ studentId, password, customCode, loginEmail }) {
  const { data, error } = await portalClient.database.rpc('admin_set_student_account', {
    p_student_id: studentId,
    p_password: password,
    p_custom_code: customCode || null,
    p_login_email: loginEmail || null,
  });

  if (error) throw error;
  return data;
}


