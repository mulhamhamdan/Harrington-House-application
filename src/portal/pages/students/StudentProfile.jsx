import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import {
  ArrowRight, ArrowLeft, Edit2, Save, X, User, Phone, Mail, Globe,
  Calendar, Award, ClipboardList, FileText, CheckCircle, Clock,
  Loader2, Trash2, AlertTriangle, BookMarked, Search, ChevronLeft,
  MapPin, Upload, Image, Eye, EyeOff, Download, Key, Printer, Copy, Check, Star,
  BookOpen, RotateCcw, ExternalLink
} from 'lucide-react';
import { resolveStudentPrice, parseGroupPricing } from '../../utils/groupPricingEngine';
import { uploadStudentIdCard, isPdfUrl, fileToBase64 } from '../../utils/studentStorageEngine';
import {
  fetchStudentById,
  updateStudent,
  createEnrollment,
  updateGroupEnrolledCount,
  fetchOpenGroupsForEnrollment,
  fetchStudentExamsByPhone,
  updateStudentStatus,
  adminSetStudentAccount,
} from '../../repositories/studentRepository';
import { getStudentEvaluationsHistory, saveStudentEvaluationPayload } from '../../services/evaluationService';
import StudentEvaluationModal from '../../components/evaluations/StudentEvaluationModal';

/* ── Translations ── */
const T = {
  ar: {
    dir: 'rtl',
    backTitle: 'رجوع',
    profileSubtitle: 'ملف الطالب الشامل',
    statusTitle: 'انقر لتغيير حالة الطالب مباشرة',
    statuses: { active: '🟢 نشط', inactive: '⚪ غير نشط', graduated: '🎓 متخرج', suspended: '🔴 موقوف' },
    statusLabels: { active: 'نشط', inactive: 'غير نشط', graduated: 'متخرج', suspended: 'موقوف' },
    editBtn: 'تعديل البيانات',
    enrollBtn: 'تسجيل في كورس',
    regDates: 'تواريخ السجل',
    regDate: 'تاريخ التسجيل:',
    enrollDate: 'تاريخ الالتحاق:',
    lastUpdate: 'آخر تحديث:',
    tabProfile: 'البيانات الشخصية',
    tabCourses: (n) => `الكورسات والاشتراكات (${n})`,
    tabExams: (n) => `اختبارات القبول (${n})`,
    tabEvaluations: (n) => `التقييمات الأكاديمية (${n})`,
    tabNotes: 'الملاحظات',
    noCourses: 'لا توجد كورسات أو مجموعات مسجلة لهذا الطالب حالياً',
    courseStatusConfirmed: 'نشط ومؤكد',
    courseStatusRefunded: 'تم استرداد الرسوم بالكامل',
    refundNoticeBadge: '↩️ تم استرداد الرسوم (لا يوجد فوج نشط)',
    syncInactiveNotice: 'ملاحظة: ملف الطالب لا يزال مسجلاً كـ "نشط" رغم استرجاع رسوم الفوج وعدم وجود أفواج نشطة.',
    syncInactiveBtn: 'تحديث الحالة إلى "غير نشط ⚪"',
    viewRefundVoucher: '📄 عرض وطباعة سند الإرجاع الرسمي',
    goToGroup: 'فتح الفوج الدراسي',
    courseFee: 'سعر الدورة:',
    amountPaid: 'المبلغ المدفوع:',
    remainingBalance: 'المتبقي:',
    paymentStatusLabel: 'حالة الدفع:',
    attendanceLabel: 'الغياب والحضور:',
    refundVoucherTitle: 'سند إرجاع مالي رسمي:',
    instituteOfficialName: 'معهد هارينغتون هاوس للغات',
    voucherRefundTo: 'أرجعنا للسيد(ة):',
    voucherPhone: 'رقم الهاتف:',
    voucherForCourse: 'مقابل دورة / فوج:',
    voucherPreviouslyPaid: 'المبلغ المدفوع سابقاً:',
    voucherRefundAmount: 'المبلغ المسترجع للطالب:',
    voucherFullAmountNote: '(كامل المبلغ)',
    voucherMethod: 'طريقة الإرجاع:',
    voucherReason: 'سبب الاسترداد:',
    voucherStaff: 'الموظف المسؤول:',
    voucherStudentAck: 'إقرار الطالب باستلام المبلغ',
    voucherInstituteSeal: 'ختم المعهد الرسمي',
    voucherPrintBtn: 'طباعة سند الإرجاع الرسمي',
    voucherCloseBtn: 'إغلاق',
    voucherDateLabel: 'التاريخ:',
    voucherOrigReceipt: 'الوصل الأصلي:',
    evaluationsTitle: (n) => `سجل تقييمات وملاحظات الأساتذة للطالب (${n})`,
    noEvaluations: 'لا توجد تقييمات أكاديمية مسجلة لهذا الطالب من قِبل الأساتذة بعد',
    editEvalBtn: 'تعديل التقييم',
    evalStrengths: '🌟 نقاط القوة والتميز:',
    evalGrowth: '🎯 نقاط بحاجة لتطوير:',
    evalRecommendation: '📜 التوصية البيداغوجية:',
    evalInternalNotes: '🔒 ملاحظات سرية داخلية للإدارة:',
    evalComprehension: 'الاستيعاب',
    evalParticipation: 'المشاركة',
    evalDiscipline: 'الانضباط',
    evalHomework: 'الواجبات',
    labelPhone: 'رقم الهاتف',
    labelEmail: 'البريد الإلكتروني',
    labelDob: 'تاريخ الميلاد',
    labelNationality: 'الجنسية',
    labelAddress: 'عنوان السكن',
    labelGuardian: 'ولي الأمر / جهة الاتصال للطوارئ',
    labelGuardianPhone: 'هاتف ولي الأمر / الطوارئ',
    labelStudentStatus: 'حالة الطالب',
    labelFullName: 'الاسم الكامل',
    idCard: 'بطاقة الهوية',
    changePhoto: 'تغيير الصورة',
    deletePhoto: 'حذف',
    uploadIdCard: 'رفع صورة بطاقة الهوية',
    pdfDoc: 'مستند PDF',
    preview: 'معاينة وتكبير',
    download: 'تحميل / فتح',
    downloadImg: 'تحميل الصورة',
    saving: 'جاري الحفظ...',
    saveEdits: 'حفظ التعديلات',
    cancel: 'إلغاء',
    noNotes: 'لا توجد ملاحظات مضافة',
    notesPlaceholder: 'ملاحظات حول الطالب...',
    noExams: 'لا توجد اختبارات قبول مسجلة لهذا الطالب',
    examHeaders: ['اللغة', 'المستوى النهائي', 'النتيجة', 'رمز الشهادة', 'الحالة', 'تاريخ الاختبار'],
    completed: 'مكتمل',
    inProgress: 'جارٍ',
    langMap: { english: 'الإنجليزية', french: 'الفرنسية', german: 'الألمانية', spanish: 'الإسبانية' },
    enrollModalTitle: 'تسجيل في كورس',
    enrollModalSub: (name) => `اختر مجموعة لتسجيل ${name}`,
    searchPlaceholder: 'ابحث بعنوان الكورس أو اسم المجموعة...',
    noGroups: 'لا توجد مجموعات مفتوحة حالياً',
    close: 'إغلاق',
    enrolled: 'تم التسجيل',
    full: 'ممتلئة',
    enrollingText: 'جاري...',
    enroll: 'سجّل هنا',
    startDate: 'البدء:',
    notFound: 'الطالب غير موجود',
    days: { sunday:'الأحد', monday:'الاثنين', tuesday:'الثلاثاء', wednesday:'الأربعاء', thursday:'الخميس', friday:'الجمعة', saturday:'السبت' },
    dateLocale: 'ar-DZ',
  },
  en: {
    dir: 'ltr',
    backTitle: 'Back',
    profileSubtitle: 'Student Full Profile',
    statusTitle: 'Click to change student status',
    statuses: { active: '🟢 Active', inactive: '⚪ Inactive', graduated: '🎓 Graduated', suspended: '🔴 Suspended' },
    statusLabels: { active: 'Active', inactive: 'Inactive', graduated: 'Graduated', suspended: 'Suspended' },
    editBtn: 'Edit Profile',
    enrollBtn: 'Enroll in Course',
    regDates: 'Record Dates',
    regDate: 'Registration Date:',
    enrollDate: 'Enrollment Date:',
    lastUpdate: 'Last Update:',
    tabProfile: 'Personal Info',
    tabCourses: (n) => `Courses & Enrollments (${n})`,
    tabExams: (n) => `Placement Tests (${n})`,
    tabEvaluations: (n) => `Academic Evaluations (${n})`,
    tabNotes: 'Notes',
    noCourses: 'No courses or groups enrolled for this student currently',
    courseStatusConfirmed: 'Active & Confirmed',
    courseStatusRefunded: 'Fees Fully Refunded',
    refundNoticeBadge: '↩️ Fees Refunded (No active course)',
    syncInactiveNotice: 'Notice: Student status is still "Active" despite fees being refunded and having no active courses.',
    syncInactiveBtn: 'Update Status to "Inactive ⚪"',
    viewRefundVoucher: '📄 View & Print Official Refund Voucher',
    goToGroup: 'Open Course Group',
    courseFee: 'Course Fee:',
    amountPaid: 'Amount Paid:',
    remainingBalance: 'Remaining:',
    paymentStatusLabel: 'Payment Status:',
    attendanceLabel: 'Attendance & Absences:',
    refundVoucherTitle: 'Official Refund Voucher:',
    instituteOfficialName: 'Harrington House Language Institute',
    voucherRefundTo: 'Refunded to:',
    voucherPhone: 'Phone Number:',
    voucherForCourse: 'For Course / Group:',
    voucherPreviouslyPaid: 'Previously Paid Amount:',
    voucherRefundAmount: 'Refund Amount to Student:',
    voucherFullAmountNote: '(Full Amount)',
    voucherMethod: 'Refund Method:',
    voucherReason: 'Refund Reason:',
    voucherStaff: 'Authorized Staff:',
    voucherStudentAck: 'Student Acknowledgment of Receipt',
    voucherInstituteSeal: 'Official Institute Seal',
    voucherPrintBtn: 'Print Official Refund Voucher',
    voucherCloseBtn: 'Close',
    voucherDateLabel: 'Date:',
    voucherOrigReceipt: 'Original Receipt:',
    evaluationsTitle: (n) => `Teacher Academic Evaluations (${n})`,
    noEvaluations: 'No teacher evaluations recorded for this student yet',
    editEvalBtn: 'Edit Evaluation',
    evalStrengths: '🌟 Strengths & Highlights:',
    evalGrowth: '🎯 Areas for Growth:',
    evalRecommendation: '📜 Recommendation:',
    evalInternalNotes: '🔒 Internal Staff Notes:',
    evalComprehension: 'Comprehension',
    evalParticipation: 'Participation',
    evalDiscipline: 'Discipline',
    evalHomework: 'Homework',
    labelPhone: 'Phone Number',
    labelEmail: 'Email Address',
    labelDob: 'Date of Birth',
    labelNationality: 'Nationality',
    labelAddress: 'Home Address',
    labelGuardian: 'Guardian / Emergency Contact',
    labelGuardianPhone: 'Guardian / Emergency Phone',
    labelStudentStatus: 'Student Status',
    labelFullName: 'Full Name',
    idCard: 'Identity Card',
    changePhoto: 'Change Photo',
    deletePhoto: 'Remove',
    uploadIdCard: 'Upload ID Card',
    pdfDoc: 'PDF Document',
    preview: 'Preview & Zoom',
    download: 'Download / Open',
    downloadImg: 'Download Image',
    saving: 'Saving...',
    saveEdits: 'Save Changes',
    cancel: 'Cancel',
    noNotes: 'No notes added yet',
    notesPlaceholder: 'Notes about the student...',
    noExams: 'No placement tests recorded for this student',
    examHeaders: ['Language', 'Final Level', 'Score', 'Certificate Code', 'Status', 'Test Date'],
    completed: 'Completed',
    inProgress: 'In Progress',
    langMap: { english: 'English', french: 'French', german: 'German', spanish: 'Spanish' },
    enrollModalTitle: 'Enroll in Course',
    enrollModalSub: (name) => `Select a group to enroll ${name}`,
    searchPlaceholder: 'Search by course title or group name...',
    noGroups: 'No open groups available currently',
    close: 'Close',
    enrolled: 'Enrolled',
    full: 'Full',
    enrollingText: 'Enrolling...',
    enroll: 'Enroll',
    startDate: 'Start:',
    notFound: 'Student not found',
    days: { sunday:'Sun', monday:'Mon', tuesday:'Tue', wednesday:'Wed', thursday:'Thu', friday:'Fri', saturday:'Sat' },
    dateLocale: 'en-GB',
  },
  fr: {
    dir: 'ltr',
    backTitle: 'Retour',
    profileSubtitle: "Profil complet de l'étudiant",
    statusTitle: 'Cliquez pour changer le statut',
    statuses: { active: '🟢 Actif', inactive: '⚪ Inactif', graduated: '🎓 Diplômé', suspended: '🔴 Suspendu' },
    statusLabels: { active: 'Actif', inactive: 'Inactif', graduated: 'Diplômé', suspended: 'Suspendu' },
    editBtn: 'Modifier le profil',
    enrollBtn: 'Inscrire à un cours',
    regDates: 'Dates du dossier',
    regDate: "Date d'inscription :",
    enrollDate: "Date d'adhésion :",
    lastUpdate: 'Dernière mise à jour :',
    tabProfile: 'Données personnelles',
    tabCourses: (n) => `Cours et inscriptions (${n})`,
    tabExams: (n) => `Tests de placement (${n})`,
    tabEvaluations: (n) => `Évaluations académiques (${n})`,
    tabNotes: 'Remarques',
    noCourses: 'Aucun cours ou groupe enregistré pour cet étudiant actuellement',
    courseStatusConfirmed: 'Actif et confirmé',
    courseStatusRefunded: 'Frais intégralement remboursés',
    refundNoticeBadge: '↩️ Frais remboursés (Aucun cours actif)',
    syncInactiveNotice: 'Remarque : Le statut de l\'étudiant est toujours "Actif" malgré le remboursement des frais.',
    syncInactiveBtn: 'Changer le statut en "Inactif ⚪"',
    viewRefundVoucher: '📄 Afficher et imprimer le reçu officiel',
    goToGroup: 'Ouvrir le groupe',
    courseFee: 'Tarif du cours :',
    amountPaid: 'Montant payé :',
    remainingBalance: 'Reste :',
    paymentStatusLabel: 'Statut du paiement :',
    attendanceLabel: 'Présences et absences :',
    refundVoucherTitle: 'Reçu officiel de remboursement :',
    instituteOfficialName: 'Institut de langues Harrington House',
    voucherRefundTo: 'Remboursé à :',
    voucherPhone: 'Numéro de téléphone :',
    voucherForCourse: 'Pour le cours / groupe :',
    voucherPreviouslyPaid: 'Montant payé précédemment :',
    voucherRefundAmount: 'Montant remboursé à l\'étudiant :',
    voucherFullAmountNote: '(Montant total)',
    voucherMethod: 'Mode de remboursement :',
    voucherReason: 'Motif du remboursement :',
    voucherStaff: 'Personnel autorisé :',
    voucherStudentAck: 'Accusé de réception de l\'étudiant',
    voucherInstituteSeal: 'Cachet officiel de l\'institut',
    voucherPrintBtn: 'Imprimer le reçu officiel',
    voucherCloseBtn: 'Fermer',
    voucherDateLabel: 'Date :',
    voucherOrigReceipt: 'Reçu original :',
    evaluationsTitle: (n) => `Évaluations et remarques des enseignants (${n})`,
    noEvaluations: 'Aucune évaluation académique enregistrée pour cet étudiant pour le moment',
    editEvalBtn: "Modifier l'évaluation",
    evalStrengths: '🌟 Points forts :',
    evalGrowth: '🎯 Axes de progression :',
    evalRecommendation: '📜 Recommandation pédagogique :',
    evalInternalNotes: '🔒 Remarques internes confidentielles :',
    evalComprehension: 'Compréhension',
    evalParticipation: 'Participation',
    evalDiscipline: 'Discipline',
    evalHomework: 'Devoirs',
    labelPhone: 'Numéro de téléphone',
    labelEmail: 'Adresse e-mail',
    labelDob: 'Date de naissance',
    labelNationality: 'Nationalité',
    labelAddress: 'Adresse du domicile',
    labelGuardian: "Tuteur / Contact d'urgence",
    labelGuardianPhone: 'Téléphone tuteur / urgence',
    labelStudentStatus: "Statut de l'étudiant",
    labelFullName: 'Nom complet',
    idCard: "Carte d'identité",
    changePhoto: 'Changer la photo',
    deletePhoto: 'Supprimer',
    uploadIdCard: "Télécharger la carte d'identité",
    pdfDoc: 'Document PDF',
    preview: 'Aperçu et Zoom',
    download: 'Télécharger / Ouvrir',
    downloadImg: "Télécharger l'image",
    saving: 'Enregistrement...',
    saveEdits: 'Enregistrer les modifications',
    cancel: 'Annuler',
    noNotes: 'Aucune remarque ajoutée',
    notesPlaceholder: "Remarques sur l'étudiant...",
    noExams: 'Aucun test de placement enregistré pour cet étudiant',
    examHeaders: ['Langue', 'Niveau final', 'Score', 'Code du certificat', 'Statut', 'Date du test'],
    completed: 'Terminé',
    inProgress: 'En cours',
    langMap: { english: 'Anglais', french: 'Français', german: 'Allemand', spanish: 'Espagnol' },
    enrollModalTitle: 'Inscription à un cours',
    enrollModalSub: (name) => `Sélectionnez un groupe pour inscrire ${name}`,
    searchPlaceholder: 'Rechercher par titre ou nom de groupe...',
    noGroups: 'Aucun groupe ouvert disponible actuellement',
    close: 'Fermer',
    enrolled: 'Inscrit',
    full: 'Complet',
    enrollingText: 'Inscription...',
    enroll: 'Inscrire',
    startDate: 'Début :',
    notFound: 'Étudiant introuvable',
    days: { sunday:'Dim', monday:'Lun', tuesday:'Mar', wednesday:'Mer', thursday:'Jeu', friday:'Ven', saturday:'Sam' },
    dateLocale: 'fr-DZ',
  },
};

const LANG_COLORS = { english: '#3b82f6', french: '#8b5cf6', german: '#f59e0b', spanish: '#ec4899' };
const STATUS_CONFIG = {
  active:    { color: '#4ade80', bg: 'rgba(74,222,128,0.12)' },
  inactive:  { color: '#f87171', bg: 'rgba(248,113,113,0.12)' },
  graduated: { color: '#60a5fa', bg: 'rgba(96,165,250,0.12)' },
  suspended: { color: '#fbbf24', bg: 'rgba(251,191,36,0.12)' },
};

function InfoRow({ icon: Icon, label, value, ltr = false, isRtl = true }) {
  if (!value) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0.65rem 0', borderBottom: '1px solid var(--border)' }}>
      <Icon size={16} color="var(--ink-muted)" style={{ flexShrink: 0 }} />
      <span style={{ color: 'var(--ink-muted)', fontSize: '0.82rem', minWidth: 140, textAlign: isRtl ? 'right' : 'left', fontFamily: 'var(--font-ui)' }}>{label}</span>
      <span style={{ color: 'var(--ink)', fontSize: '0.9rem', fontWeight: 600, direction: ltr ? 'ltr' : 'inherit' }}>{value}</span>
    </div>
  );
}

export default function StudentProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin, isReceptionist, profile, isTeacher, role, isStudent } = useAuth();
  const userIsTeacher = isTeacher || role === 'teacher' || profile?.role === 'teacher';
  const canViewPhoneNumbers = !userIsTeacher;
  const { language } = useLanguage();
  const lang = language || 'ar';
  const tr = T[lang] || T.ar;
  const isRtl = tr.dir === 'rtl';
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  const [student, setStudent] = useState(null);
  const [exams, setExams] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [selectedEvalForModal, setSelectedEvalForModal] = useState(null);
  const [showEvalModal, setShowEvalModal] = useState(false);

  // ID card upload state
  const [idCardFile, setIdCardFile] = useState(null);
  const [idCardPreview, setIdCardPreview] = useState('');
  const [idCardLightbox, setIdCardLightbox] = useState(false);

  // Course enrollment
  const [showEnrollPicker, setShowEnrollPicker] = useState(false);
  const [openGroups, setOpenGroups] = useState([]);
  const [groupSearch, setGroupSearch] = useState('');
  const [enrolling, setEnrolling] = useState(null); // group id being enrolled
  const [enrollSuccess, setEnrollSuccess] = useState(null);

  // Student Portal Account state
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showPrintSlip, setShowPrintSlip] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [accountSuccessMsg, setAccountSuccessMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [lastPassword, setLastPassword] = useState('');
  const [selectedRefundVoucher, setSelectedRefundVoucher] = useState(null);

  const enrollments = student?.course_enrollments || [];
  const activeEnrollments = enrollments.filter(e => e.status === 'confirmed');
  const refundedEnrollments = enrollments.filter(e => e.status === 'refunded');
  const isFullyRefunded = activeEnrollments.length === 0 && refundedEnrollments.length > 0;

  function getRefundVoucherFromEnrollment(enr) {
    const notes = enr.notes || '';
    const refMatch = notes.match(/REF-\d+/);
    const refNumber = refMatch ? refMatch[0] : (enr.receipt_number ? `REF-${enr.receipt_number.replace(/\D/g, '').slice(-6)}` : `REF-${(enr.id || '').replace(/\D/g, '').slice(-6) || '129397'}`);

    let reason = '';
    const reasonMatch = notes.match(/(?:سبب الاسترداد|Reason|Motif)[\s:]+([^\]]+)/i);
    if (reasonMatch) {
      reason = reasonMatch[1].trim();
    } else {
      reason = lang === 'ar' ? 'تأخر انطلاق الفوج أو ظروف طارئة قبل بدء الكورس' : 'Delayed group launch or personal emergency prior to course start';
    }

    const grp = enr.course_groups;
    const course = grp?.courses;
    const courseTitle = `${(lang === 'en' ? (course?.title_en || course?.title_ar) : lang === 'fr' ? (course?.title_fr || course?.title_en || course?.title_ar) : course?.title_ar) || 'الكورس'} - ${grp?.group_name || ''}`;

    const paidAmt = parseFloat(enr.amount_paid) || 0;
    const price = parseFloat(grp?.price) || paidAmt || 0;

    return {
      refund_number: refNumber,
      original_receipt: enr.receipt_number || (lang === 'ar' ? 'مسجل بالنظام' : 'System Record'),
      student_name: student?.student_name || '',
      student_phone: student?.phone || '',
      course_name: courseTitle,
      total_fee: price,
      amount_previously_paid: paidAmt,
      refund_amount: paidAmt,
      payment_method: lang === 'ar' ? 'نقداً من صندوق الاستقبال (Cash)' : 'Cash from Reception Register',
      reason: reason,
      refunded_by: profile?.full_name || (lang === 'ar' ? 'إدارة معهد هارينغتون هاوس' : 'Harrington House Administration'),
      created_at: enr.created_at || new Date().toISOString(),
      currency: grp?.currency || (lang === 'ar' ? 'د.ج' : 'DZD')
    };
  }

  async function handleResetStudentPassword(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (!newPassword || newPassword.trim().length < 6) {
      alert(lang === 'ar' ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل' : 'Password must be at least 6 characters');
      return;
    }
    setResettingPassword(true);
    try {
      const data = await adminSetStudentAccount({
        studentId: id,
        password: newPassword.trim(),
        customCode: student?.student_code || null
      });

      if (data && data.success === false) {
        throw new Error(data?.error || 'Failed to update student account');
      }

      setStudent(prev => ({
        ...prev,
        student_code: data.student_code,
        auth_user_id: data.user_id
      }));
      setLastPassword(newPassword.trim());
      setShowPasswordModal(false);
      setAccountSuccessMsg(lang === 'ar' ? 'تم إنشاء / تحديث حساب الطالب بنجاح ✓' : 'Student account updated successfully ✓');
      setTimeout(() => setAccountSuccessMsg(''), 4500);
    } catch (err) {
      alert(err.message || 'Error updating student password');
    } finally {
      setResettingPassword(false);
    }
  }

  const handlePrintStudentSlip = () => {
    const code = student?.student_code || 'STU-1001';
    const pass = lastPassword || (student?.auth_user_id ? 'مسجلة مسبقاً' : 'لم تُحدد بعد');
    const loginUrl = `${window.location.origin}/portal/login`;
    const studentName = student?.student_name || '';
    const dateStr = new Date().toLocaleDateString('ar-DZ', { year: 'numeric', month: 'long', day: 'numeric' });

    let iframe = document.getElementById('print-student-slip-iframe');
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.id = 'print-student-slip-iframe';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = 'none';
      document.body.appendChild(iframe);
    }

    const html = `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="utf-8" />
  <title>بطاقة بيانات دخول الطالب - ${studentName}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 15mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      margin: 0;
      padding: 10px 0;
      background: #ffffff;
      font-family: 'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif;
      color: #0f172a;
      direction: rtl;
      text-align: right;
      display: flex;
      justify-content: center;
    }
    .slip-container {
      width: 100%;
      max-width: 490px;
      border: 2.5px solid #002147;
      border-radius: 14px;
      padding: 24px 26px;
      background: #ffffff;
      page-break-inside: avoid;
    }
    .slip-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid #c4952a;
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .institute-title {
      font-size: 19px;
      font-weight: 900;
      color: #002147;
      margin: 0 0 4px 0;
    }
    .slip-subtitle {
      font-size: 12.5px;
      font-weight: 700;
      color: #475569;
      margin: 0;
    }
    .logo-container {
      width: 48px;
      height: 48px;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f8fafc;
    }
    .logo-img {
      width: 40px;
      height: 40px;
      object-fit: contain;
    }
    .data-box {
      background: #f8fafc;
      border: 1.5px solid #94a3b8;
      border-radius: 12px;
      padding: 14px 18px;
      margin-bottom: 14px;
    }
    .data-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 9px 0;
    }
    .data-row:not(:last-child) {
      border-bottom: 1px dashed #cbd5e1;
    }
    .field-label {
      font-size: 13.5px;
      font-weight: 800;
      color: #1e293b;
    }
    .field-val-name {
      font-size: 16px;
      font-weight: 900;
      color: #002147;
    }
    .code-pill {
      background: #002147 !important;
      color: #ffffff !important;
      padding: 5px 14px;
      border-radius: 6px;
      font-family: monospace;
      font-size: 16px;
      font-weight: 900;
      letter-spacing: 0.5px;
    }
    .pass-pill {
      background: #fef3c7 !important;
      color: #92400e !important;
      padding: 5px 14px;
      border-radius: 6px;
      font-family: monospace;
      font-size: 15px;
      font-weight: 900;
      border: 1px solid #d97706;
    }
    .url-val {
      font-family: monospace;
      font-size: 12.5px;
      font-weight: 800;
      color: #0284c7;
      direction: ltr;
    }
    .instruction-card {
      background: #fefce8;
      border: 1.5px solid #eab308;
      border-radius: 10px;
      padding: 12px 14px;
      font-size: 12px;
      line-height: 1.6;
      color: #713f12;
      margin-bottom: 14px;
    }
    .instruction-card strong {
      color: #854d0e;
    }
    .slip-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: #475569;
      border-top: 1px solid #cbd5e1;
      padding-top: 10px;
    }
  </style>
</head>
<body>
  <div class="slip-container">
    <div class="slip-header">
      <div>
        <div class="institute-title">مركز هارنغتون هاوس للغات</div>
        <div class="slip-subtitle">بطاقة بيانات دخول الطالب للغرف الافتراضية</div>
      </div>
      <div class="logo-container">
        <img src="/2.png" alt="Harrington House" class="logo-img" />
      </div>
    </div>

    <div class="data-box">
      <div class="data-row">
        <span class="field-label">اسم الطالب:</span>
        <strong class="field-val-name">${studentName}</strong>
      </div>
      <div class="data-row">
        <span class="field-label">رمز الطالب (Student Code):</span>
        <span class="code-pill">${code}</span>
      </div>
      <div class="data-row">
        <span class="field-label">كلمة المرور المؤقتة:</span>
        <span class="pass-pill">${pass}</span>
      </div>
      <div class="data-row">
        <span class="field-label">رابط المنصة التعليمية:</span>
        <span class="url-val">${loginUrl}</span>
      </div>
    </div>

    <div class="instruction-card">
      💡 <strong>إرشادات تسجيل الدخول:</strong><br />
      1. افتح رابط المنصة من الهاتف أو جهاز الكمبيوتر.<br />
      2. أدخل رمز الطالب في خانة تسجيل الدخول مع كلمة المرور الموضحة أعلاه.<br />
      3. ستصل مباشرة إلى فصلك الافتراضي، مذكراتك الدراسية، والتواصل مع أستاذك.
    </div>

    <div class="slip-footer">
      <span>تاريخ الإصدار: ${dateStr}</span>
      <span>ختم وتأشيرة الإدارة: _________________</span>
    </div>
  </div>
</body>
</html>`;

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(html);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    }, 250);
  };

  async function loadOpenGroups() {
    const data = await fetchOpenGroupsForEnrollment();
    setOpenGroups(data);
  }

  async function handleEnrollInGroup(group) {
    setEnrolling(group.id);
    try {
      const guardianRequired = !!group.courses?.extra_fields?.guardian_required;
      const priceInfo = resolveStudentPrice(group, group.courses, student?.date_of_birth, lang);
      const studentPrice = priceInfo.applicablePrice;
      const currencyLabel = lang === 'ar' ? 'د.ج' : 'DZD';
      const tierNote = `[${priceInfo.tierLabel} - ${studentPrice.toLocaleString()} ${group.currency || currencyLabel}]`;

      const payload = {
        group_id: group.id,
        student_id: student.id,
        student_name: student.student_name || student.full_name,
        student_phone: student.phone || '',
        guardian_name: guardianRequired ? (student.guardian_name || '') : '',
        guardian_phone: guardianRequired ? (student.guardian_phone || '') : '',
        status: 'confirmed',
        payment_status: 'unpaid',
        amount_paid: 0,
        remaining_balance: studentPrice,
        notes: tierNote,
        enrolled_by: profile?.full_name || (lang === 'ar' ? 'موظف' : lang === 'fr' ? 'Personnel' : 'Staff'),
      };
      await createEnrollment(payload);
      await updateGroupEnrolledCount(group.id, (group.enrolled_count || 0) + 1);
      setEnrollSuccess(group.id);
      const refreshed = await fetchStudentById(id).catch(() => null);
      if (refreshed) {
        setStudent(refreshed);
        setEditForm(refreshed);
      }
      await loadOpenGroups();
    } catch (err) {
      alert(err.message);
    } finally {
      setEnrolling(null);
    }
  }

  useEffect(() => {
    async function load() {
      setLoading(true);
      const sData = await fetchStudentById(id).catch(() => null);
      if (sData) {
        setStudent(sData);
        setEditForm(sData);
        const phone = sData.phone?.trim();
        if (phone && phone.length >= 6) {
          const exams = await fetchStudentExamsByPhone(phone);
          setExams(exams);
        } else {
          setExams([]);
        }

        // Load teacher evaluations for this student
        const evals = await getStudentEvaluationsHistory(id, false).catch(() => []);
        setEvaluations(evals || []);
      }
      setLoading(false);
    }
    load();
  }, [id]);

  async function handleSave() {
    setSaving(true);
    try {
      let finalIdCardUrl = editForm.id_card_url || student?.id_card_url || null;
      let finalIdCardKey = editForm.id_card_key || student?.id_card_key || null;
      if (idCardFile) {
        const uploadResult = await uploadStudentIdCard(idCardFile, student.phone || student.id);
        finalIdCardUrl = uploadResult.url;
        finalIdCardKey = uploadResult.key;
      }

      const updates = {
        student_name: editForm.student_name,
        phone: editForm.phone,
        email: editForm.email,
        date_of_birth: editForm.date_of_birth || null,
        nationality: editForm.nationality || null,
        address: editForm.address || null,
        guardian_name: editForm.guardian_name || null,
        guardian_phone: editForm.guardian_phone || null,
        target_language: editForm.target_language,
        level: editForm.level,
        status: editForm.status,
        notes: editForm.notes || null,
        id_card_url: finalIdCardUrl,
        id_card_key: finalIdCardKey,
      };

      await updateStudent(id, updates);
      const updated = { ...student, ...updates };
      setStudent(updated);
      setEditForm(updated);
      setIdCardFile(null);
      setIdCardPreview('');
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickStatusChange(newStatus) {
    if (!newStatus || newStatus === student?.status) return;
    try {
      await updateStudentStatus(id, newStatus);
      setStudent(prev => ({ ...prev, status: newStatus }));
      setEditForm(prev => ({ ...prev, status: newStatus }));
    } catch (e) {
      console.warn('Status update error:', e);
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh', color: 'rgba(255,255,255,0.4)' }}>
        <Loader2 size={32} style={{ animation: 'spin 1s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  if (!student) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center', color: '#f87171', direction: tr.dir }}>
        <AlertTriangle size={40} style={{ marginBottom: 12 }} />
        <p>{tr.notFound}</p>
      </div>
    );
  }

  const st = STATUS_CONFIG[student.status] || STATUS_CONFIG.active;
  const langColor = LANG_COLORS[student.target_language] || '#c4952a';

  const INPUT_S = {
    width: '100%', boxSizing: 'border-box', padding: '0.6rem 0.9rem',
    background: 'var(--cream)', border: '1px solid var(--border)',
    borderRadius: 8, color: 'var(--ink)', fontSize: '0.875rem', outline: 'none',
    fontFamily: 'inherit', direction: isRtl ? 'rtl' : 'ltr', transition: 'border-color 0.2s',
  };

  return (
    <div style={{ padding: '2rem', direction: tr.dir, fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)', textAlign: isRtl ? 'right' : 'left' }}>
      {/* Back + Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '1.75rem' }}>
        <button onClick={() => navigate('/portal/students')} title={tr.backTitle} style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--navy)' }}>
          <BackIcon size={16} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>{student.student_name}</h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.85rem' }}>{tr.profileSubtitle}</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '1.5rem', alignItems: 'flex-start' }}>
        {/* LEFT PANEL: Avatar + Quick Info */}
        <div>
          {/* Avatar card */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '2rem 1.5rem', textAlign: 'center', marginBottom: '1rem', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{
              width: 80, height: 80, borderRadius: '50%', margin: '0 auto 1rem',
              background: `linear-gradient(135deg, ${langColor}10, ${langColor}25)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '2.5rem', fontWeight: 800, color: langColor, fontFamily: 'var(--font-display)',
              border: `3px solid ${langColor}50`,
            }}>
              {student.student_name?.[0]?.toUpperCase() || '?'}
            </div>
            <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.1rem', fontWeight: 700, color: 'var(--navy)' }}>{student.student_name}</h2>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, marginBottom: '1.25rem' }}>
              <select
                id="student-status-select"
                value={student.status || 'active'}
                onChange={e => handleQuickStatusChange(e.target.value)}
                style={{
                  background: st.bg, color: st.color, padding: '5px 14px',
                  borderRadius: 100, fontSize: '0.82rem', fontWeight: 700,
                  border: `1.5px solid ${st.color}60`, cursor: 'pointer', outline: 'none',
                  fontFamily: 'inherit'
                }}
                title={tr.statusTitle}
              >
                {Object.entries(tr.statuses).map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>

              {/* Refund Notice Badge if fully refunded */}
              {isFullyRefunded && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  padding: '4px 10px', borderRadius: 100,
                  background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.3)',
                  color: '#7c3aed', fontSize: '0.74rem', fontWeight: 700, marginTop: 4,
                  textAlign: 'center'
                }}>
                  <RotateCcw size={12} />
                  <span>{tr.refundNoticeBadge}</span>
                </div>
              )}

              {/* If student status is still 'active' but they are fully refunded, show quick sync button */}
              {isFullyRefunded && student.status === 'active' && (
                <button
                  type="button"
                  onClick={() => handleQuickStatusChange('inactive')}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 4, marginTop: 4,
                    padding: '3px 8px', borderRadius: 6, background: '#fffbeb',
                    border: '1px dashed #f59e0b', color: '#b45309', fontSize: '0.7rem',
                    fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit'
                  }}
                  title={tr.syncInactiveNotice}
                >
                  <AlertTriangle size={11} color="#f59e0b" />
                  <span>{tr.syncInactiveBtn}</span>
                </button>
              )}
            </div>

            {(isAdmin || isReceptionist) && !editing && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  id="edit-student-btn"
                  onClick={() => setEditing(true)}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '0.55rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--gold)', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem', fontFamily: 'inherit' }}
                >
                  <Edit2 size={14} /> {tr.editBtn}
                </button>
                <button
                  id="enroll-in-course-btn"
                  onClick={() => { setShowEnrollPicker(true); loadOpenGroups(); setEnrollSuccess(null); }}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '0.55rem 1.25rem', background: 'var(--navy)', border: 'none', borderRadius: 8, color: '#fff', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', fontFamily: 'inherit' }}
                >
                  <BookMarked size={14} /> {tr.enrollBtn}
                </button>
              </div>
            )}
          </div>

          {/* Success banner if password was just updated */}
          {accountSuccessMsg && (
            <div style={{ background: 'rgba(22,163,74,0.12)', border: '1px solid rgba(22,163,74,0.3)', borderRadius: 10, padding: '0.75rem 1rem', marginBottom: '1rem', color: '#16a34a', fontWeight: 700, fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle size={16} />
              {accountSuccessMsg}
            </div>
          )}

          {/* Student Portal Account Card */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem 1.5rem', marginBottom: '1rem', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', gap: 6 }}>
              <h4 style={{ margin: 0, color: 'var(--navy)', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-ui)' }}>
                <Key size={14} color="var(--gold)" />
                {lang === 'ar' ? 'حساب بوابة الطالب' : 'Student Portal Account'}
              </h4>
              <span style={{ background: 'rgba(196,149,42,0.12)', border: '1px solid rgba(196,149,42,0.3)', color: 'var(--gold)', padding: '2px 8px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 800, fontFamily: 'monospace' }}>
                {student.student_code || 'STU-1001'}
              </span>
            </div>

            <p style={{ margin: '0 0 0.85rem', fontSize: '0.78rem', color: 'var(--ink-muted)', lineHeight: 1.5 }}>
              {lang === 'ar'
                ? 'رمز دخول الطالب لحضور الغرف الافتراضية، تحميل الكتب، وطرح الأسئلة على الأستاذ.'
                : 'Student access code for Virtual Rooms, course materials, and Q&A with teacher.'}
            </p>

            {(isAdmin || isReceptionist) && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  onClick={() => {
                    setNewPassword('');
                    setShowNewPassword(false);
                    setShowPasswordModal(true);
                  }}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    padding: '0.6rem 1rem', background: 'rgba(196,149,42,0.08)',
                    border: '1px solid rgba(196,149,42,0.3)', borderRadius: 8,
                    color: 'var(--navy)', cursor: 'pointer', fontWeight: 700, fontSize: '0.82rem', fontFamily: 'inherit'
                  }}
                >
                  <Key size={14} color="var(--gold)" />
                  {student.auth_user_id
                    ? (lang === 'ar' ? 'تغيير كلمة المرور' : 'Reset Login Password')
                    : (lang === 'ar' ? 'تفعيل الحساب وتعيين كلمة المرور' : 'Activate & Set Password')}
                </button>

                <button
                  onClick={() => setShowPrintSlip(true)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    padding: '0.55rem 1rem', background: 'var(--cream)',
                    border: '1px solid var(--border)', borderRadius: 8,
                    color: 'var(--navy)', cursor: 'pointer', fontWeight: 600, fontSize: '0.8rem', fontFamily: 'inherit'
                  }}
                >
                  <Printer size={14} />
                  {lang === 'ar' ? 'طباعة وصل الدخول للطالب' : 'Print Student Access Slip'}
                </button>
              </div>
            )}
          </div>

          {/* Registration info */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem 1.5rem', boxShadow: 'var(--shadow-sm)' }}>
            <h4 style={{ margin: '0 0 1rem', color: 'var(--navy)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
              {tr.regDates}
            </h4>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink)' }}>
              <div style={{ padding: '0.4rem 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.regDate} </span>
                {student.registration_date
                  ? new Date(student.registration_date).toLocaleString(tr.dateLocale, { dateStyle: 'medium', timeStyle: 'short' })
                  : '—'}
              </div>
              <div style={{ padding: '0.4rem 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.enrollDate} </span>
                {student.enrollment_date
                  ? new Date(student.enrollment_date).toLocaleDateString(tr.dateLocale, { dateStyle: 'medium' })
                  : '—'}
              </div>
              <div style={{ padding: '0.4rem 0' }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.lastUpdate} </span>
                {student.created_at
                  ? new Date(student.created_at).toLocaleDateString(tr.dateLocale, { dateStyle: 'medium' })
                  : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Tabs */}
        <div>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: 6, marginBottom: '1.25rem', background: 'var(--white)', borderRadius: 10, padding: 6, border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
            {[
              { id: 'profile', label: tr.tabProfile, icon: User },
              { id: 'courses', label: tr.tabCourses(enrollments.length), icon: BookOpen },
              { id: 'exams', label: tr.tabExams(exams.length), icon: ClipboardList },
              { id: 'evaluations', label: tr.tabEvaluations(evaluations.length), icon: Award },
              { id: 'notes', label: tr.tabNotes, icon: FileText },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                  padding: '0.6rem 0.5rem', borderRadius: 8,
                  background: activeTab === tab.id ? 'var(--cream)' : 'transparent',
                  border: `1px solid ${activeTab === tab.id ? 'var(--border)' : 'transparent'}`,
                  color: activeTab === tab.id ? 'var(--navy)' : 'var(--ink-light)',
                  cursor: 'pointer', fontWeight: activeTab === tab.id ? 700 : 500,
                  fontSize: '0.83rem', fontFamily: 'inherit', transition: 'all 0.2s',
                }}
              >
                <tab.icon size={15} />
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB: Profile */}
          {activeTab === 'profile' && (
            <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
              {editing ? (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 1.5rem' }}>
                    {[
                      { key: 'student_name',   label: tr.labelFullName,       type: 'text' },
                      { key: 'phone',           label: tr.labelPhone,          type: 'tel' },
                      { key: 'email',           label: tr.labelEmail,          type: 'email' },
                      { key: 'date_of_birth',   label: tr.labelDob,            type: 'date' },
                      { key: 'nationality',     label: tr.labelNationality,    type: 'text' },
                      { key: 'address',         label: tr.labelAddress,        type: 'text' },
                      { key: 'guardian_name',   label: tr.labelGuardian,       type: 'text' },
                      { key: 'guardian_phone',  label: tr.labelGuardianPhone,  type: 'tel' },
                    ].map(f => (
                      <div key={f.key} style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.75rem', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-ui)', fontWeight: 600 }}>{f.label}</label>
                        <input type={f.type} value={editForm[f.key] || ''} onChange={e => setEditForm(p => ({ ...p, [f.key]: e.target.value }))} style={INPUT_S} />
                      </div>
                    ))}
                    <div style={{ marginBottom: '1rem' }}>
                      <label style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.75rem', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-ui)', fontWeight: 600 }}>{tr.labelStudentStatus}</label>
                      <select value={editForm.status || 'active'} onChange={e => setEditForm(p => ({ ...p, status: e.target.value }))} style={{ ...INPUT_S, cursor: 'pointer', colorScheme: 'light' }}>
                        {Object.entries(tr.statusLabels).map(([val, label]) => (
                          <option key={val} value={val}>{label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* ID Card upload in edit mode */}
                  <div style={{ marginBottom: '1rem', background: 'rgba(196,149,42,0.05)', border: '1px dashed rgba(196,149,42,0.4)', borderRadius: 10, padding: '0.9rem' }}>
                    <p style={{ margin: '0 0 0.6rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Image size={14} /> {tr.idCard}
                    </p>
                    {(idCardPreview || student.id_card_url) ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        {(() => {
                          const src = idCardPreview || student.id_card_url;
                          return isPdfUrl(src) ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '0.5rem 0.85rem' }}>
                              <FileText size={20} color="#ef4444" />
                              <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{tr.pdfDoc}</span>
                            </div>
                          ) : (
                            <img src={src} alt={tr.idCard} style={{ width: 90, height: 60, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)', cursor: 'zoom-in' }} onClick={() => setIdCardLightbox(true)} />
                          );
                        })()}
                        <div style={{ display: 'flex', gap: 6 }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 6, background: 'var(--cream)', border: '1px solid var(--border)', fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit' }}>
                            <Upload size={12} /> {tr.changePhoto}
                            <input type="file" accept="image/*,.pdf" style={{ display: 'none' }}
                              onChange={async e => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                setIdCardFile(f);
                                if (!isPdfUrl(f.name)) { setIdCardPreview(await fileToBase64(f)); }
                                else setIdCardPreview('pdf:' + f.name);
                              }}
                            />
                          </label>
                          <button type="button" onClick={() => { setIdCardFile(null); setIdCardPreview(''); setEditForm(p => ({ ...p, id_card_url: '', id_card_key: '' })); }}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 6, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit' }}>
                            <Trash2 size={12} /> {tr.deletePhoto}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '0.5rem', borderRadius: 7, background: 'var(--cream)', border: '1px solid var(--border)', width: 'fit-content' }}>
                        <Upload size={14} color="var(--ink-muted)" />
                        <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{tr.uploadIdCard}</span>
                        <input type="file" accept="image/*,.pdf" style={{ display: 'none' }}
                          onChange={async e => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setIdCardFile(f);
                            if (!isPdfUrl(f.name)) { setIdCardPreview(await fileToBase64(f)); }
                            else setIdCardPreview('pdf:' + f.name);
                          }}
                        />
                      </label>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
                    <button onClick={handleSave} disabled={saving} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '0.65rem 1.5rem', background: 'var(--gold)', border: 'none', borderRadius: 9, color: 'var(--white)', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', fontSize: '0.875rem' }}>
                      {saving ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={16} />}
                      {saving ? tr.saving : tr.saveEdits}
                    </button>
                    <button onClick={() => { setEditing(false); setEditForm(student); }} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.65rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit' }}>
                      <X size={14} /> {tr.cancel}
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  {canViewPhoneNumbers && <InfoRow icon={Phone}    label={tr.labelPhone}        value={student.phone}         ltr isRtl={isRtl} />}
                  <InfoRow icon={Mail}     label={tr.labelEmail}        value={student.email}         ltr isRtl={isRtl} />
                  <InfoRow icon={Calendar} label={tr.labelDob}          value={student.date_of_birth ? new Date(student.date_of_birth).toLocaleDateString(tr.dateLocale, { dateStyle: 'long' }) : null} isRtl={isRtl} />
                  <InfoRow icon={Globe}    label={tr.labelNationality}  value={student.nationality}   isRtl={isRtl} />
                  <InfoRow icon={MapPin}   label={tr.labelAddress}      value={student.address}       isRtl={isRtl} />
                  <InfoRow icon={User}     label={tr.labelGuardian}     value={student.guardian_name} isRtl={isRtl} />
                  {canViewPhoneNumbers && <InfoRow icon={Phone}    label={tr.labelGuardianPhone} value={student.guardian_phone} ltr isRtl={isRtl} />}

                  {/* ── ID Card Preview Card ── */}
                  {student.id_card_url && (
                    <div style={{ marginTop: '1rem', background: 'rgba(196,149,42,0.05)', border: '1px solid rgba(196,149,42,0.25)', borderRadius: 12, padding: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: '0.75rem' }}>
                        <Image size={15} color="var(--gold)" />
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{tr.idCard}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        {isPdfUrl(student.id_card_url) ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '0.6rem 1rem' }}>
                            <FileText size={22} color="#ef4444" />
                            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink)' }}>{tr.pdfDoc}</span>
                          </div>
                        ) : (
                          <img
                            src={student.id_card_url}
                            alt={tr.idCard}
                            style={{ width: 110, height: 70, objectFit: 'cover', borderRadius: 8, border: '2px solid var(--border)', cursor: 'zoom-in', boxShadow: 'var(--shadow-sm)' }}
                            onClick={() => setIdCardLightbox(true)}
                          />
                        )}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {!isPdfUrl(student.id_card_url) && (
                            <button
                              type="button"
                              onClick={() => setIdCardLightbox(true)}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 7, background: 'var(--cream)', border: '1px solid var(--border)', fontSize: '0.78rem', cursor: 'pointer', fontWeight: 600, fontFamily: 'inherit', color: 'var(--navy)' }}
                            >
                              <Eye size={13} /> {tr.preview}
                            </button>
                          )}
                          <a
                            href={student.id_card_url}
                            target="_blank"
                            rel="noreferrer"
                            download
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 7, background: 'rgba(22,163,74,0.07)', border: '1px solid rgba(22,163,74,0.2)', fontSize: '0.78rem', fontWeight: 600, color: '#16a34a', textDecoration: 'none', fontFamily: 'inherit' }}
                          >
                            <Download size={13} /> {tr.download}
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB: Courses & Enrollments */}
          {activeTab === 'courses' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {enrollments.length === 0 ? (
                <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '3rem', textAlign: 'center', color: 'var(--ink-light)', boxShadow: 'var(--shadow-sm)' }}>
                  <BookOpen size={38} style={{ marginBottom: 12, opacity: 0.3 }} />
                  <p style={{ margin: '0 0 1rem', fontSize: '0.9rem' }}>{tr.noCourses}</p>
                  {(isAdmin || isReceptionist) && (
                    <button
                      onClick={() => { setShowEnrollPicker(true); loadOpenGroups(); setEnrollSuccess(null); }}
                      style={{ padding: '0.6rem 1.25rem', background: 'var(--navy)', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', fontFamily: 'inherit' }}
                    >
                      {tr.enrollBtn}
                    </button>
                  )}
                </div>
              ) : (
                enrollments.map((enr, idx) => {
                  const grp = enr.course_groups;
                  const crs = grp?.courses;
                  const isRefunded = enr.status === 'refunded';
                  const isConfirmed = enr.status === 'confirmed';
                  const courseTitle = (lang === 'en' ? (crs?.title_en || crs?.title_ar) : lang === 'fr' ? (crs?.title_fr || crs?.title_en || crs?.title_ar) : crs?.title_ar) || 'الكورس';
                  const currencyLabel = grp?.currency || (lang === 'ar' ? 'د.ج' : 'DZD');
                  const refundInfo = isRefunded ? getRefundVoucherFromEnrollment(enr) : null;

                  return (
                    <div
                      key={enr.id || idx}
                      style={{
                        background: 'var(--white)', border: `1.5px solid ${isRefunded ? 'rgba(139,92,246,0.35)' : 'var(--border)'}`,
                        borderRadius: 14, padding: '1.25rem 1.5rem', boxShadow: 'var(--shadow-sm)',
                        position: 'relative'
                      }}
                    >
                      {/* Top Bar: Title, Group, and Status Badge */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.85rem' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--navy)', textDecoration: isRefunded ? 'line-through' : 'none' }}>
                              {courseTitle}
                            </h3>
                            {crs?.teaching_language && (
                              <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: 100, background: 'var(--cream)', border: '1px solid var(--border)', color: 'var(--gold)', fontWeight: 700 }}>
                                {tr.langMap[crs.teaching_language] || crs.teaching_language}
                              </span>
                            )}
                          </div>
                          <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
                            {grp?.group_name ? `${lang === 'ar' ? 'الفوج:' : 'Group:'} ${grp.group_name}` : ''}
                            {grp?.start_date ? ` • ${tr.startDate} ${new Date(grp.start_date).toLocaleDateString(tr.dateLocale)}` : ''}
                          </p>
                        </div>

                        {/* Status Badge */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {isRefunded ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 12px', borderRadius: 100, background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.3)', color: '#7c3aed', fontWeight: 800, fontSize: '0.8rem' }}>
                              <RotateCcw size={13} />
                              {tr.courseStatusRefunded}
                            </span>
                          ) : isConfirmed ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 12px', borderRadius: 100, background: 'rgba(22,163,74,0.1)', border: '1px solid rgba(22,163,74,0.3)', color: '#16a34a', fontWeight: 800, fontSize: '0.8rem' }}>
                              <CheckCircle size={13} />
                              {tr.courseStatusConfirmed}
                            </span>
                          ) : (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 12px', borderRadius: 100, background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', color: '#b45309', fontWeight: 800, fontSize: '0.8rem' }}>
                              <Clock size={13} />
                              {enr.status}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Financial & Attendance Metrics */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
                        <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '0.65rem 0.85rem' }}>
                          <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.courseFee}</span>
                          <strong style={{ fontSize: '0.95rem', color: 'var(--navy)' }}>
                            {(parseFloat(grp?.price) || 0).toLocaleString()} {currencyLabel}
                          </strong>
                        </div>

                        <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '0.65rem 0.85rem' }}>
                          <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.amountPaid}</span>
                          <strong style={{ fontSize: '0.95rem', color: isRefunded ? '#7c3aed' : '#16a34a' }}>
                            {(parseFloat(enr.amount_paid) || 0).toLocaleString()} {currencyLabel}
                          </strong>
                        </div>

                        <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '0.65rem 0.85rem' }}>
                          <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.remainingBalance}</span>
                          <strong style={{ fontSize: '0.95rem', color: (parseFloat(enr.remaining_balance) || 0) > 0 ? '#dc2626' : 'var(--navy)' }}>
                            {(parseFloat(enr.remaining_balance) || 0).toLocaleString()} {currencyLabel}
                          </strong>
                        </div>

                        {!isRefunded && (
                          <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '0.65rem 0.85rem' }}>
                            <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.attendanceLabel}</span>
                            <strong style={{ fontSize: '0.95rem', color: (enr.absence_count || 0) >= 3 ? '#dc2626' : 'var(--navy)' }}>
                              {enr.absence_count || 0} غياب • {enr.late_count || 0} تأخير
                            </strong>
                          </div>
                        )}
                      </div>

                      {/* Refund Callout Card if refunded */}
                      {isRefunded && refundInfo && (
                        <div style={{
                          background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.25)',
                          borderRadius: 12, padding: '0.85rem 1.15rem', marginBottom: '0.5rem',
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12
                        }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                              <span style={{ background: '#7c3aed', color: '#fff', fontSize: '0.72rem', fontWeight: 800, padding: '2px 8px', borderRadius: 6, fontFamily: 'monospace' }}>
                                {refundInfo.refund_number}
                              </span>
                              <strong style={{ color: '#6d28d9', fontSize: '0.85rem' }}>
                                {tr.voucherRefundAmount} {refundInfo.refund_amount.toLocaleString()} {currencyLabel} {tr.voucherFullAmountNote}
                              </strong>
                            </div>
                            <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                              {refundInfo.reason}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedRefundVoucher(refundInfo)}
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: 6,
                              padding: '0.55rem 1rem', background: '#7c3aed', color: '#fff',
                              border: 'none', borderRadius: 8, fontSize: '0.8rem', fontWeight: 700,
                              cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 6px rgba(124,58,237,0.2)'
                            }}
                          >
                            <Printer size={14} />
                            {tr.viewRefundVoucher}
                          </button>
                        </div>
                      )}

                      {/* Action buttons */}
                      {isConfirmed && grp?.id && (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: '0.5rem' }}>
                          <button
                            type="button"
                            onClick={() => navigate(`/portal/courses/${grp.course_id || crs?.id}/groups/${grp.id}`)}
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: 6,
                              padding: '0.5rem 1rem', background: 'var(--cream)', border: '1px solid var(--border)',
                              borderRadius: 8, fontSize: '0.8rem', fontWeight: 700, color: 'var(--navy)',
                              cursor: 'pointer', fontFamily: 'inherit'
                            }}
                          >
                            <ExternalLink size={13} />
                            {tr.goToGroup}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB: Placement Exams */}
          {activeTab === 'exams' && (
            <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
              {exams.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--ink-light)' }}>
                  <ClipboardList size={36} style={{ marginBottom: 12, opacity: 0.3 }} />
                  <p>{tr.noExams}</p>
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--cream)' }}>
                      {tr.examHeaders.map(h => (
                        <th key={h} style={{ padding: '0.85rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 600, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap', fontFamily: 'var(--font-ui)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {exams.map((exam, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.9rem 1rem' }}>
                          <span style={{ background: `${LANG_COLORS[exam.subject_language] || 'var(--gold)'}10`, border: `1px solid ${LANG_COLORS[exam.subject_language] || 'var(--gold)'}30`, color: LANG_COLORS[exam.subject_language] || 'var(--gold)', padding: '3px 10px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 600 }}>
                            {tr.langMap[exam.subject_language] || exam.subject_language}
                          </span>
                        </td>
                        <td style={{ padding: '0.9rem 1rem' }}>
                          <span style={{ background: 'var(--cream)', border: '1px solid var(--border)', color: 'var(--gold)', padding: '3px 10px', borderRadius: 100, fontWeight: 800, fontSize: '0.85rem' }}>
                            {exam.final_level || exam.current_level || '—'}
                          </span>
                        </td>
                        <td style={{ padding: '0.9rem 1rem', fontFamily: 'monospace', color: 'var(--ink)' }}>
                          {exam.score != null ? `${exam.score}/${exam.total_questions || '?'}` : '—'}
                        </td>
                        <td style={{ padding: '0.9rem 1rem', fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--gold)' }}>
                          {exam.certificate_code || '—'}
                        </td>
                        <td style={{ padding: '0.9rem 1rem' }}>
                          {exam.is_completed
                            ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#16a34a', fontSize: '0.8rem' }}><CheckCircle size={13} /> {tr.completed}</span>
                            : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#d97706', fontSize: '0.8rem' }}><Clock size={13} /> {tr.inProgress}</span>
                          }
                        </td>
                        <td style={{ padding: '0.9rem 1rem', color: 'var(--ink-light)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                          {new Date(exam.created_at).toLocaleString(tr.dateLocale, { dateStyle: 'medium', timeStyle: 'short' })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* TAB: Teacher Academic Evaluations */}
          {activeTab === 'evaluations' && (
            <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--navy)' }}>
                  {tr.evaluationsTitle(evaluations.length)}
                </h3>
              </div>

              {evaluations.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--ink-light)', background: 'var(--cream)', borderRadius: 12 }}>
                  <Award size={36} style={{ marginBottom: 8, opacity: 0.3, color: 'var(--gold)' }} />
                  <p style={{ margin: 0, fontWeight: 700 }}>
                    {tr.noEvaluations}
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {evaluations.map(ev => {
                    const canEdit = isAdmin || (userIsTeacher && (ev.teacher_id === profile?.id || !ev.teacher_id));
                    return (
                      <div
                        key={ev.id}
                        style={{
                          background: 'var(--cream)', border: '1px solid var(--border)',
                          borderRadius: 12, padding: '1.25rem'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                          <div>
                            <strong style={{ fontSize: '0.95rem', color: 'var(--navy)' }}>
                              {ev.academy_teachers?.full_name || (isRtl ? 'الأستاذ المحاضر' : 'Teacher')}
                            </strong>
                            {ev.course_groups?.group_name && (
                              <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginRight: 8, marginLeft: 8 }}>
                                • {ev.course_groups.group_name} {ev.course_groups.courses?.title_ar ? `(${ev.course_groups.courses.title_ar})` : ''}
                              </span>
                            )}
                            {ev.is_visible_to_student === false && !isStudent && (
                              <span style={{ fontSize: '0.72rem', background: 'rgba(239,68,68,0.1)', color: '#dc2626', padding: '2px 6px', borderRadius: 4, fontWeight: 700, marginInlineStart: 6 }}>
                                {isRtl ? '🔒 مخفي عن الطالب' : '🔒 Hidden from student'}
                              </span>
                            )}
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ display: 'flex', gap: 2, direction: 'ltr' }}>
                              {[1, 2, 3, 4, 5].map(s => (
                                <Star
                                  key={s}
                                  size={14}
                                  color={s <= ev.overall_rating ? '#eab308' : '#cbd5e1'}
                                  fill={s <= ev.overall_rating ? '#eab308' : 'none'}
                                />
                              ))}
                            </div>
                            <span style={{ fontSize: '0.75rem', color: 'var(--ink-light)' }}>
                              {new Date(ev.created_at).toLocaleDateString(tr.dateLocale)}
                            </span>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedEvalForModal(ev);
                                  setShowEvalModal(true);
                                }}
                                style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 4,
                                  padding: '4px 8px', background: 'var(--white)',
                                  border: '1px solid var(--border)', borderRadius: 6,
                                  fontSize: '0.75rem', fontWeight: 600, color: 'var(--navy)',
                                  cursor: 'pointer'
                                }}
                              >
                                <Edit2 size={12} /> {tr.editEvalBtn}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Competency badges */}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                          {[
                            { label: tr.evalComprehension, score: ev.rating_comprehension },
                            { label: tr.evalParticipation, score: ev.rating_participation },
                            { label: tr.evalDiscipline, score: ev.rating_discipline },
                            { label: tr.evalHomework, score: ev.rating_homework },
                          ].filter(c => c.score).map((c, idx) => (
                            <span key={idx} style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 6, padding: '2px 8px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <span style={{ color: 'var(--ink-muted)' }}>{c.label}:</span>
                              <span style={{ fontWeight: 800, color: 'var(--gold)' }}>{c.score}/5 ★</span>
                            </span>
                          ))}
                        </div>

                        {/* Strengths & Improvement */}
                        {(ev.strengths || ev.areas_for_improvement) && (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, marginTop: 10 }}>
                            {ev.strengths && (
                              <div style={{ background: '#fff', border: '1px solid #bbf7d0', borderRadius: 8, padding: '0.65rem 0.85rem', fontSize: '0.82rem' }}>
                                <strong style={{ color: '#16a34a', display: 'block', marginBottom: 2 }}>
                                  {tr.evalStrengths}
                                </strong>
                                <span style={{ color: 'var(--ink)' }}>{ev.strengths}</span>
                              </div>
                            )}
                            {ev.areas_for_improvement && (
                              <div style={{ background: '#fff', border: '1px solid #fef08a', borderRadius: 8, padding: '0.65rem 0.85rem', fontSize: '0.82rem' }}>
                                <strong style={{ color: '#ca8a04', display: 'block', marginBottom: 2 }}>
                                  {tr.evalGrowth}
                                </strong>
                                <span style={{ color: 'var(--ink)' }}>{ev.areas_for_improvement}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {ev.recommendation && (
                          <div style={{ marginTop: 10, background: '#fff', border: '1px solid var(--border)', borderRadius: 8, padding: '0.65rem 0.85rem', fontSize: '0.82rem' }}>
                            <strong style={{ color: 'var(--navy)', display: 'block', marginBottom: 2 }}>
                              {tr.evalRecommendation}
                            </strong>
                            <span style={{ color: 'var(--navy)' }}>{ev.recommendation}</span>
                          </div>
                        )}

                        {/* Internal notes (only visible if user is not student) */}
                        {ev.internal_notes && !isStudent && (
                          <div style={{ marginTop: 8, background: 'rgba(239,68,68,0.05)', border: '1px dashed #fca5a5', borderRadius: 6, padding: '0.5rem 0.75rem', fontSize: '0.78rem' }}>
                            <strong style={{ color: '#dc2626', display: 'block' }}>
                              {tr.evalInternalNotes}
                            </strong>
                            <span style={{ color: 'var(--ink-muted)' }}>{ev.internal_notes}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB: Notes */}
          {activeTab === 'notes' && (
            <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
              {editing ? (
                <textarea
                  rows={8}
                  value={editForm.notes || ''}
                  onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))}
                  style={{ width: '100%', boxSizing: 'border-box', padding: '0.75rem 1rem', background: 'var(--cream)', border: '1px solid var(--gold)', borderRadius: 8, color: 'var(--ink)', fontSize: '0.9rem', outline: 'none', lineHeight: 1.7, resize: 'vertical', fontFamily: 'inherit' }}
                  placeholder={tr.notesPlaceholder}
                />
              ) : (
                <p style={{ color: student.notes ? 'var(--ink)' : 'var(--ink-light)', lineHeight: 1.7, margin: 0, fontStyle: student.notes ? 'normal' : 'italic' }}>
                  {student.notes || tr.noNotes}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {/* ── COURSE ENROLLMENT PICKER MODAL ── */}
      {showEnrollPicker && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,19,38,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 640, maxHeight: '88vh', display: 'flex', flexDirection: 'column', boxShadow: 'var(--shadow-md)', overflow: 'hidden' }}>
            {/* Modal header */}
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)', fontSize: '1.05rem' }}>{tr.enrollModalTitle}</h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{tr.enrollModalSub(student.student_name)}</p>
              </div>
              <button onClick={() => setShowEnrollPicker(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)' }}><X size={20} /></button>
            </div>

            {/* Search */}
            <div style={{ padding: '0.85rem 1.5rem', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', [isRtl ? 'right' : 'left']: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-light)' }} />
                <input
                  type="text"
                  placeholder={tr.searchPlaceholder}
                  value={groupSearch}
                  onChange={e => setGroupSearch(e.target.value)}
                  style={{ width: '100%', boxSizing: 'border-box', padding: isRtl ? '0.6rem 2.3rem 0.6rem 0.9rem' : '0.6rem 0.9rem 0.6rem 2.3rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', fontSize: '0.875rem', fontFamily: 'inherit', outline: 'none' }}
                />
              </div>
            </div>

            {/* Groups list */}
            <div style={{ overflowY: 'auto', flex: 1, padding: '0.75rem 1.5rem' }}>
              {openGroups.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--ink-light)' }}>
                  <BookMarked size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
                  <p style={{ margin: 0 }}>{tr.noGroups}</p>
                </div>
              ) : (
                openGroups
                  .filter(g => {
                    if (!groupSearch.trim()) return true;
                    const q = groupSearch.toLowerCase();
                    return g.group_name?.toLowerCase().includes(q) || g.courses?.title_ar?.toLowerCase().includes(q) || g.courses?.title_en?.toLowerCase().includes(q);
                  })
                  .map(g => {
                    const done = enrollSuccess === g.id;
                    const busy = enrolling === g.id;
                    const pct = g.max_students > 0 ? Math.round((g.enrolled_count || 0) / g.max_students * 100) : 0;
                    const DAYS = tr.days;
                    return (
                      <div key={g.id} style={{ background: done ? 'rgba(22,163,74,0.05)' : 'var(--cream)', border: `1px solid ${done ? 'rgba(22,163,74,0.3)' : 'var(--border)'}`, borderRadius: 12, padding: '1rem', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '0.95rem', marginBottom: 2 }}>
                            {lang === 'en' ? (g.courses?.title_en || g.courses?.title_ar || 'Course') : lang === 'fr' ? (g.courses?.title_fr || g.courses?.title_en || g.courses?.title_ar || 'Cours') : (g.courses?.title_ar || 'كورس')}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                            {g.group_name}
                            {g.academy_teachers?.full_name && <span> · {g.academy_teachers.full_name}</span>}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink-light)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                            {g.days_of_week?.length > 0 && <span>{g.days_of_week.map(d => DAYS[d] || d).join(isRtl ? '، ' : ', ')}{g.session_time ? ` ${g.session_time.slice(0,5)}` : ''}</span>}
                            {g.start_date && <span>{tr.startDate} {new Date(g.start_date).toLocaleDateString(tr.dateLocale)}</span>}
                            {(() => {
                              const pInfo = resolveStudentPrice(g, g.courses, student?.date_of_birth, lang);
                              const grpP = parseGroupPricing(g, g.courses);
                              const cur = g.currency || (lang === 'ar' ? 'د.ج' : 'DZD');
                              if (grpP.pricingMode === 'age_tiered') {
                                return (
                                  <span style={{ fontWeight: 700, color: 'var(--gold)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <span>{pInfo.badgeText}:</span>
                                    <strong>{pInfo.applicablePrice.toLocaleString()} {cur}</strong>
                                  </span>
                                );
                              }
                              return g.price > 0 ? <span style={{ fontWeight: 700, color: 'var(--gold)' }}>{parseFloat(g.price).toLocaleString()} {cur}</span> : null;
                            })()}
                          </div>
                          {/* Capacity bar */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                            <div style={{ flex: 1, height: 5, background: '#e5e7eb', borderRadius: 100, overflow: 'hidden' }}>
                              <div style={{ width: `${pct}%`, height: '100%', background: pct >= 100 ? '#ef4444' : pct >= 80 ? '#f59e0b' : '#16a34a', borderRadius: 100 }} />
                            </div>
                            <span style={{ fontSize: '0.72rem', color: 'var(--ink-light)', whiteSpace: 'nowrap' }}>{g.enrolled_count || 0}/{g.max_students}</span>
                          </div>
                        </div>
                        <button
                          onClick={() => !done && handleEnrollInGroup(g)}
                          disabled={done || busy || pct >= 100}
                          style={{
                            padding: '0.55rem 1.1rem', borderRadius: 8, border: 'none', cursor: done || pct >= 100 ? 'default' : 'pointer',
                            fontFamily: 'inherit', fontWeight: 700, fontSize: '0.82rem', flexShrink: 0,
                            background: done ? 'rgba(22,163,74,0.1)' : pct >= 100 ? '#f1f5f9' : 'var(--gold)',
                            color: done ? '#16a34a' : pct >= 100 ? '#94a3b8' : '#fff',
                            opacity: busy ? 0.7 : 1,
                          }}
                        >
                          {done ? (
                            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><CheckCircle size={14} /> {tr.enrolled}</span>
                          ) : pct >= 100 ? tr.full : busy ? tr.enrollingText : tr.enroll}
                        </button>
                      </div>
                    );
                  })
              )}
            </div>

            <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: isRtl ? 'flex-start' : 'flex-end', flexShrink: 0 }}>
              <button onClick={() => setShowEnrollPicker(false)} style={{ padding: '0.6rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem' }}>{tr.close}</button>
            </div>
          </div>
        </div>
      )}

      {/* ── ID CARD LIGHTBOX ── */}
      {idCardLightbox && (student.id_card_url || idCardPreview) && (() => {
        const src = idCardPreview && !idCardPreview.startsWith('pdf:') ? idCardPreview : student.id_card_url;
        if (!src || isPdfUrl(src)) return null;
        return (
          <div
            onClick={() => setIdCardLightbox(false)}
            style={{ position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(0,0,0,0.88)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', cursor: 'zoom-out' }}
          >
            <img
              src={src}
              alt={tr.idCard}
              style={{ maxWidth: '92vw', maxHeight: '92vh', objectFit: 'contain', borderRadius: 10, boxShadow: '0 10px 50px rgba(0,0,0,0.7)' }}
              onClick={ev => ev.stopPropagation()}
            />
            <button
              onClick={() => setIdCardLightbox(false)}
              style={{ position: 'absolute', top: 16, right: 16, background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%', width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff' }}
            >
              <X size={20} />
            </button>
            <a
              href={src}
              download
              onClick={ev => ev.stopPropagation()}
              style={{ position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.55rem 1.25rem', background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 9, color: '#fff', fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}
            >
              <Download size={15} /> {tr.downloadImg}
            </a>
          </div>
        );
      })()}

      {/* ── SET / RESET STUDENT PASSWORD MODAL ── */}
      {showPasswordModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1200,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(3px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}>
          <div style={{
            background: 'var(--white)', border: '1px solid var(--border)',
            borderRadius: 16, width: '100%', maxWidth: 460, padding: '1.75rem',
            boxShadow: '0 20px 40px rgba(0,0,0,0.2)', direction: tr.dir, textAlign: isRtl ? 'right' : 'left'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 36, height: 36, borderRadius: 9, background: 'rgba(196,149,42,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gold)' }}>
                  <Key size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
                    {lang === 'ar' ? 'تعيين كلمة مرور بوابة الطالب' : 'Student Portal Password'}
                  </h3>
                  <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                    {student.student_name}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowPasswordModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)', fontSize: '1.2rem', padding: 4 }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleResetStudentPassword}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ background: 'rgba(196,149,42,0.06)', border: '1px solid rgba(196,149,42,0.2)', borderRadius: 10, padding: '0.85rem', fontSize: '0.82rem', color: 'var(--ink)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontWeight: 800, color: 'var(--navy)' }}>
                      {lang === 'ar' ? 'رمز الطالب لتسجيل الدخول:' : 'Student Login Code:'}
                    </span>
                    <span style={{ background: 'var(--navy)', color: '#fff', padding: '2px 8px', borderRadius: 6, fontWeight: 800, fontFamily: 'monospace' }}>
                      {student.student_code || 'STU-1001'}
                    </span>
                  </div>
                  <div style={{ color: 'var(--ink-muted)', fontSize: '0.75rem', lineHeight: 1.5 }}>
                    {lang === 'ar'
                      ? 'يستخدم الطالب هذا الرمز وكلمة المرور للدخول إلى الغرف الافتراضية والكتب.'
                      : 'The student will enter this code and password to enter virtual rooms and study materials.'}
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--navy)' }}>
                      {lang === 'ar' ? 'كلمة المرور الجديدة *' : 'New Password *'}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const randomPass = 'Student@' + Math.floor(1000 + Math.random() * 9000);
                        setNewPassword(randomPass);
                        setShowNewPassword(true);
                      }}
                      style={{
                        background: 'none', border: 'none', color: 'var(--gold)',
                        fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', padding: 0
                      }}
                    >
                      ⚡ {lang === 'ar' ? 'توليد كلمة مقترحة' : 'Generate password'}
                    </button>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      style={{
                        width: '100%',
                        padding: isRtl ? '0.65rem 2.4rem 0.65rem 0.75rem' : '0.65rem 0.75rem 0.65rem 2.4rem',
                        borderRadius: 8, border: '1px solid var(--border)',
                        boxSizing: 'border-box', fontSize: '0.9rem', outline: 'none'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      tabIndex={-1}
                      style={{
                        position: 'absolute',
                        left: isRtl ? 'auto' : 8,
                        right: isRtl ? 8 : 'auto',
                        top: '50%', transform: 'translateY(-50%)',
                        background: 'none', border: 'none', color: 'var(--ink-muted)', cursor: 'pointer',
                        padding: 4, display: 'flex', alignItems: 'center'
                      }}
                    >
                      {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                  <button
                    type="submit"
                    disabled={resettingPassword}
                    style={{
                      flex: 1, padding: '0.65rem', borderRadius: 8,
                      background: 'var(--gold)', color: '#fff', border: 'none',
                      fontWeight: 800, fontSize: '0.85rem', cursor: resettingPassword ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
                    }}
                  >
                    {resettingPassword && <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} />}
                    {resettingPassword ? (lang === 'ar' ? 'جاري التحديث...' : 'Saving...') : (lang === 'ar' ? 'حفظ وتفعيل الدخول' : 'Save & Activate Login')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPasswordModal(false)}
                    style={{ padding: '0.65rem 1.25rem', borderRadius: 8, background: 'var(--cream)', border: '1px solid var(--border)', cursor: 'pointer' }}
                  >
                    {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── PRINT STUDENT ACCESS SLIP MODAL ── */}
      {showPrintSlip && (
        <div
          className="no-print-bg student-slip-backdrop"
          style={{
            position: 'fixed', inset: 0, zIndex: 1200,
            background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(3px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
          }}
        >
          <div
            className="student-slip-dialog"
            style={{
              background: '#fff', borderRadius: 16, width: '100%', maxWidth: 460,
              overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.25)',
              direction: 'rtl', textAlign: 'right'
            }}
          >
            {/* Printable Card Area */}
            <div
              id="student-login-card"
              className="printable-student-slip"
              style={{ padding: '2rem 1.75rem', background: '#fff' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '2.5px solid var(--gold)', paddingBottom: '0.85rem', marginBottom: '1.25rem' }}>
                <div>
                  <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.2rem', fontWeight: 900, fontFamily: 'var(--font-display)' }}>
                    مركز هارنغتون هاوس للغات
                  </h3>
                  <p style={{ margin: '3px 0 0', color: '#475569', fontSize: '0.8rem', fontWeight: 700 }}>
                    بطاقة بيانات دخول الطالب للغرف الافتراضية
                  </p>
                </div>
                <div style={{ width: 48, height: 48, borderRadius: 10, overflow: 'hidden', background: '#f8fafc', border: '1px solid #cbd5e1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <img src="/2.png" alt="Logo" style={{ width: '85%', height: '85%', objectFit: 'contain' }} />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', background: '#f8fafc', borderRadius: 12, padding: '1.25rem', border: '1.5px solid #cbd5e1', marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', color: '#1e293b', fontWeight: 800 }}>اسم الطالب:</span>
                  <strong style={{ fontSize: '1rem', color: '#002147', fontWeight: 900 }}>{student.student_name}</strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px dashed #cbd5e1', paddingTop: '0.65rem' }}>
                  <span style={{ fontSize: '0.85rem', color: '#1e293b', fontWeight: 800 }}>رمز الطالب (Student Code):</span>
                  <span style={{ background: '#002147', color: '#fff', padding: '4px 12px', borderRadius: 6, fontWeight: 900, fontSize: '0.98rem', fontFamily: 'monospace', letterSpacing: '0.05em' }}>
                    {student.student_code || 'STU-1001'}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px dashed #cbd5e1', paddingTop: '0.65rem' }}>
                  <span style={{ fontSize: '0.85rem', color: '#1e293b', fontWeight: 800 }}>كلمة المرور المؤقتة:</span>
                  <span style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #f59e0b', padding: '4px 12px', borderRadius: 6, fontWeight: 900, fontSize: '0.95rem', fontFamily: 'monospace' }}>
                    {lastPassword || (student.auth_user_id ? 'مسجلة مسبقاً' : 'لم تُحدد بعد')}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px dashed #cbd5e1', paddingTop: '0.65rem' }}>
                  <span style={{ fontSize: '0.8rem', color: '#1e293b', fontWeight: 800 }}>رابط الدخول:</span>
                  <span style={{ fontSize: '0.8rem', color: '#0284c7', direction: 'ltr', fontWeight: 800, fontFamily: 'monospace' }}>
                    {window.location.origin}/portal/login
                  </span>
                </div>
              </div>

              <div style={{ fontSize: '0.78rem', color: '#713f12', lineHeight: 1.6, background: '#fef9c3', border: '1.5px solid #facc15', borderRadius: 8, padding: '0.75rem 0.95rem' }}>
                💡 <strong>تعليمات:</strong> أدخل رمز الطالب في خانة تسجيل الدخول وكلمة المرور للوصول إلى حصصك، ملفاتك، والتواصل مع أساتذتك.
              </div>
            </div>

            {/* Modal actions */}
            <div className="no-print" style={{ display: 'flex', gap: 8, padding: '1rem 1.75rem', background: '#f1f5f9', borderTop: '1px solid #e2e8f0' }}>
              <button
                type="button"
                onClick={handlePrintStudentSlip}
                style={{
                  flex: 1, padding: '0.65rem', borderRadius: 8, background: 'var(--navy)',
                  color: '#fff', border: 'none', fontWeight: 800, fontSize: '0.88rem', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  boxShadow: '0 2px 8px rgba(0,33,71,0.25)'
                }}
              >
                <Printer size={16} /> طباعة البطاقة (صفحة واحدة واضحة)
              </button>

              <button
                type="button"
                onClick={() => {
                  const text = `بيانات دخول الطالب لمعهد هارنغتون هاوس:\nالطالب: ${student.student_name}\nرمز الدخول: ${student.student_code || 'STU-1001'}\nكلمة المرور: ${lastPassword || 'مسجلة'}\nرابط البوابة: ${window.location.origin}/portal/login`;
                  navigator.clipboard.writeText(text);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2500);
                }}
                style={{
                  padding: '0.65rem 1rem', borderRadius: 8, background: '#fff',
                  border: '1px solid #cbd5e1', color: 'var(--navy)', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 5
                }}
              >
                {copied ? <Check size={14} color="#16a34a" /> : <Copy size={14} />}
                {copied ? 'تم النسخ' : 'نسخ'}
              </button>

              <button
                type="button"
                onClick={() => setShowPrintSlip(false)}
                style={{ padding: '0.65rem 1rem', borderRadius: 8, background: '#fff', border: '1px solid #cbd5e1', cursor: 'pointer', fontWeight: 600 }}
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── OFFICIAL REFUND VOUCHER MODAL (سند إرجاع مالي رسمي) ── */}
      {selectedRefundVoucher && (
        <div className="no-print-bg" style={{
          position: 'fixed', inset: 0, zIndex: 1200,
          background: 'rgba(0,19,38,0.65)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
          direction: isRtl ? 'rtl' : 'ltr', fontFamily: "'Cairo','Segoe UI',sans-serif",
          overflowY: 'auto'
        }}>
          <style>{`
            @media print {
              body * { visibility: hidden !important; }
              .printable-refund-container, .printable-refund-container * { visibility: visible !important; }
              .printable-refund-container {
                position: fixed !important;
                left: 50% !important;
                top: 50% !important;
                transform: translate(-50%, -50%) !important;
                width: 100% !important;
                max-width: 500px !important;
                box-shadow: none !important;
                border: 2px solid #002147 !important;
                margin: 0 !important;
                padding: 20px !important;
              }
              .no-print { display: none !important; }
            }
          `}</style>
          <div className="printable-receipt-container printable-refund-container" style={{
            background: '#ffffff', borderRadius: 16, width: '100%', maxWidth: 510,
            maxHeight: '92vh', overflowY: 'auto',
            padding: '1.25rem 1.5rem', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)', border: '2px solid var(--navy)',
            fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)',
            position: 'relative'
          }}>
            {/* Quick Close Button */}
            <button
              type="button"
              className="no-print"
              onClick={() => setSelectedRefundVoucher(null)}
              style={{
                position: 'absolute', top: 12, [isRtl ? 'left' : 'right']: 12,
                background: 'var(--cream)', border: '1px solid var(--border)',
                borderRadius: '50%', width: 28, height: 28,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', color: 'var(--ink-muted)'
              }}
              title={tr.voucherCloseBtn}
            >
              <X size={15} />
            </button>

            {/* Header */}
            <div style={{ textAlign: 'center', borderBottom: '2px solid var(--gold)', paddingBottom: '0.65rem', marginBottom: '0.75rem' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--gold)', letterSpacing: 1.2, textTransform: 'uppercase' }}>
                HARRINGTON HOUSE LANGUAGE INSTITUTE
              </div>
              <h2 style={{ margin: '3px 0 0', color: 'var(--navy)', fontSize: '1.15rem', fontWeight: 800 }}>
                {tr.instituteOfficialName}
              </h2>
              <div style={{ display: 'inline-block', marginTop: 6, padding: '3px 12px', borderRadius: 100, background: 'rgba(139,92,246,0.1)', color: '#7c3aed', fontWeight: 800, fontSize: '0.8rem', border: '1px solid rgba(139,92,246,0.25)' }}>
                {tr.refundVoucherTitle} {selectedRefundVoucher.refund_number}
              </div>
            </div>

            {/* Receipt Info */}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: '0.65rem' }}>
              <span>{tr.voucherDateLabel} <strong>{new Date(selectedRefundVoucher.created_at).toLocaleDateString(tr.dateLocale)}</strong></span>
              <span>{tr.voucherOrigReceipt} <strong>{selectedRefundVoucher.original_receipt}</strong></span>
            </div>

            {/* Details Box */}
            <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '0.75rem 0.95rem', marginBottom: '0.75rem', fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.voucherRefundTo}</span>
                <strong style={{ color: 'var(--navy)' }}>{selectedRefundVoucher.student_name}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.voucherPhone}</span>
                <span style={{ direction: 'ltr', fontWeight: 600 }}>{selectedRefundVoucher.student_phone || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.voucherForCourse}</span>
                <strong style={{ color: 'var(--navy)' }}>{selectedRefundVoucher.course_name}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed var(--border)', paddingTop: 5 }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.voucherPreviouslyPaid}</span>
                <span>{selectedRefundVoucher.amount_previously_paid.toLocaleString()} {selectedRefundVoucher.currency}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(139,92,246,0.1)', padding: '5px 8px', borderRadius: 6 }}>
                <span style={{ color: '#6d28d9', fontWeight: 700 }}>{tr.voucherRefundAmount}</span>
                <strong style={{ color: '#7c3aed', fontSize: '1.05rem' }}>
                  {selectedRefundVoucher.refund_amount.toLocaleString()} {selectedRefundVoucher.currency} {tr.voucherFullAmountNote}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: 1 }}>
                <span>{tr.voucherMethod} <strong>{selectedRefundVoucher.payment_method}</strong></span>
                <span>{tr.voucherStaff} <strong>{selectedRefundVoucher.refunded_by}</strong></span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: 1 }}>
                {tr.voucherReason} <strong>{selectedRefundVoucher.reason}</strong>
              </div>
            </div>

            {/* Official Stamps & Signatures */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem', marginTop: '0.75rem', textAlign: 'center', fontSize: '0.75rem' }}>
              <div>
                <span style={{ display: 'block', color: 'var(--ink-muted)', fontWeight: 700, marginBottom: '1.25rem' }}>
                  {tr.voucherStudentAck}
                </span>
                <span style={{ borderTop: '1px dotted var(--ink-light)', paddingTop: 3, width: '85%', margin: '0 auto', display: 'block' }}>
                  {selectedRefundVoucher.student_name}
                </span>
              </div>

              <div>
                <span style={{ display: 'block', color: 'var(--ink-muted)', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {tr.voucherInstituteSeal}
                </span>
                <div style={{ width: 56, height: 56, border: '2px dashed var(--gold)', borderRadius: '50%', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gold)', fontWeight: 800, fontSize: '0.58rem', transform: 'rotate(-10deg)' }}>
                  HARRINGTON<br />SEAL
                </div>
              </div>
            </div>

            {/* Buttons (Hidden when printing) */}
            <div className="no-print" style={{ display: 'flex', gap: 8, justifyContent: 'center', borderTop: '1px solid var(--border)', paddingTop: '0.85rem', marginTop: '0.85rem' }}>
              <button
                type="button"
                onClick={() => window.print()}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.6rem 1.4rem', background: '#7c3aed', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem', boxShadow: '0 2px 8px rgba(124,58,237,0.25)' }}
              >
                <Printer size={15} /> {tr.voucherPrintBtn}
              </button>
              <button
                type="button"
                onClick={() => setSelectedRefundVoucher(null)}
                style={{ padding: '0.6rem 1.1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, color: 'var(--ink)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem' }}
              >
                {tr.voucherCloseBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── TEACHER EVALUATION MODAL (EDIT INLINE) ── */}
      {showEvalModal && selectedEvalForModal && (
        <StudentEvaluationModal
          isOpen={showEvalModal}
          onClose={() => {
            setShowEvalModal(false);
            setSelectedEvalForModal(null);
          }}
          student={{
            id: student.id,
            studentId: student.id,
            student_name: student.student_name,
            groupId: selectedEvalForModal.group_id,
            group_id: selectedEvalForModal.group_id,
            courseId: selectedEvalForModal.course_id,
            course_id: selectedEvalForModal.course_id
          }}
          teacherId={selectedEvalForModal.teacher_id || profile?.id}
          existingEvaluation={selectedEvalForModal}
          onSave={async (payload) => {
            await saveStudentEvaluationPayload(payload);
            const evals = await getStudentEvaluationsHistory(id, false);
            setEvaluations(evals || []);
          }}
        />
      )}
    </div>
  );
}
