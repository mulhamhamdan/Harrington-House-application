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
export function calculateCertificateEligibility(enrollment, lang = 'ar') {
  const absenceCount = parseInt(enrollment?.absence_count, 10) || 0;
  const lateCount = parseInt(enrollment?.late_count, 10) || 0;
  const totalLateMinutes = parseInt(enrollment?.total_late_minutes, 10) || 0;
  const examScore = enrollment?.exam_score !== null && enrollment?.exam_score !== undefined && enrollment?.exam_score !== ''
    ? parseFloat(enrollment.exam_score)
    : null;

  const isDisqualified = absenceCount >= ABSENCE_LIMIT;
  const isNearLimit = absenceCount === (ABSENCE_LIMIT - 1); // 2 absences
  const hasTakenExam = examScore !== null;
  const hasPassedExam = hasTakenExam && examScore >= PASSING_GRADE;

  if (isDisqualified) {
    const label = lang === 'en'
      ? 'Disqualified from Certificate & Passing'
      : lang === 'fr'
      ? 'Disqualifié du certificat et de la validation'
      : 'محروم من الشهادة والاجتياز';
    const desc = lang === 'en'
      ? `Exceeded maximum allowed absences (${absenceCount} of ${ABSENCE_LIMIT} days)`
      : lang === 'fr'
      ? `Limite d'absences dépassée (${absenceCount} sur ${ABSENCE_LIMIT} jours)`
      : `تجاوز الحد الأقصى للغياب (${absenceCount} أيام غياب من أصل ${ABSENCE_LIMIT})`;

    return {
      status: 'disqualified',
      label,
      statusLabel: label,
      statusDescription: desc,
      badgeColor: '#ef4444',
      badgeBg: 'rgba(239, 68, 68, 0.1)',
      badgeBorder: 'rgba(239, 68, 68, 0.3)',
      badgeIcon: 'shield-alert',
      reason: desc,
      eligible: false,
      isEligible: false,
      disqualifiedByAbsence: true,
      absenceCount,
      lateCount,
      totalLateMinutes,
      examScore,
      isDisqualified: true,
      isNearLimit: false,
    };
  }

  if (!hasTakenExam) {
    const label = lang === 'en'
      ? 'Awaiting Final Exam'
      : lang === 'fr'
      ? 'En attente de l\'examen final'
      : 'بانتظار الامتحان النهائي';
    const desc = lang === 'en'
      ? 'Final exam grade not yet entered'
      : lang === 'fr'
      ? 'Note de l\'examen final non encore saisie'
      : 'لم يتم رصد درجة الامتحان النهائي بعد';

    return {
      status: 'pending_exam',
      label,
      statusLabel: label,
      statusDescription: desc,
      badgeColor: '#6b7280',
      badgeBg: 'rgba(107, 114, 128, 0.1)',
      badgeBorder: 'rgba(107, 114, 128, 0.25)',
      badgeIcon: 'clock',
      reason: desc,
      eligible: false,
      isEligible: false,
      disqualifiedByAbsence: false,
      absenceCount,
      lateCount,
      totalLateMinutes,
      examScore: null,
      isDisqualified: false,
      isNearLimit,
    };
  }

  if (!hasPassedExam) {
    const label = lang === 'en'
      ? 'Failed Final Exam'
      : lang === 'fr'
      ? 'Échec à l\'examen final'
      : 'راسب في الامتحان النهائي';
    const desc = lang === 'en'
      ? `Exam score ${examScore}% is below required passing grade (${PASSING_GRADE}%)`
      : lang === 'fr'
      ? `Note d'examen ${examScore}% inférieure au seuil de passage (${PASSING_GRADE}%)`
      : `علامة الامتحان ${examScore}% أقل من درجة النجاح المطلوبة (${PASSING_GRADE}%)`;

    return {
      status: 'failed_exam',
      label,
      statusLabel: label,
      statusDescription: desc,
      badgeColor: '#dc2626',
      badgeBg: 'rgba(220, 38, 38, 0.1)',
      badgeBorder: 'rgba(220, 38, 38, 0.25)',
      badgeIcon: 'x-circle',
      reason: desc,
      eligible: false,
      isEligible: false,
      disqualifiedByAbsence: false,
      absenceCount,
      lateCount,
      totalLateMinutes,
      examScore,
      isDisqualified: false,
      isNearLimit,
    };
  }

  // Both criteria met: Absence < 3 and Exam >= 60
  const hasCert = !!enrollment?.certificate_number;
  const label = hasCert
    ? (lang === 'en' ? 'Certificate Issued' : lang === 'fr' ? 'Certificat délivré' : 'تم إصدار الشهادة')
    : (lang === 'en' ? 'Eligible for Certificate (Passed)' : lang === 'fr' ? 'Éligible au certificat (Réussi)' : 'مؤهل للشهادة (ناجح)');
  const statusLabel = hasCert
    ? (lang === 'en' ? 'Certificate Issued' : lang === 'fr' ? 'Certificat délivré' : 'تم إصدار الشهادة')
    : (lang === 'en' ? 'Passed & Eligible for Official Certificate' : lang === 'fr' ? 'Réussi et éligible au certificat officiel' : 'ناجح ومؤهل للشهادة الرسمية');
  const desc = lang === 'en'
    ? `Eligible for certificate (Absences: ${absenceCount}/${ABSENCE_LIMIT}, Exam: ${examScore}%)`
    : lang === 'fr'
    ? `Éligible au certificat (Absences : ${absenceCount}/${ABSENCE_LIMIT}, Examen : ${examScore}%)`
    : `مؤهل للشهادة (الغياب: ${absenceCount}/${ABSENCE_LIMIT}، علامة الامتحان: ${examScore}%)`;

  return {
    status: 'eligible',
    label,
    statusLabel,
    statusDescription: desc,
    badgeColor: '#16a34a',
    badgeBg: 'rgba(22, 163, 74, 0.1)',
    badgeBorder: 'rgba(22, 163, 74, 0.3)',
    badgeIcon: 'check-circle',
    reason: desc,
    eligible: true,
    isEligible: true,
    disqualifiedByAbsence: false,
    absenceCount,
    lateCount,
    totalLateMinutes,
    examScore,
    isDisqualified: false,
    isNearLimit,
  };
}

/**
 * Returns absence status pill information
 */
export function getAbsenceStatus(absenceCount, lang = 'ar') {
  const count = parseInt(absenceCount, 10) || 0;
  if (count >= ABSENCE_LIMIT) {
    return {
      type: 'disqualified',
      isDisqualified: true,
      label: lang === 'en'
        ? `Disqualified (${count} absences)`
        : lang === 'fr'
        ? `Disqualifié (${count} absences)`
        : `محروم (${count} غيابات)`,
      desc: lang === 'en'
        ? 'Disqualified from certificate for exceeding 3 absences'
        : lang === 'fr'
        ? 'Disqualifié du certificat pour dépassement de 3 absences'
        : 'تم الحرمان من الشهادة لتجاوز 3 غيابات',
      color: '#ef4444',
      bg: 'rgba(239, 68, 68, 0.1)',
      border: 'rgba(239, 68, 68, 0.35)',
      icon: 'alert-octagon',
    };
  }
  if (count === 2) {
    return {
      type: 'warning',
      isDisqualified: false,
      label: lang === 'en'
        ? `Final Warning (2/${ABSENCE_LIMIT} absences)`
        : lang === 'fr'
        ? `Dernier avertissement (2/${ABSENCE_LIMIT} absences)`
        : `إنذار أخير (2/${ABSENCE_LIMIT} غياب)`,
      desc: lang === 'en'
        ? 'Warning: One more absence leads to certificate disqualification!'
        : lang === 'fr'
        ? 'Attention : une absence supplémentaire entraîne la disqualification !'
        : 'تنبيه: غياب واحد إضافي يؤدي للحرمان من الشهادة!',
      color: '#d97706',
      bg: 'rgba(217, 119, 6, 0.12)',
      border: 'rgba(217, 119, 6, 0.35)',
      icon: 'alert-triangle',
    };
  }
  if (count === 1) {
    return {
      type: 'notice',
      isDisqualified: false,
      label: lang === 'en'
        ? `1 Absence (1/${ABSENCE_LIMIT})`
        : lang === 'fr'
        ? `1 Absence (1/${ABSENCE_LIMIT})`
        : `غياب واحد (1/${ABSENCE_LIMIT})`,
      desc: lang === 'en'
        ? 'Only 1 absence recorded'
        : lang === 'fr'
        ? '1 seule absence enregistrée'
        : 'سجل غياب واحد فقط',
      color: '#b45309',
      bg: 'rgba(245, 158, 11, 0.08)',
      border: 'rgba(245, 158, 11, 0.25)',
      icon: 'clock',
    };
  }
  return {
    type: 'perfect',
    isDisqualified: false,
    label: lang === 'en'
      ? 'Regular Attendance (0 absences)'
      : lang === 'fr'
      ? 'Présence régulière (0 absence)'
      : 'حضور منتظم (0 غياب)',
    desc: lang === 'en'
      ? 'No absences recorded'
      : lang === 'fr'
      ? 'Aucune absence enregistrée'
      : 'لم يسجل أي غياب',
    color: '#16a34a',
    bg: 'rgba(22, 163, 74, 0.08)',
    border: 'rgba(22, 163, 74, 0.25)',
    icon: 'check',
  };
}

/**
 * Returns tardiness / lateness summary pill information
 */
export function getTardinessStatus(lateCount = 0, totalLateMinutes = 0, lang = 'ar') {
  const count = parseInt(lateCount, 10) || 0;
  const minutes = parseInt(totalLateMinutes, 10) || 0;

  if (count === 0) {
    return {
      type: 'punctual',
      label: lang === 'en'
        ? 'No tardiness (Punctual)'
        : lang === 'fr'
        ? 'Aucun retard (Ponctuel)'
        : 'لا يوجد تأخير (ملتزم)',
      shortLabel: lang === 'en' ? 'Punctual' : lang === 'fr' ? 'À l\'heure' : 'ملتزم في الموعد',
      count: 0,
      minutes: 0,
      color: '#16a34a',
      bg: 'rgba(22, 163, 74, 0.08)',
      border: 'rgba(22, 163, 74, 0.25)',
    };
  }

  if (count >= 3 || minutes >= 60) {
    return {
      type: 'high_delay',
      label: lang === 'en'
        ? `${count} delays (total ${minutes} min)`
        : lang === 'fr'
        ? `${count} retards (total ${minutes} min)`
        : `${count} مرات تأخير (إجمالي ${minutes} دقيقة)`,
      shortLabel: lang === 'en'
        ? `${count} late (${minutes}m)`
        : lang === 'fr'
        ? `${count} retards (${minutes}m)`
        : `${count} تأخير (${minutes} د)`,
      count,
      minutes,
      color: '#ea580c',
      bg: 'rgba(234, 88, 12, 0.1)',
      border: 'rgba(234, 88, 12, 0.35)',
      warning: lang === 'en' ? 'Frequent delays' : lang === 'fr' ? 'Retards fréquents' : 'تأخير متكرر',
    };
  }

  return {
    type: 'moderate_delay',
    label: lang === 'en'
      ? `${count} delay${count > 1 ? 's' : ''} (${minutes} min)`
      : lang === 'fr'
      ? `${count} retard${count > 1 ? 's' : ''} (${minutes} min)`
      : `${count} تأخير (${minutes} دقيقة)`,
    shortLabel: lang === 'en'
      ? `${count} late (${minutes}m)`
      : lang === 'fr'
      ? `${count} retards (${minutes}m)`
      : `${count} تأخير (${minutes} د)`,
    count,
    minutes,
    color: '#d97706',
    bg: 'rgba(217, 119, 6, 0.1)',
    border: 'rgba(217, 119, 6, 0.3)',
  };
}
