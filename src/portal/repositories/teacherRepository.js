/**
 * teacherRepository.js — Data Layer
 * All database queries related to teachers.
 */
import { portalClient } from '../../lib/portalClient';

/** Fetch all teachers, optionally filtered by status */
export async function fetchAllTeachers({ status } = {}) {
  let query = portalClient.database
    .from('academy_teachers')
    .select('*')
    .order('created_at', { ascending: false });

  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

/** Fetch a single teacher by ID */
export async function fetchTeacherById(id) {
  const { data, error } = await portalClient.database
    .from('academy_teachers')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data;
}

/** Fetch a teacher by email */
export async function fetchTeacherByEmail(email) {
  const { data, error } = await portalClient.database
    .from('academy_teachers')
    .select('id, full_name, email, specialization, status')
    .eq('email', email)
    .maybeSingle();

  if (error) throw error;
  return data;
}

/** Create a new teacher record */
export async function createTeacher(payload) {
  const { data, error } = await portalClient.database
    .from('academy_teachers')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Update a teacher's data */
export async function updateTeacher(id, updates) {
  const { data, error } = await portalClient.database
    .from('academy_teachers')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Delete a teacher by ID */
export async function deleteTeacher(id) {
  const { error } = await portalClient.database
    .from('academy_teachers')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

/** Fetch all course group IDs assigned to a specific teacher */
export async function fetchTeacherCourseIds(teacherId) {
  const { data, error } = await portalClient.database
    .from('course_groups')
    .select('course_id')
    .eq('teacher_id', teacherId);

  if (error) throw error;
  return [...new Set((data || []).map(g => g.course_id).filter(Boolean))];
}

/** Fetch schedules for a specific teacher */
export async function fetchTeacherSchedules(teacherId) {
  const { data, error } = await portalClient.database
    .from('academy_schedules')
    .select('*, academy_classrooms(room_name)')
    .eq('teacher_id', teacherId);

  if (error) throw error;
  return data || [];
}

/** Fetch certificates for a specific teacher */
export async function fetchTeacherCertificates(teacherId) {
  const { data, error } = await portalClient.database
    .from('teacher_certificates')
    .select('*')
    .eq('teacher_id', teacherId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Fetch contracts for a specific teacher */
export async function fetchTeacherContracts(teacherId) {
  const { data, error } = await portalClient.database
    .from('teacher_contracts')
    .select('*')
    .eq('teacher_id', teacherId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Fetch the linked portal account for a teacher */
export async function fetchTeacherLinkedAccount(teacherId) {
  const { data } = await portalClient.database
    .from('user_profiles')
    .select('*')
    .eq('linked_teacher_id', teacherId)
    .maybeSingle();

  return data || null;
}

/** Update a teacher's user_profiles entry (name/phone sync) */
export async function syncTeacherProfile(teacherId, updates) {
  await portalClient.database
    .from('user_profiles')
    .update(updates)
    .eq('linked_teacher_id', teacherId);
}

/** Check duplicate email (excluding current teacher) */
export async function checkDuplicateTeacherEmail(email, excludeId) {
  const { data } = await portalClient.database
    .from('academy_teachers')
    .select('id, full_name')
    .ilike('email', email)
    .neq('id', excludeId)
    .maybeSingle();

  return data || null;
}

/** Check duplicate phone (excluding current teacher) */
export async function checkDuplicateTeacherPhone(phone, excludeId) {
  const { data } = await portalClient.database
    .from('academy_teachers')
    .select('id, full_name')
    .eq('phone', phone)
    .neq('id', excludeId)
    .maybeSingle();

  return data || null;
}

/** Check if teacher exists by phone number */
export async function findTeacherByPhone(phone) {
  const { data } = await portalClient.database
    .from('academy_teachers')
    .select('id, full_name, phone')
    .eq('phone', phone)
    .maybeSingle();

  return data || null;
}

/** Provision or update teacher portal account via RPC */
export async function adminSetTeacherAccount({ teacherId, loginEmail, password }) {
  const { data, error } = await portalClient.database.rpc('admin_set_teacher_account', {
    p_teacher_id: teacherId,
    p_login_email: loginEmail,
    p_password: password,
  });

  if (error) throw error;
  return data;
}

