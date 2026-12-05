/**
 * courseLevelService.js — Business logic for Course & Group (Cohort) levels
 * Centralizes level options, formatting, effective level resolution, and placement matching.
 */

export const CEFR_GROUP_LEVELS = [
  'A1', 'A1.1', 'A1.2',
  'A2', 'A2.1', 'A2.2',
  'B1', 'B1.1', 'B1.2',
  'B2', 'B2.1', 'B2.2',
  'C1', 'C1.1', 'C1.2',
  'C2',
];

export const TECHNICAL_LEVELS = [
  { value: 'beginner', ar: 'مبتدئ', en: 'Beginner', fr: 'Débutant' },
  { value: 'intermediate', ar: 'متوسط', en: 'Intermediate', fr: 'Intermédiaire' },
  { value: 'advanced', ar: 'متقدم', en: 'Advanced', fr: 'Avancé' },
];

export const SCHOOL_LEVELS = [
  // Primary
  { value: '1AP', group: { ar: 'الطور الابتدائي', en: 'Primary', fr: 'Primaire' }, ar: 'السنة 1 ابتدائي', en: '1st Grade Primary', fr: '1ère AP' },
  { value: '2AP', group: { ar: 'الطور الابتدائي', en: 'Primary', fr: 'Primaire' }, ar: 'السنة 2 ابتدائي', en: '2nd Grade Primary', fr: '2ème AP' },
  { value: '3AP', group: { ar: 'الطور الابتدائي', en: 'Primary', fr: 'Primaire' }, ar: 'السنة 3 ابتدائي', en: '3rd Grade Primary', fr: '3ème AP' },
  { value: '4AP', group: { ar: 'الطور الابتدائي', en: 'Primary', fr: 'Primaire' }, ar: 'السنة 4 ابتدائي', en: '4th Grade Primary', fr: '4ème AP' },
  { value: '5AP', group: { ar: 'الطور الابتدائي', en: 'Primary', fr: 'Primaire' }, ar: 'السنة 5 ابتدائي', en: '5th Grade Primary', fr: '5ème AP' },
  // Middle
  { value: '1AM', group: { ar: 'الطور المتوسط', en: 'Middle School', fr: 'Collège (CEM)' }, ar: 'السنة 1 متوسط', en: '1st Year Middle', fr: '1ère AM' },
  { value: '2AM', group: { ar: 'الطور المتوسط', en: 'Middle School', fr: 'Collège (CEM)' }, ar: 'السنة 2 متوسط', en: '2nd Year Middle', fr: '2ème AM' },
  { value: '3AM', group: { ar: 'الطور المتوسط', en: 'Middle School', fr: 'Collège (CEM)' }, ar: 'السنة 3 متوسط', en: '3rd Year Middle', fr: '3ème AM' },
  { value: '4AM', group: { ar: 'الطور المتوسط', en: 'Middle School', fr: 'Collège (CEM)' }, ar: 'السنة 4 متوسط (BEM)', en: '4th Year Middle (BEM)', fr: '4ème AM (BEM)' },
  // High
  { value: '1AS', group: { ar: 'الطور الثانوي', en: 'High School', fr: 'Lycée' }, ar: 'السنة 1 ثانوي', en: '1st Year High', fr: '1ère AS' },
  { value: '2AS', group: { ar: 'الطور الثانوي', en: 'High School', fr: 'Lycée' }, ar: 'السنة 2 ثانوي', en: '2nd Year High', fr: '2ème AS' },
  { value: '3AS', group: { ar: 'الطور الثانوي', en: 'High School', fr: 'Lycée' }, ar: 'السنة 3 ثانوي (BAC)', en: '3rd Year High (BAC)', fr: '3ème AS (BAC)' },
  // University
  { value: 'جامعي', group: { ar: 'أخرى', en: 'Other', fr: 'Autre' }, ar: 'جامعي', en: 'University', fr: 'Universitaire' },
];

/**
 * Returns selectable level options tailored to a course category slug.
 */
export function getLevelOptionsForCategory(categorySlug = '', lang = 'ar') {
  if (categorySlug === 'languages') {
    return CEFR_GROUP_LEVELS.map(lvl => ({ value: lvl, label: lvl }));
  }
  if (categorySlug === 'it') {
    return TECHNICAL_LEVELS.map(lvl => ({
      value: lvl.value,
      label: lvl[lang] || lvl.ar,
    }));
  }
  if (categorySlug === 'school_support' || categorySlug === 'tutoring' || categorySlug === 'school' || categorySlug === 'academic') {
    return SCHOOL_LEVELS.map(lvl => ({
      value: lvl.value,
      label: lvl[lang] || lvl.ar,
      group: lvl.group ? (lvl.group[lang] || lvl.group.ar) : undefined,
    }));
  }
  return [
    ...CEFR_GROUP_LEVELS.map(lvl => ({ value: lvl, label: lvl })),
    ...TECHNICAL_LEVELS.map(lvl => ({ value: lvl.value, label: lvl[lang] || lvl.ar })),
  ];
}

/**
 * Formats a raw level code for UI display (translates technical/school keys, keeps CEFR/custom intact).
 */
export function formatLevelLabel(level, lang = 'ar') {
  if (!level) return '';
  const trimmed = String(level).trim();
  if (!trimmed) return '';
  const tech = TECHNICAL_LEVELS.find(t => t.value === trimmed.toLowerCase());
  if (tech) return tech[lang] || tech.ar;
  const school = SCHOOL_LEVELS.find(s => s.value.toLowerCase() === trimmed.toLowerCase());
  if (school) return school[lang] || school.ar;
  return trimmed;
}

/**
 * Resolves the effective level for a specific group/cohort, falling back to course-level defaults.
 */
export function resolveEffectiveGroupLevel(group, course = null) {
  const srcCourse = course || group?.courses || null;
  const gLvl = typeof group?.level === 'string' ? group.level.trim() : '';
  if (gLvl) return gLvl;

  const cLvl = typeof srcCourse?.level === 'string' ? srcCourse.level.trim() : '';
  if (cLvl) return cLvl;

  const cefr = typeof srcCourse?.extra_fields?.cefr_level === 'string'
    ? srcCourse.extra_fields.cefr_level.trim()
    : '';
  if (cefr) return cefr;

  const tech = typeof srcCourse?.extra_fields?.technical_level === 'string'
    ? srcCourse.extra_fields.technical_level.trim()
    : '';
  return tech;
}

/**
 * Returns unique level tags for a course (from its groups if defined, else from course fields).
 */
export function getCourseDisplayLevels(course) {
  if (!course) return [];
  const groupLevels = Array.isArray(course.course_groups)
    ? course.course_groups
      .map(g => (typeof g?.level === 'string' ? g.level.trim() : ''))
      .filter(Boolean)
    : [];

  if (groupLevels.length > 0) {
    return Array.from(new Set(groupLevels));
  }

  const fallback = resolveEffectiveGroupLevel(null, course);
  return fallback ? [fallback] : [];
}

/**
 * Checks if a group's level matches a placement exam level (supports CEFR sub-levels like A1.1 -> A1).
 */
export function levelsMatch(groupLevel, targetLevel) {
  if (!groupLevel || !targetLevel) return false;
  const g = String(groupLevel).trim().toUpperCase();
  const t = String(targetLevel).trim().toUpperCase();
  if (g === t) return true;
  // Sub-level match: e.g., group is A1.1 or A1.2 and exam result is A1
  if (g.startsWith(`${t}.`)) return true;
  // Base-level match: e.g., group is A1 and exam result is A1.1
  if (t.startsWith(`${g}.`)) return true;
  return false;
}

const LANGUAGE_SUBJECT_SLUGS = new Set(['arabic', 'english', 'french', 'german', 'spanish', 'italian']);

/**
 * Checks if a course matches a placement exam language using its category, subject slug, and teaching language.
 */
export function courseMatchesPlacementLanguage(course, examLang) {
  if (!course || !examLang) return false;
  const catSlug = course.course_categories?.slug || '';
  if (catSlug && catSlug !== 'languages') return false;

  const subjSlug = course.course_subjects?.slug || '';
  if (LANGUAGE_SUBJECT_SLUGS.has(subjSlug)) {
    return subjSlug === examLang || course.teaching_language === 'mixed';
  }
  return course.teaching_language === examLang || course.teaching_language === 'mixed';
}
