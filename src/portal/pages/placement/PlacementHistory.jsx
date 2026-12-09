import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import {
  fetchPlacementExamsPaged,
  findStudentByPhone,
  createStudent,
  createEnrollment,
  recordPaymentReceipt,
  updateGroupEnrolledCount,
  checkDuplicateEnrollment,
} from '../../repositories/studentRepository';
import { fetchOpenGroupsForPlacement } from '../../repositories/courseRepository';
import { resolveEffectiveGroupLevel, levelsMatch, courseMatchesPlacementLanguage } from '../../services/courseLevelService';
import EmptyState from '../../components/EmptyState';
import {
  ClipboardList, CheckCircle, Clock, Search, Eye, Download, Filter,
  UserPlus, X, Award, Phone, Calendar, User, FileText, BookOpen,
  ArrowRight, ArrowLeft, Check, Sparkles, CreditCard, ChevronRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getPlacementExamStatus, getPlacementProgressText } from '../../../utils/placementStatus';

const LANG_MAP = {
  english: { ar: 'الإنجليزية', en: 'English', fr: 'Anglais' },
  french:  { ar: 'الفرنسية',  en: 'French',  fr: 'Français' },
  german:  { ar: 'الألمانية',  en: 'German',  fr: 'Allemand' },
  spanish: { ar: 'الإسبانية',  en: 'Spanish', fr: 'Espagnol' },
  italian: { ar: 'الإيطالية',  en: 'Italian', fr: 'Italien' },
};
const LANG_COLORS = { english: '#3b82f6', french: '#8b5cf6', german: '#f59e0b', spanish: '#ec4899', italian: '#10b981' };

function getCourseTitle(course, lang) {
  if (!course) return '';
  if (lang === 'ar') return course.title_ar || course.title_en || '';
  return course.title_en || course.title_ar || '';
}

const PLACEMENT_I18N = {
  ar: {
    title: 'سجل اختبارات القبول',
    subtitle: (count) => `${count.toLocaleString('ar-DZ')} اختبار مسجل — توجيه وتسجيل مباشر للطلاب في الكورسات المناسبة لمستواهم`,
    exportCsv: 'تصدير CSV',
    searchPlaceholder: 'البحث بالاسم، الهاتف، أو رمز الشهادة...',
    allLanguages: 'كل اللغات',
    allLevels: 'كل المستويات',
    loadingExams: 'جاري التحميل...',
    noExamsTitle: 'لم يتم العثور على أي اختبارات',
    noExamsSearch: 'لا توجد نتائج مطابقة لبحثك.',
    noExamsDefault: 'ستظهر هنا نتائج اختبارات تحديد المستوى المكتملة تلقائياً.',
    colName: 'اسم الطالب',
    colPhone: 'الهاتف',
    colLanguage: 'اللغة',
    colLevel: 'المستوى المقيم',
    colScore: 'النتيجة',
    colCertCode: 'رمز الشهادة',
    colStatus: 'الحالة',
    colDate: 'تاريخ الاختبار',
    colAction: 'التوجيه والتسجيل',
    statusCompleted: 'مكتمل',
    statusInProgress: 'جارٍ',
    statusAbandoned: 'لم يكمل',
    btnGuideCourse: 'توجيه للكورس المناسب',
    prevPage: 'السابق',
    nextPage: 'التالي',
    pageIndicator: (page, totalPages) => `الصفحة ${page} من ${totalPages}`,
    certCodeLabel: 'رمز الشهادة:',
    noCertCode: 'بدون رمز',
    badgePhone: 'الهاتف',
    badgeLang: 'اللغة المختبرة',
    badgeLevel: 'المستوى المقيم',
    badgeScore: 'النتيجة المباشرة',
    enrollSuccessTitle: (course, group) => `تم تسجيل الطالب بنجاح في ${course} — ${group}!`,
    enrollSuccessDesc: 'تم ربط الطالب بملف الأكاديمية وإدراجه ضمن قائمة الحضور والغياب الرسمية للمجموعة.',
    btnOpenGroup: 'فتح صفحة المجموعة ومتابعة الحضور ←',
    btnViewStudent: 'عرض الملف الشامل للطالب',
    matchingGroupsTitle: (lvl) => `المجموعات المفتوحة المقترحة لهذا المستوى (${lvl}):`,
    matchingGroupsCount: (n) => `${n} مجموعة مطابقة تماماً`,
    matchingBadge: (lvl) => `مستوى مطابق (${lvl}) ⭐`,
    startsLabel: 'تبدأ:',
    startsSoon: 'قريباً',
    feesLabel: 'الرسوم:',
    enrolledLabel: 'المسجلون:',
    currency: 'د.ج',
    btnSelectedGroup: 'المجموعة المحددة',
    btnEnrollHere: 'تسجيل الطالب هنا ⚡',
    noMatchTitle: (lvl) => `لا توجد مجموعة مفتوحة حالياً للمستوى (${lvl}) بالضبط`,
    noMatchDesc: 'يمكنك اختيار إحدى المجموعات المتاحة لنفس اللغة أدناه، أو تسجيل الطالب في قاعدة البيانات لفتح مجموعة جديدة له.',
    otherGroupsLang: (lang) => `مجموعات أخرى متاحة لنفس اللغة (${lang}):`,
    generalLevel: 'عام',
    btnSelectThisGroup: 'اختيار هذه المجموعة',
    paymentTermsTitle: (group) => `تأكيد شروط الدفع وقيد الطالب في "${group}"`,
    totalFees: (price, curr) => `إجمالي الرسوم: ${price} ${curr}`,
    payPaid: 'مدفوع نقداً بالكامل',
    payUnpaid: 'مؤجل في تاريخ لاحق',
    payPartial: 'دفع جزئي مقدماً',
    paidNowLabel: (curr) => `المبلغ المسدد الآن (${curr}):`,
    dueDateLabel: 'تاريخ استحقاق المتبقي (لتفعيل منبه الدفع):',
    btnCancelSelect: 'إلغاء التحديد',
    btnConfirmEnroll: 'تأكيد التسجيل الفوري في الكورس ⚡',
    btnEnrolling: 'جاري القيد والتسجيل...',
    btnDetailedForm: 'تعبئة استمارة التسجيل اليدوية المطولة',
    btnClose: 'إغلاق',
    enrollError: 'حدث خطأ أثناء تسجيل الطالب في المجموعة',
    receptionistFallback: 'موظف الاستقبال',
  },
  en: {
    title: 'Placement Exam History',
    subtitle: (count) => `${count.toLocaleString('en-US')} exams recorded — match students with suitable level courses directly`,
    exportCsv: 'Export CSV',
    searchPlaceholder: 'Search by name, phone, certificate...',
    allLanguages: 'All Languages',
    allLevels: 'All Levels',
    loadingExams: 'Loading placement exams...',
    noExamsTitle: 'No placement exams found',
    noExamsSearch: 'No results match your search.',
    noExamsDefault: 'Completed placement exam results will automatically appear here.',
    colName: 'Student Name',
    colPhone: 'Phone',
    colLanguage: 'Language',
    colLevel: 'Assessed Level',
    colScore: 'Score',
    colCertCode: 'Cert Code',
    colStatus: 'Status',
    colDate: 'Exam Date',
    colAction: 'Guidance & Enrollment',
    statusCompleted: 'Completed',
    statusInProgress: 'In Progress',
    statusAbandoned: 'Incomplete',
    btnGuideCourse: 'Guide to Suitable Course',
    prevPage: 'Previous',
    nextPage: 'Next',
    pageIndicator: (page, totalPages) => `Page ${page} of ${totalPages}`,
    certCodeLabel: 'Certificate Code:',
    noCertCode: 'No code',
    badgePhone: 'Phone',
    badgeLang: 'Tested Language',
    badgeLevel: 'Assessed Level',
    badgeScore: 'Direct Score',
    enrollSuccessTitle: (course, group) => `Student successfully enrolled in ${course} — ${group}!`,
    enrollSuccessDesc: 'Student linked to academy profile and added to the official group attendance list.',
    btnOpenGroup: 'Open Group Page & Attendance →',
    btnViewStudent: 'View Full Student Profile',
    matchingGroupsTitle: (lvl) => `Recommended Open Groups for Level (${lvl}):`,
    matchingGroupsCount: (n) => `${n} matching group${n === 1 ? '' : 's'}`,
    matchingBadge: (lvl) => `Matching Level (${lvl}) ⭐`,
    startsLabel: 'Starts:',
    startsSoon: 'Soon',
    feesLabel: 'Fee:',
    enrolledLabel: 'Enrolled:',
    currency: 'DZD',
    btnSelectedGroup: 'Selected Group',
    btnEnrollHere: 'Enroll Student Here ⚡',
    noMatchTitle: (lvl) => `No open group currently matches level (${lvl}) exactly`,
    noMatchDesc: 'You can select one of the available groups for the same language below, or register the student to open a new group for them.',
    otherGroupsLang: (lang) => `Other groups available for (${lang}):`,
    generalLevel: 'General',
    btnSelectThisGroup: 'Select This Group',
    paymentTermsTitle: (group) => `Confirm Payment Terms & Enroll Student in "${group}"`,
    totalFees: (price, curr) => `Total Fee: ${price} ${curr}`,
    payPaid: 'Paid in Full (Cash)',
    payUnpaid: 'Deferred / Pay Later',
    payPartial: 'Partial Advance Payment',
    paidNowLabel: (curr) => `Amount Paid Now (${curr}):`,
    dueDateLabel: 'Remaining Due Date (for payment reminder):',
    btnCancelSelect: 'Cancel Selection',
    btnConfirmEnroll: 'Confirm Instant Enrollment ⚡',
    btnEnrolling: 'Enrolling...',
    btnDetailedForm: 'Fill Detailed Registration Form',
    btnClose: 'Close',
    enrollError: 'An error occurred while enrolling the student in the group',
    receptionistFallback: 'Receptionist',
  },
  fr: {
    title: 'Historique des Tests de Niveau',
    subtitle: (count) => `${count.toLocaleString('fr-FR')} examens enregistrés — orientez et inscrivez directement les étudiants au bon niveau`,
    exportCsv: 'Exporter CSV',
    searchPlaceholder: 'Rechercher par nom, téléphone, certificat...',
    allLanguages: 'Toutes les langues',
    allLevels: 'Tous les niveaux',
    loadingExams: 'Chargement des examens...',
    noExamsTitle: 'Aucun test de niveau trouvé',
    noExamsSearch: 'Aucun résultat ne correspond à votre recherche.',
    noExamsDefault: 'Les résultats des tests de niveau terminés apparaîtront automatiquement ici.',
    colName: 'Nom de l\'étudiant',
    colPhone: 'Téléphone',
    colLanguage: 'Langue',
    colLevel: 'Niveau évalué',
    colScore: 'Score',
    colCertCode: 'Code Certificat',
    colStatus: 'Statut',
    colDate: 'Date de l\'examen',
    colAction: 'Orientation & Inscription',
    statusCompleted: 'Terminé',
    statusInProgress: 'En cours',
    statusAbandoned: 'Non terminé',
    btnGuideCourse: 'Orienter vers le cours adapté',
    prevPage: 'Précédent',
    nextPage: 'Suivant',
    pageIndicator: (page, totalPages) => `Page ${page} sur ${totalPages}`,
    certCodeLabel: 'Code Certificat :',
    noCertCode: 'Sans code',
    badgePhone: 'Téléphone',
    badgeLang: 'Langue testée',
    badgeLevel: 'Niveau évalué',
    badgeScore: 'Score direct',
    enrollSuccessTitle: (course, group) => `Étudiant inscrit avec succès à ${course} — ${group} !`,
    enrollSuccessDesc: 'Étudiant associé au profil de l\'académie et ajouté à la feuille de présence officielle du groupe.',
    btnOpenGroup: 'Ouvrir la page du groupe & présences →',
    btnViewStudent: 'Voir le profil complet de l\'étudiant',
    matchingGroupsTitle: (lvl) => `Groupes ouverts recommandés pour le niveau (${lvl}) :`,
    matchingGroupsCount: (n) => `${n} groupe${n > 1 ? 's' : ''} correspondant${n > 1 ? 's' : ''}`,
    matchingBadge: (lvl) => `Niveau correspondant (${lvl}) ⭐`,
    startsLabel: 'Début :',
    startsSoon: 'Bientôt',
    feesLabel: 'Tarif :',
    enrolledLabel: 'Inscrits :',
    currency: 'DZD',
    btnSelectedGroup: 'Groupe sélectionné',
    btnEnrollHere: 'Inscrire l\'étudiant ici ⚡',
    noMatchTitle: (lvl) => `Aucun groupe ouvert actuellement pour le niveau (${lvl}) exactement`,
    noMatchDesc: 'Vous pouvez choisir l\'un des groupes disponibles pour la même langue ci-dessous, ou inscrire l\'étudiant pour ouvrir un nouveau groupe.',
    otherGroupsLang: (lang) => `Autres groupes disponibles pour (${lang}) :`,
    generalLevel: 'Général',
    btnSelectThisGroup: 'Choisir ce groupe',
    paymentTermsTitle: (group) => `Confirmer les conditions de paiement et inscrire l'étudiant dans « ${group} »`,
    totalFees: (price, curr) => `Tarif total : ${price} ${curr}`,
    payPaid: 'Payé en totalité (espèces)',
    payUnpaid: 'Différé / À payer plus tard',
    payPartial: 'Paiement partiel d\'avance',
    paidNowLabel: (curr) => `Montant payé maintenant (${curr}) :`,
    dueDateLabel: 'Date d\'échéance du reste (pour rappel de paiement) :',
    btnCancelSelect: 'Annuler la sélection',
    btnConfirmEnroll: 'Confirmer l\'inscription instantanée ⚡',
    btnEnrolling: 'Inscription en cours...',
    btnDetailedForm: 'Remplir le formulaire d\'inscription détaillé',
    btnClose: 'Fermer',
    enrollError: 'Une erreur s\'est produite lors de l\'inscription de l\'étudiant au groupe',
    receptionistFallback: 'Réceptionniste',
  }
};

export default function PlacementHistory() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { language, isRtl } = useLanguage();
  const tr = PLACEMENT_I18N[language] || PLACEMENT_I18N.en;

  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openGroups, setOpenGroups] = useState([]);
  const [search, setSearch] = useState('');
  const [filterLang, setFilterLang] = useState('');
  const [filterLevel, setFilterLevel] = useState('');
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [selectedExam, setSelectedExam] = useState(null);

  // Quick Enrollment State inside Exam Modal
  const [enrollTargetGroup, setEnrollTargetGroup] = useState(null);
  const [enrollPayStatus, setEnrollPayStatus] = useState('paid');
  const [enrollAmountPaid, setEnrollAmountPaid] = useState('');
  const [enrollDueDate, setEnrollDueDate] = useState('');
  const [enrolling, setEnrolling] = useState(false);
  const [enrollSuccessMessage, setEnrollSuccessMessage] = useState(null);

  const PAGE_SIZE = 25;

  async function load() {
    setLoading(true);
    try {
      const [examsRes, openGroupsData] = await Promise.all([
        fetchPlacementExamsPaged({ page, pageSize: PAGE_SIZE, filterLang, filterLevel }),
        fetchOpenGroupsForPlacement(),
      ]);

      let rows = examsRes.data || [];
      if (search.trim()) {
        const s = search.toLowerCase();
        rows = rows.filter(r =>
          r.student_name?.toLowerCase().includes(s) ||
          r.student_phone?.includes(s) ||
          r.certificate_code?.toLowerCase().includes(s)
        );
      }
      setExams(rows);
      setTotal(examsRes.count || 0);
      setOpenGroups(openGroupsData);
    } catch (e) {
      console.warn('Exam load error:', e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [page, filterLang, filterLevel]);
  useEffect(() => { setPage(0); load(); }, [search]);

  function exportCSV() {
    const headers = [
      tr.colName,
      tr.colPhone,
      tr.colLanguage,
      tr.colLevel,
      tr.colScore,
      tr.colCertCode,
      tr.colDate,
    ];
    const locale = language === 'ar' ? 'ar-DZ' : language === 'fr' ? 'fr-FR' : 'en-US';
    const rows = exams.map(e => [
      e.student_name, e.student_phone,
      LANG_MAP[e.subject_language]?.[language] || e.subject_language,
      e.final_level || e.current_level,
      `${e.score || 0}/${e.total_questions || 50}`,
      e.certificate_code || '',
      new Date(e.created_at).toLocaleString(locale),
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `placement-exams-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleRegisterStudent(exam) {
    navigate('/portal/students/add', {
      state: {
        prefill: {
          student_name: exam.student_name || '',
          phone: exam.student_phone || '',
          target_language: exam.subject_language || 'english',
          level: exam.final_level || exam.current_level || 'A2',
          certificate_code: exam.certificate_code || '',
          score: exam.score != null ? exam.score : 0,
          total_questions: exam.total_questions || 50
        }
      }
    });
  }

  // Handle direct 1-click enrollment into a matching group
  async function handleDirectEnroll() {
    if (!selectedExam || !enrollTargetGroup) return;
    setEnrolling(true);
    try {
      const groupPrice = parseFloat(enrollTargetGroup.price) || 0;
      let paid = 0;
      let due = null;

      if (enrollPayStatus === 'paid') {
        paid = parseFloat(enrollAmountPaid) || groupPrice;
      } else if (enrollPayStatus === 'partial') {
        paid = parseFloat(enrollAmountPaid) || 0;
        due = enrollDueDate || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
      } else {
        paid = 0;
        due = enrollDueDate || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
      }

      const remaining = Math.max(0, groupPrice - paid);
      const receiptNo = paid > 0 ? `REC-${Date.now().toString().slice(-6)}` : null;

      // 1. Ensure student exists in academy_students
      let studentId = null;
      const existingStudent = await findStudentByPhone(selectedExam.student_phone);

      if (existingStudent?.id) {
        studentId = existingStudent.id;
      } else {
        const newStudent = await createStudent({
          student_name: selectedExam.student_name,
          phone: selectedExam.student_phone,
          target_language: selectedExam.subject_language || 'english',
          level: selectedExam.final_level || 'A2',
          status: 'active',
          notes: `Placement exam enrollment (${selectedExam.certificate_code || '—'})`,
        });
        studentId = newStudent?.id;
      }

      // 1b. Duplicate enrollment guard
      if (studentId) {
        const duplicate = await checkDuplicateEnrollment(studentId, enrollTargetGroup.id);
        if (duplicate) {
          alert(
            language === 'en'
              ? `This student is already enrolled in this group (since ${new Date(duplicate.created_at).toLocaleDateString()}).`
              : language === 'fr'
                ? `Cet étudiant est déjà inscrit dans ce groupe (depuis le ${new Date(duplicate.created_at).toLocaleDateString()}).`
                : `هذا الطالب مسجل مسبقاً في هذه المجموعة (منذ ${new Date(duplicate.created_at).toLocaleDateString('ar-DZ')}).`
          );
          setEnrolling(false);
          return;
        }
      }

      // 2. Insert course enrollment
      const payload = {
        group_id: enrollTargetGroup.id,
        student_id: studentId,
        student_name: selectedExam.student_name,
        student_phone: selectedExam.student_phone,
        status: 'confirmed',
        payment_status: enrollPayStatus,
        payment_due_date: due,
        amount_paid: paid,
        remaining_balance: remaining,
        receipt_number: receiptNo,
        enrolled_by: profile?.full_name || tr.receptionistFallback,
        notes: `Placement exam enrollment (${selectedExam.final_level || '—'})`,
      };

      await createEnrollment(payload);

      // 3. Record payment if paid
      if (paid > 0) {
        try {
          const courseDisplayName = getCourseTitle(enrollTargetGroup.courses, language) || 'Course';
          await recordPaymentReceipt({
            receipt_number: receiptNo,
            student_id: studentId,
            student_name: selectedExam.student_name,
            student_phone: selectedExam.student_phone,
            course_name: `${courseDisplayName} - ${enrollTargetGroup.group_name || ''}`,
            total_fee: groupPrice,
            amount_paid: paid,
            remaining_balance: remaining,
            payment_method: 'cash',
            notes: `Placement exam instant payment (${selectedExam.certificate_code || ''})`,
            received_by: profile?.full_name || tr.receptionistFallback,
          });
        } catch (payErr) {
          console.warn('Payment record warning:', payErr);
        }
      }

      // 4. Update group enrolled count
      await updateGroupEnrolledCount(enrollTargetGroup.id, (enrollTargetGroup.enrolled_count || 0) + 1);

      setEnrollSuccessMessage({
        groupId: enrollTargetGroup.id,
        courseId: enrollTargetGroup.courses?.id,
        groupName: enrollTargetGroup.group_name,
        courseTitle: getCourseTitle(enrollTargetGroup.courses, language),
        studentId: studentId,
      });
      setEnrollTargetGroup(null);
      load();
    } catch (err) {
      alert(err.message || tr.enrollError);
    } finally {
      setEnrolling(false);
    }
  }

  // Filter matching groups when an exam is selected
  const matchingGroups = React.useMemo(() => {
    if (!selectedExam) return [];
    const examLang = selectedExam.subject_language;
    const examLevel = selectedExam.final_level || selectedExam.current_level;

    return openGroups.filter(g => {
      const c = g.courses;
      const langMatch = courseMatchesPlacementLanguage(c, examLang);
      const effectiveLevel = resolveEffectiveGroupLevel(g, c);
      const levelMatch = levelsMatch(effectiveLevel, examLevel) || g.group_name?.includes(examLevel);
      return langMatch && levelMatch;
    });
  }, [selectedExam, openGroups]);

  const otherLangGroups = React.useMemo(() => {
    if (!selectedExam) return [];
    const examLang = selectedExam.subject_language;
    const matchingIds = new Set(matchingGroups.map(g => g.id));
    return openGroups.filter(g => {
      if (matchingIds.has(g.id)) return false;
      return courseMatchesPlacementLanguage(g.courses, examLang);
    });
  }, [selectedExam, openGroups, matchingGroups]);

  const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const dateLocale = language === 'ar' ? 'ar-DZ' : language === 'fr' ? 'fr-FR' : 'en-US';

  return (
    <div style={{
      padding: '2rem',
      direction: isRtl ? 'rtl' : 'ltr',
      textAlign: isRtl ? 'right' : 'left',
      fontFamily: isRtl ? "'Cairo','Segoe UI',sans-serif" : "'Inter',-apple-system,BlinkMacSystemFont,sans-serif",
      color: 'var(--ink)'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {tr.title}
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            {tr.subtitle(total)}
          </p>
        </div>
        <button
          onClick={exportCSV}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'var(--white)', border: '1px solid var(--border)',
            borderRadius: 10, color: 'var(--navy)', fontWeight: 600,
            fontSize: '0.875rem', padding: '0.65rem 1.25rem',
            cursor: 'pointer', fontFamily: 'inherit', boxShadow: 'var(--shadow-sm)'
          }}
        >
          <Download size={16} />
          {tr.exportCsv}
        </button>
      </div>

      {/* Filters */}
      <div style={{
        background: 'var(--white)', border: '1px solid var(--border)',
        borderRadius: 12, padding: '1rem 1.25rem', marginBottom: '1.5rem',
        display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center',
        boxShadow: 'var(--shadow-sm)'
      }}>
        <div style={{ position: 'relative', flex: '1 1 260px' }}>
          <Search size={15} style={{
            position: 'absolute',
            right: isRtl ? 12 : 'auto',
            left: isRtl ? 'auto' : 12,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--ink-light)'
          }} />
          <input
            type="text"
            placeholder={tr.searchPlaceholder}
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%', boxSizing: 'border-box',
              padding: isRtl ? '0.65rem 2.5rem 0.65rem 1rem' : '0.65rem 1rem 0.65rem 2.5rem',
              background: 'var(--cream)', border: '1px solid var(--border)',
              borderRadius: 8, color: 'var(--ink)', fontSize: '0.875rem', outline: 'none',
              fontFamily: 'inherit', transition: 'border-color 0.2s',
            }}
            onFocus={e => e.target.style.borderColor = 'var(--gold)'}
            onBlur={e => e.target.style.borderColor = 'var(--border)'}
          />
        </div>

        {/* Language Filter */}
        <select
          value={filterLang}
          onChange={e => { setFilterLang(e.target.value); setPage(0); }}
          style={{
            padding: '0.65rem 1rem', background: 'var(--cream)',
            border: '1px solid var(--border)', borderRadius: 8,
            color: filterLang ? 'var(--navy)' : 'var(--ink-light)',
            fontSize: '0.875rem', cursor: 'pointer', outline: 'none', fontFamily: 'inherit',
          }}
        >
          <option value="">{tr.allLanguages}</option>
          <option value="english">{LANG_MAP.english[language] || 'English'}</option>
          <option value="french">{LANG_MAP.french[language] || 'Français'}</option>
          <option value="german">{LANG_MAP.german[language] || 'German'}</option>
          <option value="spanish">{LANG_MAP.spanish[language] || 'Espagnol'}</option>
        </select>

        {/* Level Filter */}
        <select
          value={filterLevel}
          onChange={e => { setFilterLevel(e.target.value); setPage(0); }}
          style={{
            padding: '0.65rem 1rem', background: 'var(--cream)',
            border: '1px solid var(--border)', borderRadius: 8,
            color: filterLevel ? 'var(--navy)' : 'var(--ink-light)',
            fontSize: '0.875rem', cursor: 'pointer', outline: 'none', fontFamily: 'inherit',
          }}
        >
          <option value="">{tr.allLevels}</option>
          {CEFR_LEVELS.map(lvl => (
            <option key={lvl} value={lvl}>{lvl}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>
            {tr.loadingExams}
          </div>
        ) : exams.length === 0 ? (
          <EmptyState
            title={tr.noExamsTitle}
            description={search ? tr.noExamsSearch : tr.noExamsDefault}
            icon={ClipboardList}
          />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--cream)' }}>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>{tr.colName}</th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>{tr.colPhone}</th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>{tr.colLanguage}</th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>{tr.colLevel}</th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>{tr.colScore}</th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>{tr.colCertCode}</th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>{tr.colStatus}</th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>{tr.colDate}</th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: 'center', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>{tr.colAction}</th>
                </tr>
              </thead>
              <tbody>
                {exams.map((exam, i) => {
                  const langColor = LANG_COLORS[exam.subject_language] || 'var(--gold)';
                  const exLevel = exam.final_level || exam.current_level;

                  return (
                    <tr
                      key={i}
                      onClick={() => {
                        setSelectedExam(exam);
                        setEnrollTargetGroup(null);
                        setEnrollSuccessMessage(null);
                      }}
                      style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s', cursor: 'pointer' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--cream)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 600, color: 'var(--navy)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <div style={{ width: 32, height: 32, borderRadius: '50%', background: `${langColor}15`, border: `1.5px solid ${langColor}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: langColor, fontWeight: 700, fontSize: '0.82rem', flexShrink: 0 }}>
                            {exam.student_name?.[0]?.toUpperCase() || '?'}
                          </div>
                          <span>{exam.student_name}</span>
                        </div>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', color: 'var(--ink-muted)', textAlign: isRtl ? 'right' : 'left', direction: 'ltr' }}>{exam.student_phone || '—'}</td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span style={{ background: `${langColor}10`, border: `1px solid ${langColor}30`, color: langColor, padding: '3px 10px', borderRadius: 100, fontSize: '0.78rem', fontWeight: 600 }}>
                          {LANG_MAP[exam.subject_language]?.[language] || exam.subject_language}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span style={{ background: 'var(--navy)', color: 'var(--gold)', padding: '3px 10px', borderRadius: 100, fontWeight: 800, fontSize: '0.85rem' }}>
                          {exLevel || '—'}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', fontFamily: 'monospace', color: 'var(--ink)', fontWeight: 600 }}>
                        {exam.score != null ? `${exam.score}/${exam.total_questions || '?'}` : '—'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--gold-dark)', fontWeight: 600 }}>
                        {exam.certificate_code || '—'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        {(() => {
                          const examStatus = getPlacementExamStatus(exam);
                          const progressText = getPlacementProgressText(exam);
                          if (examStatus === 'completed') {
                            return (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#16a34a', fontSize: '0.8rem', fontWeight: 600 }}>
                                <CheckCircle size={13} /> {tr.statusCompleted}
                              </span>
                            );
                          }
                          if (examStatus === 'abandoned') {
                            return (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#64748b', fontSize: '0.8rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
                                <Clock size={13} /> {tr.statusAbandoned} ({progressText})
                              </span>
                            );
                          }
                          return (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#d97706', fontSize: '0.8rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
                              <Clock size={13} /> {tr.statusInProgress} ({progressText})
                            </span>
                          );
                        })()}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', color: 'var(--ink-light)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                        {new Date(exam.created_at).toLocaleDateString(dateLocale, { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', whiteSpace: 'nowrap', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                        <button
                          onClick={() => {
                            setSelectedExam(exam);
                            setEnrollTargetGroup(null);
                            setEnrollSuccessMessage(null);
                          }}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            padding: '0.45rem 0.9rem', background: 'linear-gradient(135deg, #c4952a, #d4a835)',
                            border: 'none', borderRadius: 8, color: '#001326',
                            fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer',
                            fontFamily: 'inherit', boxShadow: '0 2px 6px rgba(196,149,42,0.2)'
                          }}
                        >
                          <Sparkles size={13} />
                          {tr.btnGuideCourse}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {total > PAGE_SIZE && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: '1.5rem', alignItems: 'center' }}>
          <button onClick={() => setPage(Math.max(0, page - 1))} disabled={page === 0} style={{ padding: '0.5rem 1.25rem', background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, color: page === 0 ? 'var(--border)' : 'var(--navy)', cursor: page === 0 ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
            {tr.prevPage}
          </button>
          <span style={{ color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
            {tr.pageIndicator(page + 1, Math.ceil(total / PAGE_SIZE))}
          </span>
          <button onClick={() => setPage(page + 1)} disabled={(page + 1) * PAGE_SIZE >= total} style={{ padding: '0.5rem 1.25rem', background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, color: (page + 1) * PAGE_SIZE >= total ? 'var(--border)' : 'var(--navy)', cursor: (page + 1) * PAGE_SIZE >= total ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
            {tr.nextPage}
          </button>
        </div>
      )}

      {/* DETAILED EXAM & COURSE MATCHING MODAL */}
      {selectedExam && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0, 19, 38, 0.55)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem',
          direction: isRtl ? 'rtl' : 'ltr',
          fontFamily: isRtl ? "'Cairo','Segoe UI',sans-serif" : "'Inter',-apple-system,BlinkMacSystemFont,sans-serif",
          textAlign: isRtl ? 'right' : 'left'
        }}>
          <div style={{
            background: 'var(--white)', border: '1px solid var(--border)',
            borderRadius: 16, width: '100%', maxWidth: 660, maxHeight: '90vh',
            boxShadow: 'var(--shadow-lg)', overflow: 'hidden', display: 'flex', flexDirection: 'column'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '1.25rem 1.5rem', background: 'var(--cream)',
              borderBottom: '1px solid var(--border)', display: 'flex',
              alignItems: 'center', justifyContent: 'space-between', flexShrink: 0,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: '50%',
                  background: `${LANG_COLORS[selectedExam.subject_language] || 'var(--gold)'}18`,
                  border: `2px solid ${LANG_COLORS[selectedExam.subject_language] || 'var(--gold)'}40`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: LANG_COLORS[selectedExam.subject_language] || 'var(--gold)',
                  fontWeight: 800, fontSize: '1.15rem'
                }}>
                  {selectedExam.student_name?.[0]?.toUpperCase() || '?'}
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
                    {selectedExam.student_name}
                  </h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                    {tr.certCodeLabel} <strong style={{ color: 'var(--gold-dark)', fontFamily: 'monospace' }}>{selectedExam.certificate_code || tr.noCertCode}</strong>
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  setSelectedExam(null);
                  setEnrollTargetGroup(null);
                  setEnrollSuccessMessage(null);
                }}
                style={{
                  background: 'transparent', border: 'none', cursor: 'pointer',
                  color: 'var(--ink-muted)', padding: 6, borderRadius: 8,
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1 }}>
              {/* Exam Result Badges */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <div style={{ background: 'var(--cream)', padding: '0.75rem', borderRadius: 10, border: '1px solid var(--border)', textAlign: 'center' }}>
                  <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.badgePhone}</span>
                  <strong style={{ fontSize: '0.88rem', color: 'var(--navy)', direction: 'ltr', display: 'inline-block', marginTop: 2 }}>
                    {selectedExam.student_phone || '—'}
                  </strong>
                </div>

                <div style={{ background: 'var(--cream)', padding: '0.75rem', borderRadius: 10, border: '1px solid var(--border)', textAlign: 'center' }}>
                  <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.badgeLang}</span>
                  <strong style={{ fontSize: '0.88rem', color: LANG_COLORS[selectedExam.subject_language] || 'var(--gold)', display: 'inline-block', marginTop: 2 }}>
                    {LANG_MAP[selectedExam.subject_language]?.[language] || selectedExam.subject_language}
                  </strong>
                </div>

                <div style={{ background: 'rgba(10,25,47,0.05)', padding: '0.75rem', borderRadius: 10, border: '1px solid rgba(196,149,42,0.3)', textAlign: 'center' }}>
                  <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.badgeLevel}</span>
                  <span style={{
                    display: 'inline-block', background: 'var(--navy)', color: 'var(--gold)',
                    padding: '2px 10px', borderRadius: 100, fontWeight: 800, fontSize: '0.85rem', marginTop: 2
                  }}>
                    {selectedExam.final_level || selectedExam.current_level || 'A2'}
                  </span>
                </div>

                <div style={{ background: 'var(--cream)', padding: '0.75rem', borderRadius: 10, border: '1px solid var(--border)', textAlign: 'center' }}>
                  <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.badgeScore}</span>
                  <strong style={{ fontSize: '0.95rem', color: 'var(--navy)', fontFamily: 'monospace', display: 'inline-block', marginTop: 2 }}>
                    {selectedExam.score != null ? `${selectedExam.score}/${selectedExam.total_questions || 50}` : '—'}
                  </strong>
                </div>
              </div>

              {/* SUCCESS ENROLLMENT BANNER */}
              {enrollSuccessMessage && (
                <div style={{
                  background: 'rgba(22,163,74,0.1)', border: '1px solid rgba(22,163,74,0.3)',
                  borderRadius: 12, padding: '1.25rem', marginBottom: '1.5rem',
                  display: 'flex', flexDirection: 'column', gap: 10
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#16a34a' }}>
                    <CheckCircle size={22} />
                    <strong style={{ fontSize: '0.95rem' }}>
                      {tr.enrollSuccessTitle(enrollSuccessMessage.courseTitle, enrollSuccessMessage.groupName)}
                    </strong>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                    {tr.enrollSuccessDesc}
                  </p>
                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <button
                      onClick={() => navigate(`/portal/courses/${enrollSuccessMessage.courseId}/groups/${enrollSuccessMessage.groupId}`)}
                      style={{
                        padding: '6px 14px', borderRadius: 8, background: '#16a34a',
                        color: '#fff', border: 'none', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit'
                      }}
                    >
                      {tr.btnOpenGroup}
                    </button>
                    <button
                      onClick={() => navigate(`/portal/students/${enrollSuccessMessage.studentId}`)}
                      style={{
                        padding: '6px 14px', borderRadius: 8, background: 'var(--white)',
                        color: 'var(--navy)', border: '1px solid var(--border)', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit'
                      }}
                    >
                      {tr.btnViewStudent}
                    </button>
                  </div>
                </div>
              )}

              {/* SECTION: SMART MATCHING GROUPS */}
              {!enrollSuccessMessage && (
                <div style={{ marginTop: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Sparkles size={18} color="var(--gold)" />
                      <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: 'var(--navy)' }}>
                        {tr.matchingGroupsTitle(selectedExam.final_level || 'A2')}
                      </h4>
                    </div>
                    <span style={{ fontSize: '0.75rem', background: 'rgba(196,149,42,0.12)', color: 'var(--gold-dark)', padding: '2px 8px', borderRadius: 100, fontWeight: 700 }}>
                      {tr.matchingGroupsCount(matchingGroups.length)}
                    </span>
                  </div>

                  {/* Matching Groups List */}
                  {matchingGroups.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: '1.25rem' }}>
                      {matchingGroups.map(g => {
                        const courseName = getCourseTitle(g.courses, language) || 'Course';
                        return (
                          <div
                            key={g.id}
                            style={{
                              background: enrollTargetGroup?.id === g.id ? 'rgba(196,149,42,0.06)' : 'var(--white)',
                              border: enrollTargetGroup?.id === g.id ? '2px solid var(--gold)' : '1px solid var(--border)',
                              borderRadius: 12, padding: '1rem',
                              display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10,
                              transition: 'all 0.15s'
                            }}
                          >
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <strong style={{ fontSize: '0.95rem', color: 'var(--navy)' }}>
                                  {courseName} — {g.group_name}
                                </strong>
                                <span style={{ fontSize: '0.7rem', fontWeight: 800, background: '#16a34a', color: '#fff', padding: '1px 7px', borderRadius: 100 }}>
                                  {tr.matchingBadge(selectedExam.final_level)}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 4, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                                <span>📅 {tr.startsLabel} {g.start_date || tr.startsSoon}</span>
                                <span>💰 {tr.feesLabel} {parseFloat(g.price || 0).toLocaleString()} {tr.currency}</span>
                                <span>👥 {tr.enrolledLabel} {g.enrolled_count || 0}/{g.max_students || 15}</span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setEnrollTargetGroup(g);
                                setEnrollAmountPaid(g.price?.toString() || '');
                              }}
                              style={{
                                padding: '0.55rem 1.1rem',
                                background: enrollTargetGroup?.id === g.id ? 'var(--navy)' : 'linear-gradient(135deg, #c4952a, #d4a835)',
                                color: enrollTargetGroup?.id === g.id ? '#fff' : '#001326',
                                border: 'none', borderRadius: 8, fontWeight: 700, fontSize: '0.82rem',
                                cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 6,
                              }}
                            >
                              <UserPlus size={14} />
                              {enrollTargetGroup?.id === g.id ? tr.btnSelectedGroup : tr.btnEnrollHere}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{
                      background: 'rgba(217,119,6,0.06)', border: '1px dashed rgba(217,119,6,0.3)',
                      borderRadius: 12, padding: '1.25rem', textAlign: 'center', marginBottom: '1.25rem'
                    }}>
                      <Clock size={24} style={{ color: '#d97706', marginBottom: 6 }} />
                      <p style={{ margin: 0, fontWeight: 700, color: 'var(--navy)', fontSize: '0.9rem' }}>
                        {tr.noMatchTitle(selectedExam.final_level || 'A2')}
                      </p>
                      <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                        {tr.noMatchDesc}
                      </p>
                    </div>
                  )}

                  {/* Other Groups in same Language */}
                  {otherLangGroups.length > 0 && (
                    <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 8 }}>
                        {tr.otherGroupsLang(LANG_MAP[selectedExam.subject_language]?.[language] || selectedExam.subject_language)}
                      </span>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {otherLangGroups.map(g => {
                          const otherCourse = getCourseTitle(g.courses, language) || 'Course';
                          return (
                            <div
                              key={g.id}
                              style={{
                                background: 'var(--cream)', border: '1px solid var(--border)',
                                borderRadius: 10, padding: '0.75rem 1rem',
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                              }}
                            >
                              <div>
                                <strong style={{ fontSize: '0.85rem', color: 'var(--navy)' }}>
                                  {otherCourse} — {g.group_name}
                                </strong>
                                <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginInlineStart: 8 }}>
                                  ({resolveEffectiveGroupLevel(g, g.courses) || tr.generalLevel} - {parseFloat(g.price || 0).toLocaleString()} {tr.currency})
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setEnrollTargetGroup(g);
                                  setEnrollAmountPaid(g.price?.toString() || '');
                                }}
                                style={{
                                  padding: '4px 10px', background: 'var(--white)', border: '1px solid var(--border)',
                                  borderRadius: 6, fontSize: '0.75rem', fontWeight: 600, color: 'var(--navy)', cursor: 'pointer', fontFamily: 'inherit'
                                }}
                              >
                                {tr.btnSelectThisGroup}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* QUICK ENROLL PAYMENT FORM (When a group is picked) */}
                  {enrollTargetGroup && (
                    <div style={{
                      marginTop: '1.25rem', background: 'var(--cream)',
                      border: '1.5px solid var(--gold)', borderRadius: 12, padding: '1.25rem'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                        <strong style={{ fontSize: '0.92rem', color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <CreditCard size={16} color="var(--gold)" />
                          {tr.paymentTermsTitle(enrollTargetGroup.group_name)}
                        </strong>
                        <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--gold-dark)' }}>
                          {tr.totalFees(parseFloat(enrollTargetGroup.price || 0).toLocaleString(), tr.currency)}
                        </span>
                      </div>

                      {/* Payment Options */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12 }}>
                        {[
                          { key: 'paid', label: tr.payPaid },
                          { key: 'unpaid', label: tr.payUnpaid },
                          { key: 'partial', label: tr.payPartial },
                        ].map(st => (
                          <button
                            key={st.key}
                            type="button"
                            onClick={() => {
                              setEnrollPayStatus(st.key);
                              if (st.key === 'paid') setEnrollAmountPaid(enrollTargetGroup.price?.toString() || '');
                              else if (st.key === 'unpaid') setEnrollAmountPaid('0');
                            }}
                            style={{
                              padding: '0.55rem', borderRadius: 8, fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                              background: enrollPayStatus === st.key ? 'var(--navy)' : 'var(--white)',
                              color: enrollPayStatus === st.key ? '#fff' : 'var(--navy)',
                              border: enrollPayStatus === st.key ? '1px solid var(--navy)' : '1px solid var(--border)',
                            }}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>

                      {enrollPayStatus === 'partial' && (
                        <div style={{ marginBottom: 10 }}>
                          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
                            {tr.paidNowLabel(tr.currency)}
                          </label>
                          <input
                            type="number"
                            value={enrollAmountPaid}
                            onChange={e => setEnrollAmountPaid(e.target.value)}
                            style={{
                              width: '100%', boxSizing: 'border-box', padding: '0.6rem',
                              borderRadius: 8, border: '1px solid var(--border)', background: 'var(--white)',
                              fontSize: '0.85rem', fontFamily: 'inherit', outline: 'none',
                            }}
                          />
                        </div>
                      )}

                      {(enrollPayStatus === 'unpaid' || enrollPayStatus === 'partial') && (
                        <div style={{ marginBottom: 10 }}>
                          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
                            {tr.dueDateLabel}
                          </label>
                          <input
                            type="date"
                            value={enrollDueDate}
                            onChange={e => setEnrollDueDate(e.target.value)}
                            style={{
                              width: '100%', boxSizing: 'border-box', padding: '0.6rem',
                              borderRadius: 8, border: '1px solid var(--border)', background: 'var(--white)',
                              fontSize: '0.85rem', fontFamily: 'inherit', outline: 'none',
                            }}
                          />
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                        <button
                          type="button"
                          onClick={() => setEnrollTargetGroup(null)}
                          style={{ padding: '0.55rem 1rem', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.82rem' }}
                        >
                          {tr.btnCancelSelect}
                        </button>
                        <button
                          type="button"
                          disabled={enrolling}
                          onClick={handleDirectEnroll}
                          style={{
                            padding: '0.6rem 1.4rem', borderRadius: 8, border: 'none',
                            background: 'linear-gradient(135deg, #c4952a, #d4a835)',
                            color: '#001326', fontWeight: 800, fontSize: '0.88rem',
                            cursor: enrolling ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                            display: 'flex', alignItems: 'center', gap: 6,
                          }}
                        >
                          {enrolling ? tr.btnEnrolling : tr.btnConfirmEnroll}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Modal Actions Footer */}
            <div style={{
              padding: '1.1rem 1.5rem', background: 'var(--cream)',
              borderTop: '1px solid var(--border)', display: 'flex', gap: 10, justifyContent: 'space-between',
              flexShrink: 0,
            }}>
              <button
                onClick={() => {
                  const ex = selectedExam;
                  setSelectedExam(null);
                  handleRegisterStudent(ex);
                }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 10,
                  color: 'var(--navy)', fontWeight: 700, fontSize: '0.85rem',
                  padding: '0.65rem 1.25rem', cursor: 'pointer', fontFamily: 'inherit'
                }}
              >
                <UserPlus size={15} />
                {tr.btnDetailedForm}
              </button>
              <button
                onClick={() => {
                  setSelectedExam(null);
                  setEnrollTargetGroup(null);
                  setEnrollSuccessMessage(null);
                }}
                style={{
                  padding: '0.65rem 1.25rem', background: 'var(--white)',
                  border: '1px solid var(--border)', borderRadius: 10,
                  color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem'
                }}
              >
                {tr.btnClose}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
