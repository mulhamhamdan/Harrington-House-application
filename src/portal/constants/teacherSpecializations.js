// ── Teacher Specializations Data & Utilities ──────────────────────
// Grouped by: Languages, School Support, Programming & IT, and Other

export const TEACHER_SPECIALIZATION_GROUPS = [
  {
    id: 'languages',
    label: {
      ar: '🌍 اللغات الحية',
      en: '🌍 World Languages',
      fr: '🌍 Langues Vivantes',
    },
    color: '#2563eb',
    options: [
      { value: 'english', label: { ar: 'اللغة الإنجليزية', en: 'English Language', fr: 'Langue Anglaise' } },
      { value: 'french', label: { ar: 'اللغة الفرنسية', en: 'French Language', fr: 'Langue Française' } },
      { value: 'german', label: { ar: 'اللغة الألمانية', en: 'German Language', fr: 'Langue Allemande' } },
      { value: 'spanish', label: { ar: 'اللغة الإسبانية', en: 'Spanish Language', fr: 'Langue Espagnole' } },
      { value: 'italian', label: { ar: 'اللغة الإيطالية', en: 'Italian Language', fr: 'Langue Italienne' } },
      { value: 'turkish', label: { ar: 'اللغة التركية', en: 'Turkish Language', fr: 'Langue Turque' } },
      { value: 'arabic_non_native', label: { ar: 'العربية لغير الناطقين بها', en: 'Arabic (Non-Native)', fr: 'Arabe (Non-natifs)' } },
    ],
  },
  {
    id: 'school_support',
    label: {
      ar: '📚 الدعم والتقوية المدرسية',
      en: '📚 School Support & Tutoring',
      fr: '📚 Soutien Scolaire',
    },
    color: '#059669',
    options: [
      { value: 'math', label: { ar: 'الرياضيات', en: 'Mathematics', fr: 'Mathématiques' } },
      { value: 'physics_chemistry', label: { ar: 'العلوم الفيزيائية والتكنولوجيا', en: 'Physics & Chemistry', fr: 'Sciences Physiques' } },
      { value: 'natural_sciences', label: { ar: 'علوم الطبيعة والحياة', en: 'Natural Sciences & Biology', fr: 'Sciences Naturelles' } },
      { value: 'arabic_literature', label: { ar: 'اللغة العربية وآدابها', en: 'Arabic Literature', fr: 'Langue et Littérature Arabes' } },
      { value: 'philosophy', label: { ar: 'الفلسفة', en: 'Philosophy', fr: 'Philosophie' } },
      { value: 'history_geography', label: { ar: 'التاريخ والجغرافيا', en: 'History & Geography', fr: 'Histoire-Géographie' } },
      { value: 'economics_accounting', label: { ar: 'المحاسبة والتسيير المالي والاقتصادي', en: 'Economics & Accounting', fr: 'Économie et Comptabilité' } },
      { value: 'french_support', label: { ar: 'دعم الفرنسية للمدارس', en: 'French School Support', fr: 'Soutien Français Scolaire' } },
      { value: 'english_support', label: { ar: 'دعم الإنجليزية للمدارس', en: 'English School Support', fr: 'Soutien Anglais Scolaire' } },
    ],
  },
  {
    id: 'programming_it',
    label: {
      ar: '💻 البرمجة وتكنولوجيا المعلومات',
      en: '💻 Programming & Technology',
      fr: '💻 Programmation & IT',
    },
    color: '#7c3aed',
    options: [
      { value: 'web_dev', label: { ar: 'تطوير المواقع والويب (Web Development)', en: 'Web Development', fr: 'Développement Web' } },
      { value: 'python', label: { ar: 'برمجة بايثون (Python Programming)', en: 'Python Programming', fr: 'Programmation Python' } },
      { value: 'ai_data', label: { ar: 'الذكاء الاصطناعي وتحليل البيانات (AI & Data)', en: 'AI & Data Science', fr: 'IA et Data Science' } },
      { value: 'mobile_dev', label: { ar: 'تطبيقات الهاتف الذكي (Mobile App Dev)', en: 'Mobile App Development', fr: 'Développement Mobile' } },
      { value: 'kids_coding', label: { ar: 'البرمجة والروبوتيك للأطفال (Kids Coding & Robotics)', en: 'Kids Coding & Robotics', fr: 'Codage et Robotique Enfants' } },
      { value: 'ui_ux', label: { ar: 'تصميم الواجهات وتجربة المستخدم (UI/UX Design)', en: 'UI/UX Design', fr: 'Design UI/UX' } },
      { value: 'office_it', label: { ar: 'المكتبية والإعلام الآلي (Office & IT Literacy)', en: 'Office & IT Literacy', fr: 'Bureautique et Informatique' } },
    ],
  },
  {
    id: 'other',
    label: {
      ar: '✨ مجالات وتخصصات أخرى',
      en: '✨ Other Fields & Specializations',
      fr: '✨ Autres Domaines & Spécialités',
    },
    color: '#d97706',
    options: [
      { value: 'soft_skills', label: { ar: 'مهارات التواصل والإلقاء (Soft Skills)', en: 'Soft Skills & Public Speaking', fr: 'Soft Skills & Communication' } },
      { value: 'business_marketing', label: { ar: 'إدارة الأعمال والتسويق الرقمي', en: 'Business & Digital Marketing', fr: 'Business & Marketing Digital' } },
      { value: 'custom_other', label: { ar: 'تخصص آخر (كتابة يدوي)...', en: 'Other Specialization (Type custom)...', fr: 'Autre spécialité (Saisie libre)...' } },
    ],
  },
];

// Flat dictionary for quick lookup by value
export const TEACHER_SPECIALIZATIONS_MAP = {};
export const TEACHER_SPECIALIZATION_COLORS = {};

TEACHER_SPECIALIZATION_GROUPS.forEach(group => {
  group.options.forEach(opt => {
    TEACHER_SPECIALIZATIONS_MAP[opt.value] = opt.label;
    TEACHER_SPECIALIZATION_COLORS[opt.value] = group.color;
  });
});

/**
 * Returns translated display label for a teacher specialization.
 * Handles predefined keys as well as raw custom strings.
 */
export function getSpecializationLabel(value, lang = 'ar') {
  if (!value) return '—';
  const entry = TEACHER_SPECIALIZATIONS_MAP[value.toLowerCase()];
  if (entry) {
    return entry[lang] || entry.ar || entry.en || value;
  }
  // If it's already a custom human-readable string (e.g. "فيزياء ثانوي"), return it directly
  return value;
}

/**
 * Returns brand badge color for a specialization.
 */
export function getSpecializationColor(value) {
  if (!value) return '#64748b';
  return TEACHER_SPECIALIZATION_COLORS[value.toLowerCase()] || 'var(--gold)';
}
