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
          id, group_name, start_date, end_date, price, discount_info, currency,
          courses ( id, title_ar, title_en, teaching_language, extra_fields )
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

/** Enroll a student into a course group */
export async function createEnrollment(payload) {
  const { data, error } = await portalClient.database
    .from('course_enrollments')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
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

/** Search students by name or phone (autocomplete) */
export async function searchStudents(query) {
  const { data, error } = await portalClient.database
    .from('academy_students')
    .select('id, full_name, phone, email, address, guardian_name, guardian_phone, date_of_birth, id_card_url, id_card_key')
    .or(`full_name.ilike.%${query}%,phone.ilike.%${query}%`)
    .limit(6);
  if (error) throw error;
  return data || [];
}

/** Find a student by phone number (returns null if not found) */
export async function findStudentByPhone(phone) {
  const { data, error } = await portalClient.database
    .from('academy_students')
    .select('id, date_of_birth')
    .eq('phone', phone)
    .maybeSingle();
  if (error) throw error;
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

/** Provision or update student portal account via RPC */
export async function adminSetStudentAccount({ studentId, password, customCode }) {
  const { data, error } = await portalClient.database.rpc('admin_set_student_account', {
    p_student_id: studentId,
    p_password: password,
    p_custom_code: customCode || null,
  });

  if (error) throw error;
  return data;
}

