/**
 * reviewService.js — Business / Services Layer
 * Business logic, metrics calculation, and strict privacy/de-anonymization rules.
 */
import {
  fetchTeacherReviewsByTeacherId,
  fetchStudentReviewForGroup,
  insertTeacherReview,
  updateTeacherReview
} from '../repositories/reviewRepository';

/**
 * Strict role-based review sanitizer.
 * MANDATORY PRIVACY RULE:
 * Only users with role === 'admin' can see the student identity.
 * For teachers, academic directors, receptionists, or any other role,
 * the student name and student code are replaced with an anonymous placeholder.
 */
export function sanitizeReviewsForRole(reviews = [], role) {
  const isAdmin = role === 'admin';

  return (reviews || []).map(r => {
    const studentInfo = r.academy_students || {};
    return {
      ...r,
      // Mask student identity unless the user is confirmed as Admin
      student_display_name: isAdmin
        ? (studentInfo.student_name || 'طالب مسجل')
        : 'طالب مسجل في الفوج (مجهول الهوية)',
      student_code: isAdmin ? (studentInfo.student_code || null) : null,
      is_deanonymized: isAdmin
    };
  });
}

/**
 * Compute aggregate rating metrics from a list of reviews.
 */
export function calculateTeacherRatingMetrics(reviews = []) {
  if (!reviews || reviews.length === 0) {
    return {
      count: 0,
      overallAverage: 0,
      clarityAverage: 0,
      punctualityAverage: 0,
      engagementAverage: 0,
      materialsAverage: 0,
      distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    };
  }

  const count = reviews.length;
  let totalOverall = 0;
  let totalClarity = 0;
  let countClarity = 0;
  let totalPunctuality = 0;
  let countPunctuality = 0;
  let totalEngagement = 0;
  let countEngagement = 0;
  let totalMaterials = 0;
  let countMaterials = 0;
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  reviews.forEach(r => {
    const ov = Number(r.rating) || 0;
    totalOverall += ov;
    if (ov >= 1 && ov <= 5) {
      distribution[ov] = (distribution[ov] || 0) + 1;
    }

    if (r.rating_clarity) {
      totalClarity += Number(r.rating_clarity);
      countClarity++;
    }
    if (r.rating_punctuality) {
      totalPunctuality += Number(r.rating_punctuality);
      countPunctuality++;
    }
    if (r.rating_engagement) {
      totalEngagement += Number(r.rating_engagement);
      countEngagement++;
    }
    if (r.rating_materials) {
      totalMaterials += Number(r.rating_materials);
      countMaterials++;
    }
  });

  return {
    count,
    overallAverage: Number((totalOverall / count).toFixed(1)),
    clarityAverage: countClarity ? Number((totalClarity / countClarity).toFixed(1)) : 0,
    punctualityAverage: countPunctuality ? Number((totalPunctuality / countPunctuality).toFixed(1)) : 0,
    engagementAverage: countEngagement ? Number((totalEngagement / countEngagement).toFixed(1)) : 0,
    materialsAverage: countMaterials ? Number((totalMaterials / countMaterials).toFixed(1)) : 0,
    distribution
  };
}

/**
 * Get sanitized reviews and rating summary for a teacher.
 */
export async function getTeacherReviewsWithSummary(teacherId, viewerRole) {
  const rawReviews = await fetchTeacherReviewsByTeacherId(teacherId);
  const sanitized = sanitizeReviewsForRole(rawReviews, viewerRole);
  const metrics = calculateTeacherRatingMetrics(rawReviews);

  return {
    reviews: sanitized,
    metrics
  };
}

/**
 * Get student's existing review for a specific group/teacher.
 */
export async function getStudentExistingReview(studentId, teacherId, groupId) {
  return await fetchStudentReviewForGroup(studentId, teacherId, groupId);
}

/**
 * Validate and submit or update student's teacher review.
 */
export async function submitOrUpdateTeacherReview({
  existingId,
  teacherId,
  studentId,
  groupId,
  courseId,
  rating,
  ratingClarity,
  ratingPunctuality,
  ratingEngagement,
  ratingMaterials,
  comment
}) {
  if (!studentId || !teacherId || !groupId) {
    throw new Error('بيانات المراجعة غير مكتملة (معرف الطالب أو الأستاذ أو الفوج مفقود)');
  }

  const numRating = Number(rating);
  if (!numRating || numRating < 1 || numRating > 5) {
    throw new Error('يرجى تحديد التقييم العام الإجمالي من 1 إلى 5 نجوم');
  }

  const payload = {
    teacher_id: teacherId,
    student_id: studentId,
    group_id: groupId,
    course_id: courseId || null,
    rating: numRating,
    rating_clarity: ratingClarity ? Number(ratingClarity) : null,
    rating_punctuality: ratingPunctuality ? Number(ratingPunctuality) : null,
    rating_engagement: ratingEngagement ? Number(ratingEngagement) : null,
    rating_materials: ratingMaterials ? Number(ratingMaterials) : null,
    comment: comment ? comment.trim() : '',
    status: 'published'
  };

  if (existingId) {
    return await updateTeacherReview(existingId, payload);
  } else {
    return await insertTeacherReview(payload);
  }
}

