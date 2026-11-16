/**
 * evaluationService.js — Business / Services Layer
 * Business logic for teacher evaluation of students, merging enrollments, and privacy protection.
 */
import {
  fetchEvaluationsByGroup,
  fetchEvaluationsByStudent,
  fetchTeacherAllGroupsWithStudents,
  upsertStudentEvaluation
} from '../repositories/evaluationRepository';

/**
 * Filter out sensitive internal notes when the viewer is a student.
 */
export function sanitizeEvaluationForViewer(evaluation, isStudent) {
  if (!evaluation) return null;

  if (isStudent) {
    const { internal_notes, ...safeEvaluation } = evaluation;
    return safeEvaluation;
  }
  return evaluation;
}

/**
 * Compute progress metrics for a teacher's evaluation workload.
 */
export function computeEvaluationStats(enrollments = [], evaluations = []) {
  const total = enrollments.length;
  const evalMap = new Map();
  evaluations.forEach(ev => {
    evalMap.set(`${ev.student_id}_${ev.group_id}`, ev);
  });

  let evaluated = 0;
  let totalRatingSum = 0;
  let ratedCount = 0;

  enrollments.forEach(en => {
    const key = `${en.student_id}_${en.group_id}`;
    const ev = evalMap.get(key);
    if (ev && ev.overall_rating) {
      evaluated++;
      totalRatingSum += Number(ev.overall_rating);
      ratedCount++;
    }
  });

  const pending = Math.max(0, total - evaluated);
  const percentage = total > 0 ? Math.round((evaluated / total) * 100) : 0;
  const averageRating = ratedCount > 0 ? Number((totalRatingSum / ratedCount).toFixed(1)) : 0;

  return {
    total,
    evaluated,
    pending,
    percentage,
    averageRating
  };
}

/**
 * Merge enrollments and evaluations into a clean, searchable list for the teacher.
 */
export function mergeStudentsWithEvaluations(enrollments = [], evaluations = [], groups = []) {
  const evalMap = new Map();
  evaluations.forEach(ev => {
    evalMap.set(`${ev.student_id}_${ev.group_id}`, ev);
  });

  const groupMap = new Map();
  groups.forEach(g => {
    groupMap.set(g.id, g);
  });

  return enrollments.map(en => {
    const key = `${en.student_id}_${en.group_id}`;
    const evaluation = evalMap.get(key) || null;
    const group = groupMap.get(en.group_id) || null;

    return {
      enrollmentId: en.id,
      studentId: en.student_id,
      groupId: en.group_id,
      courseId: group?.course_id || null,
      teacherId: group?.teacher_id || null,
      teacherName: group?.academy_teachers?.full_name || '',
      studentName: en.student_name,
      studentPhone: en.student_phone,
      studentCode: en.academy_students?.student_code || null,
      photoUrl: en.academy_students?.photo_url || null,
      level: en.academy_students?.level || null,
      groupName: group?.group_name || 'الفوج الدراسي',
      courseTitleAr: group?.courses?.title_ar || '',
      courseTitleEn: group?.courses?.title_en || '',
      absenceCount: en.absence_count || 0,
      lateCount: en.late_count || 0,
      enrollmentStatus: en.status,
      evaluation,
      isEvaluated: !!(evaluation && evaluation.overall_rating),
      overallRating: evaluation?.overall_rating || 0
    };
  });
}

/**
 * Fetch and prepare the teacher's full student evaluation workspace.
 */
export async function getTeacherEvaluationWorkspace(teacherId) {
  const raw = await fetchTeacherAllGroupsWithStudents(teacherId);
  const stats = computeEvaluationStats(raw.enrollments, raw.evaluations);
  const mergedStudents = mergeStudentsWithEvaluations(raw.enrollments, raw.evaluations, raw.groups);

  return {
    groups: raw.groups,
    students: mergedStudents,
    stats
  };
}

/**
 * Fetch evaluations for a specific group.
 */
export async function getGroupEvaluationsMap(groupId) {
  const evals = await fetchEvaluationsByGroup(groupId);
  const map = {};
  evals.forEach(ev => {
    map[ev.student_id] = ev;
  });
  return map;
}

/**
 * Fetch historical evaluations for a student (filtered for privacy).
 */
export async function getStudentEvaluationsHistory(studentId, isStudent = false) {
  const evals = await fetchEvaluationsByStudent(studentId);
  return evals.map(ev => sanitizeEvaluationForViewer(ev, isStudent));
}

/**
 * Validate and save a student evaluation.
 */
export async function saveStudentEvaluationPayload(payload) {
  if (!payload.student_id || !payload.teacher_id || !payload.group_id) {
    throw new Error('بيانات التقييم غير مكتملة (الطالب أو الأستاذ أو الفوج غير محدد)');
  }

  const numRating = Number(payload.overall_rating);
  if (!numRating || numRating < 1 || numRating > 5) {
    throw new Error('يرجى تحديد التقييم العام الإجمالي من 1 إلى 5 نجوم');
  }

  const cleanData = {
    student_id: payload.student_id,
    teacher_id: payload.teacher_id,
    group_id: payload.group_id,
    course_id: payload.course_id || null,
    evaluation_type: payload.evaluation_type || 'continuous',
    overall_rating: numRating,
    rating_comprehension: payload.rating_comprehension ? Number(payload.rating_comprehension) : null,
    rating_participation: payload.rating_participation ? Number(payload.rating_participation) : null,
    rating_discipline: payload.rating_discipline ? Number(payload.rating_discipline) : null,
    rating_homework: payload.rating_homework ? Number(payload.rating_homework) : null,
    strengths: payload.strengths ? payload.strengths.trim() : '',
    areas_for_improvement: payload.areas_for_improvement ? payload.areas_for_improvement.trim() : '',
    recommendation: payload.recommendation ? payload.recommendation.trim() : '',
    internal_notes: payload.internal_notes ? payload.internal_notes.trim() : '',
    is_visible_to_student: payload.is_visible_to_student !== false
  };

  return await upsertStudentEvaluation(cleanData);
}

