export const PLACEMENT_INACTIVITY_TIMEOUT_MS = 45 * 60 * 1000; // 45 minutes

/**
 * Determine the real-time status of a placement exam record:
 * - 'completed'   : exam finished with final_level or is_completed === true
 * - 'abandoned'   : explicitly marked abandoned, belongs to a closed session, or inactive > 45m
 * - 'in_progress' : actively answering within the activity window
 */
export function getPlacementExamStatus(exam, { closedSessionCodes = null, nowMs = Date.now() } = {}) {
  if (!exam) return 'abandoned';
  if (exam.is_completed || exam.final_level) return 'completed';
  if (exam.status === 'abandoned') return 'abandoned';
  if (closedSessionCodes && exam.session_code && closedSessionCodes.has(exam.session_code)) {
    return 'abandoned';
  }

  const lastActivityIso = exam.last_activity_at || exam.created_at;
  if (!lastActivityIso) return 'abandoned';

  const lastActivityMs = new Date(lastActivityIso).getTime();
  if (Number.isNaN(lastActivityMs) || nowMs - lastActivityMs > PLACEMENT_INACTIVITY_TIMEOUT_MS) {
    return 'abandoned';
  }

  return 'in_progress';
}

/**
 * Format 1-based current question progress (e.g. "3/50") for incomplete exams.
 */
export function getPlacementProgressText(exam) {
  const total = Number(exam?.total_questions) || 50;
  const idx = Number(exam?.current_question_index) || 0;
  const currentQ = Math.min(total, Math.max(1, idx + 1));
  return `${currentQ}/${total}`;
}
