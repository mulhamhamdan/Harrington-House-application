/**
 * dashboardRepository.js — Data Layer
 * All database queries for the admin/teacher dashboard overview.
 */
import { portalClient } from '../../lib/portalClient';

/** Fetch teacher ID by email (for teacher dashboard view) */
export async function fetchTeacherIdByEmailForDashboard(email) {
  const { data, error } = await portalClient.database
    .from('academy_teachers')
    .select('id')
    .eq('email', email)
    .maybeSingle();
  if (error) throw error;
  return data?.id || null;
}

/** Fetch all groups for a teacher with course info */
export async function fetchTeacherGroupsForDashboard(teacherId) {
  const { data, error } = await portalClient.database
    .from('course_groups')
    .select('id, group_name, course_id, courses(id, title_ar, title_en, teaching_language)')
    .eq('teacher_id', teacherId);
  if (error) throw error;
  return data || [];
}

/** Count enrolled students in a list of group IDs */
export async function countStudentsInGroups(groupIds) {
  if (!groupIds.length) return 0;
  const { count, error } = await portalClient.database
    .from('course_enrollments')
    .select('id', { count: 'exact', head: true })
    .in('group_id', groupIds);
  if (error) throw error;
  return count || 0;
}

/** Fetch admin dashboard aggregate stats */
export async function fetchAdminDashboardStats(fetchPayments) {
  const [studRes, teachRes, examRes, payRes, recentExamRes] = await Promise.all([
    portalClient.database.from('academy_students').select('id', { count: 'exact', head: true }),
    portalClient.database.from('academy_teachers').select('id', { count: 'exact', head: true }),
    portalClient.database.from('placement_exams').select('id', { count: 'exact', head: true }).eq('is_completed', true),
    fetchPayments
      ? portalClient.database.from('academy_payments').select('amount_paid')
      : Promise.resolve({ data: [] }),
    portalClient.database.from('placement_exams')
      .select('student_name, subject_language, final_level, score, total_questions, created_at, is_completed, status, last_activity_at, current_question_index, session_code')
      .order('created_at', { ascending: false })
      .limit(5),
  ]);
  return {
    students: studRes.count || 0,
    teachers: teachRes.count || 0,
    exams: examRes.count || 0,
    payments: (payRes?.data || []).reduce((s, r) => s + Number(r.amount_paid || 0), 0),
    recentExams: recentExamRes.data || [],
  };
}

