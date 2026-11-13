/**
 * courseDraftStorage.js
 * ─────────────────────────────────────────────────────────────────────
 * Local-storage persistence layer for the multi-step CreateCourse form.
 *
 * Key design decisions:
 *  - Uses a dedicated localStorage key so it never collides with other
 *    cached data (categories, subjects, etc.) already in hh_* keys.
 *  - Stores the complete form state + current step + timestamp.
 *  - schedule_slots (array of objects with Dates / strings) is safe to
 *    JSON-serialise; no special handling needed since all values are
 *    primitive strings or numbers.
 *  - Silently catches quota errors so the main UI is never broken.
 * ─────────────────────────────────────────────────────────────────────
 */

const DRAFT_KEY = 'hh_create_course_draft';

/** Maximum age of a draft before it is considered stale (7 days in ms) */
const MAX_DRAFT_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Saves the current form + step to localStorage.
 * @param {{ form: object, step: number }} draft
 */
export function saveCourseDraft({ form, step }) {
  try {
    const payload = {
      form,
      step,
      updatedAt: new Date().toISOString(),
      version: 1, // bump if schema changes to invalidate old drafts
    };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
  } catch {
    // Silently swallow storage quota / security errors
  }
}

/**
 * Loads the saved draft from localStorage.
 * Returns `null` if nothing found, expired, or corrupted.
 * @returns {{ form: object, step: number, updatedAt: string } | null}
 */
export function loadCourseDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);

    // Validate minimum structure
    if (!parsed?.form || typeof parsed.step !== 'number') return null;

    // Version guard — discard drafts from older code
    if (parsed.version !== 1) {
      clearCourseDraft();
      return null;
    }

    // Expiry guard — discard very old drafts
    if (parsed.updatedAt) {
      const age = Date.now() - new Date(parsed.updatedAt).getTime();
      if (age > MAX_DRAFT_AGE_MS) {
        clearCourseDraft();
        return null;
      }
    }

    return parsed;
  } catch {
    return null;
  }
}

/**
 * Returns `true` if a non-trivial draft exists
 * (i.e., the user has entered at least a title or category).
 */
export function hasSignificantDraft() {
  const draft = loadCourseDraft();
  if (!draft) return false;
  return !!(draft.form?.title_ar || draft.form?.category_id);
}

/**
 * Removes the draft from localStorage (call after successful submit).
 */
export function clearCourseDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore
  }
}

/**
 * Returns a human-friendly Arabic relative-time string for the draft's
 * last-saved timestamp.
 *
 * Examples:
 *   "للتو"
 *   "منذ 3 دقائق"
 *   "منذ ساعة"
 *   "منذ ساعتين"
 *   "منذ 5 ساعات"
 *   "منذ يوم"
 *   "منذ 3 أيام"
 *   a localised date string for older drafts
 *
 * @param {string} isoString  – updatedAt field from the draft object
 * @returns {string}
 */
export function formatDraftTimestamp(isoString) {
  if (!isoString) return '';
  try {
    const diff = Math.max(0, Date.now() - new Date(isoString).getTime());
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours   = Math.floor(minutes / 60);
    const days    = Math.floor(hours / 24);

    if (seconds < 30)  return 'للتو';
    if (minutes < 1)   return `منذ ${seconds} ثانية`;
    if (minutes === 1) return 'منذ دقيقة';
    if (minutes < 60)  return `منذ ${minutes} دقيقة`;
    if (hours === 1)   return 'منذ ساعة';
    if (hours === 2)   return 'منذ ساعتين';
    if (hours < 24)    return `منذ ${hours} ساعات`;
    if (days === 1)    return 'منذ يوم';
    if (days < 7)      return `منذ ${days} أيام`;

    return new Date(isoString).toLocaleDateString('ar-DZ', {
      day: 'numeric', month: 'long',
    });
  } catch {
    return '';
  }
}
