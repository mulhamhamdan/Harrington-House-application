/**
 * attendanceEngine.js
 * Central engine for course attendance, absence tracking,
 * final exam grading, and certificate eligibility rules.
 */

export const ABSENCE_LIMIT = 3;
export const PASSING_GRADE = 60; // 60 out of 100

/**
 * Calculates certificate eligibility for an enrolled student.
 * Rule:
 * 1. If absence_count >= 3 -> Disqualified (cannot pass and cannot get certificate).
 * 2. If exam_score < 60 -> Failed exam (cannot get certificate).
 * 3. If exam not taken yet -> Pending exam.
 * 4. If absence_count < 3 AND exam_score >= 60 -> Eligible for Certificate.
 */
export function calculateCertificateEligibility(enrollment) {
  const absenceCount = parseInt(enrollment?.absence_count, 10) || 0;
  const examScore = enrollment?.exam_score !== null && enrollment?.exam_score !== undefined && enrollment?.exam_score !== ''
    ? parseFloat(enrollment.exam_score)
    : null;

  const isDisqualified = absenceCount >= ABSENCE_LIMIT;
  const isNearLimit = absenceCount === (ABSENCE_LIMIT - 1); // 2 absences
  const hasTakenExam = examScore !== null;
  const hasPassedExam = hasTakenExam && examScore >= PASSING_GRADE;

  if (isDisqualified) {
    return {
      status: 'disqualified',
      label: 'محروم من الشهادة والاجتياز',
      badgeColor: '#ef4444',
      badgeBg: 'rgba(239, 68, 68, 0.1)',
      badgeBorder: 'rgba(239, 68, 68, 0.3)',
      reason: `تجاوز الحد الأقصى للغياب (${absenceCount} أيام غياب من أصل ${ABSENCE_LIMIT})`,
      eligible: false,
      absenceCount,
      examScore,
      isDisqualified: true,
      isNearLimit: false,
    };
  }

  if (!hasTakenExam) {
    return {
      status: 'pending_exam',
      label: 'بانتظار الامتحان النهائي',
      badgeColor: '#6b7280',
      badgeBg: 'rgba(107, 114, 128, 0.1)',
      badgeBorder: 'rgba(107, 114, 128, 0.25)',
      reason: 'لم يتم رصد درجة الامتحان النهائي بعد',
      eligible: false,
      absenceCount,
      examScore: null,
      isDisqualified: false,
      isNearLimit,
    };
  }

  if (!hasPassedExam) {
    return {
      status: 'failed_exam',
      label: 'راسب في الامتحان النهائي',
      badgeColor: '#dc2626',
      badgeBg: 'rgba(220, 38, 38, 0.1)',
      badgeBorder: 'rgba(220, 38, 38, 0.25)',
      reason: `علامة الامتحان ${examScore}% أقل من درجة النجاح المطلوبة (${PASSING_GRADE}%)`,
      eligible: false,
      absenceCount,
      examScore,
      isDisqualified: false,
      isNearLimit,
    };
  }

  // Both criteria met: Absence < 3 and Exam >= 60
  return {
    status: 'eligible',
    label: enrollment?.certificate_number ? 'تم إصدار الشهادة' : 'مؤهل للشهادة (ناجح)',
    badgeColor: '#16a34a',
    badgeBg: 'rgba(22, 163, 74, 0.1)',
    badgeBorder: 'rgba(22, 163, 74, 0.3)',
    reason: `مؤهل للشهادة (الغياب: ${absenceCount}/${ABSENCE_LIMIT}، علامة الامتحان: ${examScore}%)`,
    eligible: true,
    absenceCount,
    examScore,
    isDisqualified: false,
    isNearLimit,
  };
}

/**
 * Returns absence status pill information
 */
export function getAbsenceStatus(absenceCount) {
  const count = parseInt(absenceCount, 10) || 0;
  if (count >= ABSENCE_LIMIT) {
    return {
      type: 'disqualified',
      label: `محروم (${count} غيابات)`,
      desc: 'تم الحرمان من الشهادة لتجاوز 3 غيابات',
      color: '#ef4444',
      bg: 'rgba(239, 68, 68, 0.1)',
      border: 'rgba(239, 68, 68, 0.35)',
      icon: 'alert-octagon',
    };
  }
  if (count === 2) {
    return {
      type: 'warning',
      label: `إنذار أخير (2/${ABSENCE_LIMIT} غياب)`,
      desc: 'تنبيه: غياب واحد إضافي يؤدي للحرمان من الشهادة!',
      color: '#d97706',
      bg: 'rgba(217, 119, 6, 0.12)',
      border: 'rgba(217, 119, 6, 0.35)',
      icon: 'alert-triangle',
    };
  }
  if (count === 1) {
    return {
      type: 'notice',
      label: `غياب واحد (1/${ABSENCE_LIMIT})`,
      desc: 'سجل غياب واحد فقط',
      color: '#b45309',
      bg: 'rgba(245, 158, 11, 0.08)',
      border: 'rgba(245, 158, 11, 0.25)',
      icon: 'clock',
    };
  }
  return {
    type: 'perfect',
    label: 'حضور منتظم (0 غياب)',
    desc: 'لم يسجل أي غياب',
    color: '#16a34a',
    bg: 'rgba(22, 163, 74, 0.08)',
    border: 'rgba(22, 163, 74, 0.25)',
    icon: 'check',
  };
}
