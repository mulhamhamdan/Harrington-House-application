import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ChevronLeft, Check, BookMarked, Save, RotateCcw, X } from 'lucide-react';
import ScheduleSlotsEditor from '../../components/scheduling/ScheduleSlotsEditor';
import {
  saveCourseDraft,
  loadCourseDraft,
  clearCourseDraft,
  hasSignificantDraft,
  formatDraftTimestamp,
} from '../../utils/courseDraftStorage';

// ── Global in-memory cache to eliminate network delay ─────────────
const memoryCache = {
  categories: null,
  allSubjects: null,
  teachers: null,
};

const getLocalCache = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

// ── Shared field style ────────────────────────────────────────────
const IS = {
  width: '100%', boxSizing: 'border-box',
  padding: '0.65rem 0.9rem', borderRadius: 8,
  border: '1px solid var(--border)', background: 'var(--cream)',
  fontSize: '0.875rem', fontFamily: "'Cairo','Segoe UI',sans-serif",
  outline: 'none', color: 'var(--ink)',
};
const Label = ({ children, required }) => (
  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
    {children}{required && <span style={{ color: '#ef4444', marginRight: 3 }}>*</span>}
  </label>
);
const Field = ({ children, half, style }) => (
  <div style={{ flex: half ? '0 0 calc(50% - 8px)' : '1 1 100%', minWidth: 0, ...style }}>{children}</div>
);
const Row = ({ children }) => (
  <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>{children}</div>
);
const Section = ({ title, children }) => (
  <div style={{ marginBottom: '1.5rem' }}>
    <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.9rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>
      {title}
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>{children}</div>
  </div>
);

const DAYS_MAP = {
  sunday: { ar: 'الأحد', en: 'Sunday', fr: 'Dimanche' },
  monday: { ar: 'الاثنين', en: 'Monday', fr: 'Lundi' },
  tuesday: { ar: 'الثلاثاء', en: 'Tuesday', fr: 'Mardi' },
  wednesday: { ar: 'الأربعاء', en: 'Wednesday', fr: 'Mercredi' },
  thursday: { ar: 'الخميس', en: 'Thursday', fr: 'Jeudi' },
  friday: { ar: 'الجمعة', en: 'Friday', fr: 'Vendredi' },
  saturday: { ar: 'السبت', en: 'Saturday', fr: 'Samedi' },
};

const TEXT = {
  backToCourses: { ar: 'العودة إلى الكورسات', en: 'Back to Courses', fr: 'Retour aux cours' },
  pageTitle: { ar: 'إنشاء كورس جديد', en: 'Create New Course', fr: 'Créer un nouveau cours' },
  stepLabel: { ar: 'الخطوة ', en: 'Step ', fr: 'Étape ' },
  steps: {
    0: { ar: 'المعلومات الأساسية', en: 'Basic Info', fr: 'Informations de base' },
    1: { ar: 'طريقة التدريس', en: 'Teaching Method', fr: "Méthode d'enseignement" },
    2: { ar: 'السعة والسعر', en: 'Capacity & Price', fr: 'Capacité et prix' },
    3: { ar: 'حقول خاصة بالنوع', en: 'Category Details', fr: 'Détails par catégorie' },
  },
  
  // Step 0
  secTitle: { ar: 'العنوان', en: 'Title', fr: 'Titre' },
  titleCourse: { ar: 'اسم الكورس', en: 'Course Name', fr: 'Nom du cours' },
  titlePlaceholder: { ar: 'مثال: الإنجليزية العامة – المستوى الأول', en: 'e.g. General English – Level 1', fr: 'ex. Anglais Général – Niveau 1' },
  
  secDesc: { ar: 'الوصف', en: 'Description', fr: 'Description' },
  descShort: { ar: 'وصف مختصر (يظهر في الكتالوج)', en: 'Short Description (Catalog)', fr: 'Description courte (Catalogue)' },
  descLong: { ar: 'وصف مفصّل', en: 'Detailed Description', fr: 'Description détaillée' },
  
  secCat: { ar: 'التصنيف والفئة', en: 'Category & Target Audience', fr: 'Catégorie et public cible' },
  catMain: { ar: 'التصنيف الرئيسي *', en: 'Main Category *', fr: 'Catégorie principale *' },
  catSelect: { ar: 'اختر التصنيف...', en: 'Select category...', fr: 'Sélectionner la catégorie...' },
  subjectLabel: { ar: 'المادة / اللغة', en: 'Subject / Language', fr: 'Matière / Langue' },
  subjectSelect: { ar: 'اختر المادة...', en: 'Select subject...', fr: 'Sélectionner la matière...' },
  
  targetAudience: { ar: 'الفئة المستهدفة *', en: 'Target Audience *', fr: 'Public cible *' },
  audChildren: { ar: 'أطفال', en: 'Children', fr: 'Enfants' },
  audTeens: { ar: 'مراهقون', en: 'Teens', fr: 'Adolescents' },
  audAdults: { ar: 'بالغون', en: 'Adults', fr: 'Adultes' },
  audCorporate: { ar: 'شركات', en: 'Corporate', fr: 'Entreprises' },
  
  levelLabel: { ar: 'المستوى', en: 'Level', fr: 'Niveau' },
  minAge: { ar: 'العمر الأدنى', en: 'Minimum Age', fr: 'Âge minimum' },
  maxAge: { ar: 'العمر الأقصى', en: 'Maximum Age', fr: 'Âge maximum' },
  
  statusLabel: { ar: 'حالة الكورس', en: 'Course Status', fr: 'Statut du cours' },
  stDraft: { ar: 'مسودة', en: 'Draft', fr: 'Brouillon' },
  stOpen: { ar: 'مفتوح للتسجيل', en: 'Open for Enrollment', fr: 'Ouvert aux inscriptions' },
  stClosed: { ar: 'مغلق', en: 'Closed', fr: 'Fermé' },
  
  // Step 1
  secTeaching: { ar: 'طريقة التدريس', en: 'Teaching Method', fr: "Méthode d'enseignement" },
  modeLabel: { ar: 'النمط', en: 'Mode', fr: 'Mode' },
  modeInPerson: { ar: 'حضوري', en: 'In-Person', fr: 'Présentiel' },
  modeOnline: { ar: 'أونلاين', en: 'Online', fr: 'En ligne' },
  modeBlended: { ar: 'مدمج', en: 'Blended', fr: 'Hybride' },
  
  formatLabel: { ar: 'شكل الدراسة', en: 'Format', fr: 'Format' },
  fmtGroup: { ar: 'جماعي', en: 'Group', fr: 'Groupe' },
  fmtIndiv: { ar: 'فردي', en: 'Individual', fr: 'Individuel' },
  fmtIntensive: { ar: 'مكثف', en: 'Intensive', fr: 'Intensif' },
  
  teachLang: { ar: 'لغة التدريس', en: 'Teaching Language', fr: "Langue d'enseignement" },
  langAr: { ar: 'العربية', en: 'Arabic', fr: 'Arabe' },
  langFr: { ar: 'الفرنسية', en: 'French', fr: 'Français' },
  langEn: { ar: 'الإنجليزية', en: 'English', fr: 'Anglais' },
  langMixed: { ar: 'مختلطة', en: 'Mixed', fr: 'Mixte' },
  
  certGranted: { ar: 'تُمنح شهادة إتمام', en: 'Completion Certificate Granted', fr: "Certificat de fin d'études accordé" },
  bookInc: { ar: 'الكتاب مشمول في السعر', en: 'Course Book Included', fr: 'Livre inclus dans le prix' },
  placementReq: { ar: 'اختبار تحديد مستوى مطلوب', en: 'Placement Test Required', fr: 'Test de niveau requis' },
  bookTitle: { ar: 'اسم الكتاب المعتمد', en: 'Approved Book Title', fr: 'Titre du livre approuvé' },
  
  secTeacherGroup: { ar: 'المعلم والمجموعة الأولى (اختياري — يمكن إضافة مجموعات لاحقاً)', en: 'Teacher & First Group (Optional)', fr: 'Enseignant et premier groupe (Optionnel)' },
  teacherSelect: { ar: 'المعلم', en: 'Teacher', fr: 'Enseignant' },
  teacherOpt: { ar: 'اختر المعلم...', en: 'Select Teacher...', fr: "Sélectionner l'enseignant..." },
  groupName: { ar: 'اسم المجموعة', en: 'Group Name', fr: 'Nom du groupe' },
  startDate: { ar: 'تاريخ البداية', en: 'Start Date', fr: 'Date de début' },
  endDate: { ar: 'تاريخ النهاية', en: 'End Date', fr: 'Date de fin' },
  daysOfWeek: { ar: 'أيام الأسبوع', en: 'Days of Week', fr: 'Jours de la semaine' },
  sessionTime: { ar: 'توقيت الحصة', en: 'Session Time', fr: 'Heure de la séance' },
  sessionDuration: { ar: 'مدة الحصة (بالساعات)', en: 'Session Duration (Hours)', fr: 'Durée de la séance (Heures)' },
  totalSessions: { ar: 'عدد الحصص الإجمالي', en: 'Total Sessions', fr: 'Nombre total de séances' },
  locationLabel: { ar: 'القاعة / المكان', en: 'Location / Room', fr: 'Salle / Emplacement' },
  onlineLink: { ar: 'رابط الحصة', en: 'Session Link', fr: 'Lien de la séance' },
  
  secObjectives: { ar: 'المحتوى والمتطلبات', en: 'Objectives & Prerequisites', fr: 'Objectifs et prérequis' },
  objectivesLabel: { ar: 'أهداف الكورس', en: 'Course Objectives', fr: 'Objectifs du cours' },
  prereqLabel: { ar: 'المتطلبات المسبقة', en: 'Prerequisites', fr: 'Prérequis' },
  
  // Step 2
  secCapacity: { ar: 'السعة والتسجيل', en: 'Capacity & Enrollment', fr: 'Capacité et Inscription' },
  minStudents: { ar: 'الحد الأدنى للطلاب', en: 'Minimum Students', fr: "Nombre minimum d'étudiants" },
  maxStudents: { ar: 'الحد الأقصى للطلاب', en: 'Maximum Students', fr: "Nombre maximum d'étudiants" },
  deadlineLabel: { ar: 'آخر موعد للتسجيل', en: 'Enrollment Deadline', fr: "Date limite d'inscription" },
  
  secPricing: { ar: 'التسعير', en: 'Pricing', fr: 'Tarification' },
  priceLabel: { ar: 'سعر الكورس', en: 'Course Price', fr: 'Prix du cours' },
  currencyLabel: { ar: 'العملة', en: 'Currency', fr: 'Devise' },
  regFeeLabel: { ar: 'رسوم التسجيل', en: 'Registration Fee', fr: "Frais d'inscription" },
  installmentOpt: { ar: 'متاح الدفع بالتقسيط', en: 'Installment Payment Available', fr: 'Paiement échelonné disponible' },
  discountInfoLabel: { ar: 'معلومات الخصم (اختياري)', en: 'Discount Info (Optional)', fr: 'Information de réduction (Optionnel)' },
  
  // Step 3
  secLangDetails: { ar: 'بيانات خاصة بكورسات اللغات', en: 'Language Course Details', fr: 'Détails du cours de langue' },
  cefrLabel: { ar: 'مستوى CEFR', en: 'CEFR Level', fr: 'Niveau CECRL' },
  selectCefr: { ar: 'اختر المستوى...', en: 'Select level...', fr: 'Sélectionner le niveau...' },
  courseTypeLabel: { ar: 'نوع الكورس', en: 'Course Type', fr: 'Type de cours' },
  selectType: { ar: 'اختر النوع...', en: 'Select type...', fr: 'Sélectionner le type...' },
  skillFocusLabel: { ar: 'المهارة المُركَّزة', en: 'Skill Focus', fr: 'Compétence ciblée' },
  skillsMap: {
    speaking: { ar: 'المحادثة', en: 'Speaking', fr: 'Expression orale' },
    writing: { ar: 'الكتابة', en: 'Writing', fr: 'Expression écrite' },
    reading: { ar: 'القراءة', en: 'Reading', fr: 'Compréhension écrite' },
    listening: { ar: 'الاستماع', en: 'Listening', fr: 'Compréhension orale' },
    grammar: { ar: 'القواعد', en: 'Grammar', fr: 'Grammaire' },
    all: { ar: 'شاملة', en: 'All Skills', fr: 'Toutes compétences' },
  },
  
  secSchoolSupport: { ar: 'بيانات خاصة بالدعم المدرسي', en: 'School Support Details', fr: 'Détails du soutien scolaire' },
  stageLabel: { ar: 'المرحلة الدراسية', en: 'Educational Stage', fr: 'Niveau d\'études' },
  selectStage: { ar: 'اختر المرحلة...', en: 'Select stage...', fr: 'Sélectionner le niveau...' },
  stagePrimary: { ar: 'ابتدائي', en: 'Primary', fr: 'Primaire' },
  stageMiddle: { ar: 'متوسط', en: 'Middle School', fr: 'Collège' },
  stageHigh: { ar: 'ثانوي', en: 'High School', fr: 'Lycée' },
  gradeLabel: { ar: 'السنة الدراسية', en: 'Grade / Year', fr: 'Année scolaire' },
  trackLabel: { ar: 'الشعبة', en: 'Specialization Track', fr: 'Filière' },
  selectTrack: { ar: 'اختر الشعبة...', en: 'Select track...', fr: 'Sélectionner la filière...' },
  curriculumLabel: { ar: 'المنهج', en: 'Curriculum', fr: 'Programme' },
  selectCurriculum: { ar: 'اختر المنهج...', en: 'Select curriculum...', fr: 'Sélectionner le programme...' },
  currAlgerian: { ar: 'المنهج الجزائري', en: 'Algerian Curriculum', fr: 'Programme algérien' },
  currFrench: { ar: 'المنهج الفرنسي', en: 'French Curriculum', fr: 'Programme français' },
  currOther: { ar: 'منهج آخر', en: 'Other Curriculum', fr: 'Autre programme' },
  goalLabel: { ar: 'الهدف من الكورس', en: 'Course Goal', fr: 'Objectif du cours' },
  selectGoal: { ar: 'اختر الهدف...', en: 'Select goal...', fr: "Sélectionner l'objectif..." },
  goalWeekly: { ar: 'متابعة أسبوعية', en: 'Weekly Support', fr: 'Suivi hebdomadaire' },
  goalRevision: { ar: 'مراجعة وتلخيص', en: 'Revision & Summary', fr: 'Révision et synthèse' },
  goalBem: { ar: 'تحضير امتحان BEM', en: 'BEM Exam Prep', fr: 'Préparation BEM' },
  goalBac: { ar: 'تحضير امتحان البكالوريا', en: 'BAC Exam Prep', fr: 'Préparation Baccalauréat' },
  goalOther: { ar: 'تحضير امتحان آخر', en: 'Other Exam Prep', fr: 'Autre examen' },
  guardianRequired: { ar: 'معلومات ولي الأمر إلزامية عند التسجيل', en: 'Guardian info mandatory at registration', fr: 'Informations du tuteur obligatoires à l\'inscription' },
  
  // Navigation
  btnPrevious: { ar: 'السابق', en: 'Previous', fr: 'Précédent' },
  btnCancel: { ar: 'إلغاء', en: 'Cancel', fr: 'Annuler' },
  btnNext: { ar: 'التالي', en: 'Next', fr: 'Suivant' },
  btnSave: { ar: 'حفظ الكورس', en: 'Save Course', fr: 'Enregistrer le cours' },
  btnSaving: { ar: 'جاري الحفظ...', en: 'Saving...', fr: 'Enregistrement...' },
  
  // Alert
  valErrorTitle: { ar: 'يرجى إدخال اسم الكورس', en: 'Please enter course name', fr: 'Veuillez saisir le nom du cours' },
  valErrorCat: { ar: 'يرجى اختيار التصنيف الرئيسي', en: 'Please select main category', fr: 'Veuillez sélectionner la catégorie principale' },
  valErrorSubmit: { ar: 'يرجى إدخال اسم الكورس والتصنيف على الأقل', en: 'Please enter course name and category at minimum', fr: 'Veuillez au moins saisir le nom et la catégorie' },
};

// ── Main Component ────────────────────────────────────────────────
export default function CreateCourse() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { language, isRtl } = useLanguage();
  const lang = language || 'ar';
  const t = (k) => TEXT[k]?.[lang] || TEXT[k]?.ar || '';

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState(() => memoryCache.categories || getLocalCache('hh_categories') || []);
  const [allSubjects, setAllSubjects] = useState(() => memoryCache.allSubjects || getLocalCache('hh_all_subjects') || []);
  const [teachers, setTeachers] = useState(() => memoryCache.teachers || []);
  const [classrooms, setClassrooms] = useState([]);
  const [scheduleHasConflict, setScheduleHasConflict] = useState(false);
  const [scheduleConflicts, setScheduleConflicts] = useState([]);
  const [refLoading, setRefLoading] = useState(!categories.length || !allSubjects.length);

  // ── Draft persistence state ────────────────────────────────────────
  const [draftRestored, setDraftRestored] = useState(false);
  const [draftTimestamp, setDraftTimestamp] = useState(null);
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const autoSaveTimerRef = useRef(null);
  const isMountedRef = useRef(true);

  // ── On unmount: clean up ───────────────────────────────────────────
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, []);


  // ── Form state ─────────────────────────────────────────────────
  const [form, setForm] = useState({
    // Step 1 – Basic Info
    title_ar: '', title_en: '', title_fr: '',
    description_short: '', description_long: '',
    category_id: '', subject_id: '',
    target_audience: 'adults', min_age: '', max_age: '',
    level: '', status: 'draft',
    // Step 2 – Teaching
    teaching_mode: 'in_person', class_format: 'group',
    teaching_language: 'arabic',
    certificate_granted: false, book_included: false, book_title: '',
    objectives: '', prerequisites: '', placement_test_required: false,
    // Step 2b – Group info
    group_name: '', teacher_id: '',
    start_date: '', end_date: '',
    days_of_week: [],
    session_time: '', session_duration_hours: 1.5,
    schedule_slots: [],
    total_sessions: '', location: '',
    // Step 3 – Capacity & Price
    min_students: 3, max_students: 15,
    enrollment_deadline: '',
    price: '', currency: 'DZD',
    installment_available: false, registration_fee: '',
    discount_info: '',
    // Extra fields (step 4) stored as JSON
    extra: {},
  });

  // ── Restore draft on first render ─────────────────────────────────
  useEffect(() => {
    const draft = loadCourseDraft();
    if (draft && (draft.form?.title_ar || draft.form?.category_id)) {
      setForm(draft.form);
      setStep(draft.step ?? 0);
      setDraftRestored(true);
      setDraftTimestamp(draft.updatedAt ?? null);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally runs once on mount only

  // ── Auto-save form + step whenever either changes (debounced 800ms) ─
  useEffect(() => {
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      saveCourseDraft({ form, step });
      if (isMountedRef.current) setLastSavedAt(new Date().toISOString());
    }, 800);
    return () => clearTimeout(autoSaveTimerRef.current);
  }, [form, step]);

  // ── Save immediately when the user hides / closes the tab ─────────
  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        saveCourseDraft({ form, step });
      }
    }
    function handleBeforeUnload() {
      saveCourseDraft({ form, step });
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [form, step]); // re-bind any time form or step updates so closures stay fresh


  // Pre-load all reference data in a single parallel batch and persist to cache
  useEffect(() => {
    async function load() {
      try {
        const [{ data: cats }, { data: tchrs }, { data: subjs }, { data: cls }] = await Promise.all([
          portalClient.database.from('course_categories').select('*'),
          portalClient.database.from('academy_teachers').select('id,full_name,specialization').eq('status','active').order('full_name'),
          portalClient.database.from('course_subjects').select('*'),
          portalClient.database.from('academy_classrooms').select('*').order('room_name'),
        ]);

        const orderMap = { school_support: 1, languages: 2, it: 3, other: 4 };
        const sortedCats = (cats || []).sort((a, b) => (orderMap[a.slug] || 99) - (orderMap[b.slug] || 99));

        memoryCache.categories = sortedCats;
        memoryCache.teachers = tchrs || [];
        memoryCache.allSubjects = subjs || [];

        try {
          localStorage.setItem('hh_categories', JSON.stringify(sortedCats));
          localStorage.setItem('hh_all_subjects', JSON.stringify(subjs || []));
        } catch {
          // ignore quota issues
        }

        setCategories(sortedCats);
        setTeachers(tchrs || []);
        setAllSubjects(subjs || []);
        setClassrooms(cls || []);
      } finally {
        setRefLoading(false);
      }
    }
    load();
  }, []);

  // Filter subjects INSTANTLY in memory (0ms network delay)
  const subjects = useMemo(() => {
    if (!form.category_id) return [];
    const list = allSubjects.filter(s => s.category_id === form.category_id);
    return list.sort((a, b) => {
      const nameA = (lang === 'en' && a.name_en) ? a.name_en : (lang === 'fr' && a.name_fr) ? a.name_fr : a.name_ar;
      const nameB = (lang === 'en' && b.name_en) ? b.name_en : (lang === 'fr' && b.name_fr) ? b.name_fr : b.name_ar;
      return (nameA || '').localeCompare(nameB || '', lang === 'ar' ? 'ar' : 'en');
    });
  }, [allSubjects, form.category_id, lang]);

  const setF = (k, v) => setForm(prev => ({ ...prev, [k]: v }));
  const setExtra = (k, v) => setForm(prev => ({ ...prev, extra: { ...prev.extra, [k]: v } }));
  const toggleDay = (day) => setF('days_of_week', form.days_of_week.includes(day)
    ? form.days_of_week.filter(d => d !== day)
    : [...form.days_of_week, day]
  );

  const selectedCategory = categories.find(c => c.id === form.category_id);

  const { showToast } = useToast();

  // ── Submit ──────────────────────────────────────────────────────
  async function handleSubmit() {
    if (!form.title_ar || !form.category_id) {
      showToast(
        language === 'en' ? 'Please provide at least a course title and category.' :
        language === 'fr' ? 'Veuillez saisir au moins le titre et la catégorie du cours.' :
        'يرجى إدخال عنوان الكورس والتصنيف على الأقل',
        'warning'
      );
      return;
    }
    setSaving(true);
    try {
      // 1. Insert course
      // Fallback: if English/French titles are empty, use Arabic title to satisfy NOT NULL constraints
      const coursePayload = {
        title_ar: form.title_ar,
        title_en: form.title_en?.trim() || form.title_ar,
        title_fr: form.title_fr?.trim() || form.title_ar,
        description_short: form.description_short, description_long: form.description_long,
        category_id: form.category_id, subject_id: form.subject_id || null,
        target_audience: form.target_audience,
        min_age: form.min_age ? parseInt(form.min_age) : null,
        max_age: form.max_age ? parseInt(form.max_age) : null,
        level: form.level, status: form.status,
        teaching_mode: form.teaching_mode, class_format: form.class_format,
        teaching_language: form.teaching_language,
        certificate_granted: form.certificate_granted,
        book_included: form.book_included, book_title: form.book_title,
        objectives: form.objectives, prerequisites: form.prerequisites,
        placement_test_required: form.placement_test_required,
        extra_fields: form.extra,
        created_by: profile?.full_name || 'موظف',
      };
      const { data: course, error: cErr } = await portalClient.database
        .from('courses').insert([coursePayload]).select().single();
      if (cErr) throw cErr;

      // 2. Insert initial group if teacher & dates provided
      if (form.teacher_id && form.start_date) {
        if (scheduleHasConflict) {
          showToast(
            language === 'en' ? 'Cannot save course due to schedule conflict for teacher or classroom!' :
            language === 'fr' ? 'Impossible d’enregistrer le cours en raison d’un conflit d’horaire pour l’enseignant ou la salle !' :
            'لا يمكن حفظ الكورس لوجود تعارض في جدول المعلم أو القاعة المختارة! يرجى مراجعة الأوقات.',
            'error'
          );
          setSaving(false);
          setStep(1); // switch back to step 1 so user can see and fix the conflict
          return;
        }

        const effectiveSlots = form.schedule_slots || [];
        const effectiveDays = effectiveSlots.length > 0 ? effectiveSlots.map(s => s.day) : form.days_of_week;
        const effectiveTime = effectiveSlots[0]?.start_time || form.session_time || null;
        const effectiveDuration = parseFloat(effectiveSlots[0]?.duration_hours || form.session_duration_hours) || 1.5;

        const groupPayload = {
          course_id: course.id,
          teacher_id: form.teacher_id,
          group_name: form.group_name || `مجموعة ${new Date(form.start_date).toLocaleDateString('ar-DZ')}`,
          start_date: form.start_date || null,
          end_date: form.end_date || null,
          days_of_week: effectiveDays,
          session_time: effectiveTime,
          session_duration_hours: effectiveDuration,
          schedule_slots: effectiveSlots,
          total_sessions: parseInt(form.total_sessions) || 0,
          location: form.location,
          min_students: parseInt(form.min_students) || 3,
          max_students: parseInt(form.max_students) || 15,
          enrollment_deadline: form.enrollment_deadline || null,
          price: parseFloat(form.price) || 0,
          currency: form.currency,
          installment_available: form.installment_available,
          registration_fee: parseFloat(form.registration_fee) || 0,
          discount_info: form.discount_info,
          status: 'open',
        };
        await portalClient.database.from('course_groups').insert([groupPayload]);
      }

      showToast(
        language === 'en' ? 'Course created successfully!' :
        language === 'fr' ? 'Cours créé avec succès !' :
        'تم إنشاء الكورس بنجاح!',
        'success'
      );
      clearCourseDraft(); // ← clean up draft once saved to DB
      navigate(`/portal/courses/${course.id}`);
    } catch (err) {
      showToast(err.message || (language === 'en' ? 'Error saving course' : language === 'fr' ? "Erreur lors de l'enregistrement" : 'خطأ أثناء الحفظ'), 'error');
    } finally {
      setSaving(false);
    }
  }

  const BackChevron = isRtl ? ChevronRight : ChevronLeft;

  // ── Render ──────────────────────────────────────────────────────
  return (
    <div style={{ padding: '2rem', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)', maxWidth: 860, margin: '0 auto' }}>

      {/* ── Restored Draft Banner ─────────────────────────────────── */}
      {draftRestored && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          flexWrap: 'wrap',
          background: 'rgba(196,149,42,0.08)',
          border: '1px solid rgba(196,149,42,0.35)',
          borderRight: '4px solid var(--gold)',
          borderRadius: 10,
          padding: '0.75rem 1rem',
          marginBottom: '1.25rem',
          fontSize: '0.82rem',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--navy)', fontWeight: 700 }}>
            <Save size={15} color="var(--gold)" />
            <span>
              تم استرجاع مسودة الكورس غير المحفوظة تلقائياً
              {draftTimestamp && (
                <span style={{ fontWeight: 400, color: 'var(--ink-muted)', marginRight: 6 }}>
                  ({formatDraftTimestamp(draftTimestamp)})
                </span>
              )}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--ink-light)' }}>يمكنك متابعة من حيث توقفت</span>
            <button
              type="button"
              title="مسح المسودة والبدء من جديد"
              onClick={() => {
                clearCourseDraft();
                setForm({
                  title_ar: '', title_en: '', title_fr: '',
                  description_short: '', description_long: '',
                  category_id: '', subject_id: '',
                  target_audience: 'adults', min_age: '', max_age: '',
                  level: '', status: 'draft',
                  teaching_mode: 'in_person', class_format: 'group',
                  teaching_language: 'arabic',
                  certificate_granted: false, book_included: false, book_title: '',
                  objectives: '', prerequisites: '', placement_test_required: false,
                  group_name: '', teacher_id: '',
                  start_date: '', end_date: '',
                  days_of_week: [],
                  session_time: '', session_duration_hours: 1.5,
                  schedule_slots: [],
                  total_sessions: '', location: '',
                  min_students: 3, max_students: 15,
                  enrollment_deadline: '',
                  price: '', currency: 'DZD',
                  installment_available: false, registration_fee: '',
                  discount_info: '',
                  extra: {},
                });
                setStep(0);
                setDraftRestored(false);
              }}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '4px 10px', borderRadius: 6,
                background: 'rgba(239,68,68,0.08)',
                border: '1px solid rgba(239,68,68,0.25)',
                color: '#dc2626', fontSize: '0.75rem', fontWeight: 700,
                cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              <RotateCcw size={12} /> مسح والبدء من جديد
            </button>
            <button
              type="button"
              onClick={() => setDraftRestored(false)}
              title="إخفاء هذا الإشعار"
              style={{
                background: 'none', border: 'none',
                color: 'var(--ink-light)', cursor: 'pointer',
                display: 'flex', alignItems: 'center', padding: 4,
              }}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <button onClick={() => navigate('/portal/courses')}
          style={{ background: 'none', border: 'none', color: 'var(--gold)', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.85rem', padding: 0, marginBottom: 10 }}>
          <BackChevron size={16} /> {t('backToCourses')}
        </button>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {t('pageTitle')}
          </h1>
          {/* ── Auto-save live indicator ── */}
          {lastSavedAt && (
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 5,
              padding: '4px 10px', borderRadius: 100,
              background: 'rgba(22,163,74,0.08)', border: '1px solid rgba(22,163,74,0.2)',
              fontSize: '0.72rem', color: '#16a34a', fontWeight: 600,
            }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#16a34a', display: 'inline-block' }} />
              حفظ تلقائي نشط &nbsp;·&nbsp; {new Date(lastSavedAt).toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' })}
            </div>
          )}
        </div>
      </div>


      {/* Step Progress */}
      <div style={{ display: 'flex', gap: 0, marginBottom: '2rem', background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            onClick={() => {
              if (i > 0 && (!form.title_ar || !form.category_id)) {
                showToast(t('valErrorSubmit'), 'warning');
                return;
              }
              setStep(i);
            }}
            style={{
              flex: 1, padding: '0.85rem 0.5rem', textAlign: 'center', fontSize: '0.8rem', fontWeight: 700,
              background: i === step ? 'var(--navy)' : i < step ? 'rgba(196,149,42,0.08)' : 'var(--white)',
              color: i === step ? '#fff' : i < step ? 'var(--gold)' : 'var(--ink-light)',
              cursor: 'pointer',
              borderLeft: i > 0 ? '1px solid var(--border)' : 'none',
              transition: 'all 0.2s',
            }}
          >
            <span style={{ display: 'block', fontSize: '0.65rem', marginBottom: 2, opacity: 0.7 }}>{t('stepLabel')}{i + 1}</span>
            {i < step ? <Check size={14} style={{ color: 'var(--gold)', margin: '0 auto' }} /> : TEXT.steps[i][lang] || TEXT.steps[i].ar}
          </div>
        ))}
      </div>

      {/* Card */}
      <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 16, padding: '2rem', boxShadow: 'var(--shadow-sm)' }}>

        {/* ── STEP 0: Basic Info ─── */}
        {step === 0 && (
          <>
            <Section title={t('secTitle')}>
              <Field>
                <Label required>{t('titleCourse')}</Label>
                <input
                  style={IS}
                  value={form.title_ar}
                  onChange={e => {
                    const val = e.target.value;
                    setF('title_ar', val);
                    setF('title_en', val);
                    setF('title_fr', val);
                  }}
                  placeholder={t('titlePlaceholder')}
                />
              </Field>
            </Section>

            <Section title={t('secDesc')}>
              <Field>
                <Label>{t('descShort')}</Label>
                <input style={IS} value={form.description_short} onChange={e => setF('description_short', e.target.value)} />
              </Field>
              <Field>
                <Label>{t('descLong')}</Label>
                <textarea style={{ ...IS, minHeight: 90, resize: 'vertical' }} value={form.description_long} onChange={e => setF('description_long', e.target.value)} />
              </Field>
            </Section>

            <Section title={t('secCat')}>
              <Row>
                <Field half>
                  <Label required>{t('catMain')}</Label>
                  <select style={IS} value={form.category_id} onChange={e => { setF('category_id', e.target.value); setF('subject_id', ''); }}>
                    <option value="">{t('catSelect')}</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{lang === 'en' && c.name_en ? c.name_en : lang === 'fr' && c.name_fr ? c.name_fr : c.name_ar}</option>)}
                  </select>
                </Field>
                <Field half>
                  <Label>{t('subjectLabel')}</Label>
                  <select
                    style={IS}
                    value={form.subject_id}
                    onChange={e => setF('subject_id', e.target.value)}
                    disabled={!form.category_id}
                  >
                    <option value="">
                      {!form.category_id
                        ? (lang === 'en' ? 'Select category first...' : lang === 'fr' ? "Sélectionnez d'abord la catégorie..." : 'اختر التصنيف أولاً...')
                        : (subjects.length === 0 && refLoading
                            ? (lang === 'en' ? 'Loading subjects...' : lang === 'fr' ? 'Chargement...' : 'جاري التحميل...')
                            : t('subjectSelect'))}
                    </option>
                    {subjects.map(s => (
                      <option key={s.id} value={s.id}>
                        {lang === 'en' && s.name_en ? s.name_en : lang === 'fr' && s.name_fr ? s.name_fr : s.name_ar}
                      </option>
                    ))}
                  </select>
                </Field>
              </Row>
              <Row>
                <Field half>
                  <Label required>{t('targetAudience')}</Label>
                  <select style={IS} value={form.target_audience} onChange={e => setF('target_audience', e.target.value)}>
                    <option value="children">{t('audChildren')}</option>
                    <option value="teens">{t('audTeens')}</option>
                    <option value="adults">{t('audAdults')}</option>
                    <option value="corporate">{t('audCorporate')}</option>
                  </select>
                </Field>
                <Field half>
                  <Label>{t('levelLabel')}</Label>
                  <input style={IS} value={form.level} onChange={e => setF('level', e.target.value)} placeholder="A1, B2, BEM..." />
                </Field>
              </Row>
              <Row>
                <Field half>
                  <Label>{t('minAge')}</Label>
                  <input style={IS} type="number" min={3} value={form.min_age} onChange={e => setF('min_age', e.target.value)} placeholder="7" />
                </Field>
                <Field half>
                  <Label>{t('maxAge')}</Label>
                  <input style={IS} type="number" min={3} value={form.max_age} onChange={e => setF('max_age', e.target.value)} placeholder="18" />
                </Field>
              </Row>
              <Field half>
                <Label>{t('statusLabel')}</Label>
                <select style={IS} value={form.status} onChange={e => setF('status', e.target.value)}>
                  <option value="draft">{t('stDraft')}</option>
                  <option value="open">{t('stOpen')}</option>
                  <option value="closed">{t('stClosed')}</option>
                </select>
              </Field>
            </Section>
          </>
        )}

        {/* ── STEP 1: Teaching & Schedule ─── */}
        {step === 1 && (
          <>
            <Section title={t('secTeaching')}>
              <Row>
                <Field half>
                  <Label>{t('modeLabel')}</Label>
                  <select style={IS} value={form.teaching_mode} onChange={e => setF('teaching_mode', e.target.value)}>
                    <option value="in_person">{t('modeInPerson')}</option>
                    <option value="online">{t('modeOnline')}</option>
                    <option value="blended">{t('modeBlended')}</option>
                  </select>
                </Field>
                <Field half>
                  <Label>{t('formatLabel')}</Label>
                  <select style={IS} value={form.class_format} onChange={e => setF('class_format', e.target.value)}>
                    <option value="group">{t('fmtGroup')}</option>
                    <option value="individual">{t('fmtIndiv')}</option>
                    <option value="intensive">{t('fmtIntensive')}</option>
                  </select>
                </Field>
              </Row>
              <Row>
                <Field half>
                  <Label>{t('teachLang')}</Label>
                  <select style={IS} value={form.teaching_language} onChange={e => setF('teaching_language', e.target.value)}>
                    <option value="arabic">{t('langAr')}</option>
                    <option value="french">{t('langFr')}</option>
                    <option value="english">{t('langEn')}</option>
                    <option value="mixed">{t('langMixed')}</option>
                  </select>
                </Field>
                <Field half style={{ paddingTop: 20 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 22 }}>
                    {[
                      ['certificate_granted', t('certGranted')],
                      ['book_included', t('bookInc')],
                      ['placement_test_required', t('placementReq')],
                    ].map(([key, lbl]) => (
                      <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                        <input type="checkbox" checked={form[key]} onChange={e => setF(key, e.target.checked)}
                          style={{ width: 16, height: 16, accentColor: 'var(--navy)', cursor: 'pointer' }} />
                        {lbl}
                      </label>
                    ))}
                  </div>
                </Field>
              </Row>
              {form.book_included && (
                <Field>
                  <Label>{t('bookTitle')}</Label>
                  <input style={IS} value={form.book_title} onChange={e => setF('book_title', e.target.value)} placeholder="English File Intermediate" />
                </Field>
              )}
            </Section>

            <Section title={t('secTeacherGroup')}>
              <Row>
                <Field half>
                  <Label>{t('teacherSelect')}</Label>
                  <select style={IS} value={form.teacher_id} onChange={e => setF('teacher_id', e.target.value)}>
                    <option value="">{t('teacherOpt')}</option>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                  </select>
                </Field>
                <Field half>
                  <Label>{t('groupName')}</Label>
                  <input style={IS} value={form.group_name} onChange={e => setF('group_name', e.target.value)} />
                </Field>
              </Row>
              <Row>
                <Field half>
                  <Label>{t('startDate')}</Label>
                  <input style={{ ...IS, direction: 'ltr' }} type="date" value={form.start_date} onChange={e => setF('start_date', e.target.value)} />
                </Field>
                <Field half>
                  <Label>{t('endDate')}</Label>
                  <input style={{ ...IS, direction: 'ltr' }} type="date" value={form.end_date} onChange={e => setF('end_date', e.target.value)} />
                </Field>
              </Row>
              <Row>
                <Field half>
                  <Label>{t('totalSessions')}</Label>
                  <input style={IS} type="number" min={1} value={form.total_sessions} onChange={e => setF('total_sessions', e.target.value)} placeholder="مثال: 24 حصة" />
                </Field>
                <Field half>
                  <Label>{form.teaching_mode === 'online' ? t('onlineLink') : t('locationLabel')}</Label>
                  <input
                    style={{ ...IS, direction: form.teaching_mode === 'online' ? 'ltr' : 'rtl' }}
                    value={form.location}
                    onChange={e => setF('location', e.target.value)}
                    placeholder={form.teaching_mode === 'online' ? 'https://meet.google.com/...' : 'اختر القاعة أو اكتب اسماً...'}
                    list="create-course-classrooms-list"
                  />
                  <datalist id="create-course-classrooms-list">
                    {classrooms.map(c => (
                      <option key={c.id} value={c.room_name} label={`${c.room_name} (${c.building_floor || ''} - سعة ${c.capacity})`} />
                    ))}
                  </datalist>
                </Field>
              </Row>

              {/* Dynamic Multi-day Flexible Schedule & Live Conflict Detector */}
              <div style={{ marginTop: '0.5rem' }}>
                <ScheduleSlotsEditor
                  slots={form.schedule_slots}
                  onChange={(newSlots) => {
                    setForm(prev => ({
                      ...prev,
                      schedule_slots: newSlots,
                      days_of_week: newSlots.map(s => s.day),
                      session_time: newSlots[0]?.start_time || prev.session_time,
                      session_duration_hours: newSlots[0]?.duration_hours || prev.session_duration_hours,
                    }));
                  }}
                  teacherId={form.teacher_id}
                  teacherName={teachers.find(t => t.id === form.teacher_id)?.full_name || ''}
                  location={form.location}
                  startDate={form.start_date}
                  endDate={form.end_date}
                  onConflictChange={(hasConflict, conflicts) => {
                    setScheduleHasConflict(hasConflict);
                    setScheduleConflicts(conflicts);
                  }}
                  isRtl={isRtl}
                  lang={lang}
                  defaultDuration={parseFloat(form.session_duration_hours) || 1.5}
                />
              </div>
            </Section>

            <Section title={t('secObjectives')}>
              <Field>
                <Label>{t('objectivesLabel')}</Label>
                <textarea style={{ ...IS, minHeight: 72, resize: 'vertical' }} value={form.objectives} onChange={e => setF('objectives', e.target.value)} placeholder="ما الذي سيتمكن الطالب من فعله بعد إتمام الكورس..." />
              </Field>
              <Field>
                <Label>{t('prereqLabel')}</Label>
                <input style={IS} value={form.prerequisites} onChange={e => setF('prerequisites', e.target.value)} placeholder="لا يوجد / إتمام مستوى A1 / اجتياز اختبار تحديد المستوى..." />
              </Field>
            </Section>
          </>
        )}

        {/* ── STEP 2: Capacity & Price ─── */}
        {step === 2 && (
          <>
            <Section title={t('secCapacity')}>
              <Row>
                <Field half>
                  <Label>{t('minStudents')}</Label>
                  <input style={IS} type="number" min={1} value={form.min_students} onChange={e => setF('min_students', e.target.value)} />
                </Field>
                <Field half>
                  <Label>{t('maxStudents')}</Label>
                  <input style={IS} type="number" min={1} value={form.max_students} onChange={e => setF('max_students', e.target.value)} />
                </Field>
              </Row>
              <Field half>
                <Label>{t('deadlineLabel')}</Label>
                <input style={{ ...IS, direction: 'ltr' }} type="date" value={form.enrollment_deadline} onChange={e => setF('enrollment_deadline', e.target.value)} />
              </Field>
            </Section>

            <Section title={t('secPricing')}>
              <Row>
                <Field half>
                  <Label>{t('priceLabel')}</Label>
                  <input style={IS} type="number" min={0} value={form.price} onChange={e => setF('price', e.target.value)} placeholder="15000" />
                </Field>
                <Field half>
                  <Label>{t('currencyLabel')}</Label>
                  <select style={IS} value={form.currency} onChange={e => setF('currency', e.target.value)}>
                    <option value="DZD">DZD</option>
                    <option value="EUR">EUR</option>
                    <option value="USD">USD</option>
                  </select>
                </Field>
              </Row>
              <Row>
                <Field half>
                  <Label>{t('regFeeLabel')}</Label>
                  <input style={IS} type="number" min={0} value={form.registration_fee} onChange={e => setF('registration_fee', e.target.value)} placeholder="1000" />
                </Field>
                <Field half style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 4 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.88rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                    <input type="checkbox" checked={form.installment_available} onChange={e => setF('installment_available', e.target.checked)}
                      style={{ width: 16, height: 16, accentColor: 'var(--navy)', cursor: 'pointer' }} />
                    {t('installmentOpt')}
                  </label>
                </Field>
              </Row>
              <Field>
                <Label>{t('discountInfoLabel')}</Label>
                <input style={IS} value={form.discount_info} onChange={e => setF('discount_info', e.target.value)} />
              </Field>
            </Section>
          </>
        )}

        {/* ── STEP 3: Type-specific fields ─── */}
        {step === 3 && (
          <>
            {!selectedCategory && (
              <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--ink-light)', fontSize: '0.9rem' }}>
                {lang === 'en' ? 'Please select a main category in Step 1 to configure category details.' :
                 lang === 'fr' ? "Veuillez sélectionner une catégorie à l'étape 1 pour configurer les détails." :
                 'يرجى اختيار التصنيف الرئيسي في الخطوة الأولى لتخصيص الحقول.'}
              </div>
            )}

            {selectedCategory?.slug === 'languages' && (
              <Section title={t('secLangDetails')}>
                <Row>
                  <Field half>
                    <Label>{t('cefrLabel')}</Label>
                    <select style={IS} value={form.extra.cefr_level || ''} onChange={e => setExtra('cefr_level', e.target.value)}>
                      <option value="">{t('selectCefr')}</option>
                      {['A1','A2','B1','B2','C1','C2'].map(l => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </Field>
                  <Field half>
                    <Label>{t('courseTypeLabel')}</Label>
                    <select style={IS} value={form.extra.course_type || ''} onChange={e => setExtra('course_type', e.target.value)}>
                      <option value="">{t('selectType')}</option>
                      <option value="general">General</option>
                      <option value="business">Business</option>
                      <option value="ielts">IELTS</option>
                      <option value="toefl">TOEFL</option>
                      <option value="delf">DELF</option>
                      <option value="dele">DELE</option>
                      <option value="goethe">Goethe</option>
                    </select>
                  </Field>
                </Row>
                <Field>
                  <Label>{t('skillFocusLabel')}</Label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                    {Object.keys(TEXT.skillsMap).map((key) => {
                      const skills = form.extra.skill_focus || [];
                      const active = skills.includes(key);
                      const lbl = TEXT.skillsMap[key][lang] || TEXT.skillsMap[key].ar;
                      return (
                        <button key={key} type="button"
                          onClick={() => setExtra('skill_focus', active ? skills.filter(s => s !== key) : [...skills, key])}
                          style={{
                            padding: '5px 14px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 700,
                            cursor: 'pointer', fontFamily: 'inherit', border: '1px solid',
                            background: active ? 'var(--navy)' : 'var(--cream)',
                            color: active ? '#fff' : 'var(--ink-muted)',
                            borderColor: active ? 'var(--navy)' : 'var(--border)',
                          }}>
                          {lbl}
                        </button>
                      );
                    })}
                  </div>
                </Field>
              </Section>
            )}

            {selectedCategory?.slug === 'it' && (
              <Section title={lang === 'en' ? 'IT Course Specifics' : lang === 'fr' ? 'Détails du cours IT' : 'بيانات خاصة بكورسات تكنولوجيا المعلومات (IT)'}>
                <Row>
                  <Field half>
                    <Label>{lang === 'en' ? 'Primary Tool / Technology' : lang === 'fr' ? 'Outil / Technologie' : 'الأداة / لغة البرمجة أو التطبيق'}</Label>
                    <input style={IS} value={form.extra.primary_tool || ''} onChange={e => setExtra('primary_tool', e.target.value)} placeholder="Python, React, Excel, Photoshop..." />
                  </Field>
                  <Field half>
                    <Label>{lang === 'en' ? 'Technical Level' : lang === 'fr' ? 'Niveau technique' : 'المستوى التقني'}</Label>
                    <select style={IS} value={form.extra.technical_level || ''} onChange={e => setExtra('technical_level', e.target.value)}>
                      <option value="">{lang === 'en' ? 'Select level...' : lang === 'fr' ? 'Sélectionner le niveau...' : 'اختر المستوى...'}</option>
                      <option value="beginner">{lang === 'en' ? 'Beginner (No prerequisites)' : lang === 'fr' ? 'Débutant (Sans prérequis)' : 'مبتدئ (بدون متطلبات مسبقة)'}</option>
                      <option value="intermediate">{lang === 'en' ? 'Intermediate' : lang === 'fr' ? 'Intermédiaire' : 'متوسط'}</option>
                      <option value="advanced">{lang === 'en' ? 'Advanced' : lang === 'fr' ? 'Avancé' : 'متقدم'}</option>
                    </select>
                  </Field>
                </Row>
                <Row>
                  <Field half>
                    <Label>{lang === 'en' ? 'Practical Projects' : lang === 'fr' ? 'Projets pratiques' : 'مشاريع تطبيقية'}</Label>
                    <input style={IS} value={form.extra.practical_projects || ''} onChange={e => setExtra('practical_projects', e.target.value)} placeholder="مثال: بناء موقع كامل أو مشاريع عملية" />
                  </Field>
                  <Field half>
                    <Label>{lang === 'en' ? 'Equipment Required' : lang === 'fr' ? 'Matériel requis' : 'المعدات المطلوبة'}</Label>
                    <input style={IS} value={form.extra.equipment_required || ''} onChange={e => setExtra('equipment_required', e.target.value)} placeholder="مثال: إحضار لابتوب شخصي" />
                  </Field>
                </Row>
              </Section>
            )}

            {selectedCategory?.slug === 'other' && (
              <Section title={lang === 'en' ? 'Additional Details' : lang === 'fr' ? 'Détails complémentaires' : 'معلومات إضافية للكورس'}>
                <Field>
                  <Label>{lang === 'en' ? 'Special Requirements / Notes' : lang === 'fr' ? 'Exigences ou remarques' : 'متطلبات خاصة أو ملاحظات'}</Label>
                  <textarea style={{ ...IS, minHeight: 90 }} value={form.extra.special_requirements || ''} onChange={e => setExtra('special_requirements', e.target.value)} placeholder="أي ملاحظات أو متطلبات خاصة بهذا الكورس..." />
                </Field>
              </Section>
            )}

            {selectedCategory?.slug === 'school_support' && (
              <Section title={t('secSchoolSupport')}>
                <Row>
                  <Field half>
                    <Label>{t('stageLabel')}</Label>
                    <select style={IS} value={form.extra.stage || ''} onChange={e => setExtra('stage', e.target.value)}>
                      <option value="">{t('selectStage')}</option>
                      <option value="primary">{t('stagePrimary')}</option>
                      <option value="middle">{t('stageMiddle')}</option>
                      <option value="high">{t('stageHigh')}</option>
                    </select>
                  </Field>
                  <Field half>
                    <Label>{t('gradeLabel')}</Label>
                    <input style={IS} value={form.extra.grade || ''} onChange={e => setExtra('grade', e.target.value)} />
                  </Field>
                </Row>
                {form.extra.stage === 'high' && (
                  <Field half>
                    <Label>{t('trackLabel')}</Label>
                    <select style={IS} value={form.extra.track || ''} onChange={e => setExtra('track', e.target.value)}>
                      <option value="">{t('selectTrack')}</option>
                      <option value="sciences">علوم تجريبية</option>
                      <option value="math">رياضيات</option>
                      <option value="tech">تقني رياضي</option>
                      <option value="literary">آداب وفلسفة</option>
                      <option value="management">تسيير واقتصاد</option>
                    </select>
                  </Field>
                )}
                <Row>
                  <Field half>
                    <Label>{t('curriculumLabel')}</Label>
                    <select style={IS} value={form.extra.curriculum || ''} onChange={e => setExtra('curriculum', e.target.value)}>
                      <option value="">{t('selectCurriculum')}</option>
                      <option value="algerian">{t('currAlgerian')}</option>
                      <option value="french">{t('currFrench')}</option>
                      <option value="other">{t('currOther')}</option>
                    </select>
                  </Field>
                  <Field half>
                    <Label>{t('goalLabel')}</Label>
                    <select style={IS} value={form.extra.goal || ''} onChange={e => setExtra('goal', e.target.value)}>
                      <option value="">{t('selectGoal')}</option>
                      <option value="weekly">{t('goalWeekly')}</option>
                      <option value="revision">{t('goalRevision')}</option>
                      <option value="exam_bem">{t('goalBem')}</option>
                      <option value="exam_bac">{t('goalBac')}</option>
                      <option value="exam_other">{t('goalOther')}</option>
                    </select>
                  </Field>
                </Row>
                <Field>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.88rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                    <input type="checkbox" checked={!!form.extra.guardian_required} onChange={e => setExtra('guardian_required', e.target.checked)}
                      style={{ width: 16, height: 16, accentColor: 'var(--navy)', cursor: 'pointer' }} />
                    {t('guardianRequired')}
                  </label>
                </Field>
              </Section>
            )}
          </>
        )}

        {/* Navigation buttons */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border)' }}>
          <button
            onClick={() => step > 0 ? setStep(step - 1) : navigate('/portal/courses')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.7rem 1.5rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>
            {isRtl ? <ChevronRight size={16} /> : <ChevronLeft size={16} />} {step === 0 ? t('btnCancel') : t('btnPrevious')}
          </button>
          {step < 3 ? (
            <button
              onClick={() => {
                if (step === 0 && !form.title_ar) {
                  showToast(t('valErrorTitle'), 'warning');
                  return;
                }
                if (step === 0 && !form.category_id) {
                  showToast(t('valErrorCat'), 'warning');
                  return;
                }
                if (step === 1 && scheduleHasConflict) {
                  showToast('تنبيه: يوجد تعارض في جدول المعلم أو القاعة! يرجى مراجعة الأوقات.', 'warning');
                  return;
                }
                setStep(step + 1);
              }}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.7rem 1.75rem', background: 'var(--navy)', border: 'none', borderRadius: 9, color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700 }}>
              {t('btnNext')} {isRtl ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={saving}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.7rem 1.75rem', background: 'var(--gold)', border: 'none', borderRadius: 9, color: '#fff', cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', fontWeight: 700, opacity: saving ? 0.7 : 1 }}>
              <Check size={16} /> {saving ? t('btnSaving') : t('btnSave')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
