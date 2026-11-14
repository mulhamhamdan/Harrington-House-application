/**
 * evaluationRepository.js — Data Layer
 * Queries for student academic evaluations written by teachers.
 */
import { portalClient } from '../../lib/portalClient';

/**
 * Fetch all evaluations for a specific course group.
 */
export async function fetchEvaluationsByGroup(groupId) {
  if (!groupId) return [];

  const { data, error } = await portalClient.database
    .from('student_evaluations')
    .select(`
      id,
      student_id,
      teacher_id,
      group_id,
      course_id,
      evaluation_type,
      overall_rating,
      rating_comprehension,
      rating_participation,
      rating_discipline,
      rating_homework,
      strengths,
      areas_for_improvement,
      recommendation,
      internal_notes,
      is_visible_to_student,
      created_at,
      updated_at
    `)
    .eq('group_id', groupId);

  if (error) throw error;
  return data || [];
}

/**
 * Fetch all evaluations for a specific student across all groups/courses.
 */
export async function fetchEvaluationsByStudent(studentId) {
  if (!studentId) return [];

  const { data, error } = await portalClient.database
    .from('student_evaluations')
    .select(`
      id,
      student_id,
      teacher_id,
      group_id,
      course_id,
      evaluation_type,
      overall_rating,
      rating_comprehension,
      rating_participation,
      rating_discipline,
      rating_homework,
      strengths,
      areas_for_improvement,
      recommendation,
      internal_notes,
      is_visible_to_student,
      created_at,
      updated_at,
      academy_teachers (
        id,
        full_name,
        specialization
      ),
      course_groups (
        id,
        group_name,
        courses (
          id,
          title_ar,
          title_en
        )
      )
    `)
    .eq('student_id', studentId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/**
 * Fetch evaluation for a single student in a specific group.
 */
export async function fetchEvaluationForStudentInGroup(studentId, groupId, evaluationType = 'continuous') {
  if (!studentId || !groupId) return null;

  const { data, error } = await portalClient.database
    .from('student_evaluations')
    .select('*')
    .eq('student_id', studentId)
    .eq('group_id', groupId)
    .eq('evaluation_type', evaluationType)
    .maybeSingle();

  if (error) throw error;
  return data || null;
}

/**
 * Fetch all groups taught by this teacher, including all enrolled students and existing evaluations.
 * Essential for the "Review all my students" screen.
 */
export async function fetchTeacherAllGroupsWithStudents(teacherId) {
  // 1. Fetch teacher groups (or all groups if teacherId is null for admin / academic director)
  let groupsQuery = portalClient.database
    .from('course_groups')
    .select(`
      id,
      group_name,
      course_id,
      teacher_id,
      status,
      courses (
        id,
        title_ar,
        title_en,
        level,
        teaching_language
      ),
      academy_teachers (
        id,
        full_name
      )
    `);

  if (teacherId) {
    groupsQuery = groupsQuery.eq('teacher_id', teacherId);
  }

  const { data: groups, error: gErr } = await groupsQuery;

  if (gErr) throw gErr;
  if (!groups || groups.length === 0) {
    return { groups: [], enrollments: [], evaluations: [] };
  }

  const groupIds = groups.map(g => g.id);

  // 2. Fetch enrollments for these groups (confirmed or active, not refunded/cancelled)
  const { data: enrollments, error: eErr } = await portalClient.database
    .from('course_enrollments')
    .select(`
      id,
      group_id,
      student_id,
      student_name,
      student_phone,
      status,
      absence_count,
      late_count,
      total_late_minutes,
      enrollment_date,
      academy_students (
        id,
        student_name,
        student_code,
        photo_url,
        level
      )
    `)
    .in('group_id', groupIds)
    .not('status', 'in', '("cancelled","refunded")')
    .order('student_name', { ascending: true });

  if (eErr) throw eErr;

  // 3. Fetch existing evaluations for these groups
  const { data: evaluations, error: evErr } = await portalClient.database
    .from('student_evaluations')
    .select('*')
    .in('group_id', groupIds);

  if (evErr) throw evErr;

  return {
    groups: groups || [],
    enrollments: enrollments || [],
    evaluations: evaluations || []
  };
}

/**
 * Insert or update a student evaluation.
 */
export async function upsertStudentEvaluation(payload) {
  const cleanPayload = {
    ...payload,
    updated_at: new Date().toISOString()
  };

  // Check if evaluation already exists for this (student_id, group_id, evaluation_type)
  const existing = await fetchEvaluationForStudentInGroup(
    cleanPayload.student_id,
    cleanPayload.group_id,
    cleanPayload.evaluation_type || 'continuous'
  );

  if (existing) {
    const { data, error } = await portalClient.database
      .from('student_evaluations')
      .update(cleanPayload)
      .eq('id', existing.id)
      .select()
      .single();

    if (error) throw error;
    return data;
  } else {
    const { data, error } = await portalClient.database
      .from('student_evaluations')
      .insert([cleanPayload])
      .select()
      .single();

    if (error) throw error;
    return data;
  }
}

