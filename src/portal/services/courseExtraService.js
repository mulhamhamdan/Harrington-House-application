/**
 * courseExtraService.js — Centralized definitions and formatting
 * for category-specific course metadata (`courses.extra_fields`).
 */

export const LANGUAGE_COURSE_TYPES = [
  { value: 'general', ar: 'عام (General)', en: 'General', fr: 'Général' },
  { value: 'conversation', ar: 'محادثة (Conversation)', en: 'Conversation', fr: 'Conversation' },
  { value: 'business', ar: 'أعمال (Business)', en: 'Business', fr: 'Affaires' },
  { value: 'ielts', ar: 'تحضير IELTS', en: 'IELTS Prep', fr: 'Préparation IELTS' },
  { value: 'toefl', ar: 'تحضير TOEFL', en: 'TOEFL Prep', fr: 'Préparation TOEFL' },
  { value: 'delf', ar: 'تحضير DELF', en: 'DELF Prep', fr: 'Préparation DELF' },
  { value: 'dele', ar: 'تحضير DELE', en: 'DELE Prep', fr: 'Préparation DELE' },
  { value: 'goethe', ar: 'تحضير Goethe', en: 'Goethe Prep', fr: 'Préparation Goethe' },
];

export const LANGUAGE_SKILLS = [
  { value: 'speaking', ar: 'المحادثة', en: 'Speaking', fr: 'Expression orale' },
  { value: 'writing', ar: 'الكتابة', en: 'Writing', fr: 'Expression écrite' },
  { value: 'reading', ar: 'القراءة', en: 'Reading', fr: 'Compréhension écrite' },
  { value: 'listening', ar: 'الاستماع', en: 'Listening', fr: 'Compréhension orale' },
  { value: 'grammar', ar: 'القواعد', en: 'Grammar', fr: 'Grammaire' },
  { value: 'all', ar: 'شاملة', en: 'All Skills', fr: 'Toutes compétences' },
];

export const SCHOOL_STAGES = [
  { value: 'primary', ar: 'ابتدائي', en: 'Primary', fr: 'Primaire' },
  { value: 'middle', ar: 'متوسط', en: 'Middle School', fr: 'Collège (CEM)' },
  { value: 'high', ar: 'ثانوي', en: 'High School', fr: 'Lycée' },
];

export const SCHOOL_GRADES_BY_STAGE = {
  primary: [
    { value: '1AP', ar: 'السنة 1 ابتدائي', en: '1st Grade Primary', fr: '1ère AP' },
    { value: '2AP', ar: 'السنة 2 ابتدائي', en: '2nd Grade Primary', fr: '2ème AP' },
    { value: '3AP', ar: 'السنة 3 ابتدائي', en: '3rd Grade Primary', fr: '3ème AP' },
    { value: '4AP', ar: 'السنة 4 ابتدائي', en: '4th Grade Primary', fr: '4ème AP' },
    { value: '5AP', ar: 'السنة 5 ابتدائي', en: '5th Grade Primary', fr: '5ème AP' },
  ],
  middle: [
    { value: '1AM', ar: 'السنة 1 متوسط', en: '1st Year Middle', fr: '1ère AM' },
    { value: '2AM', ar: 'السنة 2 متوسط', en: '2nd Year Middle', fr: '2ème AM' },
    { value: '3AM', ar: 'السنة 3 متوسط', en: '3rd Year Middle', fr: '3ème AM' },
    { value: '4AM', ar: 'السنة 4 متوسط (BEM)', en: '4th Year Middle (BEM)', fr: '4ème AM (BEM)' },
  ],
  high: [
    { value: '1AS', ar: 'السنة 1 ثانوي', en: '1st Year High', fr: '1ère AS' },
    { value: '2AS', ar: 'السنة 2 ثانوي', en: '2nd Year High', fr: '2ème AS' },
    { value: '3AS', ar: 'السنة 3 ثانوي (BAC)', en: '3rd Year High (BAC)', fr: '3ème AS (BAC)' },
  ],
};

export const SCHOOL_TRACKS = [
  { value: 'sciences', ar: 'علوم تجريبية', en: 'Experimental Sciences', fr: 'Sciences Expérimentales' },
  { value: 'math', ar: 'رياضيات', en: 'Mathematics', fr: 'Mathématiques' },
  { value: 'tech', ar: 'تقني رياضي', en: 'Technical Math', fr: 'Technique Mathématique' },
  { value: 'literary', ar: 'آداب وفلسفة', en: 'Literature & Philosophy', fr: 'Lettres & Philosophie' },
  { value: 'management', ar: 'تسيير واقتصاد', en: 'Management & Economics', fr: 'Gestion & Économie' },
];

export const SCHOOL_GOALS = [
  { value: 'weekly', ar: 'متابعة أسبوعية', en: 'Weekly Support', fr: 'Suivi hebdomadaire' },
  { value: 'revision', ar: 'مراجعة وتلخيص', en: 'Revision & Summary', fr: 'Révision et synthèse' },
  { value: 'exam_bem', ar: 'تحضير امتحان BEM', en: 'BEM Exam Prep', fr: 'Préparation BEM' },
  { value: 'exam_bac', ar: 'تحضير امتحان البكالوريا', en: 'BAC Exam Prep', fr: 'Préparation Baccalauréat' },
  { value: 'exam_other', ar: 'تحضير امتحان آخر', en: 'Other Exam Prep', fr: 'Autre examen' },
];

export const IT_EQUIPMENT_OPTIONS = [
  { value: 'institute_pcs', ar: 'أجهزة المعهد متوفرة', en: 'Institute PCs Provided', fr: 'PC fournis par l’institut' },
  { value: 'bring_laptop', ar: 'إحضار لابتوب شخصي', en: 'Personal Laptop Required', fr: 'PC portable personnel requis' },
  { value: 'none', ar: 'لا يتطلب جهازاً', en: 'No Equipment Required', fr: 'Aucun matériel requis' },
];

function findLabel(list, val, lang = 'ar') {
  if (!val) return '';
  const found = list.find(item => item.value === val);
  return found ? (found[lang] || found.ar) : val;
}

/**
 * Extracts localized display items from `course.extra_fields` for CourseProfile display.
 */
export function getCourseExtraBadges(course, lang = 'ar') {
  const extra = course?.extra_fields || {};
  const catSlug = course?.course_categories?.slug || '';
  const items = [];

  if (catSlug === 'languages' || extra.course_type || (Array.isArray(extra.skill_focus) && extra.skill_focus.length > 0)) {
    if (extra.course_type) {
      items.push({
        key: 'course_type',
        label: lang === 'en' ? 'Program Type' : lang === 'fr' ? 'Type' : 'نوع البرنامج',
        value: findLabel(LANGUAGE_COURSE_TYPES, extra.course_type, lang),
      });
    }
    if (Array.isArray(extra.skill_focus) && extra.skill_focus.length > 0) {
      const skillLabels = extra.skill_focus
        .map(s => findLabel(LANGUAGE_SKILLS, s, lang))
        .filter(Boolean)
        .join(lang === 'ar' ? '، ' : ', ');
      if (skillLabels) {
        items.push({
          key: 'skill_focus',
          label: lang === 'en' ? 'Skill Focus' : lang === 'fr' ? 'Compétences' : 'المهارات',
          value: skillLabels,
        });
      }
    }
  }

  if (catSlug === 'school_support' || extra.stage || extra.grade || extra.track || extra.goal) {
    if (extra.stage) {
      items.push({
        key: 'stage',
        label: lang === 'en' ? 'Stage' : lang === 'fr' ? 'Cycle' : 'المرحلة',
        value: findLabel(SCHOOL_STAGES, extra.stage, lang),
      });
    }
    if (extra.grade) {
      const stageGrades = SCHOOL_GRADES_BY_STAGE[extra.stage] || [];
      items.push({
        key: 'grade',
        label: lang === 'en' ? 'Grade' : lang === 'fr' ? 'Année' : 'السنة',
        value: findLabel(stageGrades, extra.grade, lang),
      });
    }
    if (extra.track) {
      items.push({
        key: 'track',
        label: lang === 'en' ? 'Track' : lang === 'fr' ? 'Filière' : 'الشعبة',
        value: findLabel(SCHOOL_TRACKS, extra.track, lang),
      });
    }
    if (extra.goal) {
      items.push({
        key: 'goal',
        label: lang === 'en' ? 'Goal' : lang === 'fr' ? 'Objectif' : 'الهدف',
        value: findLabel(SCHOOL_GOALS, extra.goal, lang),
      });
    }
  }

  if (catSlug === 'it' || extra.primary_tool || extra.equipment_required) {
    if (extra.primary_tool) {
      items.push({
        key: 'primary_tool',
        label: lang === 'en' ? 'Technology' : lang === 'fr' ? 'Technologie' : 'التقنية / الأداة',
        value: extra.primary_tool,
      });
    }
    if (extra.equipment_required) {
      items.push({
        key: 'equipment_required',
        label: lang === 'en' ? 'Equipment' : lang === 'fr' ? 'Matériel' : 'التجهيز',
        value: findLabel(IT_EQUIPMENT_OPTIONS, extra.equipment_required, lang),
      });
    }
  }

  if (extra.special_requirements) {
    items.push({
      key: 'special_requirements',
      label: lang === 'en' ? 'Notes' : lang === 'fr' ? 'Remarques' : 'ملاحظات',
      value: extra.special_requirements,
    });
  }

  if (extra.guardian_required) {
    items.push({
      key: 'guardian_required',
      label: lang === 'en' ? 'Guardian' : lang === 'fr' ? 'Tuteur' : 'ولي الأمر',
      value: lang === 'en' ? 'Mandatory at registration' : lang === 'fr' ? 'Obligatoire à l’inscription' : 'إلزامي عند التسجيل',
    });
  }

  return items;
}
