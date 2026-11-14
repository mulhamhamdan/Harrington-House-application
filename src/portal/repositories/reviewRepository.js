/**
 * reviewRepository.js — Data Layer
 * Queries for teacher reviews submitted by students.
 */
import { portalClient } from '../../lib/portalClient';

/**
 * Fetch all reviews for a specific teacher, including group and student data.
 * Note: Anonymization is handled in the Service layer (reviewService.js).
 */
export async function fetchTeacherReviewsByTeacherId(teacherId) {
  if (!teacherId) return [];

  const { data, error } = await portalClient.database
    .from('teacher_reviews')
    .select(`
      id,
      rating,
      rating_clarity,
      rating_punctuality,
      rating_engagement,
      rating_materials,
      comment,
      status,
      created_at,
      updated_at,
      teacher_id,
      student_id,
      group_id,
      course_id,
      academy_students (
        id,
        student_name,
        student_code
      ),
      course_groups (
        id,
        group_name,
        course_id,
        courses (
          id,
          title_ar,
          title_en
        )
      )
    `)
    .eq('teacher_id', teacherId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/**
 * Fetch review submitted by a specific student for a specific teacher and group.
 */
export async function fetchStudentReviewForGroup(studentId, teacherId, groupId) {
  if (!studentId || !groupId) return null;

  let query = portalClient.database
    .from('teacher_reviews')
    .select('*')
    .eq('student_id', studentId)
    .eq('group_id', groupId);

  if (teacherId) {
    query = query.eq('teacher_id', teacherId);
  }

  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data || null;
}

/**
 * Insert a new teacher review.
 */
export async function insertTeacherReview(payload) {
  const { data, error } = await portalClient.database
    .from('teacher_reviews')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update an existing teacher review.
 */
export async function updateTeacherReview(id, updates) {
  const { data, error } = await portalClient.database
    .from('teacher_reviews')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

