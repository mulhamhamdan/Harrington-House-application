import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ChevronLeft, ChevronRight, Plus, Users, Calendar, DollarSign, Clock,
  Edit2, BookMarked, X, Check, AlertCircle, Layers
} from 'lucide-react';
import ScheduleSlotsEditor from '../../components/scheduling/ScheduleSlotsEditor';
import ClassroomSelector from '../../components/courses/ClassroomSelector';
import GroupLevelSelector from '../../components/courses/GroupLevelSelector';
import CourseCategoryFieldsEditor from '../../components/courses/CourseCategoryFieldsEditor';
import { getCourseDisplayLevels, formatLevelLabel } from '../../services/courseLevelService';
import { getCourseExtraBadges } from '../../services/courseExtraService';
import {
  fetchCourseWithDetails,
  fetchCourseGroupsByCourse,
  fetchActiveTeachersForDropdown,
  fetchAcademyClassroomsForDropdown,
  fetchEnrollmentsForGroups,
  updateCourse,
  createCourseGroup,
} from '../../repositories/courseRepository';
import { DAYS_KEY_MAP } from '../../utils/scheduleConflictEngine';
import { serializeGroupPricing, parseGroupPricing } from '../../utils/groupPricingEngine';

const DAYS_I18N = {
  ar: { sunday: 'الأحد', monday: 'الاثنين', tuesday: 'الثلاثاء', wednesday: 'الأربعاء', thursday: 'الخميس', friday: 'الجمعة', saturday: 'السبت' },
  en: { sunday: 'Sunday', monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday' },
  fr: { sunday: 'Dimanche', monday: 'Lundi', tuesday: 'Mardi', wednesday: 'Mercredi', thursday: 'Jeudi', friday: 'Vendredi', saturday: 'Samedi' },
};
const DAYS_AR = DAYS_I18N.ar;

const AUDIENCE_OPTIONS = [
  { key: 'adults', label: { ar: 'كبار / بالغون', en: 'Adults', fr: 'Adultes' }, icon: '👨‍💼', color: '#3b82f6' },
  { key: 'teens', label: { ar: 'مراهقون', en: 'Teens', fr: 'Adolescents' }, icon: '🧑', color: '#8b5cf6' },
  { key: 'children', label: { ar: 'أطفال', en: 'Children', fr: 'Enfants' }, icon: '🧒', color: '#ec4899' },
  { key: 'corporate', label: { ar: 'شركات', en: 'Corporate', fr: 'Entreprises' }, icon: '🏢', color: '#10b981' },
];

const AUDIENCE_LABELS = {
  adults: { ar: 'كبار / بالغون', en: 'Adults', fr: 'Adultes' },
  teens: { ar: 'مراهقون', en: 'Teens', fr: 'Adolescents' },
  children: { ar: 'أطفال', en: 'Children', fr: 'Enfants' },
  corporate: { ar: 'شركات', en: 'Corporate', fr: 'Entreprises' },
  kids: { ar: 'أطفال', en: 'Children', fr: 'Enfants' },
  companies: { ar: 'شركات', en: 'Corporate', fr: 'Entreprises' },
};

const AUDIENCE_COLORS = {
  adults: '#3b82f6',
  teens: '#8b5cf6',
  children: '#ec4899',
  corporate: '#10b981',
  kids: '#ec4899',
  companies: '#10b981',
};

const STATUS_CFG = {
  draft: { label: { ar: 'مسودة', en: 'Draft', fr: 'Brouillon' }, bg: '#f1f5f9', color: '#64748b', border: '#cbd5e1' },
  open: { label: { ar: 'مفتوح', en: 'Open', fr: 'Ouvert' }, bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  full: { label: { ar: 'مكتمِـل', en: 'Full', fr: 'Complet' }, bg: '#fff7ed', color: '#ea580c', border: '#fed7aa' },
  closed: { label: { ar: 'مغلق', en: 'Closed', fr: 'Fermé' }, bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
};

const ENROLL_STATUS = {
  pending: { label: { ar: 'بانتظار التأكيد', en: 'Pending Confirmation', fr: 'En attente' }, color: '#f59e0b' },
  confirmed: { label: { ar: 'مؤكد', en: 'Confirmed', fr: 'Confirmé' }, color: '#16a34a' },
  refunded: { label: { ar: 'مسترد بالكامل', en: 'Fully Refunded', fr: 'Remboursé' }, color: '#8b5cf6' },
  cancelled: { label: { ar: 'ملغى', en: 'Cancelled', fr: 'Annulé' }, color: '#8b5cf6' },
};

const PAY_STATUS = {
  unpaid: { label: { ar: 'لم يُدفع', en: 'Unpaid', fr: 'Non payé' }, color: '#ef4444' },
  partial: { label: { ar: 'دفع جزئي', en: 'Partial Payment', fr: 'Paiement partiel' }, color: '#f59e0b' },
  paid: { label: { ar: 'مدفوع بالكامل', en: 'Paid in Full', fr: 'Payé intégralement' }, color: '#16a34a' },
  refunded: { label: { ar: 'مسترد بالكامل', en: 'Fully Refunded', fr: 'Remboursé' }, color: '#8b5cf6' },
};

const COURSE_PROFILE_I18N = {
  ar: {
    backToCourses: 'العودة إلى الكورسات',
    editCourse: 'تعديل الكورس',
    groupsCount: (n) => `المجموعات (${n})`,
    enrollmentsCount: (n) => `التسجيلات (${n})`,
    createGroup: 'إنشاء مجموعة جديدة',
    createFirstGroup: 'إنشاء المجموعة الأولى',
    noGroupsYet: 'لا توجد مجموعات بعد',
    unnamedGroup: 'مجموعة غير مسماة',
    teacher: 'المعلم:',
    startDate: 'البدء:',
    endDate: 'النهاية:',
    loading: 'جاري التحميل...',
    notFound: 'لم يُعثر على الكورس',
    kpiGroups: 'مجموعة',
    kpiEnrolled: 'طالب مسجّل',
    certGranted: '✓ شهادة إتمام',
    teachingModes: {
      in_person: 'حضوري',
      online: 'أونلاين',
      hybrid: 'مدمج'
    },
    quorumReached: '🟢 مكتمل النصاب',
    quorumWaiting: (cur, min) => `⏳ بانتظار النصاب (${cur}/${min})`,
    seatsRatio: (cur, max) => `${cur}/${max} مقعد`,
    noEnrollmentsYet: 'لا توجد تسجيلات بعد',
    tableHeaders: {
      studentName: 'اسم الطالب',
      phone: 'الهاتف',
      group: 'المجموعة',
      status: 'الحالة',
      paymentStatus: 'حالة الدفع',
      enrollmentDate: 'تاريخ التسجيل',
      enrolledBy: 'مسجّل بواسطة'
    },
    editCourseModal: {
      title: 'تعديل بيانات الكورس',
      courseName: 'اسم الكورس *',
      level: 'المستوى',
      levelPlaceholder: 'مثال: B1 أو مبتدئ',
      status: 'حالة الكورس',
      teachingMode: 'طريقة التدريس',
      targetAudience: 'الفئة المستهدفة',
      multiSelectHint: '(يمكن اختيار أكثر من فئة)',
      shortDesc: 'وصف مختصر',
      saveBtn: 'تحديث البيانات',
      savingBtn: 'جاري الحفظ...',
      cancelBtn: 'إلغاء'
    },
    addGroupModal: {
      title: 'إنشاء مجموعة جديدة',
      groupName: 'اسم المجموعة *',
      groupNamePlaceholder: 'مجموعة الاثنين صباحاً',
      teacher: 'المعلم',
      selectTeacher: 'اختر المعلم...',
      startDate: 'تاريخ البداية',
      endDate: 'تاريخ النهاية',
      location: 'المكان / القاعة / الرابط',
      locationPlaceholder: 'القاعة 1 أو رابط زووم...',
      totalSessions: 'عدد الحصص',
      pricingMode: '💰 نظام تسعير المجموعة',
      pricingAgeTiered: 'تسعير مرن حسب العمر (صغار / كبار)',
      pricingStandard: 'سعر موحد لجميع الأعمار',
      childPrice: 'سعر الصغار (< الحد)',
      adultPrice: 'سعر الكبار (≥ الحد)',
      ageThreshold: 'الحد الفاصل (سنة)',
      standardPrice: 'السعر الموحد (د.ج)',
      maxStudents: 'الحد الأقصى للطلاب',
      minStudents: 'الحد الأدنى للطلاب',
      saveBtn: 'حفظ المجموعة',
      savingBtn: 'جاري الحفظ...',
      cancelBtn: 'إلغاء'
    }
  },
  en: {
    backToCourses: 'Back to Courses',
    editCourse: 'Edit Course',
    groupsCount: (n) => `Groups (${n})`,
    enrollmentsCount: (n) => `Enrollments (${n})`,
    createGroup: 'Create New Group',
    createFirstGroup: 'Create First Group',
    noGroupsYet: 'No groups yet',
    unnamedGroup: 'Unnamed Group',
    teacher: 'Teacher:',
    startDate: 'Start:',
    endDate: 'End:',
    loading: 'Loading...',
    notFound: 'Course not found',
    kpiGroups: 'Groups',
    kpiEnrolled: 'Enrolled Students',
    certGranted: '✓ Certificate Included',
    teachingModes: {
      in_person: 'In Person',
      online: 'Online',
      hybrid: 'Hybrid'
    },
    quorumReached: '🟢 Quorum Reached',
    quorumWaiting: (cur, min) => `⏳ Awaiting Quorum (${cur}/${min})`,
    seatsRatio: (cur, max) => `${cur}/${max} seats`,
    noEnrollmentsYet: 'No enrollments yet',
    tableHeaders: {
      studentName: 'Student Name',
      phone: 'Phone',
      group: 'Group',
      status: 'Status',
      paymentStatus: 'Payment Status',
      enrollmentDate: 'Enrollment Date',
      enrolledBy: 'Enrolled By'
    },
    editCourseModal: {
      title: 'Edit Course Details',
      courseName: 'Course Name *',
      level: 'Level',
      levelPlaceholder: 'e.g. B1 or Beginner',
      status: 'Course Status',
      teachingMode: 'Teaching Mode',
      targetAudience: 'Target Audience',
      multiSelectHint: '(Can select multiple)',
      shortDesc: 'Short Description',
      saveBtn: 'Update Course',
      savingBtn: 'Saving...',
      cancelBtn: 'Cancel'
    },
    addGroupModal: {
      title: 'Create New Group',
      groupName: 'Group Name *',
      groupNamePlaceholder: 'Monday Morning Group',
      teacher: 'Teacher',
      selectTeacher: 'Select Teacher...',
      startDate: 'Start Date',
      endDate: 'End Date',
      location: 'Location / Room / Link',
      locationPlaceholder: 'Room 1 or Zoom Link...',
      totalSessions: 'Total Sessions',
      pricingMode: '💰 Group Pricing Mode',
      pricingAgeTiered: 'Age-Tiered Pricing (Children / Adults)',
      pricingStandard: 'Flat Price for All Ages',
      childPrice: 'Child Price (< Threshold)',
      adultPrice: 'Adult Price (≥ Threshold)',
      ageThreshold: 'Age Threshold (Years)',
      standardPrice: 'Flat Price (DZD)',
      maxStudents: 'Max Students',
      minStudents: 'Min Students',
      saveBtn: 'Save Group',
      savingBtn: 'Saving...',
      cancelBtn: 'Cancel'
    }
  },
  fr: {
    backToCourses: 'Retour aux cours',
    editCourse: 'Modifier le cours',
    groupsCount: (n) => `Groupes (${n})`,
    enrollmentsCount: (n) => `Inscriptions (${n})`,
    createGroup: 'Créer un nouveau groupe',
    createFirstGroup: 'Créer le premier groupe',
    noGroupsYet: 'Aucun groupe pour le moment',
    unnamedGroup: 'Groupe sans nom',
    teacher: 'Enseignant :',
    startDate: 'Début :',
    endDate: 'Fin :',
    loading: 'Chargement en cours...',
    notFound: 'Cours introuvable',
    kpiGroups: 'Groupes',
    kpiEnrolled: 'Étudiants inscrits',
    certGranted: '✓ Certificat inclus',
    teachingModes: {
      in_person: 'Présentiel',
      online: 'En ligne',
      hybrid: 'Hybride'
    },
    quorumReached: '🟢 Quorum atteint',
    quorumWaiting: (cur, min) => `⏳ En attente de quorum (${cur}/${min})`,
    seatsRatio: (cur, max) => `${cur}/${max} places`,
    noEnrollmentsYet: 'Aucune inscription pour le moment',
    tableHeaders: {
      studentName: 'Nom de l\'étudiant',
      phone: 'Téléphone',
      group: 'Groupe',
      status: 'Statut',
      paymentStatus: 'Statut de paiement',
      enrollmentDate: 'Date d\'inscription',
      enrolledBy: 'Inscrit par'
    },
    editCourseModal: {
      title: 'Modifier les détails du cours',
      courseName: 'Nom du cours *',
      level: 'Niveau',
      levelPlaceholder: 'Ex: B1 ou Débutant',
      status: 'Statut du cours',
      teachingMode: 'Mode d\'enseignement',
      targetAudience: 'Public cible',
      multiSelectHint: '(Plusieurs choix possibles)',
      shortDesc: 'Description courte',
      saveBtn: 'Mettre à jour',
      savingBtn: 'Enregistrement...',
      cancelBtn: 'Annuler'
    },
    addGroupModal: {
      title: 'Créer un nouveau groupe',
      groupName: 'Nom du groupe *',
      groupNamePlaceholder: 'Groupe Lundi matin',
      teacher: 'Enseignant',
      selectTeacher: 'Sélectionner l\'enseignant...',
      startDate: 'Date de début',
      endDate: 'Date de fin',
      location: 'Lieu / Salle / Lien',
      locationPlaceholder: 'Salle 1 ou lien Zoom...',
      totalSessions: 'Nombre de séances',
      pricingMode: '💰 Système de tarification',
      pricingAgeTiered: 'Tarification par tranche d\'âge',
      pricingStandard: 'Tarif unique pour tous les âges',
      childPrice: 'Tarif enfants (< Seuil)',
      adultPrice: 'Tarif adultes (≥ Seuil)',
      ageThreshold: 'Âge charnière (ans)',
      standardPrice: 'Tarif unique (DZD)',
      maxStudents: 'Capacité maximale',
      minStudents: 'Capacité minimale',
      saveBtn: 'Enregistrer le groupe',
      savingBtn: 'Enregistrement...',
      cancelBtn: 'Annuler'
    }
  }
};

const IS = {
  width: '100%', boxSizing: 'border-box',
  padding: '0.65rem 0.9rem', borderRadius: 8,
  border: '1px solid var(--border)', background: 'var(--cream)',
  fontSize: '0.875rem', fontFamily: "'Cairo','Segoe UI',sans-serif", outline: 'none',
};

const DAYS_ALL = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export default function CourseProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile, role, isTeacher } = useAuth();
  const { language, isRtl } = useLanguage();
  const tr = COURSE_PROFILE_I18N[language] || COURSE_PROFILE_I18N.ar;
  const dateLocale = language === 'en' ? 'en-US' : language === 'fr' ? 'fr-FR' : 'ar-DZ';
  const BackChevron = isRtl ? ChevronRight : ChevronLeft;
  const userIsTeacher = isTeacher || role === 'teacher' || profile?.role === 'teacher';
  const canViewFinances = !userIsTeacher && ['admin', 'receptionist', 'accountant'].includes(profile?.role || role);
  const canViewPhoneNumbers = !userIsTeacher;
  const canManage = !userIsTeacher && ['admin', 'receptionist'].includes(profile?.role || role);

  const [course, setCourse] = useState(null);
  const [groups, setGroups] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('groups'); // 'groups' | 'enrollments'
  const [allEnrollments, setAllEnrollments] = useState([]);

  // For teachers, hide refunded and cancelled enrollments
  const displayedEnrollments = useMemo(() => {
    if (userIsTeacher) {
      return (allEnrollments || []).filter(e => e.status !== 'refunded' && e.status !== 'cancelled');
    }
    return allEnrollments || [];
  }, [allEnrollments, userIsTeacher]);

  // Modals
  const [showAddGroup, setShowAddGroup] = useState(false);
  const [showEditCourse, setShowEditCourse] = useState(false);
  const [savingCourse, setSavingCourse] = useState(false);
  const [editCourseForm, setEditCourseForm] = useState({
    title_ar: '', title_en: '', title_fr: '',
    description_short: '',
    level: '', status: 'draft', teaching_mode: 'in_person', target_audience: ['adults'],
    extra: {},
  });
  const [selectedGroup, setSelectedGroup] = useState(null);  // for enrollment modal
  const [savingGroup, setSavingGroup] = useState(false);
  const [classrooms, setClassrooms] = useState([]);
  const [groupHasConflict, setGroupHasConflict] = useState(false);
  const [groupConflicts, setGroupConflicts] = useState([]);
  const [groupForm, setGroupForm] = useState({
    group_name: '', level: '', teacher_id: '',
    start_date: '', end_date: '',
    days_of_week: [], session_time: '', session_duration_hours: 1.5,
    schedule_slots: [],
    total_sessions: '', location: '',
    min_students: 3, max_students: 15,
    price: '', currency: 'DZD',
    installment_available: false, registration_fee: '',
    status: 'open',
  });

  async function load() {
    setLoading(true);
    try {
      const [c, g, t, cls] = await Promise.all([
        fetchCourseWithDetails(id),
        fetchCourseGroupsByCourse(id),
        fetchActiveTeachersForDropdown(),
        fetchAcademyClassroomsForDropdown(),
      ]);
      setCourse(c);
      setGroups(g);
      setTeachers(t);
      setClassrooms(cls);

      // load all enrollments for this course's groups
      const gIds = g.map(x => x.id);
      const enr = await fetchEnrollmentsForGroups(gIds);
      setAllEnrollments(enr);
    } catch (e) { console.warn(e); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [id]);

  const setGF = (k, v) => setGroupForm(prev => ({ ...prev, [k]: v }));
  const toggleDay = (day) => setGroupForm(prev => ({
    ...prev,
    days_of_week: prev.days_of_week.includes(day)
      ? prev.days_of_week.filter(d => d !== day)
      : [...prev.days_of_week, day]
  }));

  function handleOpenEditCourse() {
    const rawAud = course.target_audience || 'adults';
    const audArray = typeof rawAud === 'string'
      ? rawAud.split(',').map(s => s.trim()).filter(Boolean)
      : (Array.isArray(rawAud) ? rawAud : ['adults']);
    setEditCourseForm({
      title_ar: course.title_ar || '',
      title_en: course.title_en || '',
      title_fr: course.title_fr || '',
      description_short: course.description_short || '',
      level: course.level || '',
      status: course.status || 'draft',
      teaching_mode: course.teaching_mode || 'in_person',
      target_audience: audArray.length > 0 ? audArray : ['adults'],
      extra: { ...(course.extra_fields || {}) },
    });
    setShowEditCourse(true);
  }

  async function handleSaveCourse(e) {
    e.preventDefault();
    setSavingCourse(true);
    try {
      const trimmedTitleAr = (editCourseForm.title_ar || '').trim();
      if (!trimmedTitleAr) {
        alert('يرجى إدخال اسم الكورس');
        setSavingCourse(false);
        return;
      }

      const rawAud = editCourseForm.target_audience;
      const targetAudienceVal = Array.isArray(rawAud)
        ? (rawAud.length > 0 ? rawAud.join(',') : 'adults')
        : (rawAud || 'adults');

      const trimmedTitleEn = (editCourseForm.title_en || '').trim();
      const trimmedTitleFr = (editCourseForm.title_fr || '').trim();

      await updateCourse(id, {
        title_ar: trimmedTitleAr,
        title_en: trimmedTitleEn || trimmedTitleAr,
        title_fr: trimmedTitleFr || trimmedTitleAr,
        description_short: (editCourseForm.description_short || '').trim(),
        level: (editCourseForm.level || '').trim(),
        status: editCourseForm.status || 'draft',
        teaching_mode: editCourseForm.teaching_mode || 'in_person',
        target_audience: targetAudienceVal,
        extra_fields: {
          ...(course.extra_fields || {}),
          ...(editCourseForm.extra || {}),
        },
        updated_at: new Date().toISOString(),
      });
      setShowEditCourse(false);
      await load();
    } catch (err) {
      console.error('Error saving course:', err);
      alert(err.message || 'حدث خطأ أثناء حفظ بيانات الكورس');
    } finally {
      setSavingCourse(false);
    }
  }

  function handleOpenAddGroup() {
    const coursePricing = parseGroupPricing(null, course);
    setGroupForm({
      group_name: '',
      level: course?.level || course?.extra_fields?.cefr_level || course?.extra_fields?.technical_level || '',
      teacher_id: '',
      start_date: '',
      end_date: '',
      days_of_week: [],
      session_time: '',
      session_duration_hours: 1.5,
      schedule_slots: [],
      total_sessions: '',
      location: '',
      min_students: 3,
      max_students: 15,
      pricing_mode: coursePricing.pricingMode || 'age_tiered',
      adult_price: coursePricing.adultPrice || '',
      child_price: coursePricing.childPrice || '',
      age_threshold: coursePricing.ageThreshold || 14,
      price: coursePricing.adultPrice || '',
      currency: coursePricing.currency || 'DZD',
      installment_available: false,
      registration_fee: '',
      status: 'open',
    });
    setShowAddGroup(true);
  }

  async function handleSaveGroup(e) {
    e.preventDefault();
    if (groupHasConflict) {
      alert('لا يمكن حفظ المجموعة لوجود تعارض في جدول المعلم أو القاعة المختارة! يرجى مراجعة الأوقات.');
      return;
    }

    // ── Validate required group fields ────────────────────────────────
    if (!groupForm.teacher_id) {
      alert(
        language === 'en' ? 'Please select a teacher for the group.' :
          language === 'fr' ? 'Veuillez sélectionner un enseignant pour le groupe.' :
            'يرجى اختيار المعلم قبل حفظ المجموعة.'
      );
      return;
    }
    if (!groupForm.start_date) {
      alert(
        language === 'en' ? 'Please set a start date for the group.' :
          language === 'fr' ? 'Veuillez définir une date de début pour le groupe.' :
            'يرجى تحديد تاريخ بداية المجموعة.'
      );
      return;
    }
    const hasSlots = Array.isArray(groupForm.schedule_slots) && groupForm.schedule_slots.length > 0;
    const hasDaysAndTime = Array.isArray(groupForm.days_of_week) && groupForm.days_of_week.length > 0 && groupForm.session_time;
    if (!hasSlots && !hasDaysAndTime) {
      alert(
        language === 'en' ? 'Please set at least one session day and time for the group.' :
          language === 'fr' ? 'Veuillez définir au moins un jour et une heure de session pour le groupe.' :
            'يرجى تحديد يوم ووقت الحصة للمجموعة.'
      );
      return;
    }
    // ─────────────────────────────────────────────────────────────────

    // ── Validate group pricing before saving ─────────────────────────
    if (groupForm.pricing_mode === 'standard') {
      const price = parseFloat(groupForm.price);
      if (!groupForm.price || isNaN(price) || price <= 0) {
        alert(
          language === 'en' ? 'Please enter a valid subscription price before saving the group.' :
            language === 'fr' ? "Veuillez saisir un prix d'abonnement valide avant d'enregistrer le groupe." :
              'يرجى تحديد سعر الاشتراك قبل حفظ المجموعة.'
        );
        return;
      }
    } else if (groupForm.pricing_mode === 'age_tiered') {
      const adultPrice = parseFloat(groupForm.adult_price || groupForm.price);
      const childPrice = parseFloat(groupForm.child_price);
      if ((!groupForm.adult_price && !groupForm.price) || isNaN(adultPrice) || adultPrice <= 0) {
        alert(
          language === 'en' ? 'Please enter a valid adult price before saving the group.' :
            language === 'fr' ? "Veuillez saisir un tarif adulte valide avant d'enregistrer le groupe." :
              'يرجى تحديد سعر فئة الكبار قبل حفظ المجموعة.'
        );
        return;
      }
      if (!groupForm.child_price || isNaN(childPrice) || childPrice <= 0) {
        alert(
          language === 'en' ? 'Please enter a valid child price before saving the group.' :
            language === 'fr' ? "Veuillez saisir un tarif enfant valide avant d'enregistrer le groupe." :
              'يرجى تحديد سعر فئة الصغار قبل حفظ المجموعة.'
        );
        return;
      }
    }
    // ────────────────────────────────────────────────────────────────

    setSavingGroup(true);
    try {
      const effectiveSlots = groupForm.schedule_slots || [];
      const effectiveDays = effectiveSlots.length > 0 ? effectiveSlots.map(s => s.day) : groupForm.days_of_week;
      const effectiveTime = effectiveSlots[0]?.start_time || groupForm.session_time || null;
      const effectiveDuration = parseFloat(effectiveSlots[0]?.duration_hours || groupForm.session_duration_hours) || 1.5;

      const isAgeTiered = groupForm.pricing_mode === 'age_tiered';
      const effectiveAdultPrice = parseFloat(isAgeTiered ? (groupForm.adult_price || groupForm.price) : groupForm.price) || 0;
      const effectiveChildPrice = parseFloat(isAgeTiered ? (groupForm.child_price || effectiveAdultPrice) : effectiveAdultPrice) || 0;
      const effectiveThreshold = parseInt(groupForm.age_threshold, 10) || 14;

      const pricingMeta = serializeGroupPricing({
        isAgeTiered,
        adultPrice: effectiveAdultPrice,
        childPrice: effectiveChildPrice,
        ageThreshold: effectiveThreshold,
      });

      const payload = {
        course_id: id,
        teacher_id: groupForm.teacher_id || null,
        group_name: groupForm.group_name || `مجموعة جديدة`,
        level: groupForm.level?.trim() || null,
        start_date: groupForm.start_date || null,
        end_date: groupForm.end_date || null,
        days_of_week: effectiveDays,
        session_time: effectiveTime,
        session_duration_hours: effectiveDuration,
        schedule_slots: effectiveSlots,
        total_sessions: parseInt(groupForm.total_sessions) || 0,
        location: groupForm.location,
        min_students: parseInt(groupForm.min_students) || 3,
        max_students: parseInt(groupForm.max_students) || 15,
        price: effectiveAdultPrice,
        currency: groupForm.currency,
        installment_available: groupForm.installment_available,
        registration_fee: parseFloat(groupForm.registration_fee) || 0,
        discount_info: pricingMeta,
        status: groupForm.status,
      };
      await createCourseGroup(payload);
      setShowAddGroup(false);
      setGroupForm({ group_name: '', level: '', teacher_id: '', start_date: '', end_date: '', days_of_week: [], session_time: '', session_duration_hours: 1.5, schedule_slots: [], total_sessions: '', location: '', min_students: 3, max_students: 15, pricing_mode: 'age_tiered', adult_price: '', child_price: '', age_threshold: 14, price: '', currency: 'DZD', installment_available: false, registration_fee: '', status: 'open' });
      load();
    } catch (err) { alert(err.message); }
    finally { setSavingGroup(false); }
  }

  if (loading) return <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--ink-light)', fontFamily: "'Cairo',sans-serif" }}>{tr.loading}</div>;
  if (!course) return <div style={{ padding: '4rem', textAlign: 'center', color: '#ef4444', fontFamily: "'Cairo',sans-serif" }}>{tr.notFound}</div>;

  const catSlug = course.course_categories?.slug;
  const statusCfg = STATUS_CFG[course.status] || STATUS_CFG.draft;
  const totalEnrolled = groups.reduce((a, g) => a + (g.enrolled_count || 0), 0);

  const primaryTitle = (language === 'en' && course.title_en)
    ? course.title_en
    : (language === 'fr' && course.title_fr)
      ? course.title_fr
      : course.title_ar;

  return (
    <div style={{ padding: '2rem', direction: isRtl ? 'rtl' : 'ltr', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>

      {/* Back */}
      <button onClick={() => navigate('/portal/courses')}
        style={{ background: 'none', border: 'none', color: 'var(--gold)', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.85rem', padding: 0, marginBottom: 16 }}>
        <BackChevron size={16} /> {tr.backToCourses}
      </button>

      {/* Course Header Card */}
      <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 16, padding: '1.5rem 2rem', marginBottom: '1.5rem', boxShadow: 'var(--shadow-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>{primaryTitle}</h1>
            <span style={{ padding: '3px 12px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700, background: statusCfg.bg, color: statusCfg.color, border: `1px solid ${statusCfg.border}` }}>
              {statusCfg.label[language] || statusCfg.label.ar}
            </span>
          </div>
          {course.title_en && language === 'ar' && <p style={{ margin: '0 0 6px', fontSize: '0.85rem', color: 'var(--ink-light)', direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }}>{course.title_en}{course.title_fr ? ` / ${course.title_fr}` : ''}</p>}
          {language !== 'ar' && course.title_ar && <p style={{ margin: '0 0 6px', fontSize: '0.85rem', color: 'var(--ink-light)' }}>{course.title_ar}</p>}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
            {course.course_categories && <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(0,33,71,0.06)', color: 'var(--navy)' }}>{course.course_categories['name_' + language] || course.course_categories.name_ar}</span>}
            {course.course_subjects && <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(196,149,42,0.1)', color: 'var(--gold)' }}>{course.course_subjects['name_' + language] || course.course_subjects.name_ar}</span>}
            {getCourseDisplayLevels({ ...course, course_groups: groups }).map(lvl => (
              <span key={lvl} style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'var(--cream)', color: 'var(--ink-muted)', border: '1px solid var(--border)' }}>
                {formatLevelLabel(lvl, language)}
              </span>
            ))}
            {course.target_audience && (
              course.target_audience.split(',').map(rawAud => {
                const k = rawAud.trim();
                const labelObj = AUDIENCE_LABELS[k];
                const label = (typeof labelObj === 'object' ? labelObj[language] || labelObj.ar : labelObj) || k;
                const col = AUDIENCE_COLORS[k] || '#6b7280';
                return (
                  <span key={k} style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: `${col}15`, color: col, border: `1px solid ${col}30` }}>
                    {label}
                  </span>
                );
              })
            )}
            {course.teaching_mode && <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 600, background: 'var(--cream)', color: 'var(--ink-muted)', border: '1px solid var(--border)' }}>{tr.teachingModes[course.teaching_mode] || course.teaching_mode}</span>}
            {course.certificate_granted && <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(22,163,74,0.08)', color: '#16a34a' }}>{tr.certGranted}</span>}
          </div>
          {course.description_short && <p style={{ margin: '10px 0 0', fontSize: '0.875rem', color: 'var(--ink-muted)', lineHeight: 1.6 }}>{course.description_short}</p>}
          {(() => {
            const extraItems = getCourseExtraBadges(course, language);
            if (extraItems.length === 0) return null;
            return (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                {extraItems.map(item => (
                  <span
                    key={item.key}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 5,
                      padding: '3px 10px', borderRadius: 8, fontSize: '0.75rem',
                      background: 'var(--cream)', border: '1px solid var(--border)',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    <strong style={{ color: 'var(--navy)' }}>{item.label}:</strong>
                    <span>{item.value}</span>
                  </span>
                ))}
              </div>
            );
          })()}
        </div>

        {/* KPI mini + Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.85rem' }}>
            {[
              { icon: <Layers size={18} />, val: groups.length, lbl: tr.kpiGroups },
              { icon: <Users size={18} />, val: totalEnrolled, lbl: tr.kpiEnrolled },
            ].map((k, i) => (
              <div key={i} style={{ textAlign: 'center', background: 'var(--cream)', borderRadius: 10, padding: '0.75rem 1.25rem' }}>
                <div style={{ color: 'var(--gold)', marginBottom: 4 }}>{k.icon}</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)', lineHeight: 1 }}>{k.val}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600, marginTop: 2 }}>{k.lbl}</div>
              </div>
            ))}
          </div>

          {canManage && (
            <button
              onClick={handleOpenEditCourse}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '0.65rem 1.1rem', background: 'var(--cream)',
                border: '1px solid var(--border)', borderRadius: 10,
                color: 'var(--navy)', fontWeight: 700, cursor: 'pointer',
                fontFamily: 'inherit', fontSize: '0.85rem'
              }}
            >
              <Edit2 size={15} color="var(--gold)" /> {tr.editCourse}
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 10, marginBottom: '1.25rem', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          {[['groups', tr.groupsCount(groups.length)], ['enrollments', tr.enrollmentsCount(displayedEnrollments.length)]].map(([key, lbl]) => (
            <button key={key} onClick={() => setActiveTab(key)}
              style={{ padding: '0.65rem 1.25rem', borderRadius: 9, border: '1px solid var(--border)', background: activeTab === key ? 'var(--navy)' : 'var(--white)', color: activeTab === key ? '#fff' : 'var(--navy)', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem', transition: 'all 0.15s' }}>
              {lbl}
            </button>
          ))}
        </div>
        {canManage && activeTab === 'groups' && (
          <button onClick={handleOpenAddGroup}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.65rem 1.25rem', background: 'var(--gold)', border: 'none', borderRadius: 9, color: '#fff', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem' }}>
            <Plus size={15} /> {tr.createGroup}
          </button>
        )}
      </div>

      {/* ── GROUPS TAB ── */}
      {activeTab === 'groups' && (
        groups.length === 0 ? (
          <div style={{ background: 'var(--white)', border: '1px dashed var(--border)', borderRadius: 14, textAlign: 'center', padding: '3.5rem', color: 'var(--ink-light)' }}>
            <Calendar size={36} style={{ marginBottom: 10, opacity: 0.3 }} />
            <p style={{ margin: 0, fontWeight: 600 }}>{tr.noGroupsYet}</p>
            {canManage && <button onClick={handleOpenAddGroup} style={{ marginTop: 14, padding: '0.6rem 1.5rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{tr.createFirstGroup}</button>}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {groups.map(g => {
              const gStatus = STATUS_CFG[g.status] || STATUS_CFG.draft;
              const pct = g.max_students > 0 ? Math.min(100, Math.round((g.enrolled_count || 0) / g.max_students * 100)) : 0;
              return (
                <div key={g.id} style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem 1.5rem', boxShadow: 'var(--shadow-sm)', cursor: 'pointer', transition: 'box-shadow 0.15s' }}
                  onClick={() => navigate(`/portal/courses/${id}/groups/${g.id}`)}
                  onMouseEnter={e => e.currentTarget.style.boxShadow = 'var(--shadow-md)'}
                  onMouseLeave={e => e.currentTarget.style.boxShadow = 'var(--shadow-sm)'}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.85rem', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)', fontSize: '1rem' }}>{g.group_name || tr.unnamedGroup}</h3>
                        {g.level && (
                          <span style={{ padding: '2px 9px', borderRadius: 100, fontSize: '0.7rem', fontWeight: 800, background: 'rgba(196,149,42,0.12)', color: 'var(--gold)', border: '1px solid rgba(196,149,42,0.25)' }}>
                            {formatLevelLabel(g.level, language)}
                          </span>
                        )}
                      </div>
                      {g.academy_teachers?.full_name && <p style={{ margin: '3px 0 0', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{tr.teacher} <strong>{g.academy_teachers.full_name}</strong></p>}
                    </div>
                    <span style={{ padding: '3px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: gStatus.bg, color: gStatus.color, border: `1px solid ${gStatus.border}`, flexShrink: 0 }}>
                      {gStatus.label[language] || gStatus.label.ar}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))', gap: '0.6rem', fontSize: '0.82rem', color: 'var(--ink-muted)', marginBottom: '1rem' }}>
                    {((g.schedule_slots && g.schedule_slots.length > 0) || (g.days_of_week?.length > 0)) && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 5, gridColumn: '1 / -1' }}>
                        <Calendar size={13} style={{ color: 'var(--gold)', flexShrink: 0 }} />
                        {g.schedule_slots && g.schedule_slots.length > 0 ? (
                          <span>
                            {g.schedule_slots.map(s => `${(DAYS_I18N[language] || DAYS_I18N.ar)[s.day] || s.day} (${s.start_time?.slice(0, 5)})`).join(' • ')}
                          </span>
                        ) : (
                          <span>
                            {g.days_of_week.map(d => (DAYS_I18N[language] || DAYS_I18N.ar)[d] || d).join(' — ')}
                            {g.session_time && ` ${g.session_time.slice(0, 5)}`}
                          </span>
                        )}
                      </span>
                    )}
                    {g.start_date && <span><strong>{tr.startDate}</strong> {new Date(g.start_date).toLocaleDateString(dateLocale)}</span>}
                    {g.end_date && <span><strong>{tr.endDate}</strong> {new Date(g.end_date).toLocaleDateString(dateLocale)}</span>}
                    {/* Pricing info: only visible to management/finances, hidden from teachers */}
                    {canViewFinances && (() => {
                      const grpPricing = parseGroupPricing(g, course);
                      return (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--navy)', fontWeight: 700, flexWrap: 'wrap' }}>
                          <DollarSign size={13} style={{ color: 'var(--gold)', flexShrink: 0 }} />
                          {grpPricing.isAgeTiered ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.78rem' }}>
                              <span style={{ color: '#059669', background: 'rgba(5,150,105,0.08)', padding: '2px 7px', borderRadius: 4, border: '1px solid rgba(5,150,105,0.2)' }}>
                                🧒 {grpPricing.childPrice.toLocaleString()} {g.currency} (&lt; {grpPricing.ageThreshold})
                              </span>
                              <span style={{ color: '#2563eb', background: 'rgba(37,99,235,0.08)', padding: '2px 7px', borderRadius: 4, border: '1px solid rgba(37,99,235,0.2)' }}>
                                🧑 {grpPricing.adultPrice.toLocaleString()} {g.currency} (≥ {grpPricing.ageThreshold})
                              </span>
                            </span>
                          ) : (
                            <span>{parseFloat(g.price || 0).toLocaleString()} {g.currency}</span>
                          )}
                        </span>
                      );
                    })()}
                  </div>

                  {/* Capacity bar */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ flex: 1, height: 6, background: '#e5e7eb', borderRadius: 100, overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: pct >= 100 ? '#ef4444' : pct >= 80 ? '#f59e0b' : '#16a34a', borderRadius: 100, transition: 'width 0.4s' }} />
                    </div>
                    <span style={{
                      fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 100,
                      background: (g.enrolled_count || 0) >= (g.min_students || 3) ? 'rgba(22,163,74,0.1)' : 'rgba(245,158,11,0.1)',
                      color: (g.enrolled_count || 0) >= (g.min_students || 3) ? '#16a34a' : '#b45309',
                      whiteSpace: 'nowrap'
                    }}>
                      {(g.enrolled_count || 0) >= (g.min_students || 3) ? tr.quorumReached : tr.quorumWaiting(g.enrolled_count || 0, g.min_students || 3)}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', whiteSpace: 'nowrap', fontWeight: 600 }}>
                      {tr.seatsRatio(g.enrolled_count || 0, g.max_students)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* ── ENROLLMENTS TAB ── */}
      {activeTab === 'enrollments' && (
        displayedEnrollments.length === 0 ? (
          <div style={{ background: 'var(--white)', border: '1px dashed var(--border)', borderRadius: 14, textAlign: 'center', padding: '3.5rem', color: 'var(--ink-light)' }}>
            <Users size={36} style={{ marginBottom: 10, opacity: 0.3 }} />
            <p style={{ margin: 0 }}>{tr.noEnrollmentsYet}</p>
          </div>
        ) : (
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ background: 'var(--cream)', borderBottom: '1px solid var(--border)' }}>
                    {[
                      tr.tableHeaders.studentName,
                      ...(canViewPhoneNumbers ? [tr.tableHeaders.phone] : []),
                      tr.tableHeaders.group,
                      tr.tableHeaders.status,
                      ...(canViewFinances ? [tr.tableHeaders.paymentStatus] : []),
                      tr.tableHeaders.enrollmentDate,
                      tr.tableHeaders.enrolledBy
                    ].map(h => (
                      <th key={h} style={{ padding: '0.85rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 600, fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {displayedEnrollments.map(e => (
                    <tr key={e.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'var(--navy)' }}>{e.student_name}</td>
                      {canViewPhoneNumbers && (
                        <td style={{ padding: '0.85rem 1rem', direction: 'ltr', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontSize: '0.82rem' }}>{e.student_phone || '—'}</td>
                      )}
                      <td style={{ padding: '0.85rem 1rem', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{e.course_groups?.group_name || '—'}</td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: `${ENROLL_STATUS[e.status]?.color}15`, color: ENROLL_STATUS[e.status]?.color, border: `1px solid ${ENROLL_STATUS[e.status]?.color}30` }}>
                          {ENROLL_STATUS[e.status]?.label?.[language] || ENROLL_STATUS[e.status]?.label?.ar || e.status}
                        </span>
                      </td>
                      {canViewFinances && (
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: `${PAY_STATUS[e.payment_status]?.color}15`, color: PAY_STATUS[e.payment_status]?.color }}>
                            {PAY_STATUS[e.payment_status]?.label?.[language] || PAY_STATUS[e.payment_status]?.label?.ar || e.payment_status}
                          </span>
                        </td>
                      )}
                      <td style={{ padding: '0.85rem 1rem', fontSize: '0.78rem', color: 'var(--ink-light)' }}>{e.enrollment_date ? new Date(e.enrollment_date).toLocaleDateString(dateLocale) : '—'}</td>
                      <td style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{e.enrolled_by || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* ── ADD GROUP MODAL ── */}
      {showAddGroup && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 600, maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem', boxShadow: 'var(--shadow-md)', direction: isRtl ? 'rtl' : 'ltr' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)', fontSize: '1.1rem' }}>{tr.addGroupModal.title}</h3>
              <button onClick={() => setShowAddGroup(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveGroup} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.addGroupModal.groupName}</label>
                  <input required style={IS} value={groupForm.group_name} onChange={e => setGF('group_name', e.target.value)} placeholder={tr.addGroupModal.groupNamePlaceholder} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                    {language === 'en' ? 'Cohort Level' : language === 'fr' ? 'Niveau du groupe' : 'مستوى الفوج'}
                  </label>
                  <GroupLevelSelector
                    value={groupForm.level}
                    onChange={val => setGF('level', val)}
                    categorySlug={catSlug || ''}
                    lang={language}
                    inputStyle={IS}
                  />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.addGroupModal.teacher}</label>
                <select style={IS} value={groupForm.teacher_id} onChange={e => setGF('teacher_id', e.target.value)}>
                  <option value="">{tr.addGroupModal.selectTeacher}</option>
                  {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.addGroupModal.startDate}</label>
                  <input type="date" style={{ ...IS, direction: 'ltr' }} value={groupForm.start_date} onChange={e => setGF('start_date', e.target.value)} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.addGroupModal.endDate}</label>
                  <input type="date" style={{ ...IS, direction: 'ltr' }} value={groupForm.end_date} onChange={e => setGF('end_date', e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.addGroupModal.location}</label>
                  <ClassroomSelector
                    value={groupForm.location}
                    onChange={(val) => setGF('location', val)}
                    classrooms={classrooms}
                    lang={language}
                    isRtl={isRtl}
                    inputStyle={IS}
                    placeholder={tr.addGroupModal.locationPlaceholder}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.addGroupModal.totalSessions}</label>
                  <input type="number" min={1} style={IS} value={groupForm.total_sessions} onChange={e => setGF('total_sessions', e.target.value)} />
                </div>
              </div>

              <div>
                <ScheduleSlotsEditor
                  slots={groupForm.schedule_slots}
                  onChange={(newSlots) => {
                    setGroupForm(prev => ({
                      ...prev,
                      schedule_slots: newSlots,
                      days_of_week: newSlots.map(s => s.day),
                      session_time: newSlots[0]?.start_time || prev.session_time,
                      session_duration_hours: newSlots[0]?.duration_hours || prev.session_duration_hours,
                    }));
                  }}
                  teacherId={groupForm.teacher_id}
                  teacherName={teachers.find(t => t.id === groupForm.teacher_id)?.full_name || ''}
                  location={groupForm.location}
                  startDate={groupForm.start_date}
                  endDate={groupForm.end_date}
                  onConflictChange={(hasConflict, conflicts) => {
                    setGroupHasConflict(hasConflict);
                    setGroupConflicts(conflicts);
                  }}
                  isRtl={isRtl}
                  lang={language}
                  defaultDuration={parseFloat(groupForm.session_duration_hours) || 1.5}
                />
              </div>
              {/* Group Pricing Mode */}
              <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '0.85rem', border: '1px solid var(--border)' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 8 }}>
                  {tr.addGroupModal.pricingMode}
                </label>
                <div style={{ display: 'flex', gap: 16, marginBottom: 10, flexWrap: 'wrap' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="profile_grp_pricing_mode"
                      value="age_tiered"
                      checked={groupForm.pricing_mode === 'age_tiered'}
                      onChange={() => setGF('pricing_mode', 'age_tiered')}
                      style={{ accentColor: 'var(--gold)' }}
                    />
                    {tr.addGroupModal.pricingAgeTiered}
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="profile_grp_pricing_mode"
                      value="standard"
                      checked={groupForm.pricing_mode === 'standard'}
                      onChange={() => setGF('pricing_mode', 'standard')}
                      style={{ accentColor: 'var(--gold)' }}
                    />
                    {tr.addGroupModal.pricingStandard}
                  </label>
                </div>

                {groupForm.pricing_mode === 'age_tiered' ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8 }}>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>{tr.addGroupModal.childPrice}</label>
                      <input type="number" min={0} style={{ ...IS, background: '#fff' }} value={groupForm.child_price} onChange={e => setGF('child_price', e.target.value)} placeholder="12000" />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>{tr.addGroupModal.adultPrice}</label>
                      <input type="number" min={0} style={{ ...IS, background: '#fff' }} value={groupForm.adult_price} onChange={e => { setGF('adult_price', e.target.value); setGF('price', e.target.value); }} placeholder="15000" />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>{tr.addGroupModal.ageThreshold}</label>
                      <input type="number" min={1} max={60} style={{ ...IS, background: '#fff' }} value={groupForm.age_threshold} onChange={e => setGF('age_threshold', e.target.value)} placeholder="14" />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>{tr.addGroupModal.standardPrice}</label>
                    <input type="number" min={0} style={{ ...IS, background: '#fff' }} value={groupForm.price} onChange={e => setGF('price', e.target.value)} placeholder="15000" />
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.addGroupModal.maxStudents}</label>
                  <input type="number" min={1} style={IS} value={groupForm.max_students} onChange={e => setGF('max_students', e.target.value)} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.addGroupModal.minStudents}</label>
                  <input type="number" min={1} style={IS} value={groupForm.min_students} onChange={e => setGF('min_students', e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
                <button type="submit" disabled={savingGroup} style={{ flex: 1, padding: '0.75rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: savingGroup ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
                  {savingGroup ? tr.addGroupModal.savingBtn : tr.addGroupModal.saveBtn}
                </button>
                <button type="button" onClick={() => setShowAddGroup(false)} style={{ padding: '0.75rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer' }}>{tr.addGroupModal.cancelBtn}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── EDIT COURSE MODAL ── */}
      {showEditCourse && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 550, maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem', boxShadow: 'var(--shadow-md)', direction: isRtl ? 'rtl' : 'ltr' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)', fontSize: '1.1rem' }}>{tr.editCourseModal.title}</h3>
              <button onClick={() => setShowEditCourse(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveCourse} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.editCourseModal.courseName}</label>
                <input
                  required
                  style={IS}
                  value={editCourseForm.title_ar}
                  onChange={e => setEditCourseForm(p => ({
                    ...p,
                    title_ar: e.target.value,
                    title_en: e.target.value,
                    title_fr: e.target.value
                  }))}
                />
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.editCourseModal.level}</label>
                  <input style={IS} value={editCourseForm.level} onChange={e => setEditCourseForm(p => ({ ...p, level: e.target.value }))} placeholder={tr.editCourseModal.levelPlaceholder} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.editCourseModal.status}</label>
                  <select style={IS} value={editCourseForm.status} onChange={e => setEditCourseForm(p => ({ ...p, status: e.target.value }))}>
                    <option value="draft">{STATUS_CFG.draft.label[language] || STATUS_CFG.draft.label.ar}</option>
                    <option value="open">{STATUS_CFG.open.label[language] || STATUS_CFG.open.label.ar}</option>
                    <option value="full">{STATUS_CFG.full.label[language] || STATUS_CFG.full.label.ar}</option>
                    <option value="closed">{STATUS_CFG.closed.label[language] || STATUS_CFG.closed.label.ar}</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.editCourseModal.teachingMode}</label>
                <select style={IS} value={editCourseForm.teaching_mode} onChange={e => setEditCourseForm(p => ({ ...p, teaching_mode: e.target.value }))}>
                  <option value="in_person">{tr.teachingModes.in_person}</option>
                  <option value="online">{tr.teachingModes.online}</option>
                  <option value="hybrid">{tr.teachingModes.hybrid}</option>
                </select>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)' }}>{tr.editCourseModal.targetAudience}</label>
                  <span style={{ fontSize: '0.7rem', color: 'var(--ink-light)' }}>{tr.editCourseModal.multiSelectHint}</span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {AUDIENCE_OPTIONS.map(aud => {
                    const curList = Array.isArray(editCourseForm.target_audience)
                      ? editCourseForm.target_audience
                      : (typeof editCourseForm.target_audience === 'string' && editCourseForm.target_audience.trim()
                        ? editCourseForm.target_audience.split(',').map(s => s.trim())
                        : ['adults']);
                    const isSel = curList.includes(aud.key);
                    return (
                      <button
                        key={aud.key}
                        type="button"
                        onClick={() => {
                          let next;
                          if (isSel) {
                            next = curList.length > 1 ? curList.filter(k => k !== aud.key) : curList;
                          } else {
                            next = [...curList, aud.key];
                          }
                          setEditCourseForm(p => ({ ...p, target_audience: next }));
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '0.45rem 0.8rem',
                          borderRadius: 8,
                          border: isSel ? '1.5px solid var(--gold)' : '1px solid var(--border)',
                          background: isSel ? 'rgba(196,149,42,0.12)' : 'var(--cream)',
                          color: isSel ? 'var(--navy)' : 'var(--ink-muted)',
                          fontWeight: isSel ? 700 : 500,
                          fontSize: '0.78rem',
                          fontFamily: 'inherit',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <span style={{
                          width: 14, height: 14, borderRadius: 3,
                          border: isSel ? '1.5px solid var(--gold)' : '1px solid var(--border)',
                          background: isSel ? 'var(--gold)' : 'var(--white)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: '#fff', flexShrink: 0,
                        }}>
                          {isSel && <Check size={10} strokeWidth={3} />}
                        </span>
                        <span>{aud.icon}</span>
                        <span>{aud.label[language] || aud.label.ar}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.85rem', marginTop: '0.25rem' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--gold)', marginBottom: 8 }}>
                  {language === 'en' ? 'Category Details' : language === 'fr' ? 'Détails par catégorie' : 'تفاصيل التصنيف'}
                </div>
                <CourseCategoryFieldsEditor
                  categorySlug={catSlug || ''}
                  extra={editCourseForm.extra || {}}
                  onChangeExtra={(k, v) => setEditCourseForm(p => ({ ...p, extra: { ...(p.extra || {}), [k]: v } }))}
                  lang={language}
                  inputStyle={IS}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.editCourseModal.shortDesc}</label>
                <input style={IS} value={editCourseForm.description_short} onChange={e => setEditCourseForm(p => ({ ...p, description_short: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
                <button type="submit" disabled={savingCourse} style={{ flex: 1, padding: '0.75rem', background: 'var(--navy)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: savingCourse ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
                  {savingCourse ? tr.editCourseModal.savingBtn : tr.editCourseModal.saveBtn}
                </button>
                <button type="button" onClick={() => setShowEditCourse(false)} style={{ padding: '0.75rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer' }}>{tr.editCourseModal.cancelBtn}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
