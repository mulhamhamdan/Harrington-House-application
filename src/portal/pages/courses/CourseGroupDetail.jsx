import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useParams, useNavigate } from 'react-router-dom';
import {
  fetchCourseGroupDetail,
  fetchGroupEnrollmentsFull,
  fetchOtherGroupsForCourse,
  updateCourseGroupEnrolledCount,
  updateCourseGroup,
} from '../../repositories/courseRepository';
import {
  searchStudents,
  findStudentByPhone,
  createStudent,
  updateStudent,
  updateStudentStatus,
  createEnrollment,
  updateEnrollmentStatus,
  updateEnrollmentRefund,
  updateEnrollmentExamScore,
  updateEnrollment,
  adminSetStudentAccount,
  checkDuplicateEnrollment,
} from '../../repositories/studentRepository';
import {
  generateStudentSimplePassword,
  generateStudentLoginEmail,
  getStudentReceiptWhatsAppMessage,
  printStudentAccessSlip,
  printReceiptIframe,
} from '../../utils/studentAccessSlip';
import {
  fetchAttendanceForDate,
  fetchGroupAttendanceHistory,
  deleteAttendanceForDate,
  insertAttendanceRecords,
  fetchEnrollmentAttendance,
  updateEnrollmentStats,
  fetchStudentGroupAttendance,
} from '../../repositories/attendanceRepository';
import {
  createAcademyPayment,
  createAcademyExpense,
} from '../../repositories/financeRepository';
import { useStudentEvaluations } from '../../hooks/useStudentEvaluations';
import StudentEvaluationModal from '../../components/evaluations/StudentEvaluationModal';
import {
  ChevronLeft, ChevronRight, Plus, Users, Calendar, DollarSign, Check, X, Search,
  UserCheck, Edit2, Receipt, Printer, Bell, AlertTriangle, Clock,
  AlertCircle, CheckCircle2, Phone, CreditCard, Filter,
  ClipboardCheck, Award, FileText, CheckCircle, XCircle, AlertOctagon,
  Sparkles, Save, ShieldAlert, CheckSquare, RefreshCw,
  Upload, Image, Eye, Trash2, Mail, MapPin, Download,
  RotateCcw, ArrowRightLeft, Lock, ShieldCheck, Video, Star,
  MessageCircle, Copy, Key
} from 'lucide-react';
import ScheduleSlotsEditor from '../../components/scheduling/ScheduleSlotsEditor';
import ClassroomSelector from '../../components/courses/ClassroomSelector';
import { DAYS_KEY_MAP } from '../../utils/scheduleConflictEngine';
import {
  ABSENCE_LIMIT,
  PASSING_GRADE,
  calculateCertificateEligibility,
  getAbsenceStatus,
  getTardinessStatus
} from '../../utils/attendanceEngine';
import CourseCertificateModal from '../../components/courses/CourseCertificateModal';
import {
  calculateStudentAge,
  parseGroupPricing,
  serializeGroupPricing,
  resolveStudentPrice
} from '../../utils/groupPricingEngine';
import { uploadStudentIdCard, isPdfUrl, fileToBase64 } from '../../utils/studentStorageEngine';

const DAYS_I18N = {
  ar: { sunday: 'الأحد', monday: 'الاثنين', tuesday: 'الثلاثاء', wednesday: 'الأربعاء', thursday: 'الخميس', friday: 'الجمعة', saturday: 'السبت' },
  en: { sunday: 'Sunday', monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday' },
  fr: { sunday: 'Dimanche', monday: 'Lundi', tuesday: 'Mardi', wednesday: 'Mercredi', thursday: 'Jeudi', friday: 'Vendredi', saturday: 'Samedi' },
};
const DAYS_AR = DAYS_I18N.ar;
const DAYS_ALL = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const ENROLL_STATUS_I18N = {
  ar: { pending: 'بانتظار التأكيد', confirmed: 'مؤكد', refunded: 'مسترد بالكامل', cancelled: 'مسترد بالكامل' },
  en: { pending: 'Pending Confirmation', confirmed: 'Confirmed', refunded: 'Fully Refunded', cancelled: 'Cancelled' },
  fr: { pending: 'En attente', confirmed: 'Confirmé', refunded: 'Remboursé intégralement', cancelled: 'Annulé' },
};
const ENROLL_STATUS = ENROLL_STATUS_I18N.ar;
const ENROLL_COLORS = { pending: '#f59e0b', confirmed: '#16a34a', refunded: '#8b5cf6', cancelled: '#8b5cf6' };

const PAY_STATUS_I18N = {
  ar: { unpaid: 'لم يُدفع بعد', partial: 'دفع جزئي', paid: 'مدفوع بالكامل', refunded: 'مسترد بالكامل' },
  en: { unpaid: 'Unpaid', partial: 'Partial Payment', paid: 'Paid in Full', refunded: 'Fully Refunded' },
  fr: { unpaid: 'Non payé', partial: 'Paiement partiel', paid: 'Payé intégralement', refunded: 'Remboursé intégralement' },
};
const PAY_STATUS = PAY_STATUS_I18N.ar;

const GROUP_DETAIL_I18N = {
  ar: {
    loading: 'جاري التحميل...',
    notFound: 'لم يُعثر على المجموعة',
    coursesBreadcrumb: 'الكورسات',
    courseDefault: 'الكورس',
    teacherPrefix: 'المعلم:',
    editGroupBtn: 'تعديل المجموعة والمعلم',
    enrollStudentBtn: 'تسجيل طالب جديد',
    weeklySchedule: 'مواعيد الحصص الأسبوعية',
    days: 'الأيام',
    time: 'الوقت',
    startDate: 'البداية',
    endDate: 'النهاية',
    location: 'المكان',
    sessionDuration: 'مدة الحصة',
    totalSessions: 'عدد الحصص',
    totalHours: 'إجمالي الساعات',
    price: 'السعر',
    registrationFee: 'رسوم التسجيل',
    free: 'مجاني',
    hoursUnit: 'ساعة',
    capacity: 'سعة المجموعة',
    seatsRatio: (count, max, pct) => `${count} / ${max} مقعد (${pct}%)`,
    quorumWaitingTitle: (count, min) => `الفوج في انتظار اكتمال النصاب الأدنى (${count} من ${min} طلاب كحد أدنى)`,
    quorumWaitingFinanceDesc: 'لم تنطلق الحصص رسمياً بعد. في حال رغبة الطالب بالإلغاء يحق له استرداد الرسوم كاملة (100%) أو التحويل لفوج آخر مكتمل.',
    quorumWaitingTeacherDesc: 'لم تنطلق الحصص رسمياً بعد. الفوج في انتظار تسجيل الحد الأدنى من الطلاب لتحديد موعد انطلاق الحصص.',
    quorumWaitingFinanceBadge: 'الاسترداد والتحويل متاح',
    quorumWaitingTeacherBadge: '⏳ بانتظار اكتمال النصاب',
    quorumReachedTitle: (count, min) => `الفوج مكتمل النصاب وجاهز للانطلاق (${count} طالب مسجل — الحد الأدنى: ${min})`,
    quorumReachedFinanceDesc: 'تم استيفاء النصاب المطلوب. تنبيه: بمجرد حضور الطالب أول حصة بعد انطلاق الفوج، تصبح الرسوم نهائية وغير قابلة للاسترداد وفق سياسة المعهد.',
    quorumReachedTeacherDesc: 'تم استيفاء النصاب المطلوب وجاهز لانطلاق الحصص الأكاديمية وفق الجدول المعتمد.',
    quorumReachedBadge: '🟢 مكتمل النصاب',
    tabStudentsFinances: 'الطلاب والماليات',
    tabStudents: 'الطلاب',
    tabAttendance: 'تحضير الحصص والغياب',
    tabExams: 'الامتحان النهائي والشهادات',
    alarmBannerTitle: (total) => `منبه مستحقات الدفع المجدولة (${total} طالب بحاجة لمتابعة)`,
    alarmOverdueNotice: (n) => `⚠️ ${n} طالب تجاوزوا الموعد المحدد للدفع.`,
    alarmDueTodayNotice: (n) => `🔔 ${n} طالب يستحق دفعهم اليوم.`,
    filterAlarmOnlyBtn: 'تصفية الطلاب المتأخرين والمستحقين',
    filterAlarmShowAllBtn: 'عرض كل الطلاب',
    enrollmentsTitle: (count) => `قائمة المسجّلين (${count})`,
    refundedArchiveTitle: (count) => `الاشتراكات المستردة والمنسحبون (${count})`,
    refundedArchiveDesc: 'سجل الاشتراكات التي تم استرداد رسومها بالكامل أو إلغاؤها، للتوثيق الإداري وإعادة طباعة السندات.',
    filteredOverdueBadge: '(مصفّى للمتأخرين فقط)',
    clearFilter: 'إلغاء التصفية',
    noEnrolledStudents: 'لا يوجد طلاب مسجّلون بعد',
    colStudentName: 'اسم الطالب',
    colPhone: 'الهاتف',
    colGuardian: 'ولي الأمر',
    colEnrollStatus: 'حالة التسجيل',
    colPaymentStatus: 'حالة الدفع والمستحقات',
    colEnrollDate: 'تاريخ التسجيل',
    colActions: 'إجراءات',
    absenceBadge: (n) => `${n} غياب`,
    lateBadge: (n, min) => `${n} تأخير (${min}د)`,
    remainingLabel: 'المتبقي:',
    quickPayBtn: 'دفع',
    viewReceiptBtn: 'الوصل',
    viewRefundVoucherBtn: 'سند الإرجاع',
    confirmEnrollBtn: 'تأكيد',
    refundTransferBtn: 'استرداد / تحويل',
    attCardTitle: 'تحضير حضور الجلسة الدراسية',
    attCardDesc: 'تسجيل حضور الطلاب قبل بدء الجلسة وتحديث رصيد الغيابات والأهلية تلقائياً',
    sessionDateLabel: 'تاريخ الحصة:',
    sessionNumberLabel: 'رقم الحصة:',
    markAllPresentBtn: 'تحديد الكل حاضر (نقرة واحدة للموظف)',
    markAllAbsentBtn: 'تحديد الكل غائب',
    saveAttendanceBtn: 'حفظ كشف الحضور',
    savingAttendanceBtn: 'جاري الحفظ والتحقق...',
    attendanceSavedSuccess: 'تم حفظ كشف الحضور بنجاح وتحديث رصيد الغياب وحالة الأهلية للشهادة لجميع طلاب المجموعة.',
    colStudent: 'الطالب',
    colAbsenceBalance: 'رصيد الغياب التراكمي',
    colSessionAtt: 'تسجيل حضور الجلسة',
    colSessionNotes: 'ملاحظات الجلسة',
    noStudentsInGroup: 'لا يوجد طلاب مسجلون في هذه المجموعة',
    statusPresent: 'حاضر',
    statusLate: 'متأخر',
    statusAbsent: 'غائب',
    statusExcused: 'معذور',
    lateMinutesLabel: 'دقائق التأخير:',
    minuteUnit: 'دقيقة',
    minShort: 'د',
    notesPlaceholder: 'ملاحظة أو سبب التأخير/الغياب...',
    historyTitle: (count) => `سجل الحصص السابقة المنعقدة (${count})`,
    noHistory: 'لم يتم تسجيل حصص سابقة لهذه المجموعة بعد.',
    sessionPrefix: (num) => `حصة #${num}`,
    statPresent: (n) => `حضور: ${n}`,
    statLate: (n) => `تأخير: ${n}`,
    statAbsent: (n) => `غياب: ${n}`,
    statExcused: (n) => `معذور: ${n}`,
    examCardTitle: 'الامتحان النهائي والشهادات الرسمية',
    examCardDesc: 'تعتمد أكاديمية هارينغتون هاوس معايير الجودة الأكاديمية الصارمة: النجاح في الامتحان النهائي يتطلب الحصول على 60% فأكثر.',
    examCardRule: 'اللائحة الإلزامية: الطالب الذي يتجاوز غيابه 3 أيام يُحرم تلقائياً ونهائياً من الشهادة ومن اجتياز الكورس مهما بلغت درجته في الامتحان.',
    passedAndEligibleCount: 'ناجح ومؤهل',
    disqualifiedByAbsenceCount: 'محروم بسبب الغياب (3+)',
    examTableTitle: (count) => `نتائج الامتحان النهائي وتقييم الأهلية للشهادة (${count})`,
    colAbsenceLateRecord: 'سجل الغياب والتأخير',
    colExamScore: 'درجة الامتحان النهائي',
    colAcademicDecision: 'القرار الأكاديمي والشهادة',
    passedGradeNotice: 'اجتياز (≥60%)',
    failedGradeNotice: 'دون علامة النجاح',
    notGradedNotice: 'لم تُرصد الدرجة بعد',
    editScoreBtn: 'تعديل الدرجة',
    recordScoreBtn: 'رصد درجة الامتحان',
    viewPrintCertBtn: 'عرض وطباعة الشهادة',
    enrollModalTitle: 'تسجيل طالب في المجموعة',
    searchExistingStudent: 'البحث عن طالب موجود في السجل',
    searchExistingPlaceholder: 'ابحث بالاسم، الهاتف أو كود الطالب (STU-XXXX)...',
    enrollingFromRecordNotice: 'جاري التسجيل بمعلومات الطالب من السجل',
    orManualData: '— أو أدخل بيانات يدوياً —',
    studentNameField: 'اسم الطالب *',
    studentPhoneField: 'رقم الهاتف',
    dobField: 'تاريخ الميلاد *',
    calculatedAge: (age, threshold) => `العمر المحسوب: ${age} سنة (الحد الفاصل: ${threshold} سنة)`,
    dobHint: (threshold) => `الرجاء إدخال تاريخ ميلاد الطالب لتحديد السعر تلقائياً (الحد الفاصل: ${threshold} سنة)`,
    applicablePriceLabel: 'السعر المستحق',
    emailField: 'البريد الإلكتروني',
    addressField: 'عنوان السكن',
    idCardOptional: 'صورة بطاقة الهوية (اختياري)',
    uploadedPdf: 'ملف PDF مرفوع',
    previewBtn: 'معاينة',
    deleteBtn: 'حذف',
    chooseFileBtn: 'اختر صورة أو ملف PDF',
    guardianRequiredNote: '⚠️ بيانات ولي الأمر (إلزامي لهذا الكورس)',
    guardianOptionalNote: 'بيانات ولي الأمر (اختياري)',
    guardianNameField: 'اسم ولي الأمر',
    guardianPhoneField: 'هاتف ولي الأمر',
    addGuardianBtn: '+ إضافة بيانات ولي الأمر',
    enrollStatusField: 'حالة التسجيل',
    confirmedAutoBadge: '✓ (تلقائي لسداد الرسوم)',
    optConfirmed: 'مؤكد',
    optPending: 'بانتظار التأكيد',
    optCancelled: 'ملغى',
    paymentStatusField: 'حالة الدفع',
    optUnpaid: 'لم يُدفع بعد (دفع مؤجل)',
    optPartial: 'دفع جزئي',
    optPaid: 'مدفوع بالكامل',
    paymentDetailsTitle: (target) => `تفاصيل الرسوم والدفع (سعر المجموعة للطالب: ${target})`,
    amountPaidField: 'المبلغ المدفوع (د.ج) *',
    amountPaidNowField: 'المدفوع حالياً (د.ج) *',
    payMethodField: 'طريقة الدفع',
    payMethodCash: 'نقداً (Cash)',
    payMethodTransfer: 'تحويل بنكي / CCP',
    payMethodCard: 'بطاقة دفع',
    payMethodBaridi: 'بريدي موب (BaridiMob)',
    paidInFullNotice: 'سيتم إصدار وصل قبض رسمي فوراً بتأكيد التسجيل مع إمكانية الطباعة مباشرة.',
    remainingDueLabel: 'المبلغ المتبقي المستحق:',
    dueDateBalanceField: 'موعد استحقاق المبلغ المتبقي (برمجة المنبه) *',
    dueDateAgreedField: 'تاريخ الدفع المتفق عليه (تاريخ الاستحقاق والمنبه) *',
    deferredNotice: 'الدفعة مؤجلة: لن يتم إصدار وصل قبض الآن، وسيتم برمجة منبه تلقائي لتنبيه الإدارة ومتابعة الطالب عند حلول الموعد.',
    plus1Week: '+ أسبوع',
    plus2Weeks: '+ أسبوعين',
    firstDayCourse: 'أول يوم بالدورة',
    plus1Month: '+ شهر',
    notesField: 'ملاحظات',
    notesFieldPlaceholder: 'أي ملاحظات إضافية...',
    confirmRegistrationBtn: 'تأكيد التسجيل',
    registeringBtn: 'جاري التسجيل...',
    cancelModalBtn: 'إلغاء',
    editGroupModalTitle: 'تعديل تفاصيل المجموعة والمعلم',
    groupNameField: 'اسم المجموعة *',
    assignedTeacherField: 'المعلم المخصص',
    noTeacherSelected: 'بدون معلم محدد حالياً',
    groupStatusField: 'حالة المجموعة',
    optStatusOpen: 'مفتوحة للتسجيل',
    optStatusFull: 'مكتمِـلة',
    optStatusClosed: 'مغلقة / انتهت',
    optStatusDraft: 'مسودة',
    locationField: 'المكان / القاعة / رابط',
    locationPlaceholder: 'اختر القاعة أو اكتب اسماً...',
    startDateField: 'تاريخ البداية',
    endDateField: 'تاريخ النهاية',
    pricingModeLabel: 'نظام تسعير المجموعة',
    pricingAgeTiered: 'تسعير مرن حسب الفئات العمرية',
    pricingStandard: 'سعر موحد لجميع الأعمار',
    childPriceField: (age) => `🧒 سعر الصغار (< ${age} سنة)`,
    adultPriceField: (age) => `🧑 سعر الكبار (≥ ${age} سنة)`,
    ageThresholdField: 'الحد الفاصل (سنة)',
    standardPriceField: 'السعر الموحد لجميع الطلاب (د.ج) *',
    maxStudentsField: 'الحد الأقصى للطلاب',
    updateGroupBtn: 'تحديث تفاصيل المجموعة',
    updatingGroupBtn: 'جاري الحفظ...',
    quickPayModalTitle: 'تسجيل دفعة وسند قبض',
    studentLabel: 'الطالب:',
    groupLabel: 'المجموعة:',
    previouslyPaidLabel: 'المدفوع سابقاً:',
    currentRemainingLabel: 'المبلغ المتبقي حالياً:',
    amountPayingNowLabel: 'المبلغ المدفوع الآن (د.ج) *',
    paidInFullQuickBadge: '✓ سداد كامل — تأكيد فوري للتسجيل وإلغاء المنبه',
    pendingToConfirmedNotice: '✓ سيتم ترقية حالة التسجيل من (بانتظار التأكيد) إلى (مؤكد) تلقائياً.',
    newDueDateField: 'تاريخ استحقاق المبلغ المتبقي الجديد (تحديث المنبه)',
    quickPayNotes: 'ملاحظات الدفعة',
    quickPayNotesPlaceholder: 'ملاحظة اختيارية...',
    confirmPayPrintBtn: 'تأكيد الدفع وطباعة الوصل',
    recordingPayBtn: 'جاري التسجيل...',
    receiptInstituteName: 'معهد هارينغتون هاوس للغات',
    receiptInstituteSub: 'HARRINGTON HOUSE LANGUAGE INSTITUTE',
    receiptOfficialTitle: 'وصل قبض رسمي:',
    receiptDateLabel: 'التاريخ:',
    receiptReceivedFrom: 'استلمنا من السيد(ة):',
    receiptPhone: 'رقم الهاتف:',
    receiptForCourse: 'مقابل الدورة / المجموعة:',
    receiptTotalCourseFee: 'المبلغ الإجمالي للدورة:',
    receiptCurrentPaid: 'المبلغ المدفوع حالياً:',
    receiptRemaining: 'المبلغ المتبقي:',
    receiptPaidInFull: 'خالص (0 د.ج)',
    receiptPaymentMethod: 'طريقة الدفع:',
    receiptReceiver: 'المستلم:',
    receiptReceiverSig: 'توقيع المستلم',
    receiptInstituteSeal: 'ختم المعهد الرسمي',
    receiptPrintBtn: 'طباعة الوصل الرسمية',
    receiptCloseBtn: 'إغلاق',
    examModalTitle: 'رصد درجة الامتحان النهائي',
    absenceBalanceLabel: 'رصيد الغياب:',
    daysUnit: 'أيام',
    timesUnit: 'مرات',
    minutesUnit: 'دقيقة',
    examDisqualifiedAlert: '⚠️ تنبيه أكاديمي: هذا الطالب تجاوز الحد الأقصى للغياب (3 أيام). تسجيل الدرجة سيكون للأرشيف فقط، ولن يحصل على شهادة الكورس بناءً على لائحة المعهد.',
    examScoreField: 'الدرجة في الامتحان (من 100) *',
    examScorePlaceholder: 'مثال: 85',
    passingGradeNotice: 'علامة النجاح هي 60% فما فوق.',
    teacherFeedbackNotes: 'ملاحظات تقييم المعلم (اختياري)',
    teacherFeedbackPlaceholder: 'ملاحظات حول أداء الطالب في الامتحان...',
    confirmExamScoreBtn: 'حفظ واعتماد النتيجة',
    confirmingExamBtn: 'جاري الاعتماد...',
    refundModalTitle: 'معالجة طلب استرداد الرسوم أو التحويل',
    refundModalSub: 'التحقق التلقائي من الأهلية بناءً على سجل الحضور وانطلاق الفوج',
    regReceiptLabel: 'الوصل المسجل:',
    totalAmountLabel: 'المبلغ الإجمالي:',
    paidCurrentlyLabel: 'المدفوع حالياً:',
    checkingAttNotice: 'جاري فحص سجل الحضور والتحقق من أهلية الاسترداد...',
    refundBlockedTitle: 'سياسة المعهد الصارمة: الاسترداد المالي مقفل نهائياً',
    refundBlockedDesc: (count, dates) => `الطالب حضر بالفعل (${count} حصة) بعد انطلاق الفوج (تواريخ الحضور: ${dates}).`,
    refundBlockedRule: 'وفقاً للائحة المعتمدة لمعهد هارينغتون هاوس للغات: لا يحق استرداد أي رسوم مالية بمجرد حضور الطالب لحصة دراسية واحدة أو أكثر بعد انطلاق الكورس.',
    altSolutionsHeader: 'الحلول البديلة المتاحة للإدارة:',
    altSolutionsText: 'يمكنك بدلاً من إلغاء التسجيل تحويل الطالب إلى موعد أو فوج آخر مكتمل لضمان عدم ضياع مستحقاته ورصيده المدفوع:',
    transferStudentBtn: 'تحويل الطالب إلى فوج آخر بديل',
    refundEligibleTitle: 'مؤهل للاسترداد المالي أو التحويل الفوري',
    refundEligibleDesc: (enrolled, min) => `الطالب لم يحضر أي حصة، والفوج لم ينطلق بعد لعدم اكتمال النصاب الأدنى (${enrolled} من ${min} طلاب). يحق للطالب استرداد كامل المبلغ المدفوع (100%) أو التحويل لفوج آخر مكتمل.`,
    tabFullRefund: 'استرداد مالي كامل (100%)',
    tabTransferGroup: 'تحويل إلى فوج مكتمل / جاهز',
    refundAmountStudent: 'المبلغ المسترجع للطالب نقداً:',
    refund100Desc: '✓ استرداد كامل بنسبة 100% بدون أي خصومات لتأخر انطلاق الفوج عن موعده.',
    refundPayoutMethod: 'طريقة دفع الاسترداد من الصندوق:',
    refundReasonOfficial: 'سبب الاسترداد الرسمي (يُطبع بالسند):',
    confirmRefundActionBtn: 'تأكيد الاسترداد وطباعة سند الإرجاع',
    processingRefundBtn: 'جاري المعالجة وإصدار السند...',
    selectGroupPrompt: 'اختر أحد الأفواج المتاحة لنفس الكورس لنقل تسجيل الطالب ورصيده المدفوع:',
    noOtherGroupsPrompt: 'لا توجد أفواج أخرى متاحة حالياً لنفس هذا الكورس.',
    teacherLabelShort: 'المعلم:',
    capacityLabelShort: 'السعة:',
    startLabelShort: 'البدء:',
    confirmTransferActionBtn: 'تأكيد التحويل إلى الفوج المختار',
    refundVoucherTitle: 'سند إرجاع مالي رسمي:',
    voucherDateLabel: 'التاريخ:',
    voucherOrigReceipt: 'الوصل الأصلي:',
    voucherRefundTo: 'أرجعنا للسيد(ة):',
    voucherPhone: 'رقم الهاتف:',
    voucherForCourse: 'مقابل دورة / فوج:',
    voucherPreviouslyPaid: 'المبلغ المدفوع سابقاً:',
    voucherRefundAmount: 'المبلغ المسترجع للطالب:',
    voucherFullAmountNote: '(كامل المبلغ)',
    voucherMethod: 'طريقة الإرجاع:',
    voucherStaff: 'الموظف:',
    voucherReason: 'سبب الاسترداد:',
    voucherStudentAck: 'إقرار الطالب باستلام المبلغ',
    voucherInstituteSeal: 'ختم المعهد الرسمي',
    voucherPrintBtn: 'طباعة سند الإرجاع الرسمي',
    noPhoneLabel: 'بدون هاتف',
    registeredInSystemLabel: 'مسجل بالنظام',
    cancelActionBtn: 'إلغاء',
    closeVoucherBtn: 'إغلاق',
    instituteOfficialName: 'معهد هارينغتون هاوس للغات',
    quorumAwaitingBadge: '⏳ بانتظار النصاب',
    refundMethodCash: 'نقداً من صندوق الاستقبال (Cash)',
    refundMethodBank: 'تحويل بنكي / CCP',
    refundMethodBaridimob: 'بريدي موب (BaridiMob)',
    refundReasonDelayedQuorum: 'تأخر انطلاق الفوج لعدم اكتمال النصاب الأدنى للطلاب',
    refundReasonEmergency: 'ظروف شخصية طارئة للطالب قبل بدء الكورس',
    refundReasonScheduleConflict: 'تعارض في أوقات دوام الطالب قبل الانطلاق',
    refundReasonOther: 'أخرى (إلغاء بناءً على طلب الطالب قبل الانطلاق)',
  },
  en: {
    loading: 'Loading...',
    notFound: 'Group not found',
    coursesBreadcrumb: 'Courses',
    courseDefault: 'Course',
    teacherPrefix: 'Teacher:',
    editGroupBtn: 'Edit Group & Teacher',
    enrollStudentBtn: 'Enroll New Student',
    weeklySchedule: 'Weekly Class Schedule',
    days: 'Days',
    time: 'Time',
    startDate: 'Start Date',
    endDate: 'End Date',
    location: 'Location / Room',
    sessionDuration: 'Session Duration',
    totalSessions: 'Total Sessions',
    totalHours: 'Total Hours',
    price: 'Price',
    registrationFee: 'Registration Fee',
    free: 'Free',
    hoursUnit: 'hour(s)',
    capacity: 'Group Capacity',
    seatsRatio: (count, max, pct) => `${count} / ${max} seats (${pct}%)`,
    quorumWaitingTitle: (count, min) => `Group awaiting minimum quorum (${count} of ${min} students minimum)`,
    quorumWaitingFinanceDesc: 'Classes have not officially started yet. If a student wishes to cancel, they are entitled to a full 100% refund or transfer to another active group.',
    quorumWaitingTeacherDesc: 'Classes have not officially started yet. The group is waiting for the minimum number of students to schedule the start date.',
    quorumWaitingFinanceBadge: 'Refund & Transfer Available',
    quorumWaitingTeacherBadge: '⏳ Awaiting Quorum',
    quorumReachedTitle: (count, min) => `Quorum reached & ready to start (${count} registered students — Minimum: ${min})`,
    quorumReachedFinanceDesc: 'Quorum reached. Notice: once a student attends their first session after the group launches, tuition fees become non-refundable as per institute policy.',
    quorumReachedTeacherDesc: 'Required quorum reached; ready to launch academic sessions according to the approved schedule.',
    quorumReachedBadge: '🟢 Quorum Reached',
    tabStudentsFinances: 'Students & Finances',
    tabStudents: 'Students',
    tabAttendance: 'Session Attendance & Absences',
    tabExams: 'Final Exam & Certificates',
    alarmBannerTitle: (total) => `Scheduled Payment Due Reminders (${total} student(s) require follow-up)`,
    alarmOverdueNotice: (n) => `⚠️ ${n} student(s) past the scheduled payment due date.`,
    alarmDueTodayNotice: (n) => `🔔 ${n} student(s) due for payment today.`,
    filterAlarmOnlyBtn: 'Filter Overdue & Due Students',
    filterAlarmShowAllBtn: 'Show All Students',
    enrollmentsTitle: (count) => `Enrolled Students (${count})`,
    refundedArchiveTitle: (count) => `Refunded & Cancelled Enrollments (${count})`,
    refundedArchiveDesc: 'Audit log of fully refunded or cancelled enrollments for administrative verification and reprinting.',
    filteredOverdueBadge: '(Filtered: Overdue only)',
    clearFilter: 'Clear Filter',
    noEnrolledStudents: 'No students enrolled yet',
    colStudentName: 'Student Name',
    colPhone: 'Phone',
    colGuardian: 'Guardian',
    colEnrollStatus: 'Enrollment Status',
    colPaymentStatus: 'Payment & Balance',
    colEnrollDate: 'Enrollment Date',
    colActions: 'Actions',
    absenceBadge: (n) => `${n} absence${n === 1 ? '' : 's'}`,
    lateBadge: (n, min) => `${n} late (${min}m)`,
    remainingLabel: 'Remaining:',
    quickPayBtn: 'Pay',
    viewReceiptBtn: 'Receipt',
    viewRefundVoucherBtn: 'Refund Voucher',
    confirmEnrollBtn: 'Confirm',
    refundTransferBtn: 'Refund / Transfer',
    attCardTitle: 'Session Attendance Tracking',
    attCardDesc: 'Record student attendance before sessions begin, automatically updating absences and certificate eligibility',
    sessionDateLabel: 'Session Date:',
    sessionNumberLabel: 'Session #:',
    markAllPresentBtn: 'Mark All Present (One-Click)',
    markAllAbsentBtn: 'Mark All Absent',
    saveAttendanceBtn: 'Save Attendance Sheet',
    savingAttendanceBtn: 'Saving & verifying...',
    attendanceSavedSuccess: 'Attendance sheet saved successfully! Absence counts and certificate eligibility updated for all students.',
    colStudent: 'Student',
    colAbsenceBalance: 'Cumulative Absences',
    colSessionAtt: 'Session Attendance Status',
    colSessionNotes: 'Session Notes',
    noStudentsInGroup: 'No students enrolled in this group yet',
    statusPresent: 'Present',
    statusLate: 'Late',
    statusAbsent: 'Absent',
    statusExcused: 'Excused',
    lateMinutesLabel: 'Late Minutes:',
    minuteUnit: 'min',
    minShort: 'm',
    notesPlaceholder: 'Note or reason for lateness/absence...',
    historyTitle: (count) => `Past Session Log (${count})`,
    noHistory: 'No past sessions recorded for this group yet.',
    sessionPrefix: (num) => `Session #${num}`,
    statPresent: (n) => `Present: ${n}`,
    statLate: (n) => `Late: ${n}`,
    statAbsent: (n) => `Absent: ${n}`,
    statExcused: (n) => `Excused: ${n}`,
    examCardTitle: 'Final Exam & Official Certificates',
    examCardDesc: 'Harrington House Academy upholds rigorous academic standards: passing the final exam requires a score of 60% or higher.',
    examCardRule: 'Mandatory Policy: Any student exceeding 3 absences is automatically and permanently disqualified from course certification, regardless of their exam score.',
    passedAndEligibleCount: 'Passed & Eligible',
    disqualifiedByAbsenceCount: 'Disqualified for Absences (3+)',
    examTableTitle: (count) => `Final Exam Results & Certificate Eligibility (${count})`,
    colAbsenceLateRecord: 'Absence & Tardiness Record',
    colExamScore: 'Final Exam Score',
    colAcademicDecision: 'Academic Decision & Certificate',
    passedGradeNotice: 'Passed (≥60%)',
    failedGradeNotice: 'Below Passing Grade',
    notGradedNotice: 'Not graded yet',
    editScoreBtn: 'Edit Score',
    recordScoreBtn: 'Record Exam Score',
    viewPrintCertBtn: 'View & Print Certificate',
    enrollModalTitle: 'Enroll Student in Group',
    searchExistingStudent: 'Search Existing Student Record',
    searchExistingPlaceholder: 'Search by name, phone or student code (STU-XXXX)...',
    enrollingFromRecordNotice: 'Enrolling with student information from database',
    orManualData: '— Or enter details manually —',
    studentNameField: 'Student Name *',
    studentPhoneField: 'Phone Number',
    dobField: 'Date of Birth *',
    calculatedAge: (age, threshold) => `Calculated Age: ${age} yrs (Cut-off: ${threshold} yrs)`,
    dobHint: (threshold) => `Please enter student date of birth to resolve pricing tier (Cut-off: ${threshold} yrs)`,
    applicablePriceLabel: 'Applicable Price',
    emailField: 'Email Address',
    addressField: 'Home Address',
    idCardOptional: 'ID Card Photo / Document (Optional)',
    uploadedPdf: 'Uploaded PDF File',
    previewBtn: 'Preview',
    deleteBtn: 'Delete',
    chooseFileBtn: 'Choose Image or PDF File',
    guardianRequiredNote: '⚠️ Guardian Information (Mandatory for this course)',
    guardianOptionalNote: 'Guardian Information (Optional)',
    guardianNameField: 'Guardian Name',
    guardianPhoneField: 'Guardian Phone',
    addGuardianBtn: '+ Add Guardian Details',
    enrollStatusField: 'Enrollment Status',
    confirmedAutoBadge: '✓ (Automatic for full payment)',
    optConfirmed: 'Confirmed',
    optPending: 'Pending Confirmation',
    optCancelled: 'Cancelled',
    paymentStatusField: 'Payment Status',
    optUnpaid: 'Unpaid (Deferred Payment)',
    optPartial: 'Partial Payment',
    optPaid: 'Paid in Full',
    paymentDetailsTitle: (target) => `Fees & Payment Details (Student Rate: ${target})`,
    amountPaidField: 'Amount Paid (DZD) *',
    amountPaidNowField: 'Paid Now (DZD) *',
    payMethodField: 'Payment Method',
    payMethodCash: 'Cash',
    payMethodTransfer: 'Bank Transfer / CCP',
    payMethodCard: 'Payment Card',
    payMethodBaridi: 'BaridiMob',
    paidInFullNotice: 'An official receipt will be generated immediately upon confirmation with instant printing available.',
    remainingDueLabel: 'Remaining Balance Due:',
    dueDateBalanceField: 'Remaining Balance Due Date (Schedule Alarm) *',
    dueDateAgreedField: 'Agreed Payment Due Date (Schedule Alarm) *',
    deferredNotice: 'Deferred Payment: No receipt is issued now. An automated alarm will alert management when the due date arrives.',
    plus1Week: '+ 1 Week',
    plus2Weeks: '+ 2 Weeks',
    firstDayCourse: 'Course Start Day',
    plus1Month: '+ 1 Month',
    notesField: 'Notes',
    notesFieldPlaceholder: 'Any additional notes...',
    confirmRegistrationBtn: 'Confirm Enrollment',
    registeringBtn: 'Enrolling...',
    cancelModalBtn: 'Cancel',
    editGroupModalTitle: 'Edit Group & Teacher Details',
    groupNameField: 'Group Name *',
    assignedTeacherField: 'Assigned Teacher',
    noTeacherSelected: 'No teacher currently assigned',
    groupStatusField: 'Group Status',
    optStatusOpen: 'Open for Enrollment',
    optStatusFull: 'Full',
    optStatusClosed: 'Closed / Completed',
    optStatusDraft: 'Draft',
    locationField: 'Location / Classroom / Link',
    locationPlaceholder: 'Select classroom or enter room name...',
    startDateField: 'Start Date',
    endDateField: 'End Date',
    pricingModeLabel: 'Group Pricing Model',
    pricingAgeTiered: 'Flexible Age-Tiered Pricing',
    pricingStandard: 'Standard Flat Rate for All Ages',
    childPriceField: (age) => `🧒 Child Price (< ${age} yrs)`,
    adultPriceField: (age) => `🧑 Adult Price (≥ ${age} yrs)`,
    ageThresholdField: 'Age Cut-off (Years)',
    standardPriceField: 'Standard Flat Rate (DZD) *',
    maxStudentsField: 'Maximum Student Capacity',
    updateGroupBtn: 'Update Group Details',
    updatingGroupBtn: 'Saving...',
    quickPayModalTitle: 'Record Payment & Issue Receipt',
    studentLabel: 'Student:',
    groupLabel: 'Group:',
    previouslyPaidLabel: 'Previously Paid:',
    currentRemainingLabel: 'Current Balance Remaining:',
    amountPayingNowLabel: 'Amount Paid Now (DZD) *',
    paidInFullQuickBadge: '✓ Paid in full — Instant confirmation & alarm cleared',
    pendingToConfirmedNotice: '✓ Enrollment status will automatically upgrade from Pending to Confirmed.',
    newDueDateField: 'New Due Date for Remaining Balance (Update Alarm)',
    quickPayNotes: 'Payment Notes',
    quickPayNotesPlaceholder: 'Optional note...',
    confirmPayPrintBtn: 'Confirm Payment & Print Receipt',
    recordingPayBtn: 'Recording...',
    receiptInstituteName: 'Harrington House Language Institute',
    receiptInstituteSub: 'HARRINGTON HOUSE LANGUAGE INSTITUTE',
    receiptOfficialTitle: 'OFFICIAL RECEIPT:',
    receiptDateLabel: 'Date:',
    receiptReceivedFrom: 'Received From Mr./Ms.:',
    receiptPhone: 'Phone Number:',
    receiptForCourse: 'For Course / Group:',
    receiptTotalCourseFee: 'Total Course Fee:',
    receiptCurrentPaid: 'Amount Paid Now:',
    receiptRemaining: 'Remaining Balance:',
    receiptPaidInFull: 'Settled (0 DZD)',
    receiptPaymentMethod: 'Payment Method:',
    receiptReceiver: 'Receiver:',
    receiptReceiverSig: 'Receiver Signature',
    receiptInstituteSeal: 'Institute Official Seal',
    receiptPrintBtn: 'Print Official Receipt',
    receiptCloseBtn: 'Close',
    examModalTitle: 'Record Final Exam Score',
    absenceBalanceLabel: 'Absence Balance:',
    daysUnit: 'days',
    timesUnit: 'times',
    minutesUnit: 'min',
    examDisqualifiedAlert: '⚠️ Academic Warning: This student exceeded the maximum allowed absences (3 days). Recording this grade is for archiving only; certificate will not be issued according to institute policy.',
    examScoreField: 'Exam Score (Out of 100) *',
    examScorePlaceholder: 'e.g. 85',
    passingGradeNotice: 'Passing grade is 60% and above.',
    teacherFeedbackNotes: 'Teacher Evaluation Notes (Optional)',
    teacherFeedbackPlaceholder: 'Notes regarding student performance...',
    confirmExamScoreBtn: 'Save & Approve Result',
    confirmingExamBtn: 'Approving...',
    refundModalTitle: 'Process Refund or Group Transfer',
    refundModalSub: 'Automated eligibility verification based on attendance history and group launch status',
    regReceiptLabel: 'Recorded Receipt:',
    totalAmountLabel: 'Total Fee:',
    paidCurrentlyLabel: 'Amount Paid:',
    checkingAttNotice: 'Checking attendance records and verifying refund eligibility...',
    refundBlockedTitle: 'Institute Policy: Financial Refund is Strictly Blocked',
    refundBlockedDesc: (count, dates) => `The student has already attended (${count} session(s)) after group launch (Attended on: ${dates}).`,
    refundBlockedRule: 'According to Harrington House Academy regulations: No tuition refund is permitted once a student attends one or more sessions after course launch.',
    altSolutionsHeader: 'Alternative Management Solutions:',
    altSolutionsText: 'Instead of cancelling, you can transfer the student to another active group to preserve their paid balance and rights:',
    transferStudentBtn: 'Transfer Student to Alternate Group',
    refundEligibleTitle: 'Eligible for Full Refund or Instant Transfer',
    refundEligibleDesc: (enrolled, min) => `The student has not attended any sessions and the group has not launched yet due to quorum (${enrolled} of ${min} students). The student is entitled to a 100% refund or transfer to another active group.`,
    tabFullRefund: 'Full Refund (100%)',
    tabTransferGroup: 'Transfer to Active Group',
    refundAmountStudent: 'Cash Refund Amount to Student:',
    refund100Desc: '✓ 100% full refund with zero deductions due to delayed group launch.',
    refundPayoutMethod: 'Refund Payout Method from Register:',
    refundReasonOfficial: 'Official Refund Reason (Printed on Voucher):',
    confirmRefundActionBtn: 'Confirm Refund & Print Voucher',
    processingRefundBtn: 'Processing & issuing voucher...',
    selectGroupPrompt: 'Select one of the available groups for this course to transfer enrollment and paid credit:',
    noOtherGroupsPrompt: 'No other groups currently available for this course.',
    teacherLabelShort: 'Teacher:',
    capacityLabelShort: 'Capacity:',
    startLabelShort: 'Start:',
    confirmTransferActionBtn: 'Confirm Transfer to Selected Group',
    refundVoucherTitle: 'OFFICIAL REFUND VOUCHER:',
    voucherDateLabel: 'Date:',
    voucherOrigReceipt: 'Original Receipt:',
    voucherRefundTo: 'Refunded To Mr./Ms.:',
    voucherPhone: 'Phone Number:',
    voucherForCourse: 'For Course / Group:',
    voucherPreviouslyPaid: 'Amount Previously Paid:',
    voucherRefundAmount: 'Refund Amount to Student:',
    voucherFullAmountNote: '(Full Amount)',
    voucherMethod: 'Refund Method:',
    voucherStaff: 'Staff Member:',
    voucherReason: 'Refund Reason:',
    voucherStudentAck: 'Student Acknowledgment Signature',
    voucherInstituteSeal: 'Institute Official Seal',
    voucherPrintBtn: 'Print Official Refund Voucher',
    noPhoneLabel: 'No phone',
    registeredInSystemLabel: 'Registered in system',
    cancelActionBtn: 'Cancel',
    closeVoucherBtn: 'Close',
    instituteOfficialName: 'Harrington House Language Institute',
    quorumAwaitingBadge: '⏳ Awaiting Quorum',
    refundMethodCash: 'Cash from Reception Register (Cash)',
    refundMethodBank: 'Bank Transfer / CCP',
    refundMethodBaridimob: 'BaridiMob',
    refundReasonDelayedQuorum: 'Delayed group launch due to incomplete minimum quorum',
    refundReasonEmergency: 'Student emergency personal circumstances prior to course start',
    refundReasonScheduleConflict: 'Schedule conflict with student timetable before launch',
    refundReasonOther: 'Other (Cancellation requested by student prior to launch)',
  },
  fr: {
    loading: 'Chargement en cours...',
    notFound: 'Groupe introuvable',
    coursesBreadcrumb: 'Formations',
    courseDefault: 'Formation',
    teacherPrefix: 'Enseignant :',
    editGroupBtn: 'Modifier le groupe et l\'enseignant',
    enrollStudentBtn: 'Inscrire un nouvel étudiant',
    weeklySchedule: 'Horaires hebdomadaires des séances',
    days: 'Jours',
    time: 'Heure',
    startDate: 'Date de début',
    endDate: 'Date de fin',
    location: 'Salle / Emplacement',
    sessionDuration: 'Durée de la séance',
    totalSessions: 'Nombre de séances',
    totalHours: 'Heures totales',
    price: 'Tarif',
    registrationFee: 'Frais d\'inscription',
    free: 'Gratuit',
    hoursUnit: 'h',
    capacity: 'Capacité du groupe',
    seatsRatio: (count, max, pct) => `${count} / ${max} places (${pct}%)`,
    quorumWaitingTitle: (count, min) => `Groupe en attente du quorum minimum (${count} sur ${min} étudiants minimum)`,
    quorumWaitingFinanceDesc: 'Les cours n\'ont pas commencé. En cas d\'annulation, l\'étudiant a droit à un remboursement intégral (100%) ou à un transfert vers un autre groupe.',
    quorumWaitingTeacherDesc: 'Les cours n\'ont pas encore débuté. Le groupe attend le nombre minimum d\'inscrits pour fixer la date de lancement.',
    quorumWaitingFinanceBadge: 'Remboursement & Transfert disponibles',
    quorumWaitingTeacherBadge: '⏳ En attente du quorum',
    quorumReachedTitle: (count, min) => `Quorum atteint & prêt à démarrer (${count} étudiants inscrits — Minimum : ${min})`,
    quorumReachedFinanceDesc: 'Quorum atteint. Attention : dès que l\'étudiant assiste à son premier cours après le lancement, les frais sont définitivement non remboursables.',
    quorumReachedTeacherDesc: 'Quorum atteint ; prêt pour le lancement des cours selon le calendrier validé.',
    quorumReachedBadge: '🟢 Quorum atteint',
    tabStudentsFinances: 'Étudiants & Finances',
    tabStudents: 'Étudiants',
    tabAttendance: 'Appel & Présences',
    tabExams: 'Examen final & Certificats',
    alarmBannerTitle: (total) => `Rappels des échéances de paiement (${total} étudiant(s) à relancer)`,
    alarmOverdueNotice: (n) => `⚠️ ${n} étudiant(s) en retard sur l\'échéance de paiement.`,
    alarmDueTodayNotice: (n) => `🔔 ${n} étudiant(s) arrivant à échéance aujourd\'hui.`,
    filterAlarmOnlyBtn: 'Filtrer les retards et échéances',
    filterAlarmShowAllBtn: 'Afficher tous les étudiants',
    enrollmentsTitle: (count) => `Liste des inscrits (${count})`,
    refundedArchiveTitle: (count) => `Inscriptions remboursées et annulations (${count})`,
    refundedArchiveDesc: 'Journal d\'audit des inscriptions remboursées ou annulées pour vérification administrative et réimpression.',
    filteredOverdueBadge: '(Filtré : retards uniquement)',
    clearFilter: 'Annuler le filtre',
    noEnrolledStudents: 'Aucun étudiant inscrit pour le moment',
    colStudentName: 'Nom de l\'étudiant',
    colPhone: 'Téléphone',
    colGuardian: 'Tuteur / Parent',
    colEnrollStatus: 'Statut d\'inscription',
    colPaymentStatus: 'Paiement & Solde',
    colEnrollDate: 'Date d\'inscription',
    colActions: 'Actions',
    absenceBadge: (n) => `${n} absence${n > 1 ? 's' : ''}`,
    lateBadge: (n, min) => `${n} retard (${min}m)`,
    remainingLabel: 'Reste :',
    quickPayBtn: 'Payer',
    viewReceiptBtn: 'Reçu',
    viewRefundVoucherBtn: 'Bon de remboursement',
    confirmEnrollBtn: 'Confirmer',
    refundTransferBtn: 'Rembourser / Transférer',
    attCardTitle: 'Feuille d\'appel de la séance',
    attCardDesc: 'Enregistrez la présence avant le début du cours pour actualiser automatiquement les absences et l\'éligibilité',
    sessionDateLabel: 'Date de séance :',
    sessionNumberLabel: 'N° de séance :',
    markAllPresentBtn: 'Tous présents (en un clic)',
    markAllAbsentBtn: 'Tous absents',
    saveAttendanceBtn: 'Enregistrer l\'appel',
    savingAttendanceBtn: 'Enregistrement en cours...',
    attendanceSavedSuccess: 'Feuille d\'appel enregistrée avec succès ! Bilan des absences et statuts d\'éligibilité mis à jour.',
    colStudent: 'Étudiant',
    colAbsenceBalance: 'Absences cumulées',
    colSessionAtt: 'Statut de présence',
    colSessionNotes: 'Remarques',
    noStudentsInGroup: 'Aucun étudiant inscrit dans ce groupe',
    statusPresent: 'Présent',
    statusLate: 'En retard',
    statusAbsent: 'Absent',
    statusExcused: 'Excusé',
    lateMinutesLabel: 'Minutes de retard :',
    minuteUnit: 'min',
    minShort: 'm',
    notesPlaceholder: 'Remarque ou motif de retard/absence...',
    historyTitle: (count) => `Historique des séances passées (${count})`,
    noHistory: 'Aucune séance précédente enregistrée pour ce groupe.',
    sessionPrefix: (num) => `Séance #${num}`,
    statPresent: (n) => `Présents : ${n}`,
    statLate: (n) => `Retards : ${n}`,
    statAbsent: (n) => `Absents : ${n}`,
    statExcused: (n) => `Excusés : ${n}`,
    examCardTitle: 'Examen final & Certificats officiels',
    examCardDesc: 'Harrington House Academy applique des standards académiques rigoureux : la validation de l\'examen final requiert 60% ou plus.',
    examCardRule: 'Règle stricte : Tout étudiant dépassant 3 absences est automatiquement et définitivement exclu de la certification, quelle que soit sa note.',
    passedAndEligibleCount: 'Admis & Éligible',
    disqualifiedByAbsenceCount: 'Disqualifié pour absences (3+)',
    examTableTitle: (count) => `Résultats de l\'examen final & Éligibilité (${count})`,
    colAbsenceLateRecord: 'Bilan absences & retards',
    colExamScore: 'Note de l\'examen final',
    colAcademicDecision: 'Décision académique & Certificat',
    passedGradeNotice: 'Admis (≥60%)',
    failedGradeNotice: 'Échoué (<60%)',
    notGradedNotice: 'Non noté pour le moment',
    editScoreBtn: 'Modifier la note',
    recordScoreBtn: 'Noter l\'examen',
    viewPrintCertBtn: 'Voir & Imprimer le certificat',
    enrollModalTitle: 'Inscrire un étudiant dans le groupe',
    searchExistingStudent: 'Rechercher un étudiant existant',
    searchExistingPlaceholder: 'Rechercher par nom ou téléphone...',
    enrollingFromRecordNotice: 'Inscription avec les coordonnées du dossier existant',
    orManualData: '— Ou saisir les données manuellement —',
    studentNameField: 'Nom de l\'étudiant *',
    studentPhoneField: 'N° de téléphone',
    dobField: 'Date de naissance *',
    calculatedAge: (age, threshold) => `Âge calculé : ${age} ans (Pivot : ${threshold} ans)`,
    dobHint: (threshold) => `Veuillez saisir la date de naissance pour déterminer le tarif (Pivot : ${threshold} ans)`,
    applicablePriceLabel: 'Tarif applicable',
    emailField: 'Adresse e-mail',
    addressField: 'Adresse du domicile',
    idCardOptional: 'Pièce d\'identité (Optionnel)',
    uploadedPdf: 'Fichier PDF téléversé',
    previewBtn: 'Aperçu',
    deleteBtn: 'Supprimer',
    chooseFileBtn: 'Choisir image ou PDF',
    guardianRequiredNote: '⚠️ Données du tuteur (Obligatoire pour ce cours)',
    guardianOptionalNote: 'Données du tuteur (Optionnel)',
    guardianNameField: 'Nom du tuteur',
    guardianPhoneField: 'Téléphone du tuteur',
    addGuardianBtn: '+ Ajouter un tuteur',
    enrollStatusField: 'Statut d\'inscription',
    confirmedAutoBadge: '✓ (Automatique pour paiement intégral)',
    optConfirmed: 'Confirmé',
    optPending: 'En attente',
    optCancelled: 'Annulé',
    paymentStatusField: 'Statut de paiement',
    optUnpaid: 'Non payé (Paiement différé)',
    optPartial: 'Paiement partiel',
    optPaid: 'Payé intégralement',
    paymentDetailsTitle: (target) => `Détails des frais et paiement (Tarif : ${target})`,
    amountPaidField: 'Montant versé (DZD) *',
    amountPaidNowField: 'Versé maintenant (DZD) *',
    payMethodField: 'Mode de paiement',
    payMethodCash: 'Espèces (Cash)',
    payMethodTransfer: 'Virement bancaire / CCP',
    payMethodCard: 'Carte bancaire',
    payMethodBaridi: 'BaridiMob',
    paidInFullNotice: 'Un reçu officiel sera émis immédiatement avec possibilité d\'impression directe.',
    remainingDueLabel: 'Solde restant dû :',
    dueDateBalanceField: 'Échéance du solde restant (Programmer rappel) *',
    dueDateAgreedField: 'Date de paiement convenue (Échéance et rappel) *',
    deferredNotice: 'Paiement différé : aucun reçu n\'est émis immédiatement. Un rappel automatique préviendra la direction à l\'échéance.',
    plus1Week: '+ 1 semaine',
    plus2Weeks: '+ 2 semaines',
    firstDayCourse: 'Premier jour de cours',
    plus1Month: '+ 1 mois',
    notesField: 'Remarques',
    notesFieldPlaceholder: 'Remarques éventuelles...',
    confirmRegistrationBtn: 'Confirmer l\'inscription',
    registeringBtn: 'Inscription en cours...',
    cancelModalBtn: 'Annuler',
    editGroupModalTitle: 'Modifier les détails du groupe et l\'enseignant',
    groupNameField: 'Nom du groupe *',
    assignedTeacherField: 'Enseignant assigné',
    noTeacherSelected: 'Aucun enseignant assigné',
    groupStatusField: 'Statut du groupe',
    optStatusOpen: 'Ouvert aux inscriptions',
    optStatusFull: 'Complet',
    optStatusClosed: 'Fermé / Terminé',
    optStatusDraft: 'Brouillon',
    locationField: 'Salle / Emplacement / Lien',
    locationPlaceholder: 'Sélectionner une salle ou saisir un nom...',
    startDateField: 'Date de début',
    endDateField: 'Date de fin',
    pricingModeLabel: 'Système de tarification du groupe',
    pricingAgeTiered: 'Tarification par tranche d\'âge',
    pricingStandard: 'Tarif unique pour tous les âges',
    childPriceField: (age) => `🧒 Tarif Enfants (< ${age} ans)`,
    adultPriceField: (age) => `🧑 Tarif Adultes (≥ ${age} ans)`,
    ageThresholdField: 'Âge pivot (Années)',
    standardPriceField: 'Tarif unique pour tous les étudiants (DZD) *',
    maxStudentsField: 'Capacité maximale d\'étudiants',
    updateGroupBtn: 'Mettre à jour le groupe',
    updatingGroupBtn: 'Enregistrement en cours...',
    quickPayModalTitle: 'Enregistrer un versement & émettre un reçu',
    studentLabel: 'Étudiant :',
    groupLabel: 'Groupe :',
    previouslyPaidLabel: 'Déjà versé :',
    currentRemainingLabel: 'Reste actuel à payer :',
    amountPayingNowLabel: 'Montant versé maintenant (DZD) *',
    paidInFullQuickBadge: '✓ Solde réglé — Confirmation immédiate et rappel levé',
    pendingToConfirmedNotice: '✓ Le statut d\'inscription passera automatiquement de En attente à Confirmé.',
    newDueDateField: 'Nouvelle date d\'échéance du solde (Màj rappel)',
    quickPayNotes: 'Remarques du versement',
    quickPayNotesPlaceholder: 'Remarque facultative...',
    confirmPayPrintBtn: 'Confirmer & Imprimer le reçu',
    recordingPayBtn: 'Enregistrement...',
    receiptInstituteName: 'Institut de Langues Harrington House',
    receiptInstituteSub: 'HARRINGTON HOUSE LANGUAGE INSTITUTE',
    receiptOfficialTitle: 'REÇU DE PAIEMENT OFFICIEL :',
    receiptDateLabel: 'Date :',
    receiptReceivedFrom: 'Reçu de M./Mme :',
    receiptPhone: 'N° de téléphone :',
    receiptForCourse: 'Pour le cours / groupe :',
    receiptTotalCourseFee: 'Montant total du cours :',
    receiptCurrentPaid: 'Montant versé :',
    receiptRemaining: 'Solde restant :',
    receiptPaidInFull: 'Réglé (0 DZD)',
    receiptPaymentMethod: 'Mode de paiement :',
    receiptReceiver: 'Réceptionnaire :',
    receiptReceiverSig: 'Signature du réceptionnaire',
    receiptInstituteSeal: 'Sceau officiel de l\'institut',
    receiptPrintBtn: 'Imprimer le reçu officiel',
    receiptCloseBtn: 'Fermer',
    examModalTitle: 'Enregistrer la note de l\'examen final',
    absenceBalanceLabel: 'Total des absences :',
    daysUnit: 'jours',
    timesUnit: 'fois',
    minutesUnit: 'min',
    examDisqualifiedAlert: '⚠️ Avertissement académique : Cet étudiant a dépassé le plafond d\'absences (3 jours). La saisie est archivée mais aucun certificat ne sera délivré selon le règlement.',
    examScoreField: 'Note à l\'examen (sur 100) *',
    examScorePlaceholder: 'Ex : 85',
    passingGradeNotice: 'La note de passage est de 60% et plus.',
    teacherFeedbackNotes: 'Appréciation de l\'enseignant (Optionnel)',
    teacherFeedbackPlaceholder: 'Remarques sur les résultats de l\'étudiant...',
    confirmExamScoreBtn: 'Enregistrer & Valider la note',
    confirmingExamBtn: 'Validation en cours...',
    refundModalTitle: 'Traitement du remboursement ou transfert',
    refundModalSub: 'Vérification automatique de l\'éligibilité selon le registre des présences et le démarrage du groupe',
    regReceiptLabel: 'Reçu enregistré :',
    totalAmountLabel: 'Montant total :',
    paidCurrentlyLabel: 'Montant versé :',
    checkingAttNotice: 'Vérification des présences et de l\'éligibilité...',
    refundBlockedTitle: 'Règlement strict : Remboursement financier verrouillé',
    refundBlockedDesc: (count, dates) => `L\'étudiant a déjà assisté à (${count} séance(s)) après le lancement (Dates : ${dates}).`,
    refundBlockedRule: 'Conformément au règlement de Harrington House : Aucun remboursement n\'est accordé dès lors qu\'une séance a été suivie.',
    altSolutionsHeader: 'Solutions alternatives pour la direction :',
    altSolutionsText: 'Au lieu d\'annuler, transférez l\'étudiant vers un autre groupe complet pour conserver l\'intégralité de ses droits et montants versés :',
    transferStudentBtn: 'Transférer l\'étudiant vers un autre groupe',
    refundEligibleTitle: 'Éligible au remboursement intégral ou au transfert immédiat',
    refundEligibleDesc: (enrolled, min) => `L\'étudiant n\'a suivi aucune séance et le groupe n\'a pas débuté faute de quorum (${enrolled} sur ${min} étudiants). Il a droit à un remboursement à 100% ou un transfert vers un autre groupe.`,
    tabFullRefund: 'Remboursement intégral (100%)',
    tabTransferGroup: 'Transférer vers un groupe prêt',
    refundAmountStudent: 'Montant remboursé à l\'étudiant :',
    refund100Desc: '✓ Remboursement à 100% sans aucune retenue suite au report du groupe.',
    refundPayoutMethod: 'Mode de décaissement de la caisse :',
    refundReasonOfficial: 'Motif officiel du remboursement (Imprimé sur le bon) :',
    confirmRefundActionBtn: 'Confirmer le remboursement & Imprimer le bon',
    processingRefundBtn: 'Traitement & émission du bon...',
    selectGroupPrompt: 'Sélectionnez un groupe disponible pour cette formation pour transférer l\'inscription et les fonds versés :',
    noOtherGroupsPrompt: 'Aucun autre groupe disponible pour cette formation actuellement.',
    teacherLabelShort: 'Enseignant :',
    capacityLabelShort: 'Capacité :',
    startLabelShort: 'Début :',
    confirmTransferActionBtn: 'Confirmer le transfert vers le groupe choisi',
    refundVoucherTitle: 'BON DE REMBOURSEMENT OFFICIEL :',
    voucherDateLabel: 'Date :',
    voucherOrigReceipt: 'Reçu d\'origine :',
    voucherRefundTo: 'Remboursé à M./Mme :',
    voucherPhone: 'N° de téléphone :',
    voucherForCourse: 'Pour le cours / groupe :',
    voucherPreviouslyPaid: 'Montant déjà versé :',
    voucherRefundAmount: 'Montant remboursé :',
    voucherFullAmountNote: '(Intégralité)',
    voucherMethod: 'Mode de remboursement :',
    voucherStaff: 'Agent :',
    voucherReason: 'Motif du remboursement :',
    voucherStudentAck: 'Décharge de réception de l\'étudiant',
    voucherInstituteSeal: 'Sceau officiel de l\'institut',
    voucherPrintBtn: 'Imprimer le bon de remboursement',
    noPhoneLabel: 'Sans téléphone',
    registeredInSystemLabel: 'Enregistré au système',
    cancelActionBtn: 'Annuler',
    closeVoucherBtn: 'Fermer',
    instituteOfficialName: 'Institut de langues Harrington House',
    quorumAwaitingBadge: '⏳ En attente de quorum',
    refundMethodCash: 'Espèces de la caisse d\'accueil (Cash)',
    refundMethodBank: 'Virement bancaire / CCP',
    refundMethodBaridimob: 'BaridiMob',
    refundReasonDelayedQuorum: 'Retard du lancement du groupe faute de quorum minimal',
    refundReasonEmergency: 'Circonstances personnelles urgentes avant le début de la formation',
    refundReasonScheduleConflict: 'Conflit d\'horaire avec l\'emploi du temps de l\'étudiant avant le lancement',
    refundReasonOther: 'Autre (Annulation à la demande de l\'étudiant avant le lancement)',
  }
};

function getDateAfter(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function getPaymentAlarm(enrollment, lang = 'ar') {
  if (!enrollment) return null;
  if (enrollment.status === 'refunded' || enrollment.status === 'cancelled' || enrollment.payment_status === 'refunded') return null;
  if (enrollment.payment_status === 'paid') return null;
  const isEn = lang === 'en';
  const isFr = lang === 'fr';

  if (!enrollment.payment_due_date) {
    return {
      type: 'undated',
      text: isEn ? 'Deferred payment without a set due date' : isFr ? 'Paiement différé sans date d\'échéance' : 'دفعة مؤجلة بدون موعد استحقاق محدد',
      shortText: isEn ? 'Undated' : isFr ? 'Non daté' : 'غير محدد التاريخ',
      badge: isEn ? 'Deferred (Undated)' : isFr ? 'Différé (Non daté)' : 'مؤجل (غير محدد)',
      days: 0,
      color: '#6b7280',
      bg: 'rgba(107, 114, 128, 0.1)',
      border: 'rgba(107, 114, 128, 0.25)',
      isAlert: false,
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(enrollment.payment_due_date);
  due.setHours(0, 0, 0, 0);

  const diffTime = due.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const absDays = Math.abs(diffDays);

  if (diffDays < 0) {
    return {
      type: 'overdue',
      text: isEn
        ? `Overdue by ${absDays} day(s)! (Due date: ${enrollment.payment_due_date})`
        : isFr
          ? `En retard de ${absDays} jour(s) ! (Date d'échéance : ${enrollment.payment_due_date})`
          : `متأخر عن الدفع منذ ${absDays} يوم! (تاريخ الموعد: ${enrollment.payment_due_date})`,
      shortText: isEn ? `Overdue ${absDays}d` : isFr ? `Retard ${absDays}j` : `متأخر ${absDays} يوم`,
      badge: isEn ? `Overdue ${absDays}d 🔔` : isFr ? `Retard ${absDays}j 🔔` : `متأخر ${absDays} يوم 🔔`,
      days: diffDays,
      color: '#ef4444',
      bg: 'rgba(239, 68, 68, 0.1)',
      border: 'rgba(239, 68, 68, 0.35)',
      isAlert: true,
      pulse: true,
    };
  } else if (diffDays === 0) {
    return {
      type: 'today',
      text: isEn
        ? `Payment due today (${enrollment.payment_due_date})!`
        : isFr
          ? `Paiement dû aujourd'hui (${enrollment.payment_due_date}) !`
          : `موعد الدفع المستحق اليوم (${enrollment.payment_due_date})!`,
      shortText: isEn ? 'Due today!' : isFr ? 'Dû aujourd\'hui !' : 'مستحق اليوم!',
      badge: isEn ? 'Due today! 🔔' : isFr ? 'Dû aujourd\'hui ! 🔔' : 'مستحق اليوم! 🔔',
      days: 0,
      color: '#d97706',
      bg: 'rgba(217, 119, 6, 0.12)',
      border: 'rgba(217, 119, 6, 0.35)',
      isAlert: true,
      pulse: true,
    };
  } else if (diffDays <= 3) {
    return {
      type: 'soon',
      text: isEn
        ? `Due soon in ${diffDays} day(s) (${enrollment.payment_due_date})`
        : isFr
          ? `Échéance proche dans ${diffDays} jour(s) (${enrollment.payment_due_date})`
          : `يستحق الدفع قريباً خلال ${diffDays} أيام (${enrollment.payment_due_date})`,
      shortText: isEn ? `In ${diffDays}d` : isFr ? `Dans ${diffDays}j` : `خلال ${diffDays} يوم`,
      badge: isEn ? `In ${diffDays}d` : isFr ? `Dans ${diffDays}j` : `خلال ${diffDays} يوم`,
      days: diffDays,
      color: '#b45309',
      bg: 'rgba(245, 158, 11, 0.1)',
      border: 'rgba(245, 158, 11, 0.25)',
      isAlert: false,
      pulse: false,
    };
  } else {
    return {
      type: 'future',
      text: isEn
        ? `Payment due date: ${enrollment.payment_due_date}`
        : isFr
          ? `Date d'échéance : ${enrollment.payment_due_date}`
          : `تاريخ استحقاق الدفع: ${enrollment.payment_due_date}`,
      shortText: isEn ? `Due on ${enrollment.payment_due_date}` : isFr ? `Échéance : ${enrollment.payment_due_date}` : `مؤجل لـ ${enrollment.payment_due_date}`,
      badge: isEn ? `Due on ${enrollment.payment_due_date}` : isFr ? `Échéance : ${enrollment.payment_due_date}` : `مؤجل لـ ${enrollment.payment_due_date}`,
      days: diffDays,
      color: 'var(--ink-muted)',
      bg: 'var(--cream)',
      border: 'var(--border)',
      isAlert: false,
      pulse: false,
    };
  }
}

const IS = {
  width: '100%', boxSizing: 'border-box',
  padding: '0.65rem 0.9rem', borderRadius: 8,
  border: '1px solid var(--border)', background: 'var(--cream)',
  fontSize: '0.875rem', fontFamily: "'Cairo','Segoe UI',sans-serif", outline: 'none',
};

export default function CourseGroupDetail() {
  const { id: courseId, gid } = useParams();
  const navigate = useNavigate();
  const { profile, role, isTeacher } = useAuth();
  const { language, isRtl } = useLanguage();
  const lang = language || 'ar';
  const tr = GROUP_DETAIL_I18N[lang] || GROUP_DETAIL_I18N.ar;
  const dateLocale = lang === 'en' ? 'en-US' : lang === 'fr' ? 'fr-FR' : 'ar-DZ';
  const daysDict = DAYS_I18N[language] || DAYS_I18N.ar;
  const enrollStatusDict = ENROLL_STATUS_I18N[language] || ENROLL_STATUS_I18N.ar;
  const payStatusDict = PAY_STATUS_I18N[language] || PAY_STATUS_I18N.ar;

  const userIsTeacher = isTeacher || role === 'teacher' || profile?.role === 'teacher';
  const canViewFinances = !userIsTeacher && ['admin', 'receptionist', 'accountant'].includes(profile?.role || role);
  const canManage = !userIsTeacher && ['admin', 'receptionist'].includes(profile?.role || role);
  const canViewPhoneNumbers = !userIsTeacher;

  const [group, setGroup] = useState(null);
  const [course, setCourse] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Active enrollments filter out refunded and cancelled students
  const activeEnrollments = useMemo(() => (
    (enrollments || []).filter(e => e.status !== 'refunded' && e.status !== 'cancelled')
  ), [enrollments]);

  // Refunded & cancelled enrollments for administrative audit and receipts
  const refundedEnrollments = useMemo(() => (
    (enrollments || []).filter(e => e.status === 'refunded' || e.status === 'cancelled')
  ), [enrollments]);

  // Modals & Receipts
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showEditGroup, setShowEditGroup] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [copiedWhatsAppReceipt, setCopiedWhatsAppReceipt] = useState(false);
  const [quickPayStudent, setQuickPayStudent] = useState(null);
  const [quickPayForm, setQuickPayForm] = useState({
    amount_paid: '',
    payment_method: 'cash',
    new_due_date: '',
    notes: ''
  });
  const [savingQuickPay, setSavingQuickPay] = useState(false);
  const [filterAlarmOnly, setFilterAlarmOnly] = useState(false);

  // Tabs navigation
  const [activeTab, setActiveTab] = useState('students'); // 'students' | 'attendance' | 'exams'

  // Attendance states
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [sessionNumber, setSessionNumber] = useState(1);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [attendanceSaveNotice, setAttendanceSaveNotice] = useState(false);

  // Exams & Certification states
  const [selectedStudentForCert, setSelectedStudentForCert] = useState(null);
  const [examModalStudent, setExamModalStudent] = useState(null);
  const [examFormScore, setExamFormScore] = useState('');
  const [examFormNotes, setExamFormNotes] = useState('');
  const [savingExam, setSavingExam] = useState(false);

  // Refund & Group Transfer States
  const [refundModalStudent, setRefundModalStudent] = useState(null);
  const [checkingAttendance, setCheckingAttendance] = useState(false);
  const [attendedSessionsCount, setAttendedSessionsCount] = useState(0);
  const [attendedDates, setAttendedDates] = useState([]);
  const [otherGroups, setOtherGroups] = useState([]);
  const [refundTab, setRefundTab] = useState('refund'); // 'refund' | 'transfer'
  const [selectedTransferGroupId, setSelectedTransferGroupId] = useState('');
  const [refundPaymentMethod, setRefundPaymentMethod] = useState('cash');
  const [refundReason, setRefundReason] = useState('delayed_quorum');
  const [processingRefund, setProcessingRefund] = useState(false);
  const [selectedRefundReceipt, setSelectedRefundReceipt] = useState(null);

  const [saving, setSaving] = useState(false);
  const [savingGroupEdit, setSavingGroupEdit] = useState(false);

  // Student Evaluations Controller Hook
  const {
    groupEvalsMap,
    saveEvaluation: saveGroupEvaluation,
    reloadGroupEvaluations
  } = useStudentEvaluations({ groupId: gid });
  const activeEvaluatedCount = useMemo(() => (
    activeEnrollments.filter(e => groupEvalsMap[e.student_id]).length
  ), [activeEnrollments, groupEvalsMap]);
  const [activeEvalStudent, setActiveEvalStudent] = useState(null);
  const [evalModalOpen, setEvalModalOpen] = useState(false);

  // Conflicts
  const [editHasConflict, setEditHasConflict] = useState(false);
  const [editConflicts, setEditConflicts] = useState([]);

  const [editGroupForm, setEditGroupForm] = useState({
    group_name: '', teacher_id: '',
    start_date: '', end_date: '',
    days_of_week: [], session_time: '', session_duration_hours: 1.5,
    schedule_slots: [],
    total_sessions: '', location: '',
    min_students: 3, max_students: 15,
    pricing_mode: 'age_tiered',
    adult_price: '',
    child_price: '',
    age_threshold: 14,
    price: '', currency: 'DZD', status: 'open',
  });

  // Enrollment form
  const [eForm, setEForm] = useState({
    search: '', studentId: null,
    student_name: '', student_phone: '',
    email: '', address: '',
    date_of_birth: '',
    guardian_name: '', guardian_phone: '',
    status: 'confirmed',
    payment_status: 'unpaid',
    amount_paid: '',
    payment_due_date: '',
    payment_method: 'cash',
    notes: '',
    id_card_url: '', id_card_key: '',
  });
  const [studentSuggestions, setStudentSuggestions] = useState([]);
  const [guardianRequired, setGuardianRequired] = useState(false);
  const [idCardFile, setIdCardFile] = useState(null);
  const [idCardPreview, setIdCardPreview] = useState('');
  const [idCardLightbox, setIdCardLightbox] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const { group: g, course: c, teachers: t, classrooms: cls } = await fetchCourseGroupDetail(gid, courseId);
      setGroup(g);
      setCourse(c);
      setTeachers(t);
      setClassrooms(cls);

      // check if guardian is required
      const extra = (g?.courses?.extra_fields || c?.extra_fields || {});
      setGuardianRequired(!!extra.guardian_required);

      const enr = await fetchGroupEnrollmentsFull(gid);
      setEnrollments(enr);
    } catch (e) { console.warn(e); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [gid]);

  // Attendance management logic
  async function loadAttendanceForDate(dateStr) {
    if (!gid) return;
    setLoadingAttendance(true);
    setAttendanceSaveNotice(false);
    try {
      const [attRecords, histRecords] = await Promise.all([
        fetchAttendanceForDate(gid, dateStr),
        fetchGroupAttendanceHistory(gid),
      ]);

      const currentAtt = attRecords || [];
      const newMap = {};
      activeEnrollments.forEach(e => {
        const found = currentAtt.find(a => a.enrollment_id === e.id);
        if (found) {
          newMap[e.id] = {
            status: found.status,
            late_minutes: found.late_minutes !== null && found.late_minutes !== undefined ? found.late_minutes : 15,
            notes: found.notes || ''
          };
        } else {
          // Default to present for quick receptionist workflow
          newMap[e.id] = { status: 'present', late_minutes: 15, notes: '' };
        }
      });
      setAttendanceMap(newMap);

      // Aggregate history
      const historyMap = {};
      (histRecords || []).forEach(r => {
        if (!historyMap[r.attendance_date]) {
          historyMap[r.attendance_date] = { date: r.attendance_date, session: r.session_number, present: 0, late: 0, absent: 0, excused: 0 };
        }
        if (r.status === 'present') historyMap[r.attendance_date].present += 1;
        else if (r.status === 'late') historyMap[r.attendance_date].late += 1;
        else if (r.status === 'absent') historyMap[r.attendance_date].absent += 1;
        else if (r.status === 'excused') historyMap[r.attendance_date].excused += 1;
      });
      const histList = Object.values(historyMap).sort((a, b) => new Date(b.date) - new Date(a.date));
      setAttendanceHistory(histList);

      if (currentAtt.length > 0 && currentAtt[0].session_number) {
        setSessionNumber(currentAtt[0].session_number);
      } else {
        setSessionNumber(histList.length + 1);
      }
    } catch (err) {
      console.warn('Error loading group attendance:', err);
    } finally {
      setLoadingAttendance(false);
    }
  }

  useEffect(() => {
    if (activeTab === 'attendance' && gid) {
      loadAttendanceForDate(sessionDate);
    }
  }, [activeTab, sessionDate, gid, activeEnrollments.length]);

  function handleMarkAllAttendance(status = 'present') {
    setAttendanceMap(prev => {
      const next = { ...prev };
      activeEnrollments.forEach(e => {
        next[e.id] = { ...(next[e.id] || {}), status };
      });
      return next;
    });
  }

  function setStudentStatus(enrollmentId, status, defaultMinutes = null) {
    setAttendanceMap(prev => {
      const prevStudent = prev[enrollmentId] || {};
      return {
        ...prev,
        [enrollmentId]: {
          ...prevStudent,
          status,
          late_minutes: defaultMinutes !== null ? defaultMinutes : (prevStudent.late_minutes || 15)
        }
      };
    });
  }

  function setStudentLateMinutes(enrollmentId, minutes) {
    const parsed = parseInt(minutes, 10);
    setAttendanceMap(prev => ({
      ...prev,
      [enrollmentId]: {
        ...(prev[enrollmentId] || {}),
        late_minutes: isNaN(parsed) ? 0 : Math.max(0, parsed)
      }
    }));
  }

  async function handleSaveAttendance() {
    if (!gid || activeEnrollments.length === 0) return;
    setSavingAttendance(true);
    setAttendanceSaveNotice(false);
    try {
      await deleteAttendanceForDate(gid, sessionDate);

      const recordsToInsert = activeEnrollments.map(e => ({
        group_id: gid,
        enrollment_id: e.id,
        student_id: e.student_id || null,
        student_name: e.student_name,
        teacher_id: group?.teacher_id || null,
        attendance_date: sessionDate,
        session_number: parseInt(sessionNumber) || null,
        status: attendanceMap[e.id]?.status || 'present',
        late_minutes: attendanceMap[e.id]?.status === 'late'
          ? (parseInt(attendanceMap[e.id]?.late_minutes, 10) || 15)
          : 0,
        notes: attendanceMap[e.id]?.notes || '',
        recorded_by: profile?.full_name || 'موظف الاستقبال',
      }));

      await insertAttendanceRecords(recordsToInsert);

      // Recompute total absences, late count, and total late minutes for active enrolled students
      for (const e of activeEnrollments) {
        const stAtts = await fetchEnrollmentAttendance(e.id);

        let totalAbsences = 0;
        let totalLates = 0;
        let totalLateMinutes = 0;

        (stAtts || []).forEach(att => {
          if (att.status === 'absent') totalAbsences++;
          if (att.status === 'late') {
            totalLates++;
            totalLateMinutes += (parseInt(att.late_minutes, 10) || 0);
          }
        });

        const isDisqualified = totalAbsences >= ABSENCE_LIMIT;

        await updateEnrollmentStats(e.id, {
          absence_count: totalAbsences,
          late_count: totalLates,
          total_late_minutes: totalLateMinutes,
          certificate_status: isDisqualified ? 'ineligible_absence' : (e.certificate_status === 'ineligible_absence' ? 'pending' : e.certificate_status)
        });
      }

      setAttendanceSaveNotice(true);
      await load();
      await loadAttendanceForDate(sessionDate);
    } catch (err) {
      console.warn('Error saving attendance:', err);
      alert('حدث خطأ أثناء حفظ الحضور: ' + (err.message || ''));
    } finally {
      setSavingAttendance(false);
    }
  }

  function openExamModal(student) {
    setExamModalStudent(student);
    setExamFormScore(student.exam_score !== null && student.exam_score !== undefined ? student.exam_score : '');
    setExamFormNotes(student.exam_notes || '');
  }

  async function handleSaveExamScore(e) {
    e?.preventDefault();
    if (!examModalStudent) return;
    setSavingExam(true);
    try {
      const scoreNum = parseFloat(examFormScore);
      if (isNaN(scoreNum) || scoreNum < 0 || scoreNum > 100) {
        alert('يرجى إدخال درجة امتحان صحيحة بين 0 و 100');
        setSavingExam(false);
        return;
      }

      const isDisqualified = (examModalStudent.absence_count || 0) >= ABSENCE_LIMIT;
      let certStatus = 'pending';
      let certNum = examModalStudent.certificate_number || null;
      let certDate = examModalStudent.certificate_date || null;

      if (isDisqualified) {
        certStatus = 'ineligible_absence';
      } else if (scoreNum >= PASSING_GRADE) {
        certStatus = 'issued';
        if (!certNum) {
          certNum = `HH-${Date.now().toString().slice(-6)}`;
          certDate = new Date().toISOString().split('T')[0];
        }
      } else {
        certStatus = 'failed_exam';
      }

      await updateEnrollmentExamScore(examModalStudent.id, {
        exam_score: scoreNum,
        exam_status: scoreNum >= PASSING_GRADE ? 'passed' : 'failed',
        exam_notes: examFormNotes || '',
        certificate_status: certStatus,
        certificate_number: certNum,
        certificate_date: certDate
      });

      setExamModalStudent(null);
      await load();
    } catch (err) {
      console.warn('Error saving exam score:', err);
      alert('حدث خطأ أثناء رصد درجة الامتحان: ' + (err.message || ''));
    } finally {
      setSavingExam(false);
    }
  }

  function handleOpenEditGroup() {
    let initialSlots = [];
    if (Array.isArray(group?.schedule_slots) && group.schedule_slots.length > 0) {
      initialSlots = group.schedule_slots;
    } else if (Array.isArray(group?.days_of_week) && group.days_of_week.length > 0) {
      initialSlots = group.days_of_week.map(d => ({
        day: d,
        start_time: group.session_time || '09:00',
        duration_hours: group.session_duration_hours || 1.5,
        day_ar: DAYS_KEY_MAP[d]?.ar || d,
      }));
    }

    const currentPricing = parseGroupPricing(group, course);

    setEditGroupForm({
      group_name: group.group_name || '',
      teacher_id: group.teacher_id || '',
      start_date: group.start_date || '',
      end_date: group.end_date || '',
      days_of_week: group.days_of_week || [],
      session_time: group.session_time || '',
      session_duration_hours: group.session_duration_hours || 1.5,
      schedule_slots: initialSlots,
      total_sessions: group.total_sessions || '',
      location: group.location || '',
      min_students: group.min_students || 3,
      max_students: group.max_students || 15,
      pricing_mode: currentPricing.pricingMode || 'standard',
      adult_price: currentPricing.adultPrice || group.price || '',
      child_price: currentPricing.childPrice || group.price || '',
      age_threshold: currentPricing.ageThreshold || 14,
      price: currentPricing.adultPrice || group.price || '',
      currency: currentPricing.currency || group.currency || 'DZD',
      status: group.status || 'open',
    });
    setShowEditGroup(true);
  }

  const toggleDayEdit = (day) => setEditGroupForm(prev => ({
    ...prev,
    days_of_week: prev.days_of_week.includes(day)
      ? prev.days_of_week.filter(d => d !== day)
      : [...prev.days_of_week, day]
  }));

  async function handleSaveGroupEdit(e) {
    e.preventDefault();
    if (editHasConflict) {
      alert('لا يمكن حفظ التعديل لوجود تعارض في جدول المعلم أو القاعة المختارة! يرجى مراجعة الأوقات.');
      return;
    }
    setSavingGroupEdit(true);
    try {
      const effectiveSlots = editGroupForm.schedule_slots || [];
      const effectiveDays = effectiveSlots.length > 0 ? effectiveSlots.map(s => s.day) : editGroupForm.days_of_week;
      const effectiveTime = effectiveSlots[0]?.start_time || editGroupForm.session_time || null;
      const effectiveDuration = parseFloat(effectiveSlots[0]?.duration_hours || editGroupForm.session_duration_hours) || 1.5;

      const isAgeTiered = editGroupForm.pricing_mode === 'age_tiered';
      const effectiveAdultPrice = parseFloat(isAgeTiered ? (editGroupForm.adult_price || editGroupForm.price) : editGroupForm.price) || 0;
      const effectiveChildPrice = parseFloat(isAgeTiered ? (editGroupForm.child_price || effectiveAdultPrice) : effectiveAdultPrice) || 0;
      const effectiveThreshold = parseInt(editGroupForm.age_threshold) || 14;

      const serializedPricing = serializeGroupPricing({
        pricingMode: editGroupForm.pricing_mode,
        adultPrice: effectiveAdultPrice,
        childPrice: effectiveChildPrice,
        ageThreshold: effectiveThreshold,
        currency: editGroupForm.currency || 'DZD',
      });

      const payload = {
        group_name: editGroupForm.group_name,
        teacher_id: editGroupForm.teacher_id || null,
        start_date: editGroupForm.start_date || null,
        end_date: editGroupForm.end_date || null,
        days_of_week: effectiveDays,
        session_time: effectiveTime,
        session_duration_hours: effectiveDuration,
        schedule_slots: effectiveSlots,
        total_sessions: parseInt(editGroupForm.total_sessions) || 0,
        location: editGroupForm.location || null,
        min_students: parseInt(editGroupForm.min_students) || 3,
        max_students: parseInt(editGroupForm.max_students) || 15,
        price: effectiveAdultPrice,
        discount_info: serializedPricing,
        currency: editGroupForm.currency,
        status: editGroupForm.status,
      };
      await updateCourseGroup(gid, payload);
      setShowEditGroup(false);
      load();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingGroupEdit(false);
    }
  }

  async function searchStudentsHandler(q) {
    if (!q || q.trim().length < 2) { setStudentSuggestions([]); return; }
    try {
      const data = await searchStudents(q.trim());
      setStudentSuggestions(data || []);
    } catch (err) {
      console.warn('searchStudentsHandler error:', err);
      setStudentSuggestions([]);
    }
  }

  function pickStudent(s) {
    const sName = s.student_name || s.full_name || '';
    const dob = s.date_of_birth || '';
    const priceRes = resolveStudentPrice(group, course, dob, language);
    setEForm(prev => {
      const autoAmount = prev.payment_status === 'paid'
        ? priceRes.applicablePrice
        : (prev.payment_status === 'partial' ? Math.round(priceRes.applicablePrice / 2) : 0);
      return {
        ...prev,
        studentId: s.id,
        student_code: s.student_code || '',
        student_name: sName,
        student_phone: s.phone || '',
        email: s.email || '',
        address: s.address || '',
        date_of_birth: dob,
        guardian_name: s.guardian_name || '',
        guardian_phone: s.guardian_phone || '',
        search: s.student_code ? `${sName} (${s.student_code})` : sName,
        amount_paid: autoAmount > 0 ? autoAmount : (prev.amount_paid || ''),
        id_card_url: s.id_card_url || '',
        id_card_key: s.id_card_key || '',
      };
    });
    // If existing student has an ID card, show preview
    if (s.id_card_url) setIdCardPreview(s.id_card_url);
    setStudentSuggestions([]);
  }

  function openQuickPayModal(enrollment) {
    const currentPaid = parseFloat(enrollment.amount_paid) || 0;
    const currentRem = (enrollment.remaining_balance !== null && enrollment.remaining_balance !== undefined)
      ? parseFloat(enrollment.remaining_balance)
      : Math.max(0, (parseFloat(group?.price) || 0) - currentPaid);

    setQuickPayStudent(enrollment);
    setQuickPayForm({
      amount_paid: currentRem > 0 ? currentRem : '',
      payment_method: 'cash',
      new_due_date: '',
      notes: '',
    });
  }

  async function handleQuickPaySubmit(e) {
    e.preventDefault();
    if (!quickPayStudent) return;
    const payAmt = parseFloat(quickPayForm.amount_paid) || 0;
    if (payAmt <= 0) {
      alert('يرجى إدخال مبلغ دفع صالح');
      return;
    }

    setSavingQuickPay(true);
    try {
      const prevPaid = parseFloat(quickPayStudent.amount_paid) || 0;
      const prevRem = (quickPayStudent.remaining_balance !== null && quickPayStudent.remaining_balance !== undefined)
        ? parseFloat(quickPayStudent.remaining_balance)
        : Math.max(0, (parseFloat(group?.price) || 0) - prevPaid);
      const totalFee = prevPaid + prevRem || (parseFloat(group?.price) || 0);

      const newPaidTotal = prevPaid + payAmt;
      const newRem = Math.max(0, totalFee - newPaidTotal);
      const newStatus = newRem === 0 ? 'paid' : 'partial';
      const newDueDate = newRem === 0 ? null : (quickPayForm.new_due_date || quickPayStudent.payment_due_date || null);
      const receiptNo = `REC-${Date.now().toString().slice(-6)}`;

      // 1. Record in academy_payments
      const payRecord = {
        receipt_number: receiptNo,
        student_id: quickPayStudent.student_id || null,
        student_name: quickPayStudent.student_name,
        student_phone: quickPayStudent.student_phone,
        course_name: `${course?.title_ar || 'الكورس'} - ${group?.group_name || ''}`,
        total_fee: totalFee,
        amount_paid: payAmt,
        remaining_balance: newRem,
        payment_method: quickPayForm.payment_method || 'cash',
        notes: `دفعة لاحقة - المجموعة: ${group?.group_name || ''}. ${quickPayForm.notes || ''}`.trim(),
        received_by: profile?.full_name || 'موظف الاستقبال',
      };
      try { await createAcademyPayment(payRecord); } catch (pErr) { console.warn('Could not insert payment record:', pErr); }

      // 2. Update course_enrollments
      // AUTOMATIC CONFIRMATION RULE:
      // When a student pays the balance in full (newRem === 0)
      // OR makes a payment on a pending enrollment,
      // their status is automatically updated to 'confirmed'
      const updatePayload = {
        payment_status: newStatus,
        amount_paid: newPaidTotal,
        remaining_balance: newRem,
        payment_due_date: newDueDate,
        receipt_number: receiptNo,
      };

      if (newRem === 0 || quickPayStudent.status === 'pending') {
        updatePayload.status = 'confirmed';
      }

      await updateEnrollment(quickPayStudent.id, updatePayload);

      // 3. Open receipt modal for printing
      setSelectedReceipt({
        receipt_number: receiptNo,
        student_name: quickPayStudent.student_name,
        student_phone: quickPayStudent.student_phone,
        course_name: `${course?.title_ar || 'الكورس'} - ${group?.group_name || ''}`,
        total_fee: totalFee,
        amount_paid: payAmt,
        remaining_balance: newRem,
        payment_method: quickPayForm.payment_method || 'cash',
        received_by: profile?.full_name || 'موظف الاستقبال',
        created_at: new Date().toISOString(),
        student_code: quickPayStudent.academy_students?.student_code || null,
        currency: group?.currency || (language === 'ar' ? 'د.ج' : 'DZD'),
        portal_url: `${window.location.origin}/portal/login`,
      });

      setQuickPayStudent(null);
      load();
    } catch (err) {
      alert(err.message || 'خطأ أثناء تسجيل الدفعة');
    } finally {
      setSavingQuickPay(false);
    }
  }

  async function handleEnroll(e) {
    e.preventDefault();
    if (!eForm.student_name) { alert('يرجى إدخال أو اختيار اسم الطالب'); return; }
    if (!eForm.date_of_birth) { alert('يرجى إدخال تاريخ ميلاد الطالب لتحديد الفئة العمرية والسعر المناسب للمجموعة'); return; }
    setSaving(true);
    try {
      // Upload ID card if a new file was selected
      let finalIdCardUrl = eForm.id_card_url || '';
      let finalIdCardKey = eForm.id_card_key || '';
      if (idCardFile) {
        const uploadResult = await uploadStudentIdCard(idCardFile, eForm.student_phone || eForm.student_name);
        finalIdCardUrl = uploadResult.url;
        finalIdCardKey = uploadResult.key;
      }

      const studentPriceInfo = resolveStudentPrice(group, course, eForm.date_of_birth, language);
      const studentPrice = studentPriceInfo.applicablePrice;
      let paidAmount = 0;
      let dueDate = null;

      if (eForm.payment_status === 'paid') {
        paidAmount = parseFloat(eForm.amount_paid) || studentPrice;
        dueDate = null;
      } else if (eForm.payment_status === 'partial') {
        paidAmount = parseFloat(eForm.amount_paid) || 0;
        dueDate = eForm.payment_due_date || getDateAfter(7);
      } else {
        // unpaid (deferred payment)
        paidAmount = 0;
        dueDate = eForm.payment_due_date || (group?.start_date || getDateAfter(7));
      }

      const remainingBalance = Math.max(0, studentPrice - paidAmount);
      const isPaidInFull = remainingBalance === 0 || eForm.payment_status === 'paid';
      const finalPaymentStatus = isPaidInFull ? 'paid' : (paidAmount > 0 ? 'partial' : 'unpaid');
      const finalDueDate = isPaidInFull ? null : dueDate;
      // AUTOMATIC CONFIRMATION RULE:
      // If paying in full, registration status is ALWAYS 'confirmed' automatically
      const finalEnrollStatus = isPaidInFull ? 'confirmed' : eForm.status;
      const receiptNo = paidAmount > 0 ? `REC-${Date.now().toString().slice(-6)}` : null;

      let assignedStudentId = eForm.studentId || null;
      let assignedCode = eForm.student_code || null;
      let generatedPass = null;
      let loginEmail = null;

      if (!assignedStudentId && eForm.student_phone) {
        try {
          const existingStudent = await findStudentByPhone(eForm.student_phone);
          if (existingStudent?.id) {
            assignedStudentId = existingStudent.id;
            assignedCode = existingStudent.student_code || null;
          } else {
            const newStudent = await createStudent({
              student_name: eForm.student_name,
              phone: eForm.student_phone,
              email: eForm.email || null,
              address: eForm.address || null,
              date_of_birth: eForm.date_of_birth || null,
              guardian_name: eForm.guardian_name || null,
              guardian_phone: eForm.guardian_phone || null,
              id_card_url: finalIdCardUrl || null,
              id_card_key: finalIdCardKey || null,
              target_language: course?.teaching_language || 'english',
              level: course?.level || 'A1',
              status: 'active',
            });
            if (newStudent?.id) {
              assignedStudentId = newStudent.id;
              assignedCode = newStudent.student_code || null;

              // Auto-provision 1-step student portal account
              try {
                const autoPassword = generateStudentSimplePassword(eForm.student_name, assignedCode || '1001');
                const autoEmail = generateStudentLoginEmail(assignedCode);
                const rpcRes = await adminSetStudentAccount({
                  studentId: newStudent.id,
                  password: autoPassword,
                  customCode: assignedCode || undefined,
                  loginEmail: autoEmail,
                });
                if (rpcRes?.student_code) assignedCode = rpcRes.student_code;
                if (rpcRes?.email) loginEmail = rpcRes.email;
                generatedPass = autoPassword;
              } catch (accErr) {
                console.warn('Student account auto-provision error:', accErr);
              }
            }
          }
        } catch (syncErr) {
          console.warn('Sync student error:', syncErr);
        }
      }

      // If existing student, update date_of_birth, email, address, id_card if provided
      if (assignedStudentId) {
        try {
          const updateFields = { date_of_birth: eForm.date_of_birth || undefined };
          if (eForm.email) updateFields.email = eForm.email;
          if (eForm.address) updateFields.address = eForm.address;
          if (finalIdCardUrl) { updateFields.id_card_url = finalIdCardUrl; updateFields.id_card_key = finalIdCardKey; }
          await updateStudent(assignedStudentId, updateFields);
        } catch (uErr) {
          console.warn('Update student error:', uErr);
        }
      }

      // ── Duplicate enrollment guard ─────────────────────────────────
      if (assignedStudentId) {
        const duplicate = await checkDuplicateEnrollment(assignedStudentId, gid);
        if (duplicate) {
          const enrollDate = new Date(duplicate.created_at).toLocaleDateString('ar-DZ');
          showToast(
            language === 'en'
              ? `This student is already enrolled in this group (since ${new Date(duplicate.created_at).toLocaleDateString()}).`
              : language === 'fr'
                ? `Cet étudiant est déjà inscrit dans ce groupe (depuis le ${new Date(duplicate.created_at).toLocaleDateString()}).`
                : `هذا الطالب مسجل مسبقاً في هذه المجموعة (منذ ${enrollDate}).`,
            'warning'
          );
          setSavingEnroll(false);
          return;
        }
      }
      // ───────────────────────────────────────────────────────────────

      const tierNote = `[فئة السعر: ${studentPriceInfo.tierLabel} - ${studentPrice.toLocaleString()} ${group?.currency || 'د.ج'}]`;
      const combinedNotes = eForm.notes ? `${tierNote} ${eForm.notes}` : tierNote;

      const payload = {
        group_id: gid,
        student_id: assignedStudentId,
        student_name: eForm.student_name,
        student_phone: eForm.student_phone,
        guardian_name: eForm.guardian_name,
        guardian_phone: eForm.guardian_phone,
        status: finalEnrollStatus,
        payment_status: finalPaymentStatus,
        payment_due_date: finalDueDate,
        amount_paid: paidAmount,
        remaining_balance: remainingBalance,
        receipt_number: receiptNo,
        notes: combinedNotes,
        enrolled_by: profile?.full_name || 'موظف',
      };
      await createEnrollment(payload);

      // If payment was made, also record in academy_payments
      if (paidAmount > 0) {
        try {
          await createAcademyPayment({
            receipt_number: receiptNo,
            student_id: assignedStudentId,
            student_name: eForm.student_name,
            student_phone: eForm.student_phone,
            course_name: `${course?.title_ar || 'الكورس'} - ${group?.group_name || ''}`,
            total_fee: studentPrice,
            amount_paid: paidAmount,
            remaining_balance: remainingBalance,
            payment_method: eForm.payment_method || 'cash',
            notes: `تسجيل في المجموعة: ${group?.group_name || ''} (${studentPriceInfo.tierLabel}). ${eForm.notes || ''}`.trim(),
            received_by: profile?.full_name || 'موظف الاستقبال',
          });
        } catch (payErr) {
          console.warn('academy_payments insert error:', payErr);
        }
      }

      // increment enrolled_count
      await updateCourseGroupEnrolledCount(gid, (group?.enrolled_count || 0) + 1);

      setShowEnrollModal(false);
      setEForm({
        search: '', studentId: null, student_name: '', student_phone: '',
        email: '', address: '',
        date_of_birth: '', guardian_name: '', guardian_phone: '', status: 'confirmed',
        payment_status: 'unpaid', amount_paid: '', payment_due_date: '',
        payment_method: 'cash', notes: '',
        id_card_url: '', id_card_key: '',
      });
      setIdCardFile(null);
      setIdCardPreview('');

      const receiptData = {
        receipt_number: receiptNo || `REC-${Date.now().toString().slice(-6)}`,
        student_id: assignedStudentId,
        student_name: eForm.student_name,
        student_phone: eForm.student_phone,
        course_name: `${course?.title_ar || 'الكورس'} - ${group?.group_name || ''}`,
        total_fee: studentPrice,
        amount_paid: paidAmount,
        remaining_balance: remainingBalance,
        payment_method: eForm.payment_method || 'cash',
        received_by: profile?.full_name || 'موظف الاستقبال',
        created_at: new Date().toISOString(),
        currency: group?.currency || (language === 'ar' ? 'د.ج' : 'DZD'),
        student_code: assignedCode,
        password: generatedPass,
        login_email: loginEmail || (assignedCode ? generateStudentLoginEmail(assignedCode) : null),
        portal_url: `${window.location.origin}/portal/login`,
      };

      // If payment was made, open printable receipt immediately!
      if (paidAmount > 0) {
        setSelectedReceipt(receiptData);
      } else if (assignedCode && generatedPass) {
        // Deferred payment for new student: open receipt modal so credentials can be printed or shared via WhatsApp
        setSelectedReceipt({
          ...receiptData,
          receipt_number: `ACC-${Date.now().toString().slice(-6)}`,
        });
      } else {
        // Deferred payment for existing student
        alert(`تم تسجيل الطالب بنجاح! \nتم تحديد موعد استحقاق الدفع في: ${dueDate || 'تاريخ لاحق'}.\nتم برمجة منبه تلقائي لمتابعة الدفع.`);
      }

      load();
    } catch (err) { alert(err.message); }
    finally { setSaving(false); }
  }

  async function changeEnrollStatus(enrollId, status) {
    await updateEnrollmentStatus(enrollId, status);
    load();
  }

  async function openRefundModal(student) {
    setRefundModalStudent(student);
    setCheckingAttendance(true);
    setRefundTab('refund');
    setRefundPaymentMethod('cash');
    setRefundReason('تأخر انطلاق الفوج لعدم اكتمال النصاب الأدنى للطلاب');
    setSelectedTransferGroupId('');
    setAttendedSessionsCount(0);
    setAttendedDates([]);

    try {
      const attData = await fetchStudentGroupAttendance(gid, student.id, student.student_id);

      const attended = (attData || []).filter(a =>
        a.status === 'present' || a.status === 'late' || (parseInt(a.late_minutes, 10) || 0) > 0
      );

      setAttendedSessionsCount(attended.length);
      setAttendedDates(attended.map(a => a.attendance_date));

      const grpData = await fetchOtherGroupsForCourse(courseId, gid);
      setOtherGroups(grpData);
    } catch (err) {
      console.warn('Error loading attendance for refund:', err);
    } finally {
      setCheckingAttendance(false);
    }
  }

  async function handleConfirmRefund() {
    if (!refundModalStudent) return;
    setProcessingRefund(true);
    try {
      const student = refundModalStudent;
      const paidAmt = parseFloat(student.amount_paid) || 0;
      const refNumber = `REF-${Date.now().toString().slice(-6)}`;
      const courseTitle = `${(lang === 'en' ? (course?.title_en || course?.title_ar) : lang === 'fr' ? (course?.title_fr || course?.title_en || course?.title_ar) : course?.title_ar) || 'الكورس'} - ${group?.group_name || ''}`;

      const refundReasonsMap = {
        delayed_quorum: tr.refundReasonDelayedQuorum,
        emergency: tr.refundReasonEmergency,
        schedule_conflict: tr.refundReasonScheduleConflict,
        other: tr.refundReasonOther,
      };
      const selectedReasonText = refundReasonsMap[refundReason] || refundReason || tr.refundReasonDelayedQuorum;

      const refundMethodsMap = {
        cash: tr.refundMethodCash,
        bank_transfer: tr.refundMethodBank,
        baridimob: tr.refundMethodBaridimob,
      };
      const selectedMethodText = refundMethodsMap[refundPaymentMethod] || refundPaymentMethod;
      const currencyLabel = group?.currency || (language === 'ar' ? 'د.ج' : 'DZD');

      await updateEnrollmentRefund(student.id, {
        status: 'refunded',
        payment_status: paidAmt > 0 ? 'refunded' : 'unpaid',
        remaining_balance: 0,
        payment_due_date: null,
        notes: `${student.notes || ''} [${lang === 'ar' ? 'استرداد مالي كامل' : lang === 'fr' ? 'Remboursement intégral' : 'Full refund'}: ${paidAmt.toLocaleString()} ${currencyLabel} - ${refNumber}. ${tr.voucherReason} ${selectedReasonText}]`.trim()
      });

      await updateCourseGroupEnrolledCount(gid, Math.max(0, (group?.enrolled_count || 1) - 1));

      // Synchronize student status to inactive if no other active courses exist
      if (student.student_id) {
        try {
          const { data: otherActive } = await portalClient.database
            .from('course_enrollments')
            .select('id, status')
            .eq('student_id', student.student_id)
            .eq('status', 'confirmed');
          const remainingActive = (otherActive || []).filter(e => e.id !== student.id);
          if (remainingActive.length === 0) {
            await updateStudentStatus(student.student_id, 'inactive');
          }
        } catch (stErr) {
          console.warn('Could not sync student status to inactive:', stErr);
        }
      }

      if (paidAmt > 0) {
        try {
          await createAcademyExpense({
            category: 'استرداد رسوم',
            title: `استرداد رسوم دورة: ${courseTitle} - للطالب: ${student.student_name}`,
            amount: paidAmt,
            paid_to: student.student_name,
            payment_method: refundPaymentMethod,
            notes: `سند استرجاع مالي رسمي رقم ${refNumber} بموجب الوصل الأصلي: ${student.receipt_number || tr.registeredInSystemLabel}. سبب الاسترداد: ${selectedReasonText}`,
            recorded_by: profile?.full_name || (language === 'ar' ? 'موظف الاستقبال' : language === 'fr' ? 'Agent d\'accueil' : 'Reception Staff')
          });
        } catch (expErr) {
          console.warn('Could not insert expense for refund:', expErr);
        }
      }

      const voucherData = {
        refund_number: refNumber,
        original_receipt: student.receipt_number || tr.registeredInSystemLabel,
        student_name: student.student_name,
        student_phone: student.student_phone,
        course_name: courseTitle,
        total_fee: ((parseFloat(student.amount_paid) || 0) + (parseFloat(student.remaining_balance) || 0)) || group?.price || 0,
        amount_previously_paid: paidAmt,
        refund_amount: paidAmt,
        payment_method: refundPaymentMethod,
        reason: selectedReasonText,
        refunded_by: profile?.full_name || (language === 'ar' ? 'موظف الاستقبال' : language === 'fr' ? 'Agent d\'accueil' : 'Reception Staff'),
        created_at: new Date().toISOString()
      };

      setRefundModalStudent(null);
      setSelectedRefundReceipt(voucherData);
      await load();
    } catch (err) {
      alert(err.message || (lang === 'ar' ? 'حدث خطأ أثناء معالجة الاسترداد' : 'Error processing refund'));
    } finally {
      setProcessingRefund(false);
    }
  }

  async function handleConfirmTransfer() {
    if (!refundModalStudent || !selectedTransferGroupId) return;
    setProcessingRefund(true);
    try {
      const student = refundModalStudent;
      const targetGroup = otherGroups.find(g => g.id === selectedTransferGroupId);
      if (!targetGroup) throw new Error('يرجى اختيار الفوج المراد التحويل إليه');

      const paidAmt = parseFloat(student.amount_paid) || 0;
      const targetPrice = parseFloat(targetGroup.price) || 0;
      const newRem = Math.max(0, targetPrice - paidAmt);
      const newPayStatus = newRem === 0 ? 'paid' : (paidAmt > 0 ? 'partial' : 'unpaid');

      await updateEnrollmentRefund(student.id, {
        group_id: targetGroup.id,
        status: 'confirmed',
        remaining_balance: newRem,
        payment_status: newPayStatus,
        notes: `${student.notes || ''} [تم التحويل من فوج "${group?.group_name}" إلى "${targetGroup.group_name}" لعدم اكتمال نصاب الفوج السابق]`.trim()
      });

      await updateCourseGroupEnrolledCount(gid, Math.max(0, (group?.enrolled_count || 1) - 1));
      await updateCourseGroupEnrolledCount(targetGroup.id, (targetGroup.enrolled_count || 0) + 1);

      setRefundModalStudent(null);
      alert(`تم تحويل الطالب "${student.student_name}" بنجاح إلى فوج "${targetGroup.group_name}"! تم ترحيل كامل الرصيد المدفوع (${paidAmt.toLocaleString()} د.ج).`);
      await load();
    } catch (err) {
      alert(err.message || 'حدث خطأ أثناء تحويل الطالب');
    } finally {
      setProcessingRefund(false);
    }
  }

  function openReprintRefundReceipt(e) {
    const refMatch = e.notes?.match(/REF-\d+/);
    const refNo = refMatch ? refMatch[0] : `REF-${e.id.slice(0, 6).toUpperCase()}`;
    const paidAmt = parseFloat(e.amount_paid) || 0;
    setSelectedRefundReceipt({
      refund_number: refNo,
      original_receipt: e.receipt_number || 'مسجل بالنظام',
      student_name: e.student_name,
      student_phone: e.student_phone,
      course_name: `${course?.title_ar || 'الكورس'} - ${group?.group_name || ''}`,
      total_fee: ((parseFloat(e.amount_paid) || 0) + (parseFloat(e.remaining_balance) || 0)) || group?.price || 0,
      amount_previously_paid: paidAmt,
      refund_amount: paidAmt,
      payment_method: 'نقداً',
      reason: 'عدم اكتمال النصاب الأدنى للفوج قبل الانطلاق',
      refunded_by: e.enrolled_by || 'إدارة المعهد',
      created_at: e.created_at || new Date().toISOString()
    });
  }

  if (loading) return <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--ink-light)', fontFamily: "'Cairo',sans-serif" }}>{tr.loading}</div>;
  if (!group) return <div style={{ padding: '4rem', textAlign: 'center', color: '#ef4444', fontFamily: "'Cairo',sans-serif" }}>{tr.notFound}</div>;

  const pct = group.max_students > 0 ? Math.min(100, Math.round((group.enrolled_count || 0) / group.max_students * 100)) : 0;
  const totalHours = (group.session_duration_hours || 0) * (group.total_sessions || 0);

  return (
    <div style={{ padding: '2rem', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>

      {/* Back nav */}
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: 16, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
        <button onClick={() => navigate('/portal/courses')} style={{ background: 'none', border: 'none', color: 'var(--gold)', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700, fontSize: '0.82rem', padding: 0 }}>{tr.coursesBreadcrumb}</button>
        {isRtl ? <ChevronLeft size={13} /> : <ChevronRight size={13} />}
        <button onClick={() => navigate(`/portal/courses/${courseId}`)} style={{ background: 'none', border: 'none', color: 'var(--gold)', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700, fontSize: '0.82rem', padding: 0 }}>
          {group.courses?.[language === 'en' ? 'title_en' : language === 'fr' ? 'title_fr' : 'title_ar'] || group.courses?.title_ar || tr.courseDefault}
        </button>
        {isRtl ? <ChevronLeft size={13} /> : <ChevronRight size={13} />}
        <span>{group.group_name}</span>
      </div>

      {/* Group Header */}
      <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 16, padding: '1.5rem', marginBottom: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy)' }}>{group.group_name}</h1>
            {group.academy_teachers?.full_name && (
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                {tr.teacherPrefix} <strong style={{ color: 'var(--navy)' }}>{group.academy_teachers.full_name}</strong>
              </p>
            )}
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button onClick={() => navigate(`/portal/virtual-rooms?groupId=${gid || group?.id}`)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.65rem 1.15rem', background: 'var(--navy)', border: 'none', borderRadius: 9, color: '#fff', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem', boxShadow: 'var(--shadow-sm)' }}>
              <Video size={16} color="var(--gold)" /> {language === 'en' ? 'Virtual Classroom' : language === 'fr' ? 'Salle virtuelle' : 'الغرفة الافتراضية للفوج'}
            </button>
            {canManage && (
              <>
                <button onClick={handleOpenEditGroup}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.65rem 1.1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, color: 'var(--navy)', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem' }}>
                  <Edit2 size={15} color="var(--gold)" /> {tr.editGroupBtn}
                </button>
                <button onClick={() => setShowEnrollModal(true)}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.65rem 1.25rem', background: 'var(--gold)', border: 'none', borderRadius: 9, color: '#fff', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem' }}>
                  <Plus size={15} /> {tr.enrollStudentBtn}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Info grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: '0.75rem', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
          {[
            group.schedule_slots && group.schedule_slots.length > 0 ? {
              label: tr.weeklySchedule,
              val: group.schedule_slots.map(s => `${daysDict[s.day] || DAYS_AR[s.day] || s.day_ar || s.day} (${s.start_time?.slice(0, 5)})`).join(' • ')
            } : {
              label: tr.days,
              val: group.days_of_week?.map(d => daysDict[d] || DAYS_AR[d] || d).join('، ') || '—'
            },
            ...(group.schedule_slots && group.schedule_slots.length > 0 ? [] : [{
              label: tr.time,
              val: group.session_time ? group.session_time.slice(0, 5) : '—'
            }]),
            { label: tr.startDate, val: group.start_date ? new Date(group.start_date).toLocaleDateString(dateLocale) : '—' },
            { label: tr.endDate, val: group.end_date ? new Date(group.end_date).toLocaleDateString(dateLocale) : '—' },
            { label: tr.location, val: group.location || '—' },
            { label: tr.sessionDuration, val: `${group.session_duration_hours} ${tr.hoursUnit}` },
            { label: tr.totalSessions, val: group.total_sessions || '—' },
            { label: tr.totalHours, val: totalHours > 0 ? `${totalHours} ${tr.hoursUnit}` : '—' },
            ...(canViewFinances ? [
              {
                label: tr.price,
                val: (() => {
                  const grpPricing = parseGroupPricing(group, course);
                  if (grpPricing.pricingMode === 'age_tiered') {
                    return `🧒 ${grpPricing.childPrice.toLocaleString()} (< ${grpPricing.ageThreshold}) / 🧑 ${grpPricing.adultPrice.toLocaleString()} (≥ ${grpPricing.ageThreshold}) ${group.currency || (language === 'ar' ? 'د.ج' : 'DZD')}`;
                  }
                  return group.price > 0 ? `${parseFloat(group.price).toLocaleString()} ${group.currency || (language === 'ar' ? 'د.ج' : 'DZD')}` : tr.free;
                })()
              },
              { label: tr.registrationFee, val: group.registration_fee > 0 ? `${parseFloat(group.registration_fee).toLocaleString()} ${group.currency || (language === 'ar' ? 'د.ج' : 'DZD')}` : '—' },
            ] : []),
          ].map(({ label, val }) => (
            <div key={label} style={{ background: 'var(--cream)', borderRadius: 8, padding: '0.6rem 0.85rem' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--ink-light)', fontWeight: 600, marginBottom: 2 }}>{label}</div>
              <div style={{ fontWeight: 700, color: 'var(--navy)' }}>{val}</div>
            </div>
          ))}
        </div>

        {/* Capacity progress */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--ink-muted)', marginBottom: 6, fontWeight: 600 }}>
            <span>{tr.capacity}</span>
            <span>{tr.seatsRatio(group.enrolled_count || 0, group.max_students, pct)}</span>
          </div>
          <div style={{ height: 10, background: '#e5e7eb', borderRadius: 100, overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: pct >= 100 ? '#ef4444' : pct >= 80 ? '#f59e0b' : '#16a34a', borderRadius: 100, transition: 'width 0.4s' }} />
          </div>
        </div>

        {/* Quorum & Launch Status Banner */}
        {(() => {
          const minStudents = group.min_students || 3;
          const activeCount = enrollments.filter(e => e.status !== 'refunded' && e.status !== 'cancelled').length;
          const isQuorumReached = activeCount >= minStudents;

          if (!isQuorumReached) {
            return (
              <div style={{
                marginTop: '1rem', padding: '0.85rem 1.1rem', borderRadius: 10,
                background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(245,158,11,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#b45309', flexShrink: 0 }}>
                    <Clock size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#92400e' }}>
                      {tr.quorumWaitingTitle(activeCount, minStudents)}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#b45309', marginTop: 2 }}>
                      {canViewFinances ? tr.quorumWaitingFinanceDesc : tr.quorumWaitingTeacherDesc}
                    </div>
                  </div>
                </div>
                {canViewFinances ? (
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '4px 12px', borderRadius: 100, background: 'rgba(245,158,11,0.2)', color: '#92400e', border: '1px solid rgba(245,158,11,0.3)' }}>
                    {tr.quorumWaitingFinanceBadge}
                  </span>
                ) : (
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '4px 12px', borderRadius: 100, background: 'rgba(245,158,11,0.15)', color: '#b45309' }}>
                    {tr.quorumWaitingTeacherBadge}
                  </span>
                )}
              </div>
            );
          } else {
            return (
              <div style={{
                marginTop: '1rem', padding: '0.85rem 1.1rem', borderRadius: 10,
                background: 'rgba(22,163,74,0.08)', border: '1px solid rgba(22,163,74,0.25)',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(22,163,74,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#166534', flexShrink: 0 }}>
                    <CheckCircle2 size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#166534' }}>
                      {tr.quorumReachedTitle(activeCount, minStudents)}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#15803d', marginTop: 2 }}>
                      {canViewFinances ? tr.quorumReachedFinanceDesc : tr.quorumReachedTeacherDesc}
                    </div>
                  </div>
                </div>
                <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '4px 12px', borderRadius: 100, background: 'rgba(22,163,74,0.18)', color: '#166534', border: '1px solid rgba(22,163,74,0.3)' }}>
                  {tr.quorumReachedBadge}
                </span>
              </div>
            );
          }
        })()}
      </div>

      {/* ── SECTION TABS ── */}
      <div style={{
        display: 'flex', gap: 8, marginBottom: '1.5rem',
        borderBottom: '2px solid rgba(196,149,42,0.2)', paddingBottom: 4,
        overflowX: 'auto'
      }}>
        <button
          type="button"
          onClick={() => setActiveTab('students')}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '0.75rem 1.4rem', borderRadius: '10px 10px 0 0',
            border: 'none', borderBottom: activeTab === 'students' ? '3px solid var(--gold)' : '3px solid transparent',
            background: activeTab === 'students' ? 'var(--navy)' : 'var(--white)',
            color: activeTab === 'students' ? '#fff' : 'var(--navy)',
            fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer', fontFamily: 'inherit',
            boxShadow: activeTab === 'students' ? '0 4px 12px rgba(0,19,38,0.15)' : 'none',
            transition: 'all 0.2s ease'
          }}
        >
          <Users size={17} color={activeTab === 'students' ? 'var(--gold)' : 'var(--navy)'} />
          <span>{canViewFinances ? tr.tabStudentsFinances : tr.tabStudents}</span>
          <span style={{
            fontSize: '0.72rem', padding: '2px 7px', borderRadius: 100,
            background: activeTab === 'students' ? 'rgba(196,149,42,0.25)' : 'var(--cream)',
            color: activeTab === 'students' ? 'var(--gold)' : 'var(--ink-muted)',
            fontWeight: 700
          }}>
            {activeEnrollments.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('attendance')}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '0.75rem 1.4rem', borderRadius: '10px 10px 0 0',
            border: 'none', borderBottom: activeTab === 'attendance' ? '3px solid var(--gold)' : '3px solid transparent',
            background: activeTab === 'attendance' ? 'var(--navy)' : 'var(--white)',
            color: activeTab === 'attendance' ? '#fff' : 'var(--navy)',
            fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer', fontFamily: 'inherit',
            boxShadow: activeTab === 'attendance' ? '0 4px 12px rgba(0,19,38,0.15)' : 'none',
            transition: 'all 0.2s ease'
          }}
        >
          <ClipboardCheck size={17} color={activeTab === 'attendance' ? 'var(--gold)' : 'var(--navy)'} />
          <span>{tr.tabAttendance}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('exams')}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '0.75rem 1.4rem', borderRadius: '10px 10px 0 0',
            border: 'none', borderBottom: activeTab === 'exams' ? '3px solid var(--gold)' : '3px solid transparent',
            background: activeTab === 'exams' ? 'var(--navy)' : 'var(--white)',
            color: activeTab === 'exams' ? '#fff' : 'var(--navy)',
            fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer', fontFamily: 'inherit',
            boxShadow: activeTab === 'exams' ? '0 4px 12px rgba(0,19,38,0.15)' : 'none',
            transition: 'all 0.2s ease'
          }}
        >
          <Award size={17} color={activeTab === 'exams' ? 'var(--gold)' : 'var(--navy)'} />
          <span>{tr.tabExams}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('evaluations')}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '0.75rem 1.4rem', borderRadius: '10px 10px 0 0',
            border: 'none', borderBottom: activeTab === 'evaluations' ? '3px solid var(--gold)' : '3px solid transparent',
            background: activeTab === 'evaluations' ? 'var(--navy)' : 'var(--white)',
            color: activeTab === 'evaluations' ? '#fff' : 'var(--navy)',
            fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer', fontFamily: 'inherit',
            boxShadow: activeTab === 'evaluations' ? '0 4px 12px rgba(0,19,38,0.15)' : 'none',
            transition: 'all 0.2s ease'
          }}
        >
          <Sparkles size={17} color={activeTab === 'evaluations' ? 'var(--gold)' : 'var(--navy)'} />
          <span>{isRtl ? 'تقييمات وملاحظات الطلاب' : 'Student Evaluations'}</span>
          {activeEvaluatedCount > 0 && (
            <span style={{
              fontSize: '0.72rem', padding: '2px 7px', borderRadius: 100,
              background: activeTab === 'evaluations' ? 'rgba(196,149,42,0.25)' : 'var(--cream)',
              color: activeTab === 'evaluations' ? 'var(--gold)' : 'var(--ink-muted)',
              fontWeight: 700
            }}>
              {activeEvaluatedCount}
            </span>
          )}
        </button>
      </div>

      {/* ── TAB 1: STUDENTS & PAYMENTS ── */}
      {activeTab === 'students' && (
        <>
          {/* ── PAYMENT ALARM SUMMARY BANNER (Finances & Admin only) ── */}
          {canViewFinances && (() => {
            const overdueList = activeEnrollments.filter(e => getPaymentAlarm(e, language)?.type === 'overdue');
            const todayList = activeEnrollments.filter(e => getPaymentAlarm(e, language)?.type === 'today');
            const totalAlerts = overdueList.length + todayList.length;

            if (totalAlerts === 0) return null;

            return (
              <div style={{
                background: overdueList.length > 0 ? 'rgba(239,68,68,0.06)' : 'rgba(217,119,6,0.07)',
                border: `1.5px solid ${overdueList.length > 0 ? '#ef4444' : '#d97706'}`,
                borderRadius: 14, padding: '1rem 1.25rem', marginBottom: '1.5rem',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                flexWrap: 'wrap', gap: 12, boxShadow: 'var(--shadow-sm)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{
                    width: 42, height: 42, borderRadius: '50%',
                    background: overdueList.length > 0 ? '#ef4444' : '#d97706',
                    color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0, boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
                  }}>
                    <Bell size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', color: overdueList.length > 0 ? '#b91c1c' : '#b45309' }}>
                      {tr.alarmBannerTitle(totalAlerts)}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                      {overdueList.length > 0 && (
                        <span style={{ color: '#ef4444', fontWeight: 700, marginLeft: 8 }}>
                          {tr.alarmOverdueNotice(overdueList.length)}
                        </span>
                      )}
                      {todayList.length > 0 && (
                        <span style={{ color: '#d97706', fontWeight: 700 }}>
                          {tr.alarmDueTodayNotice(todayList.length)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setFilterAlarmOnly(p => !p)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '0.5rem 1rem', borderRadius: 8,
                      background: filterAlarmOnly ? 'var(--navy)' : '#fff',
                      color: filterAlarmOnly ? '#fff' : 'var(--navy)',
                      border: '1px solid var(--border)', fontSize: '0.8rem',
                      fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit'
                    }}
                  >
                    <Filter size={14} />
                    {filterAlarmOnly ? tr.filterAlarmShowAllBtn : tr.filterAlarmOnlyBtn}
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Enrollments List */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800, fontSize: '1rem', color: 'var(--navy)' }}>
                {tr.enrollmentsTitle(activeEnrollments.length)}
                {filterAlarmOnly && canViewFinances && (
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#ef4444', marginRight: 8 }}>
                    {tr.filteredOverdueBadge}
                  </span>
                )}
              </h3>
              {filterAlarmOnly && canViewFinances && (
                <button onClick={() => setFilterAlarmOnly(false)} style={{ background: 'none', border: 'none', color: 'var(--gold)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700 }}>
                  {tr.clearFilter}
                </button>
              )}
            </div>
            {activeEnrollments.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--ink-light)' }}>
                <Users size={32} style={{ marginBottom: 8, opacity: 0.3 }} />
                <p style={{ margin: 0 }}>{tr.noEnrolledStudents}</p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--cream)', borderBottom: '1px solid var(--border)' }}>
                      {[
                        tr.colStudentName,
                        ...(canViewPhoneNumbers ? [tr.colPhone] : []),
                        tr.colGuardian,
                        tr.colEnrollStatus,
                        ...(canViewFinances ? [tr.colPaymentStatus] : []),
                        tr.colEnrollDate,
                        ...((canManage || canViewFinances) ? [tr.colActions] : []),
                      ].map(h => (
                        <th key={h} style={{ padding: '0.85rem 1rem', textAlign: 'right', color: 'var(--ink-muted)', fontWeight: 600, fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {activeEnrollments
                      .filter(e => !filterAlarmOnly || !canViewFinances || getPaymentAlarm(e, language)?.isAlert)
                      .map(e => {
                        const alarm = getPaymentAlarm(e, language);
                        const paid = parseFloat(e.amount_paid) || 0;
                        const remaining = e.remaining_balance !== null && e.remaining_balance !== undefined
                          ? parseFloat(e.remaining_balance)
                          : (parseFloat(group.price || 0) - paid);

                        return (
                          <tr key={e.id} style={{ borderBottom: '1px solid var(--border)', background: (canViewFinances && alarm?.isAlert) ? alarm.bg : 'transparent' }}>
                            <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'var(--navy)' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                {canViewFinances && alarm?.isAlert && (
                                  <span title={alarm.text} style={{ width: 8, height: 8, borderRadius: '50%', background: alarm.color, display: 'inline-block', flexShrink: 0 }} />
                                )}
                                <span>{e.student_name}</span>
                                {e.absence_count > 0 && (
                                  <span style={{ fontSize: '0.68rem', padding: '1px 6px', borderRadius: 4, background: e.absence_count >= 3 ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)', color: e.absence_count >= 3 ? '#ef4444' : '#b45309', fontWeight: 700 }}>
                                    {tr.absenceBadge(e.absence_count)}
                                  </span>
                                )}
                                {e.late_count > 0 && (
                                  <span style={{ fontSize: '0.68rem', padding: '1px 6px', borderRadius: 4, background: 'rgba(234,88,12,0.1)', color: '#ea580c', fontWeight: 700 }}>
                                    {tr.lateBadge(e.late_count, e.total_late_minutes || 0)}
                                  </span>
                                )}
                              </div>
                            </td>
                            {canViewPhoneNumbers && (
                              <td style={{ padding: '0.85rem 1rem', direction: 'ltr', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{e.student_phone || '—'}</td>
                            )}
                            <td style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                              {e.guardian_name ? (
                                <span>
                                  <strong>{e.guardian_name}</strong>
                                  {canViewPhoneNumbers && e.guardian_phone && (
                                    <><br /><small style={{ direction: 'ltr' }}>{e.guardian_phone}</small></>
                                  )}
                                </span>
                              ) : '—'}
                            </td>
                            <td style={{ padding: '0.85rem 1rem' }}>
                              <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: `${ENROLL_COLORS[e.status]}15`, color: ENROLL_COLORS[e.status], border: `1px solid ${ENROLL_COLORS[e.status]}30` }}>
                                {enrollStatusDict[e.status] || e.status}
                              </span>
                            </td>
                            {canViewFinances && (
                              <td style={{ padding: '0.85rem 1rem' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <span style={{
                                      padding: '2px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 700,
                                      background: e.payment_status === 'paid' ? 'rgba(22,163,74,0.1)' : e.payment_status === 'partial' ? 'rgba(245,158,11,0.1)' : 'rgba(239,68,68,0.08)',
                                      color: e.payment_status === 'paid' ? '#16a34a' : e.payment_status === 'partial' ? '#d97706' : '#ef4444',
                                      border: `1px solid ${e.payment_status === 'paid' ? 'rgba(22,163,74,0.3)' : e.payment_status === 'partial' ? 'rgba(245,158,11,0.3)' : 'rgba(239,68,68,0.2)'}`
                                    }}>
                                      {payStatusDict[e.payment_status] || e.payment_status}
                                    </span>
                                    {paid > 0 && (
                                      <span style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: 700 }}>
                                        ({paid.toLocaleString()} {group.currency || (language === 'ar' ? 'د.ج' : 'DZD')})
                                      </span>
                                    )}
                                  </div>

                                  {/* Remaining balance if any */}
                                  {remaining > 0 && e.payment_status !== 'paid' && (
                                    <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                                      {tr.remainingLabel} <strong style={{ color: '#ef4444' }}>{remaining.toLocaleString()} {group.currency || (language === 'ar' ? 'د.ج' : 'DZD')}</strong>
                                    </div>
                                  )}

                                  {/* Payment Alarm Badge */}
                                  {alarm && (
                                    <div style={{
                                      display: 'inline-flex', alignItems: 'center', gap: 4,
                                      padding: '2px 7px', borderRadius: 6, fontSize: '0.7rem', fontWeight: 700,
                                      background: alarm.bg, color: alarm.color, border: `1px solid ${alarm.border}`,
                                      width: 'fit-content'
                                    }} title={alarm.text}>
                                      <Bell size={11} />
                                      <span>{alarm.badge}</span>
                                    </div>
                                  )}
                                </div>
                              </td>
                            )}
                            <td style={{ padding: '0.85rem 1rem', fontSize: '0.78rem', color: 'var(--ink-light)' }}>
                              {e.enrollment_date ? new Date(e.enrollment_date).toLocaleDateString(dateLocale) : '—'}
                            </td>
                            {(canManage || canViewFinances) && (
                              <td style={{ padding: '0.85rem 1rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                  {/* Quick Pay Button */}
                                  {e.status !== 'refunded' && e.status !== 'cancelled' && e.payment_status !== 'paid' && canManage && (
                                    <button
                                      onClick={() => openQuickPayModal(e)}
                                      title="تسجيل دفعة نقدية وإصدار وصل"
                                      style={{
                                        display: 'inline-flex', alignItems: 'center', gap: 4,
                                        padding: '4px 9px', borderRadius: 6, border: 'none',
                                        background: 'rgba(22,163,74,0.12)', color: '#16a34a',
                                        cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, fontFamily: 'inherit'
                                      }}
                                    >
                                      <Receipt size={12} /> {tr.quickPayBtn}
                                    </button>
                                  )}

                                  {/* View / Print Receipt Button (Finances/Management only) */}
                                  {e.receipt_number && canViewFinances && (
                                    <button
                                      onClick={() => setSelectedReceipt({
                                        receipt_number: e.receipt_number,
                                        student_name: e.student_name,
                                        student_phone: e.student_phone,
                                        course_name: `${course?.title_ar || 'الكورس'} - ${group?.group_name || ''}`,
                                        total_fee: ((parseFloat(e.amount_paid) || 0) + (parseFloat(e.remaining_balance) || 0)) || group.price,
                                        amount_paid: e.amount_paid || group.price,
                                        remaining_balance: e.remaining_balance || 0,
                                        payment_method: 'نقداً / مسجل مسبقاً',
                                        received_by: e.enrolled_by || 'إدارة المعهد',
                                        created_at: e.created_at || new Date().toISOString(),
                                        student_code: e.academy_students?.student_code || null,
                                        currency: group?.currency || (language === 'ar' ? 'د.ج' : 'DZD'),
                                        portal_url: `${window.location.origin}/portal/login`,
                                      })}
                                      title="عرض وإعادة طباعة الوصل"
                                      style={{
                                        display: 'inline-flex', alignItems: 'center', gap: 4,
                                        padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border)',
                                        background: 'var(--cream)', color: 'var(--navy)',
                                        cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, fontFamily: 'inherit'
                                      }}
                                    >
                                      <Printer size={12} /> {tr.viewReceiptBtn}
                                    </button>
                                  )}

                                  {/* View / Print Refund Receipt Button (Finances/Management only) */}
                                  {(e.status === 'refunded' || e.payment_status === 'refunded' || e.notes?.includes('REF-')) && canViewFinances && (
                                    <button
                                      onClick={() => openReprintRefundReceipt(e)}
                                      title="عرض وطباعة سند الإرجاع المالي الرسمي"
                                      style={{
                                        display: 'inline-flex', alignItems: 'center', gap: 4,
                                        padding: '4px 8px', borderRadius: 6, border: '1px solid rgba(139,92,246,0.3)',
                                        background: 'rgba(139,92,246,0.1)', color: '#7c3aed',
                                        cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, fontFamily: 'inherit'
                                      }}
                                    >
                                      <Printer size={12} /> {tr.viewRefundVoucherBtn}
                                    </button>
                                  )}

                                  {/* Status change actions */}
                                  {e.status === 'pending' && canManage && (
                                    <button onClick={() => changeEnrollStatus(e.id, 'confirmed')}
                                      title="تأكيد تسجيل الطالب في الفوج"
                                      style={{ padding: '3px 8px', borderRadius: 6, border: 'none', background: 'rgba(22,163,74,0.1)', color: '#16a34a', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700 }}>
                                      تأكيد
                                    </button>
                                  )}

                                  {/* Refund & Transfer Action Button for Active Students */}
                                  {e.status !== 'refunded' && e.status !== 'cancelled' && canManage && (
                                    <button
                                      onClick={() => openRefundModal(e)}
                                      title={tr.refundTransferBtn}
                                      style={{
                                        display: 'inline-flex', alignItems: 'center', gap: 4,
                                        padding: '4px 9px', borderRadius: 6, border: '1px solid rgba(139,92,246,0.25)',
                                        background: 'rgba(139,92,246,0.08)', color: '#7c3aed',
                                        cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, fontFamily: 'inherit'
                                      }}
                                    >
                                      <RotateCcw size={12} /> {tr.refundTransferBtn}
                                    </button>
                                  )}
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Administrative Refunded & Cancelled Archive (Admin / Finances Only) */}
          {canViewFinances && refundedEnrollments.length > 0 && (
            <div style={{
              marginTop: '1.75rem',
              background: 'var(--white)',
              border: '1px solid rgba(139,92,246,0.25)',
              borderRadius: 14,
              overflow: 'hidden',
              boxShadow: 'var(--shadow-sm)'
            }}>
              <div style={{
                padding: '1rem 1.5rem',
                background: 'rgba(139,92,246,0.05)',
                borderBottom: '1px solid rgba(139,92,246,0.18)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                flexWrap: 'wrap', gap: 10
              }}>
                <div>
                  <h4 style={{ margin: 0, fontWeight: 800, fontSize: '0.95rem', color: '#6d28d9', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <RotateCcw size={16} />
                    <span>{tr.refundedArchiveTitle(refundedEnrollments.length)}</span>
                  </h4>
                  <p style={{ margin: '3px 0 0', fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                    {tr.refundedArchiveDesc}
                  </p>
                </div>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--cream)', borderBottom: '1px solid var(--border)' }}>
                      {[
                        tr.colStudentName,
                        ...(canViewPhoneNumbers ? [tr.colPhone] : []),
                        tr.colGuardian,
                        tr.colEnrollStatus,
                        tr.colPaymentStatus,
                        tr.colEnrollDate,
                        tr.colActions
                      ].map(h => (
                        <th key={h} style={{ padding: '0.8rem 1rem', textAlign: 'right', color: 'var(--ink-muted)', fontWeight: 600, fontSize: '0.75rem', whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {refundedEnrollments.map(e => (
                      <tr key={e.id} style={{ borderBottom: '1px solid var(--border)', background: 'rgba(243,244,246,0.35)' }}>
                        <td style={{ padding: '0.8rem 1rem', fontWeight: 700, color: 'var(--navy)' }}>
                          {e.student_name}
                        </td>
                        {canViewPhoneNumbers && (
                          <td style={{ padding: '0.8rem 1rem', direction: 'ltr', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                            {e.student_phone || '—'}
                          </td>
                        )}
                        <td style={{ padding: '0.8rem 1rem', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                          {e.guardian_name || '—'}
                        </td>
                        <td style={{ padding: '0.8rem 1rem' }}>
                          <span style={{ padding: '2px 8px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(139,92,246,0.1)', color: '#7c3aed', border: '1px solid rgba(139,92,246,0.25)' }}>
                            {enrollStatusDict[e.status] || e.status}
                          </span>
                        </td>
                        <td style={{ padding: '0.8rem 1rem' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                            <span style={{ padding: '2px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(139,92,246,0.1)', color: '#7c3aed', border: '1px solid rgba(139,92,246,0.25)', width: 'fit-content' }}>
                              {payStatusDict[e.payment_status] || e.payment_status}
                            </span>
                            {e.notes && (
                              <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={e.notes}>
                                {e.notes}
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '0.8rem 1rem', fontSize: '0.75rem', color: 'var(--ink-light)' }}>
                          {e.enrollment_date ? new Date(e.enrollment_date).toLocaleDateString(dateLocale) : '—'}
                        </td>
                        <td style={{ padding: '0.8rem 1rem' }}>
                          <button
                            onClick={() => openReprintRefundReceipt(e)}
                            title="عرض وطباعة سند الإرجاع المالي الرسمي"
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: 4,
                              padding: '4px 9px', borderRadius: 6, border: '1px solid rgba(139,92,246,0.3)',
                              background: 'rgba(139,92,246,0.1)', color: '#7c3aed',
                              cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, fontFamily: 'inherit'
                            }}
                          >
                            <Printer size={12} /> {tr.viewRefundVoucherBtn}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── TAB 2: ATTENDANCE MANAGEMENT ── */}
      {activeTab === 'attendance' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Receptionist Quick Session Card */}
          <div style={{
            background: 'var(--white)', border: '1px solid var(--border)',
            borderRadius: 14, padding: '1.25rem 1.5rem', boxShadow: 'var(--shadow-sm)'
          }}>
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              flexWrap: 'wrap', gap: 12, marginBottom: '1.25rem', paddingBottom: '1rem',
              borderBottom: '1px solid var(--border)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 10,
                  background: 'rgba(196,149,42,0.12)', color: 'var(--gold)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <ClipboardCheck size={22} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--navy)' }}>
                    {tr.attCardTitle}
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                    {tr.attCardDesc}
                  </p>
                </div>
              </div>

              {/* Date and Session Controls */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-muted)' }}>{tr.sessionDateLabel}</label>
                  <input
                    type="date"
                    value={sessionDate}
                    onChange={e => setSessionDate(e.target.value)}
                    style={{
                      padding: '0.45rem 0.75rem', borderRadius: 8,
                      border: '1px solid var(--border)', background: 'var(--cream)',
                      fontSize: '0.85rem', fontWeight: 600, fontFamily: 'inherit'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-muted)' }}>{tr.sessionNumberLabel}</label>
                  <input
                    type="number"
                    min="1"
                    max={group.total_sessions || 100}
                    value={sessionNumber}
                    onChange={e => setSessionNumber(e.target.value)}
                    style={{
                      width: 65, padding: '0.45rem 0.5rem', borderRadius: 8,
                      border: '1px solid var(--border)', background: 'var(--cream)',
                      fontSize: '0.85rem', fontWeight: 600, fontFamily: 'inherit', textAlign: 'center'
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Quick Action Buttons for Receptionist */}
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              flexWrap: 'wrap', gap: 10, marginBottom: '1rem'
            }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => handleMarkAllAttendance('present')}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '0.55rem 1.1rem', borderRadius: 8,
                    background: 'rgba(22,163,74,0.12)', color: '#16a34a',
                    border: '1px solid rgba(22,163,74,0.3)',
                    fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit'
                  }}
                >
                  <CheckCircle size={15} />
                  تحديد الكل حاضر (نقرة واحدة للموظف)
                </button>

                <button
                  type="button"
                  onClick={() => handleMarkAllAttendance('absent')}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '0.55rem 1rem', borderRadius: 8,
                    background: 'rgba(239,68,68,0.08)', color: '#ef4444',
                    border: '1px solid rgba(239,68,68,0.2)',
                    fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit'
                  }}
                >
                  <XCircle size={15} />
                  تحديد الكل غائب
                </button>
              </div>

              <button
                type="button"
                onClick={handleSaveAttendance}
                disabled={savingAttendance}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  padding: '0.65rem 1.4rem', borderRadius: 9,
                  background: 'var(--navy)', color: '#fff', border: 'none',
                  fontWeight: 800, fontSize: '0.88rem', cursor: savingAttendance ? 'not-allowed' : 'pointer',
                  fontFamily: 'inherit', boxShadow: '0 2px 8px rgba(0,19,38,0.18)'
                }}
              >
                <Save size={16} color="var(--gold)" />
                {savingAttendance ? tr.savingAttendanceBtn : tr.saveAttendanceBtn}
              </button>
            </div>

            {/* Success Notification */}
            {attendanceSaveNotice && (
              <div style={{
                padding: '0.75rem 1rem', borderRadius: 8, marginBottom: '1rem',
                background: 'rgba(22,163,74,0.1)', border: '1px solid rgba(22,163,74,0.3)',
                color: '#16a34a', display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', fontWeight: 700
              }}>
                <CheckCircle2 size={16} />
                {tr.attendanceSavedSuccess}
              </div>
            )}

            {/* Students Attendance List */}
            <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 10 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ background: 'var(--cream)', borderBottom: '1px solid var(--border)' }}>
                    {['الطالب', 'رصيد الغياب التراكمي', 'تسجيل حضور الجلسة', 'ملاحظات الجلسة'].map(h => (
                      <th key={h} style={{ padding: '0.75rem 1rem', textAlign: 'right', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.78rem' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeEnrollments.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', padding: '2rem', color: 'var(--ink-muted)' }}>
                        {tr.noStudentsInGroup}
                      </td>
                    </tr>
                  ) : (
                    activeEnrollments.map(e => {
                      const currentStatus = attendanceMap[e.id]?.status || 'present';
                      const currentNotes = attendanceMap[e.id]?.notes || '';
                      const totalAbs = e.absence_count || 0;
                      const absStatus = getAbsenceStatus(totalAbs);

                      return (
                        <tr key={e.id} style={{ borderBottom: '1px solid var(--border)', background: absStatus.isDisqualified ? 'rgba(239,68,68,0.03)' : currentStatus === 'late' ? 'rgba(234,88,12,0.02)' : 'transparent' }}>
                          <td style={{ padding: '0.85rem 1rem' }}>
                            <div style={{ fontWeight: 800, color: 'var(--navy)' }}>{e.student_name}</div>
                            {e.student_phone && <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', direction: 'ltr', textAlign: 'right' }}>{e.student_phone}</div>}
                          </td>

                          <td style={{ padding: '0.85rem 1rem' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                              <span style={{
                                display: 'inline-flex', alignItems: 'center', gap: 5,
                                padding: '3px 9px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700,
                                background: absStatus.bg, color: absStatus.color, border: `1px solid ${absStatus.border}`
                              }}>
                                {absStatus.isDisqualified && <AlertOctagon size={12} />}
                                {absStatus.label}
                              </span>

                              {/* Prior Lateness Badge if any */}
                              {(e.late_count > 0 || (e.total_late_minutes || 0) > 0) && (
                                <span style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 4,
                                  padding: '2px 7px', borderRadius: 6, fontSize: '0.7rem', fontWeight: 700,
                                  background: 'rgba(234,88,12,0.09)', color: '#ea580c', border: '1px solid rgba(234,88,12,0.25)'
                                }}>
                                  <Clock size={11} /> {e.late_count || 0} تأخير ({e.total_late_minutes || 0} د)
                                </span>
                              )}
                            </div>
                          </td>

                          <td style={{ padding: '0.85rem 1rem' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              <div style={{ display: 'inline-flex', gap: 6, background: 'var(--cream)', padding: 4, borderRadius: 8, border: '1px solid var(--border)', width: 'fit-content' }}>
                                <button
                                  type="button"
                                  onClick={() => setStudentStatus(e.id, 'present')}
                                  style={{
                                    padding: '4px 10px', borderRadius: 6, border: 'none',
                                    background: currentStatus === 'present' ? '#16a34a' : 'transparent',
                                    color: currentStatus === 'present' ? '#fff' : '#16a34a',
                                    fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit'
                                  }}
                                >
                                  حاضر
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setStudentStatus(e.id, 'late', attendanceMap[e.id]?.late_minutes || 15)}
                                  style={{
                                    padding: '4px 10px', borderRadius: 6, border: 'none',
                                    background: currentStatus === 'late' ? '#ea580c' : 'transparent',
                                    color: currentStatus === 'late' ? '#fff' : '#ea580c',
                                    fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit'
                                  }}
                                >
                                  متأخر
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setStudentStatus(e.id, 'absent')}
                                  style={{
                                    padding: '4px 10px', borderRadius: 6, border: 'none',
                                    background: currentStatus === 'absent' ? '#ef4444' : 'transparent',
                                    color: currentStatus === 'absent' ? '#fff' : '#ef4444',
                                    fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit'
                                  }}
                                >
                                  غائب
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setStudentStatus(e.id, 'excused')}
                                  style={{
                                    padding: '4px 10px', borderRadius: 6, border: 'none',
                                    background: currentStatus === 'excused' ? '#d97706' : 'transparent',
                                    color: currentStatus === 'excused' ? '#fff' : '#d97706',
                                    fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit'
                                  }}
                                >
                                  معذور
                                </button>
                              </div>

                              {/* If Late: Duration selector */}
                              {currentStatus === 'late' && (
                                <div style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 5,
                                  background: 'rgba(234,88,12,0.08)', border: '1px solid rgba(234,88,12,0.25)',
                                  borderRadius: 7, padding: '3px 8px', width: 'fit-content'
                                }}>
                                  <span style={{ fontSize: '0.7rem', color: '#c2410c', fontWeight: 800 }}>{tr.lateMinutesLabel}</span>
                                  {[10, 15, 20, 30, 45].map(min => (
                                    <button
                                      key={min}
                                      type="button"
                                      onClick={() => setStudentLateMinutes(e.id, min)}
                                      style={{
                                        padding: '1px 5px', borderRadius: 4, border: 'none',
                                        background: parseInt(attendanceMap[e.id]?.late_minutes || 15, 10) === min ? '#ea580c' : '#fff',
                                        color: parseInt(attendanceMap[e.id]?.late_minutes || 15, 10) === min ? '#fff' : '#c2410c',
                                        fontSize: '0.68rem', fontWeight: 800, cursor: 'pointer'
                                      }}
                                    >
                                      {min}{tr.minShort}
                                    </button>
                                  ))}
                                  <input
                                    type="number"
                                    min="1"
                                    max="180"
                                    value={attendanceMap[e.id]?.late_minutes !== undefined ? attendanceMap[e.id]?.late_minutes : 15}
                                    onChange={ev => setStudentLateMinutes(e.id, ev.target.value)}
                                    style={{
                                      width: 40, padding: '1px 3px', borderRadius: 4,
                                      border: '1px solid rgba(234,88,12,0.3)', textAlign: 'center',
                                      fontSize: '0.7rem', fontWeight: 800, color: '#c2410c', background: '#fff'
                                    }}
                                  />
                                  <span style={{ fontSize: '0.68rem', color: '#c2410c' }}>{tr.minuteUnit}</span>
                                </div>
                              )}
                            </div>
                          </td>

                          <td style={{ padding: '0.85rem 1rem' }}>
                            <input
                              type="text"
                              placeholder={tr.notesPlaceholder}
                              value={currentNotes}
                              onChange={ev => setAttendanceMap(p => ({ ...p, [e.id]: { ...(p[e.id] || {}), notes: ev.target.value } }))}
                              style={{
                                width: '100%', maxWidth: 260, padding: '0.35rem 0.65rem',
                                borderRadius: 6, border: '1px solid var(--border)',
                                background: 'var(--cream)', fontSize: '0.78rem', fontFamily: 'inherit'
                              }}
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Historical Sessions Log */}
          <div style={{
            background: 'var(--white)', border: '1px solid var(--border)',
            borderRadius: 14, padding: '1.25rem 1.5rem', boxShadow: 'var(--shadow-sm)'
          }}>
            <h3 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 800, color: 'var(--navy)' }}>
              {tr.historyTitle(attendanceHistory.length)}
            </h3>
            {attendanceHistory.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
                {tr.noHistory}
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '0.75rem' }}>
                {attendanceHistory.map(h => (
                  <div
                    key={h.date}
                    onClick={() => {
                      setSessionDate(h.date);
                      if (h.session) setSessionNumber(h.session);
                    }}
                    style={{
                      border: sessionDate === h.date ? '1.5px solid var(--gold)' : '1px solid var(--border)',
                      background: sessionDate === h.date ? 'rgba(196,149,42,0.06)' : 'var(--cream)',
                      borderRadius: 10, padding: '0.85rem 1rem', cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '0.88rem' }}>
                        {new Date(h.date).toLocaleDateString(dateLocale)}
                      </span>
                      {h.session && (
                        <span style={{ fontSize: '0.72rem', background: 'rgba(0,19,38,0.08)', color: 'var(--navy)', padding: '2px 7px', borderRadius: 4, fontWeight: 700 }}>
                          {tr.sessionPrefix(h.session)}
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 10, fontSize: '0.75rem', fontWeight: 700, flexWrap: 'wrap' }}>
                      <span style={{ color: '#16a34a' }}>{tr.statPresent(h.present)}</span>
                      {h.late > 0 && <span style={{ color: '#ea580c' }}>{tr.statLate(h.late)}</span>}
                      <span style={{ color: '#ef4444' }}>{tr.statAbsent(h.absent)}</span>
                      {h.excused > 0 && <span style={{ color: '#d97706' }}>{tr.statExcused(h.excused)}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 3: EXAMS & CERTIFICATES ── */}
      {activeTab === 'exams' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Academic Policy Card */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(0,19,38,0.95), rgba(10,31,56,0.98))',
            color: '#fff', borderRadius: 16, padding: '1.5rem 1.75rem',
            border: '1px solid rgba(196,149,42,0.3)', boxShadow: 'var(--shadow-md)'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <Award size={24} color="var(--gold)" />
                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#fff' }}>
                    {tr.examCardTitle}
                  </h3>
                </div>
                <p style={{ margin: '0 0 10px', fontSize: '0.85rem', color: 'rgba(255,255,255,0.75)', lineHeight: 1.6, maxWidth: 680 }}>
                  {tr.examCardDesc}
                </p>
                <div style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  padding: '6px 14px', borderRadius: 8,
                  background: 'rgba(239,68,68,0.18)', border: '1px solid rgba(239,68,68,0.4)',
                  color: '#fca5a5', fontSize: '0.82rem', fontWeight: 800
                }}>
                  <ShieldAlert size={16} color="#ef4444" />
                  <span>{tr.examCardRule}</span>
                </div>
              </div>

              {/* Quick summary counts */}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 10, padding: '0.75rem 1.1rem', textAlign: 'center', border: '1px solid rgba(255,255,255,0.1)' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#22c55e' }}>
                    {activeEnrollments.filter(e => calculateCertificateEligibility(e).isEligible).length}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.65)' }}>{tr.passedAndEligibleCount}</div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 10, padding: '0.75rem 1.1rem', textAlign: 'center', border: '1px solid rgba(255,255,255,0.1)' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ef4444' }}>
                    {activeEnrollments.filter(e => (e.absence_count || 0) >= ABSENCE_LIMIT).length}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.65)' }}>{tr.disqualifiedByAbsenceCount}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Examination & Eligibility Table */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800, fontSize: '1rem', color: 'var(--navy)' }}>
                {tr.examTableTitle(activeEnrollments.length)}
              </h3>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ background: 'var(--cream)', borderBottom: '1px solid var(--border)' }}>
                    {['اسم الطالب', 'سجل الغياب والتأخير', 'درجة الامتحان النهائي', 'القرار الأكاديمي والشهادة', 'إجراءات'].map(h => (
                      <th key={h} style={{ padding: '0.85rem 1rem', textAlign: 'right', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.78rem' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeEnrollments.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--ink-muted)' }}>
                        {tr.noStudentsInGroup}
                      </td>
                    </tr>
                  ) : (
                    activeEnrollments.map(e => {
                      const absCount = e.absence_count || 0;
                      const absStatus = getAbsenceStatus(absCount);
                      const elig = calculateCertificateEligibility(e);

                      return (
                        <tr key={e.id} style={{ borderBottom: '1px solid var(--border)', background: elig.disqualifiedByAbsence ? 'rgba(239,68,68,0.04)' : elig.isEligible ? 'rgba(34,197,94,0.03)' : 'transparent' }}>
                          <td style={{ padding: '0.85rem 1rem', fontWeight: 800, color: 'var(--navy)' }}>
                            <div>{e.student_name}</div>
                            {e.student_phone && <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', direction: 'ltr', textAlign: 'right', fontWeight: 400 }}>{e.student_phone}</div>}
                          </td>

                          <td style={{ padding: '0.85rem 1rem' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                              <span style={{
                                display: 'inline-flex', alignItems: 'center', gap: 5,
                                padding: '3px 9px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700,
                                background: absStatus.bg, color: absStatus.color, border: `1px solid ${absStatus.border}`
                              }}>
                                {absStatus.isDisqualified && <AlertOctagon size={12} />}
                                {absStatus.label}
                              </span>

                              {(e.late_count > 0 || (e.total_late_minutes || 0) > 0) && (
                                <span style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 4,
                                  padding: '2px 8px', borderRadius: 100, fontSize: '0.7rem', fontWeight: 700,
                                  background: 'rgba(234,88,12,0.1)', color: '#ea580c', border: '1px solid rgba(234,88,12,0.25)'
                                }}>
                                  <Clock size={11} /> {e.late_count || 0} تأخير ({e.total_late_minutes || 0} دقيقة)
                                </span>
                              )}
                            </div>
                          </td>

                          <td style={{ padding: '0.85rem 1rem' }}>
                            {e.exam_score !== null && e.exam_score !== undefined ? (
                              <div>
                                <strong style={{ fontSize: '1rem', color: parseFloat(e.exam_score) >= PASSING_GRADE ? '#16a34a' : '#ef4444' }}>
                                  {parseFloat(e.exam_score)}%
                                </strong>
                                <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                                  {parseFloat(e.exam_score) >= PASSING_GRADE ? tr.passedGradeNotice : tr.failedGradeNotice}
                                </div>
                              </div>
                            ) : (
                              <span style={{ fontSize: '0.8rem', color: 'var(--ink-light)', fontStyle: 'italic' }}>
                                {tr.notGradedNotice}
                              </span>
                            )}
                          </td>

                          <td style={{ padding: '0.85rem 1rem' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 8, fontSize: '0.78rem', fontWeight: 800, background: elig.badgeBg, color: elig.badgeColor, border: `1px solid ${elig.badgeBorder}` }}>
                              {elig.badgeIcon === 'shield-alert' && <AlertOctagon size={14} />}
                              {elig.badgeIcon === 'check-circle' && <CheckCircle size={14} />}
                              {elig.badgeIcon === 'x-circle' && <XCircle size={14} />}
                              {elig.badgeIcon === 'clock' && <Clock size={14} />}
                              <span>{elig.statusLabel}</span>
                            </div>
                            {elig.disqualifiedByAbsence && (
                              <div style={{ fontSize: '0.72rem', color: '#ef4444', fontWeight: 700, marginTop: 4 }}>
                                {elig.statusDescription}
                              </div>
                            )}
                          </td>

                          <td style={{ padding: '0.85rem 1rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                onClick={() => openExamModal(e)}
                                style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 5,
                                  padding: '0.4rem 0.8rem', borderRadius: 7,
                                  background: 'var(--navy)', color: '#fff', border: 'none',
                                  fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit'
                                }}
                              >
                                <Edit2 size={12} />
                                {e.exam_score !== null && e.exam_score !== undefined ? tr.editScoreBtn : tr.recordScoreBtn}
                              </button>

                              {elig.isEligible && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedStudentForCert(e)}
                                  style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 5,
                                    padding: '0.4rem 0.85rem', borderRadius: 7,
                                    background: 'var(--gold)', color: '#fff', border: 'none',
                                    fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit',
                                    boxShadow: '0 2px 5px rgba(196,149,42,0.3)'
                                  }}
                                >
                                  <Award size={13} />
                                  عرض وطباعة الشهادة
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    }))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 4: STUDENT EVALUATIONS ── */}
      {activeTab === 'evaluations' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Header Banner */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(0,19,38,0.95), rgba(10,31,56,0.98))',
            color: '#fff', borderRadius: 16, padding: '1.5rem 1.75rem',
            border: '1px solid rgba(196,149,42,0.3)', boxShadow: 'var(--shadow-md)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <Sparkles size={22} color="var(--gold)" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#fff' }}>
                  {isRtl ? 'تقييمات وملاحظات الطلاب الأكاديمية للفوج' : 'Classroom Student Evaluations'}
                </h3>
              </div>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'rgba(255,255,255,0.75)', maxWidth: 640 }}>
                {isRtl
                  ? 'تسجيل الملاحظات النوعية، نقاط القوة، ونقاط التطوير لكل طالب لرفع مستواه الأكاديمي.'
                  : 'Record qualitative feedback, strengths, and recommendations for each enrolled student.'}
              </p>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 10, padding: '0.65rem 1rem', border: '1px solid rgba(255,255,255,0.15)', textAlign: 'center' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--gold)' }}>
                {activeEvaluatedCount} / {activeEnrollments.length}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.7)' }}>
                {isRtl ? 'تم تقييمهم' : 'Evaluated'}
              </div>
            </div>
          </div>

          {/* Evaluations Table */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
              <h3 style={{ margin: 0, fontWeight: 800, fontSize: '1rem', color: 'var(--navy)' }}>
                {isRtl ? `قائمة طلاب الفوج والتقييمات (${activeEnrollments.length})` : `Enrolled Students & Evaluations (${activeEnrollments.length})`}
              </h3>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ background: 'var(--cream)', borderBottom: '1px solid var(--border)' }}>
                    {[
                      isRtl ? 'اسم الطالب' : 'Student Name',
                      isRtl ? 'التقييم العام' : 'Overall Rating',
                      isRtl ? 'نقاط القوة' : 'Strengths',
                      isRtl ? 'التوصية الأكاديمية' : 'Recommendation',
                      isRtl ? 'الإجراء' : 'Action'
                    ].map(h => (
                      <th key={h} style={{ padding: '0.85rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.78rem' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeEnrollments.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--ink-muted)' }}>
                        {tr.noStudentsInGroup}
                      </td>
                    </tr>
                  ) : (
                    activeEnrollments.map(e => {
                      const ev = groupEvalsMap[e.student_id];
                      return (
                        <tr key={e.id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '0.85rem 1rem', fontWeight: 800, color: 'var(--navy)' }}>
                            <div>{e.student_name}</div>
                            {e.student_phone && canViewPhoneNumbers && (
                              <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', direction: 'ltr', textAlign: isRtl ? 'right' : 'left', fontWeight: 400 }}>
                                {e.student_phone}
                              </div>
                            )}
                          </td>

                          <td style={{ padding: '0.85rem 1rem' }}>
                            {ev ? (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(34,197,94,0.1)', color: '#15803d', padding: '3px 9px', borderRadius: 100, fontSize: '0.78rem', fontWeight: 800 }}>
                                <Star size={13} fill="#eab308" color="#eab308" />
                                <span>{ev.overall_rating} / 5</span>
                              </div>
                            ) : (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'rgba(245,158,11,0.1)', color: '#b45309', padding: '3px 9px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700 }}>
                                <Clock size={12} color="#f59e0b" />
                                <span>{isRtl ? 'بانتظار التقييم' : 'Pending'}</span>
                              </div>
                            )}
                          </td>

                          <td style={{ padding: '0.85rem 1rem', fontSize: '0.82rem', color: 'var(--ink)', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {ev?.strengths || '—'}
                          </td>

                          <td style={{ padding: '0.85rem 1rem', fontSize: '0.82rem', color: 'var(--ink)', maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {ev?.recommendation || '—'}
                          </td>

                          <td style={{ padding: '0.85rem 1rem' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveEvalStudent({
                                  studentId: e.student_id,
                                  studentName: e.student_name,
                                  studentCode: null,
                                  groupId: gid,
                                  courseId: courseId,
                                  groupName: group?.group_name
                                });
                                setEvalModalOpen(true);
                              }}
                              style={{
                                display: 'inline-flex', alignItems: 'center', gap: 6,
                                padding: '0.4rem 0.85rem', borderRadius: 7,
                                background: ev ? 'var(--cream)' : 'var(--navy)',
                                color: ev ? 'var(--navy)' : '#fff',
                                border: `1px solid ${ev ? 'var(--border)' : 'var(--navy)'}`,
                                fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer', fontFamily: 'inherit'
                              }}
                            >
                              <Award size={13} color={ev ? 'var(--gold)' : '#fff'} />
                              <span>{ev ? (isRtl ? 'تعديل التقييم' : 'Edit Evaluation') : (isRtl ? 'تقييم الطالب' : 'Evaluate')}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    }))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Student Evaluation Modal in Group Detail */}
      {evalModalOpen && activeEvalStudent && (
        <StudentEvaluationModal
          isOpen={evalModalOpen}
          onClose={() => {
            setActiveEvalStudent(null);
            setEvalModalOpen(false);
          }}
          student={activeEvalStudent}
          teacherId={group?.teacher_id || profile?.linked_teacher_id}
          existingEvaluation={groupEvalsMap[activeEvalStudent.studentId]}
          onSave={saveGroupEvaluation}
        />
      )}

      {/* ── ENROLLMENT MODAL ── */}
      {showEnrollModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 500, maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem', boxShadow: 'var(--shadow-md)', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)' }}>{tr.enrollModalTitle}</h3>
              <button onClick={() => setShowEnrollModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleEnroll} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>

              {/* Student search */}
              <div style={{ position: 'relative' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                  {tr.searchExistingStudent}
                </label>
                <div style={{ position: 'relative' }}>
                  <Search size={15} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-light)', pointerEvents: 'none' }} />
                  <input
                    style={{ ...IS, paddingRight: '2.4rem', paddingLeft: eForm.search ? '2.2rem' : '0.85rem' }}
                    placeholder={tr.searchExistingPlaceholder}
                    value={eForm.search}
                    onChange={e => {
                      const val = e.target.value;
                      setEForm(p => ({ ...p, search: val, studentId: null }));
                      searchStudentsHandler(val);
                    }}
                  />
                  {eForm.search && (
                    <button
                      type="button"
                      onClick={() => {
                        setEForm(p => ({
                          ...p,
                          search: '',
                          studentId: null,
                          student_name: '',
                          student_phone: '',
                          email: '',
                          address: '',
                          date_of_birth: '',
                          guardian_name: '',
                          guardian_phone: '',
                          id_card_url: '',
                          id_card_key: '',
                        }));
                        setStudentSuggestions([]);
                        setIdCardPreview(null);
                      }}
                      style={{
                        position: 'absolute',
                        left: 10,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--ink-light)',
                        padding: 2,
                        display: 'flex',
                        alignItems: 'center',
                      }}
                      title="مسح البحث"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {studentSuggestions.length > 0 && (
                  <div style={{
                    position: 'absolute',
                    zIndex: 20,
                    top: '100%',
                    right: 0,
                    left: 0,
                    marginTop: 4,
                    background: '#fff',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)',
                    maxHeight: 220,
                    overflowY: 'auto'
                  }}>
                    {studentSuggestions.map(s => {
                      const name = s.student_name || s.full_name || '';
                      return (
                        <div
                          key={s.id}
                          onClick={() => pickStudent(s)}
                          style={{
                            padding: '0.65rem 1rem',
                            cursor: 'pointer',
                            borderBottom: '1px solid #f1f5f9',
                            fontSize: '0.85rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            transition: 'background 0.15s'
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = 'var(--cream)'}
                          onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <strong style={{ color: 'var(--navy)' }}>{name}</strong>
                            {s.student_code && (
                              <span style={{
                                background: 'var(--navy)',
                                color: '#fff',
                                fontSize: '0.7rem',
                                padding: '1px 6px',
                                borderRadius: 4,
                                fontWeight: 700,
                                fontFamily: 'monospace'
                              }}>
                                {s.student_code}
                              </span>
                            )}
                            {s.phone && (
                              <span style={{ color: 'var(--ink-muted)', fontSize: '0.78rem', direction: 'ltr' }}>
                                {s.phone}
                              </span>
                            )}
                          </div>
                          {eForm.studentId === s.id && (
                            <UserCheck size={16} style={{ color: '#16a34a', flexShrink: 0 }} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {eForm.studentId && (
                <div style={{
                  background: 'rgba(22,163,74,0.08)',
                  border: '1px solid rgba(22,163,74,0.25)',
                  borderRadius: 8,
                  padding: '0.6rem 0.9rem',
                  fontSize: '0.82rem',
                  color: '#15803d',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Check size={16} />
                    <span>{tr.enrollingFromRecordNotice}</span>
                    <strong style={{ color: 'var(--navy)', marginInlineStart: 4 }}>({eForm.student_name})</strong>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: 600 }}>
                    كود الطالب: {eForm.student_code || 'مسجل'}
                  </span>
                </div>
              )}

              <div style={{ height: 1, background: 'var(--border)', margin: '0.25rem 0' }} />
              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--ink-light)', fontWeight: 600 }}>{tr.orManualData}</p>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.studentNameField}</label>
                  <input required style={IS} value={eForm.student_name} onChange={e => setEForm(p => ({ ...p, student_name: e.target.value }))} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.studentPhoneField}</label>
                  <input style={{ ...IS, direction: 'ltr' }} value={eForm.student_phone} onChange={e => setEForm(p => ({ ...p, student_phone: e.target.value }))} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.dobField}</label>
                  <input
                    type="date"
                    required
                    style={{ ...IS, direction: 'ltr' }}
                    value={eForm.date_of_birth}
                    onChange={e => {
                      const newDob = e.target.value;
                      const resolved = resolveStudentPrice(group, course, newDob, language);
                      setEForm(p => ({
                        ...p,
                        date_of_birth: newDob,
                        amount_paid: p.payment_status === 'paid' ? resolved.applicablePrice : p.amount_paid,
                      }));
                    }}
                  />
                </div>
              </div>

              {/* Age & Dynamic Tier Status Badge */}
              {(() => {
                const grpPricing = parseGroupPricing(group, course);
                const priceInfo = resolveStudentPrice(group, course, eForm.date_of_birth, language);
                if (grpPricing.pricingMode === 'age_tiered') {
                  const hasDob = Boolean(eForm.date_of_birth && priceInfo.age !== null);
                  return (
                    <div style={{
                      background: hasDob ? (priceInfo.isChild ? 'rgba(59,130,246,0.08)' : 'rgba(16,185,129,0.08)') : 'rgba(245,158,11,0.08)',
                      border: `1px solid ${hasDob ? (priceInfo.isChild ? 'rgba(59,130,246,0.3)' : 'rgba(16,185,129,0.3)') : 'rgba(245,158,11,0.3)'}`,
                      borderRadius: 10,
                      padding: '0.65rem 0.85rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: '1.3rem' }}>{priceInfo.isChild ? '🧒' : (hasDob ? '🧑' : '📅')}</span>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '0.82rem', color: 'var(--navy)' }}>
                            {priceInfo.badgeText}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                            {hasDob
                              ? `العمر المحسوب: ${priceInfo.age} سنة (الحد الفاصل: ${grpPricing.ageThreshold} سنة)`
                              : `الرجاء إدخال تاريخ ميلاد الطالب لتحديد السعر تلقائياً (الحد الفاصل: ${grpPricing.ageThreshold} سنة)`}
                          </div>
                        </div>
                      </div>
                      <div style={{ textAlign: 'left', flexShrink: 0 }}>
                        <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)', display: 'block' }}>{tr.applicablePriceLabel}</span>
                        <strong style={{ fontSize: '1.05rem', color: 'var(--navy)' }}>
                          {priceInfo.applicablePrice.toLocaleString()} {group?.currency || 'د.ج'}
                        </strong>
                      </div>
                    </div>
                  );
                }
                return null;
              })()}

              {/* ── Email & Address ── */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.emailField}</label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={13} style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-light)' }} />
                    <input
                      type="email"
                      autoComplete="off"
                      style={{ ...IS, paddingRight: '2rem', direction: 'ltr' }}
                      placeholder="example@email.com"
                      value={eForm.email}
                      onChange={e => setEForm(p => ({ ...p, email: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.addressField}</label>
                  <div style={{ position: 'relative' }}>
                    <MapPin size={13} style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-light)' }} />
                    <input
                      type="text"
                      style={{ ...IS, paddingRight: '2rem' }}
                      placeholder="المدينة، الحي..."
                      value={eForm.address}
                      onChange={e => setEForm(p => ({ ...p, address: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              {/* ── ID Card Upload ── */}
              <div style={{ background: 'rgba(196,149,42,0.05)', border: '1px dashed rgba(196,149,42,0.4)', borderRadius: 10, padding: '0.9rem' }}>
                <p style={{ margin: '0 0 0.6rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Image size={14} /> {tr.idCardOptional}
                </p>
                {idCardPreview ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    {isPdfUrl(idCardPreview) ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '0.5rem 0.85rem' }}>
                        <FileText size={20} color="#ef4444" />
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink)' }}>{tr.uploadedPdf}</span>
                      </div>
                    ) : (
                      <img
                        src={idCardPreview}
                        alt="بطاقة الهوية"
                        style={{ width: 90, height: 60, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)', cursor: 'pointer' }}
                        onClick={() => setIdCardLightbox(true)}
                      />
                    )}
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" onClick={() => setIdCardLightbox(true)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 6, background: 'var(--cream)', border: '1px solid var(--border)', fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit' }}>
                        <Eye size={12} /> {tr.previewBtn}
                      </button>
                      <button type="button" onClick={() => { setIdCardFile(null); setIdCardPreview(''); setEForm(p => ({ ...p, id_card_url: '', id_card_key: '' })); }}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 6, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit' }}>
                        <Trash2 size={12} /> {tr.deleteBtn}
                      </button>
                    </div>
                  </div>
                ) : (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '0.5rem', borderRadius: 7, background: 'var(--cream)', border: '1px solid var(--border)', width: 'fit-content' }}>
                    <Upload size={14} color="var(--ink-muted)" />
                    <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{tr.chooseFileBtn}</span>
                    <input type="file" accept="image/*,.pdf" style={{ display: 'none' }}
                      onChange={async e => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        setIdCardFile(f);
                        if (!isPdfUrl(f.name)) {
                          const preview = await fileToBase64(f);
                          setIdCardPreview(preview);
                        } else {
                          setIdCardPreview('pdf:' + f.name);
                        }
                      }}
                    />
                  </label>
                )}
              </div>

              {/* Guardian (auto-filled or required for school support) */}
              {(guardianRequired || eForm.guardian_name) && (
                <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '0.85rem', border: '1px solid var(--border)' }}>
                  <p style={{ margin: '0 0 0.65rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)' }}>
                    {guardianRequired ? tr.guardianRequiredNote : tr.guardianOptionalNote}
                  </p>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>{tr.guardianNameField}</label>
                      <input required={guardianRequired} style={IS} value={eForm.guardian_name} onChange={e => setEForm(p => ({ ...p, guardian_name: e.target.value }))} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>{tr.guardianPhoneField}</label>
                      <input required={guardianRequired} style={{ ...IS, direction: 'ltr' }} value={eForm.guardian_phone} onChange={e => setEForm(p => ({ ...p, guardian_phone: e.target.value }))} />
                    </div>
                  </div>
                </div>
              )}

              {!guardianRequired && !eForm.guardian_name && (
                <button type="button" onClick={() => setEForm(p => ({ ...p, guardian_name: ' ' }))}
                  style={{ alignSelf: 'flex-start', background: 'none', border: '1px dashed var(--border)', borderRadius: 7, padding: '4px 12px', fontSize: '0.75rem', color: 'var(--ink-muted)', cursor: 'pointer' }}>
                  {tr.addGuardianBtn}
                </button>
              )}

              <div style={{ display: 'flex', gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>حالة التسجيل</label>
                  <select
                    style={{ ...IS, ...(eForm.payment_status === 'paid' ? { background: '#f0fdf4', borderColor: '#86efac', color: '#16a34a', fontWeight: 700 } : {}) }}
                    value={eForm.payment_status === 'paid' ? 'confirmed' : eForm.status}
                    disabled={eForm.payment_status === 'paid'}
                    onChange={e => setEForm(p => ({ ...p, status: e.target.value }))}
                  >
                    <option value="confirmed">{tr.optConfirmed} {eForm.payment_status === 'paid' ? tr.confirmedAutoBadge : ''}</option>
                    <option value="pending">{tr.optPending}</option>
                    <option value="cancelled">{tr.optCancelled}</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>حالة الدفع</label>
                  <select
                    style={IS}
                    value={eForm.payment_status}
                    onChange={e => {
                      const val = e.target.value;
                      const resolved = resolveStudentPrice(group, course, eForm.date_of_birth, language);
                      const basePrice = resolved.applicablePrice;
                      setEForm(p => ({
                        ...p,
                        payment_status: val,
                        // Automatic confirmation: if paying in full, status is locked to confirmed!
                        status: val === 'paid' ? 'confirmed' : p.status,
                        amount_paid: val === 'paid' ? basePrice : (val === 'partial' ? (Math.round(basePrice / 2) || '') : 0),
                        payment_due_date: val === 'paid' ? '' : (p.payment_due_date || group?.start_date || getDateAfter(7)),
                      }));
                    }}
                  >
                    <option value="unpaid">{tr.optUnpaid}</option>
                    <option value="partial">{tr.optPartial}</option>
                    <option value="paid">{tr.optPaid}</option>
                  </select>
                </div>
              </div>

              {/* ── EXPANDED PAYMENT & DEFERRED DUE DATE SECTION ── */}
              {(() => {
                const resolved = resolveStudentPrice(group, course, eForm.date_of_birth, language);
                const targetStudentPrice = resolved.applicablePrice;
                return (
                  <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '0.85rem', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <DollarSign size={14} color="var(--gold)" />
                        {tr.paymentDetailsTitle(`${targetStudentPrice.toLocaleString()} ${group?.currency || (language === 'ar' ? 'د.ج' : 'DZD')}`)}
                      </span>
                    </div>

                    {/* If Paid Full */}
                    {eForm.payment_status === 'paid' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', gap: 10 }}>
                          <div style={{ flex: 1 }}>
                            <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>{tr.amountPaidField}</label>
                            <input
                              type="number"
                              min={0}
                              style={IS}
                              value={eForm.amount_paid}
                              onChange={e => setEForm(p => ({ ...p, amount_paid: e.target.value }))}
                            />
                          </div>
                          <div style={{ flex: 1 }}>
                            <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>{tr.payMethodField}</label>
                            <select
                              style={IS}
                              value={eForm.payment_method}
                              onChange={e => setEForm(p => ({ ...p, payment_method: e.target.value }))}
                            >
                              <option value="cash">{tr.payMethodCash}</option>
                              <option value="bank_transfer">{tr.payMethodTransfer}</option>
                              <option value="card">{tr.payMethodCard}</option>
                            </select>
                          </div>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#16a34a', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                          <Receipt size={14} /> {tr.paidInFullNotice}
                        </div>
                      </div>
                    )}

                    {/* If Partial Payment */}
                    {eForm.payment_status === 'partial' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', gap: 10 }}>
                          <div style={{ flex: 1 }}>
                            <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>{tr.amountPaidNowField}</label>
                            <input
                              type="number"
                              min={1}
                              max={targetStudentPrice}
                              style={IS}
                              value={eForm.amount_paid}
                              onChange={e => {
                                const val = e.target.value;
                                const num = parseFloat(val) || 0;
                                if (num >= targetStudentPrice) {
                                  setEForm(p => ({ ...p, amount_paid: val, payment_status: 'paid', status: 'confirmed', payment_due_date: '' }));
                                } else {
                                  setEForm(p => ({ ...p, amount_paid: val }));
                                }
                              }}
                            />
                          </div>
                          <div style={{ flex: 1 }}>
                            <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>طريقة الدفع</label>
                            <select
                              style={IS}
                              value={eForm.payment_method}
                              onChange={e => setEForm(p => ({ ...p, payment_method: e.target.value }))}
                            >
                              <option value="cash">نقداً (Cash)</option>
                              <option value="bank_transfer">تحويل بنكي / CCP</option>
                              <option value="card">بطاقة دفع</option>
                            </select>
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', background: 'var(--white)', padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border)', fontSize: '0.78rem' }}>
                          <span style={{ color: 'var(--ink-muted)' }}>{tr.remainingDueLabel}</span>
                          <strong style={{ color: '#ef4444' }}>
                            {Math.max(0, (targetStudentPrice - (parseFloat(eForm.amount_paid) || 0))).toLocaleString()} {group?.currency || 'د.ج'}
                          </strong>
                        </div>

                        <div>
                          <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>
                            {tr.dueDateBalanceField}
                          </label>
                          <input
                            type="date"
                            required
                            style={{ ...IS, direction: 'ltr' }}
                            value={eForm.payment_due_date}
                            onChange={e => setEForm(p => ({ ...p, payment_due_date: e.target.value }))}
                          />
                          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                            <button type="button" onClick={() => setEForm(p => ({ ...p, payment_due_date: getDateAfter(7) }))} style={{ padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border)', background: '#fff', fontSize: '0.7rem', cursor: 'pointer' }}>+ أسبوع</button>
                            <button type="button" onClick={() => setEForm(p => ({ ...p, payment_due_date: getDateAfter(14) }))} style={{ padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border)', background: '#fff', fontSize: '0.7rem', cursor: 'pointer' }}>+ أسبوعين</button>
                            {group?.start_date && (
                              <button type="button" onClick={() => setEForm(p => ({ ...p, payment_due_date: group.start_date }))} style={{ padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border)', background: '#fff', fontSize: '0.7rem', cursor: 'pointer' }}>{tr.firstDayCourse}</button>
                            )}
                            <button type="button" onClick={() => setEForm(p => ({ ...p, payment_due_date: getDateAfter(30) }))} style={{ padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border)', background: '#fff', fontSize: '0.7rem', cursor: 'pointer' }}>+ شهر</button>
                          </div>
                        </div>

                        <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                          <Receipt size={14} color="var(--gold)" />
                          سيتم إصدار وصل بالمبلغ المدفوع حالياً، مع تفعيل منبه تلقائي لمتابعة المبلغ المتبقي في التاريخ المحدد.
                        </div>
                      </div>
                    )}

                    {/* If Unpaid (Deferred Payment) */}
                    {eForm.payment_status === 'unpaid' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div>
                          <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>
                            {tr.dueDateAgreedField}
                          </label>
                          <input
                            type="date"
                            required
                            style={{ ...IS, direction: 'ltr' }}
                            value={eForm.payment_due_date}
                            onChange={e => setEForm(p => ({ ...p, payment_due_date: e.target.value }))}
                          />
                          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                            <button type="button" onClick={() => setEForm(p => ({ ...p, payment_due_date: getDateAfter(7) }))} style={{ padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border)', background: '#fff', fontSize: '0.7rem', cursor: 'pointer' }}>+ أسبوع</button>
                            <button type="button" onClick={() => setEForm(p => ({ ...p, payment_due_date: getDateAfter(14) }))} style={{ padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border)', background: '#fff', fontSize: '0.7rem', cursor: 'pointer' }}>+ أسبوعين</button>
                            {group?.start_date && (
                              <button type="button" onClick={() => setEForm(p => ({ ...p, payment_due_date: group.start_date }))} style={{ padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border)', background: '#fff', fontSize: '0.7rem', cursor: 'pointer' }}>أول يوم بالدورة</button>
                            )}
                            <button type="button" onClick={() => setEForm(p => ({ ...p, payment_due_date: getDateAfter(30) }))} style={{ padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border)', background: '#fff', fontSize: '0.7rem', cursor: 'pointer' }}>+ شهر</button>
                          </div>
                        </div>

                        <div style={{ background: 'rgba(217, 119, 6, 0.08)', border: '1px solid rgba(217, 119, 6, 0.25)', borderRadius: 8, padding: '0.5rem 0.75rem', fontSize: '0.74rem', color: '#b45309', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Bell size={15} color="#d97706" style={{ flexShrink: 0 }} />
                          <span>
                            {tr.deferredNotice}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.notesField}</label>
                <textarea style={{ ...IS, minHeight: 60, resize: 'vertical' }} value={eForm.notes} onChange={e => setEForm(p => ({ ...p, notes: e.target.value }))} placeholder={tr.notesFieldPlaceholder} />
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: '0.5rem' }}>
                <button type="submit" disabled={saving} style={{ flex: 1, padding: '0.75rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', opacity: saving ? 0.7 : 1 }}>
                  {saving ? tr.registeringBtn : tr.confirmRegistrationBtn}
                </button>
                <button type="button" onClick={() => setShowEnrollModal(false)} style={{ padding: '0.75rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer' }}>{tr.cancelModalBtn}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── ID CARD LIGHTBOX (in-enrollment preview) ── */}
      {idCardLightbox && idCardPreview && !isPdfUrl(idCardPreview) && (
        <div
          onClick={() => setIdCardLightbox(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', cursor: 'zoom-out' }}
        >
          <img
            src={idCardPreview}
            alt="بطاقة الهوية - معاينة"
            style={{ maxWidth: '90vw', maxHeight: '90vh', objectFit: 'contain', borderRadius: 10, boxShadow: '0 8px 40px rgba(0,0,0,0.6)' }}
            onClick={ev => ev.stopPropagation()}
          />
          <button
            onClick={() => setIdCardLightbox(false)}
            style={{ position: 'absolute', top: 16, right: 16, background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff' }}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* ── EDIT GROUP MODAL ── */}
      {showEditGroup && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 600, maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem', boxShadow: 'var(--shadow-md)', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)', fontSize: '1.1rem' }}>{tr.editGroupModalTitle}</h3>
              <button onClick={() => setShowEditGroup(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveGroupEdit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.groupNameField}</label>
                  <input required style={IS} value={editGroupForm.group_name} onChange={e => setEditGroupForm(p => ({ ...p, group_name: e.target.value }))} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.assignedTeacherField}</label>
                  <select style={IS} value={editGroupForm.teacher_id} onChange={e => setEditGroupForm(p => ({ ...p, teacher_id: e.target.value }))}>
                    <option value="">{tr.noTeacherSelected}</option>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.groupStatusField}</label>
                  <select style={IS} value={editGroupForm.status} onChange={e => setEditGroupForm(p => ({ ...p, status: e.target.value }))}>
                    <option value="open">{tr.optStatusOpen}</option>
                    <option value="full">{tr.optStatusFull}</option>
                    <option value="closed">{tr.optStatusClosed}</option>
                    <option value="draft">{tr.optStatusDraft}</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.locationField}</label>
                  <ClassroomSelector
                    value={editGroupForm.location}
                    onChange={(val) => setEditGroupForm(p => ({ ...p, location: val }))}
                    classrooms={classrooms}
                    lang={language}
                    isRtl={isRtl}
                    inputStyle={IS}
                    placeholder={tr.locationPlaceholder}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.startDateField}</label>
                  <input type="date" style={{ ...IS, direction: 'ltr' }} value={editGroupForm.start_date} onChange={e => setEditGroupForm(p => ({ ...p, start_date: e.target.value }))} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.endDateField}</label>
                  <input type="date" style={{ ...IS, direction: 'ltr' }} value={editGroupForm.end_date} onChange={e => setEditGroupForm(p => ({ ...p, end_date: e.target.value }))} />
                </div>
              </div>

              <div>
                <ScheduleSlotsEditor
                  slots={editGroupForm.schedule_slots}
                  onChange={(newSlots) => {
                    setEditGroupForm(prev => ({
                      ...prev,
                      schedule_slots: newSlots,
                      days_of_week: newSlots.map(s => s.day),
                      session_time: newSlots[0]?.start_time || prev.session_time,
                      session_duration_hours: newSlots[0]?.duration_hours || prev.session_duration_hours,
                    }));
                  }}
                  teacherId={editGroupForm.teacher_id}
                  teacherName={teachers.find(t => t.id === editGroupForm.teacher_id)?.full_name || ''}
                  location={editGroupForm.location}
                  startDate={editGroupForm.start_date}
                  endDate={editGroupForm.end_date}
                  excludeGroupId={gid}
                  onConflictChange={(hasConflict, conflicts) => {
                    setEditHasConflict(hasConflict);
                    setEditConflicts(conflicts);
                  }}
                  isRtl={true}
                  lang="ar"
                  defaultDuration={parseFloat(editGroupForm.session_duration_hours) || 1.5}
                />
              </div>

              {/* Pricing Mode Selection */}
              <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '0.85rem', border: '1px solid var(--border)' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--navy)', display: 'block', marginBottom: 8 }}>
                  {tr.pricingModeLabel}
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                  <label style={{
                    display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px',
                    borderRadius: 8, border: `1.5px solid ${editGroupForm.pricing_mode === 'age_tiered' ? 'var(--gold)' : 'var(--border)'}`,
                    background: editGroupForm.pricing_mode === 'age_tiered' ? 'rgba(196,149,42,0.08)' : '#fff',
                    cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)'
                  }}>
                    <input
                      type="radio"
                      name="edit_grp_pricing_mode"
                      value="age_tiered"
                      checked={editGroupForm.pricing_mode === 'age_tiered'}
                      onChange={() => setEditGroupForm(p => ({ ...p, pricing_mode: 'age_tiered' }))}
                    />
                    <span>{tr.pricingAgeTiered}</span>
                  </label>
                  <label style={{
                    display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px',
                    borderRadius: 8, border: `1.5px solid ${editGroupForm.pricing_mode === 'standard' ? 'var(--gold)' : 'var(--border)'}`,
                    background: editGroupForm.pricing_mode === 'standard' ? 'rgba(196,149,42,0.08)' : '#fff',
                    cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)'
                  }}>
                    <input
                      type="radio"
                      name="edit_grp_pricing_mode"
                      value="standard"
                      checked={editGroupForm.pricing_mode === 'standard'}
                      onChange={() => setEditGroupForm(p => ({ ...p, pricing_mode: 'standard' }))}
                    />
                    <span>{tr.pricingStandard}</span>
                  </label>
                </div>

                {editGroupForm.pricing_mode === 'age_tiered' ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.1fr 0.9fr', gap: 8 }}>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>
                        {tr.childPriceField(editGroupForm.age_threshold || 14)}
                      </label>
                      <input
                        type="number"
                        min={0}
                        style={{ ...IS, background: '#fff' }}
                        value={editGroupForm.child_price}
                        onChange={e => setEditGroupForm(p => ({ ...p, child_price: e.target.value }))}
                        placeholder="12000"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>
                        {tr.adultPriceField(editGroupForm.age_threshold || 14)}
                      </label>
                      <input
                        type="number"
                        min={0}
                        style={{ ...IS, background: '#fff' }}
                        value={editGroupForm.adult_price}
                        onChange={e => {
                          const val = e.target.value;
                          setEditGroupForm(p => ({ ...p, adult_price: val, price: val }));
                        }}
                        placeholder="15000"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>
                        {tr.ageThresholdField}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        style={{ ...IS, background: '#fff' }}
                        value={editGroupForm.age_threshold}
                        onChange={e => setEditGroupForm(p => ({ ...p, age_threshold: e.target.value }))}
                        placeholder="14"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>
                      {tr.standardPriceField}
                    </label>
                    <input
                      type="number"
                      min={0}
                      style={{ ...IS, background: '#fff' }}
                      value={editGroupForm.price}
                      onChange={e => setEditGroupForm(p => ({ ...p, price: e.target.value, adult_price: e.target.value, child_price: e.target.value }))}
                      placeholder="15000"
                    />
                  </div>
                )}
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.maxStudentsField}</label>
                <input type="number" min={1} style={IS} value={editGroupForm.max_students} onChange={e => setEditGroupForm(p => ({ ...p, max_students: e.target.value }))} />
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
                <button type="submit" disabled={savingGroupEdit} style={{ flex: 1, padding: '0.75rem', background: 'var(--navy)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: savingGroupEdit ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
                  {savingGroupEdit ? tr.updatingGroupBtn : tr.updateGroupBtn}
                </button>
                <button type="button" onClick={() => setShowEditGroup(false)} style={{ padding: '0.75rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer' }}>{tr.cancelModalBtn}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── QUICK PAY MODAL (للدفعات المؤجلة أو المتبقية) ── */}
      {quickPayStudent && (() => {
        const qpPaid = parseFloat(quickPayStudent.amount_paid) || 0;
        const qpRem = (quickPayStudent.remaining_balance !== null && quickPayStudent.remaining_balance !== undefined)
          ? parseFloat(quickPayStudent.remaining_balance)
          : Math.max(0, (parseFloat(group?.price) || 0) - qpPaid);
        const qpTotalFee = qpPaid + qpRem || (parseFloat(group?.price) || 0);

        return (
          <div style={{ position: 'fixed', inset: 0, zIndex: 1050, background: 'rgba(0,19,38,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
            <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'rgba(22,163,74,0.1)', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Receipt size={18} />
                  </div>
                  <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)', fontSize: '1.1rem' }}>{tr.quickPayModalTitle}</h3>
                </div>
                <button onClick={() => setQuickPayStudent(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
              </div>

              {/* Student & Balance Info */}
              <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '0.85rem 1rem', marginBottom: '1rem', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{tr.studentLabel}</span>
                  <strong style={{ color: 'var(--navy)', fontSize: '0.9rem' }}>{quickPayStudent.student_name}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{tr.groupLabel}</span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{group?.group_name} ({qpTotalFee.toLocaleString()} {group?.currency || 'د.ج'})</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed var(--border)', paddingTop: 6, marginTop: 4 }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{tr.previouslyPaidLabel}</span>
                  <span style={{ color: '#16a34a', fontWeight: 700 }}>{qpPaid.toLocaleString()} {group?.currency || 'د.ج'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{tr.currentRemainingLabel}</span>
                  <strong style={{ color: '#ef4444', fontSize: '0.95rem' }}>
                    {qpRem.toLocaleString()} {group?.currency || 'د.ج'}
                  </strong>
                </div>
              </div>

              <form onSubmit={handleQuickPaySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)' }}>{tr.amountPayingNowLabel}</label>
                    {parseFloat(quickPayForm.amount_paid || 0) >= qpRem && (
                      <span style={{ fontSize: '0.7rem', color: '#16a34a', fontWeight: 700, background: 'rgba(22,163,74,0.1)', padding: '2px 8px', borderRadius: 4 }}>
                        {tr.paidInFullQuickBadge}
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    required
                    min={1}
                    max={Math.max(1, qpRem)}
                    style={IS}
                    value={quickPayForm.amount_paid}
                    onChange={e => setQuickPayForm(p => ({ ...p, amount_paid: e.target.value }))}
                  />
                  {quickPayStudent.status === 'pending' && parseFloat(quickPayForm.amount_paid || 0) > 0 && (
                    <div style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: 600, marginTop: 4 }}>
                      {tr.pendingToConfirmedNotice}
                    </div>
                  )}
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>طريقة الدفع</label>
                  <select style={IS} value={quickPayForm.payment_method} onChange={e => setQuickPayForm(p => ({ ...p, payment_method: e.target.value }))}>
                    <option value="cash">نقداً (Cash)</option>
                    <option value="bank_transfer">تحويل بنكي / CCP</option>
                    <option value="card">بطاقة دفع</option>
                  </select>
                </div>

                {/* If paying less than full balance, allow setting new due date */}
                {parseFloat(quickPayForm.amount_paid || 0) < qpRem && (
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                      {tr.newDueDateField}
                    </label>
                    <input
                      type="date"
                      style={{ ...IS, direction: 'ltr' }}
                      value={quickPayForm.new_due_date || quickPayStudent.payment_due_date || ''}
                      onChange={e => setQuickPayForm(p => ({ ...p, new_due_date: e.target.value }))}
                    />
                    <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                      <button type="button" onClick={() => setQuickPayForm(p => ({ ...p, new_due_date: getDateAfter(7) }))} style={{ padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border)', background: '#fff', fontSize: '0.7rem', cursor: 'pointer' }}>+ أسبوع</button>
                      <button type="button" onClick={() => setQuickPayForm(p => ({ ...p, new_due_date: getDateAfter(14) }))} style={{ padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border)', background: '#fff', fontSize: '0.7rem', cursor: 'pointer' }}>+ أسبوعين</button>
                      <button type="button" onClick={() => setQuickPayForm(p => ({ ...p, new_due_date: getDateAfter(30) }))} style={{ padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border)', background: '#fff', fontSize: '0.7rem', cursor: 'pointer' }}>+ شهر</button>
                    </div>
                  </div>
                )}

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>{tr.quickPayNotes}</label>
                  <input style={IS} placeholder={tr.quickPayNotesPlaceholder} value={quickPayForm.notes} onChange={e => setQuickPayForm(p => ({ ...p, notes: e.target.value }))} />
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: '0.5rem' }}>
                  <button
                    type="submit"
                    disabled={savingQuickPay}
                    style={{
                      flex: 1, padding: '0.75rem', background: '#16a34a', color: '#fff',
                      border: 'none', borderRadius: 8, fontWeight: 700, cursor: savingQuickPay ? 'not-allowed' : 'pointer',
                      fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
                    }}
                  >
                    <Receipt size={16} />
                    {savingQuickPay ? tr.recordingPayBtn : tr.confirmPayPrintBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickPayStudent(null)}
                    style={{ padding: '0.75rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer' }}
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* ── PRINTABLE OFFICIAL RECEIPT MODAL ── */}
      {selectedReceipt && (
        <div className="no-print-bg" style={{
          position: 'fixed', inset: 0, zIndex: 1100,
          background: 'rgba(0,19,38,0.55)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '1rem'
        }}>
          <div className="printable-receipt-container" style={{
            background: '#fff', borderRadius: 16, width: '100%', maxWidth: 520,
            padding: '1.5rem 1.65rem', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            border: '2px solid var(--navy)', fontFamily: "'Cairo','Segoe UI',sans-serif",
            color: 'var(--ink)', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left',
            maxHeight: '90vh', overflowY: 'auto'
          }}>

            {/* Header */}
            <div style={{ textAlign: 'center', borderBottom: '2px solid var(--gold)', paddingBottom: '0.85rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 2 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--navy)', color: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '1rem' }}>H</div>
                <h2 style={{ margin: 0, color: 'var(--navy)', fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800 }}>{language === 'ar' ? tr.receiptInstituteName : tr.receiptInstituteSub}</h2>
              </div>
              <p style={{ margin: '0', color: 'var(--gold)', fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.1em' }}>HARRINGTON HOUSE LANGUAGE INSTITUTE</p>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem', background: 'var(--cream)', padding: '0.4rem 0.85rem', borderRadius: 8, fontSize: '0.8rem' }}>
                <span style={{ fontWeight: 800, color: 'var(--navy)' }}>{tr.receiptOfficialTitle} <span style={{ color: 'var(--gold)', fontFamily: 'monospace' }}>{selectedReceipt.receipt_number}</span></span>
                <span style={{ color: 'var(--ink-muted)', fontSize: '0.75rem' }}>{tr.receiptDateLabel} {new Date(selectedReceipt.created_at || Date.now()).toLocaleDateString(dateLocale)}</span>
              </div>
            </div>

            {/* Receipt Content Body */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.85rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: 4 }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.receiptReceivedFrom}</span>
                <strong style={{ color: 'var(--navy)', fontSize: '0.9rem' }}>{selectedReceipt.student_name}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: 4 }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.receiptPhone}</span>
                <strong style={{ direction: 'ltr' }}>{selectedReceipt.student_phone || '—'}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: 4 }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.receiptForCourse}</span>
                <strong>{selectedReceipt.course_name}</strong>
              </div>

              <div style={{ background: 'var(--cream)', padding: '0.75rem 0.85rem', borderRadius: 9, border: '1px solid var(--border)', marginTop: 2 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ color: 'var(--ink-muted)' }}>{tr.receiptTotalCourseFee}</span>
                  <span style={{ fontWeight: 700 }}>{parseFloat(selectedReceipt.total_fee || selectedReceipt.amount_paid).toLocaleString()} د.ج</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ color: 'var(--ink-muted)' }}>{tr.receiptCurrentPaid}</span>
                  <strong style={{ color: '#16a34a', fontSize: '1rem' }}>{parseFloat(selectedReceipt.amount_paid).toLocaleString()} د.ج</strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 5 }}>
                  <span style={{ color: 'var(--ink-muted)' }}>{tr.receiptRemaining}</span>
                  <strong style={{ color: parseFloat(selectedReceipt.remaining_balance) > 0 ? '#ef4444' : '#16a34a' }}>
                    {parseFloat(selectedReceipt.remaining_balance) > 0 ? `${parseFloat(selectedReceipt.remaining_balance).toLocaleString()} ${group?.currency || (language === 'ar' ? 'د.ج' : 'DZD')}` : tr.receiptPaidInFull}
                  </strong>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                <span>{tr.receiptPaymentMethod} <strong>{selectedReceipt.payment_method === 'cash' ? tr.payMethodCash : selectedReceipt.payment_method === 'bank_transfer' ? tr.payMethodTransfer : selectedReceipt.payment_method}</strong></span>
                <span>{tr.receiptReceiver} <strong>{selectedReceipt.received_by || 'Harrington House'}</strong></span>
              </div>
            </div>

            {/* Student Portal Credentials Section (If account is provisioned) */}
            {selectedReceipt.student_code && (
              <div style={{
                background: '#f8fafc',
                border: '1.5px solid #cbd5e1',
                borderRadius: 9,
                padding: '0.75rem 0.95rem',
                marginBottom: '1rem',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Key size={13} color="var(--gold)" />
                    {language === 'ar' ? 'بيانات حساب الدخول للمنظومة التعليمية' : 'Student Portal Login Credentials'}
                  </span>
                  <span style={{ fontSize: '0.65rem', fontWeight: 800, background: 'var(--navy)', color: 'var(--gold)', padding: '2px 7px', borderRadius: 4 }}>
                    حساب مفعل ✓
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 0', borderBottom: '1px dashed #e2e8f0', fontSize: '0.8rem' }}>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>{language === 'ar' ? 'رمز الطالب (اسم المستخدم):' : 'Student Code (Username):'}</span>
                  <span style={{ background: 'var(--navy)', color: '#fff', padding: '2px 8px', borderRadius: 4, fontFamily: 'monospace', fontWeight: 800, fontSize: '0.85rem' }}>
                    {selectedReceipt.student_code}
                  </span>
                </div>
                {selectedReceipt.password && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 0', borderBottom: '1px dashed #e2e8f0', fontSize: '0.8rem' }}>
                    <span style={{ color: '#64748b', fontWeight: 600 }}>{language === 'ar' ? 'كلمة المرور المؤقتة:' : 'Password:'}</span>
                    <span style={{ background: '#fffbeb', border: '1px solid #c4952a', color: '#b45309', padding: '2px 8px', borderRadius: 4, fontFamily: 'monospace', fontWeight: 800, fontSize: '0.85rem' }}>
                      {selectedReceipt.password}
                    </span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 0', fontSize: '0.75rem' }}>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>{language === 'ar' ? 'رابط المنصة التعليمية:' : 'Portal Login URL:'}</span>
                  <span style={{ color: '#0284c7', fontFamily: 'monospace', direction: 'ltr', fontWeight: 700 }}>
                    {selectedReceipt.portal_url || window.location.origin + '/portal/login'}
                  </span>
                </div>
                <div style={{ marginTop: 5, fontSize: '0.7rem', color: '#713f12', background: '#fef9c3', border: '1px solid #facc15', borderRadius: 6, padding: '4px 7px', lineHeight: 1.4 }}>
                  {language === 'ar'
                    ? '💡 يستخدم الطالب هذا الرمز وكلمة المرور لحضور الحصص الافتراضية، تحميل مذكرات الدروس، والتواصل مع الأستاذ.'
                    : '💡 The student uses these credentials to access virtual classes, course files, and communicate with instructors.'}
                </div>
              </div>
            )}

            {/* Print & Share Action Buttons (Hidden when printing) */}
            <div className="no-print" style={{ display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid var(--border)', paddingTop: '1.25rem', marginTop: '1rem' }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => printReceiptIframe(selectedReceipt, language)}
                  style={{
                    flex: 1, minWidth: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    padding: '0.75rem 1.25rem', background: 'var(--gold)', color: '#fff', border: 'none',
                    borderRadius: 9, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem',
                    boxShadow: '0 2px 6px rgba(196,149,42,0.3)'
                  }}
                >
                  <Printer size={16} /> {tr.receiptPrintBtn}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const msg = getStudentReceiptWhatsAppMessage({
                      receipt: selectedReceipt,
                      credentials: {
                        studentName: selectedReceipt.student_name,
                        studentCode: selectedReceipt.student_code,
                        password: selectedReceipt.password,
                      }
                    });
                    navigator.clipboard.writeText(msg);
                    setCopiedWhatsAppReceipt(true);
                    setTimeout(() => setCopiedWhatsAppReceipt(false), 3000);
                  }}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    padding: '0.75rem 1.25rem', background: '#25D366', color: '#fff', border: 'none',
                    borderRadius: 9, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem'
                  }}
                  title="نسخ وصل القبض مع بيانات الدخول للواتساب"
                >
                  {copiedWhatsAppReceipt ? <CheckCircle2 size={16} /> : <MessageCircle size={16} />}
                  <span>{copiedWhatsAppReceipt ? (language === 'ar' ? 'تم النسخ ✓' : 'Copied ✓') : (language === 'ar' ? 'نسخ للواتساب' : 'Copy WhatsApp')}</span>
                </button>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                {selectedReceipt.student_code && (
                  <button
                    type="button"
                    onClick={() => printStudentAccessSlip({
                      studentName: selectedReceipt.student_name,
                      studentCode: selectedReceipt.student_code,
                      loginEmail: selectedReceipt.login_email,
                      password: selectedReceipt.password,
                      courseName: selectedReceipt.course_name,
                      phone: selectedReceipt.student_phone,
                    })}
                    style={{
                      flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                      padding: '0.6rem 1rem', background: 'rgba(0,33,71,0.06)', border: '1px solid rgba(0,33,71,0.2)',
                      borderRadius: 9, color: 'var(--navy)', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8rem'
                    }}
                  >
                    <Key size={14} /> {language === 'ar' ? 'طباعة بطاقة الدخول فقط' : 'Print Access Slip Only'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedReceipt(null)}
                  style={{
                    flex: selectedReceipt.student_code ? '0 0 auto' : '1',
                    padding: '0.6rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)',
                    borderRadius: 9, color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem'
                  }}
                >
                  {language === 'ar' ? 'إغلاق' : 'Close'}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ── EXAM SCORE MODAL ── */}
      {examModalStudent && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1100,
          background: 'rgba(0,19,38,0.5)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}>
          <div style={{
            background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 460,
            padding: '1.75rem', boxShadow: 'var(--shadow-md)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)' }}>
                {tr.examModalTitle}
              </h3>
              <button onClick={() => setExamModalStudent(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleSaveExamScore} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ background: 'var(--cream)', padding: '0.75rem 1rem', borderRadius: 8 }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{tr.studentLabel}</div>
                <div style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '0.95rem' }}>{examModalStudent.student_name}</div>
                <div style={{ fontSize: '0.78rem', marginTop: 4, fontWeight: 700, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ color: (examModalStudent.absence_count || 0) >= ABSENCE_LIMIT ? '#ef4444' : 'var(--ink-muted)' }}>
                    {tr.absenceBalanceLabel} {examModalStudent.absence_count || 0} {tr.daysUnit}
                  </span>
                  {(examModalStudent.late_count || 0) > 0 && (
                    <span style={{ color: '#ea580c' }}>
                      {examModalStudent.late_count || 0} {tr.timesUnit} ({examModalStudent.total_late_minutes || 0} {tr.minutesUnit})
                    </span>
                  )}
                </div>
              </div>

              {(examModalStudent.absence_count || 0) >= ABSENCE_LIMIT && (
                <div style={{
                  background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
                  borderRadius: 8, padding: '0.75rem', color: '#b91c1c', fontSize: '0.8rem', lineHeight: 1.5, fontWeight: 700
                }}>
                  {tr.examDisqualifiedAlert}
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                  {tr.examScoreField}
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  required
                  placeholder="مثال: 85"
                  value={examFormScore}
                  onChange={e => setExamFormScore(e.target.value)}
                  style={IS}
                />
                <div style={{ fontSize: '0.72rem', color: 'var(--ink-light)', marginTop: 4 }}>
                  {tr.passingGradeNotice}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                  {tr.teacherFeedbackNotes}
                </label>
                <textarea
                  rows={2}
                  placeholder={tr.teacherFeedbackPlaceholder}
                  value={examFormNotes}
                  onChange={e => setExamFormNotes(e.target.value)}
                  style={{ ...IS, resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
                <button
                  type="submit"
                  disabled={savingExam}
                  style={{
                    flex: 1, padding: '0.75rem', background: 'var(--navy)', color: '#fff',
                    border: 'none', borderRadius: 8, fontWeight: 800, cursor: savingExam ? 'not-allowed' : 'pointer', fontFamily: 'inherit'
                  }}
                >
                  {savingExam ? tr.confirmingExamBtn : tr.confirmExamScoreBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setExamModalStudent(null)}
                  style={{ padding: '0.75rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit' }}
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── OFFICIAL COURSE CERTIFICATE MODAL ── */}
      {selectedStudentForCert && (
        <CourseCertificateModal
          enrollment={selectedStudentForCert}
          group={group}
          course={course}
          onClose={() => setSelectedStudentForCert(null)}
        />
      )}

      {/* ── SMART REFUND & GROUP TRANSFER MODAL ── */}
      {refundModalStudent && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1100,
          background: 'rgba(0,19,38,0.55)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
          direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left', fontFamily: "'Cairo','Segoe UI',sans-serif"
        }}>
          <div style={{
            background: 'var(--white)', borderRadius: 18, width: '100%', maxWidth: 580,
            padding: '1.75rem', boxShadow: '0 20px 40px rgba(0,0,0,0.2)', maxHeight: '90vh', overflowY: 'auto'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(139,92,246,0.12)', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <RotateCcw size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)', fontSize: '1.15rem' }}>
                    {tr.refundModalTitle}
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                    {tr.refundModalSub}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRefundModalStudent(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)', padding: 4 }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Student & Course Summary Card */}
            <div style={{ background: 'var(--cream)', borderRadius: 12, padding: '1rem', marginBottom: '1.25rem', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.studentNameField}</span>
                  <div style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '1rem' }}>{refundModalStudent.student_name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2, direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }}>
                    {refundModalStudent.student_phone || tr.noPhoneLabel}
                  </div>
                </div>
                <div style={{ textAlign: isRtl ? 'left' : 'right' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.regReceiptLabel}</span>
                  <div style={{ fontWeight: 700, color: 'var(--gold-dark)', fontSize: '0.85rem' }}>
                    {refundModalStudent.receipt_number || tr.registeredInSystemLabel}
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px dashed var(--border)' }}>
                <div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{tr.totalAmountLabel}</span>
                  <div style={{ fontWeight: 700, color: 'var(--navy)', fontSize: '0.85rem' }}>
                    {(((parseFloat(refundModalStudent.amount_paid) || 0) + (parseFloat(refundModalStudent.remaining_balance) || 0)) || group?.price || 0).toLocaleString()} {group?.currency || (language === 'ar' ? 'د.ج' : 'DZD')}
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{tr.paidCurrentlyLabel}</span>
                  <div style={{ fontWeight: 800, color: '#16a34a', fontSize: '0.85rem' }}>
                    {(parseFloat(refundModalStudent.amount_paid) || 0).toLocaleString()} {group?.currency || (language === 'ar' ? 'د.ج' : 'DZD')}
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{tr.remainingLabel}</span>
                  <div style={{ fontWeight: 700, color: (parseFloat(refundModalStudent.remaining_balance) || 0) > 0 ? '#ef4444' : 'var(--ink-muted)', fontSize: '0.85rem' }}>
                    {(parseFloat(refundModalStudent.remaining_balance) || 0).toLocaleString()} {group?.currency || (language === 'ar' ? 'د.ج' : 'DZD')}
                  </div>
                </div>
              </div>
            </div>

            {/* Attendance & Eligibility Check Status */}
            {checkingAttendance ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
                <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 8px', color: 'var(--gold)' }} />
                {tr.checkingAttNotice}
              </div>
            ) : attendedSessionsCount > 0 ? (
              /* 🚫 CASE A: Student has attended >= 1 session — REFUND BLOCKED! */
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{
                  background: 'rgba(239,68,68,0.08)', border: '2px solid rgba(239,68,68,0.3)',
                  borderRadius: 12, padding: '1.1rem', color: '#991b1b', lineHeight: 1.6
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: '0.95rem', marginBottom: 4 }}>
                    <Lock size={18} color="#ef4444" />
                    <span>{tr.refundBlockedTitle}</span>
                  </div>
                  <p style={{ margin: '4px 0 8px', fontSize: '0.82rem' }}>
                    {tr.refundBlockedDesc(attendedSessionsCount, attendedDates.slice(0, 3).map(d => new Date(d).toLocaleDateString(dateLocale)).join(', '))}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#b91c1c' }}>
                    {tr.refundBlockedRule}
                  </p>
                </div>

                <div style={{ marginTop: '1rem', background: 'var(--cream)', borderRadius: 10, padding: '1rem', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--navy)', marginBottom: 6 }}>
                    {tr.altSolutionsHeader}
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', margin: '0 0 10px', lineHeight: 1.5 }}>
                    {tr.altSolutionsText}
                  </p>
                  <button
                    type="button"
                    onClick={() => setRefundTab('transfer')}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                      padding: '0.75rem', background: 'var(--navy)', color: '#fff', border: 'none',
                      borderRadius: 8, fontWeight: 800, fontSize: '0.88rem', cursor: 'pointer', fontFamily: 'inherit'
                    }}
                  >
                    <ArrowRightLeft size={16} /> {tr.transferStudentBtn}
                  </button>
                </div>
              </div>
            ) : (
              /* 🟢 CASE B: Student has NOT attended any session — REFUND AUTHORIZED! */
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{
                  background: 'rgba(22,163,74,0.08)', border: '1px solid rgba(22,163,74,0.25)',
                  borderRadius: 12, padding: '0.9rem 1.1rem', color: '#166534', marginBottom: '1rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: '0.9rem', marginBottom: 2 }}>
                    <ShieldCheck size={18} color="#16a34a" />
                    <span>{tr.refundEligibleTitle}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#15803d', lineHeight: 1.5 }}>
                    {tr.refundEligibleDesc(group?.enrolled_count || 0, group?.min_students || 3)}
                  </p>
                </div>

                {/* Tabs */}
                <div style={{ display: 'flex', gap: 8, marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>
                  <button
                    type="button"
                    onClick={() => setRefundTab('refund')}
                    style={{
                      flex: 1, padding: '0.65rem', borderRadius: 8, border: 'none',
                      background: refundTab === 'refund' ? 'var(--navy)' : 'var(--cream)',
                      color: refundTab === 'refund' ? '#fff' : 'var(--navy)',
                      fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
                    }}
                  >
                    <DollarSign size={15} /> {tr.tabFullRefund}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRefundTab('transfer')}
                    style={{
                      flex: 1, padding: '0.65rem', borderRadius: 8, border: 'none',
                      background: refundTab === 'transfer' ? 'var(--navy)' : 'var(--cream)',
                      color: refundTab === 'transfer' ? '#fff' : 'var(--navy)',
                      fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
                    }}
                  >
                    <ArrowRightLeft size={15} /> {tr.tabTransferGroup}
                  </button>
                </div>
              </div>
            )}

            {/* TAB CONTENT 1: FULL REFUND (Only if not attended) */}
            {attendedSessionsCount === 0 && refundTab === 'refund' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div style={{ background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: 10, padding: '0.85rem 1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.refundAmountStudent}</span>
                    <strong style={{ fontSize: '1.25rem', color: '#7c3aed', fontWeight: 900 }}>
                      {(parseFloat(refundModalStudent.amount_paid) || 0).toLocaleString()} {group?.currency || (language === 'ar' ? 'د.ج' : 'DZD')}
                    </strong>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#6d28d9', marginTop: 4 }}>
                    {tr.refund100Desc}
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                    {tr.refundPayoutMethod}
                  </label>
                  <select
                    value={refundPaymentMethod}
                    onChange={e => setRefundPaymentMethod(e.target.value)}
                    style={IS}
                  >
                    <option value="cash">{tr.refundMethodCash}</option>
                    <option value="bank_transfer">{tr.refundMethodBank}</option>
                    <option value="baridimob">{tr.refundMethodBaridimob}</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                    {tr.refundReasonOfficial}
                  </label>
                  <select
                    value={refundReason}
                    onChange={e => setRefundReason(e.target.value)}
                    style={IS}
                  >
                    <option value="delayed_quorum">{tr.refundReasonDelayedQuorum}</option>
                    <option value="emergency">{tr.refundReasonEmergency}</option>
                    <option value="schedule_conflict">{tr.refundReasonScheduleConflict}</option>
                    <option value="other">{tr.refundReasonOther}</option>
                  </select>
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    disabled={processingRefund}
                    onClick={handleConfirmRefund}
                    style={{
                      flex: 1, padding: '0.8rem', background: '#7c3aed', color: '#fff',
                      border: 'none', borderRadius: 9, fontWeight: 800, fontSize: '0.9rem',
                      cursor: processingRefund ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
                    }}
                  >
                    <RotateCcw size={16} />
                    {processingRefund ? tr.processingRefundBtn : tr.confirmRefundActionBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRefundModalStudent(null)}
                    style={{ padding: '0.8rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    {tr.cancelActionBtn}
                  </button>
                </div>
              </div>
            )}

            {/* TAB CONTENT 2: GROUP TRANSFER */}
            {refundTab === 'transfer' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                  {tr.selectGroupPrompt}
                </div>

                {otherGroups.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '1.5rem', background: 'var(--cream)', borderRadius: 10, color: 'var(--ink-light)', fontSize: '0.82rem' }}>
                    {tr.noOtherGroupsPrompt}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 220, overflowY: 'auto' }}>
                    {otherGroups.map(og => {
                      const isSelected = selectedTransferGroupId === og.id;
                      const ogEnrolled = og.enrolled_count || 0;
                      const ogMax = og.max_students || 15;
                      const ogMin = og.min_students || 3;
                      const ogQuorum = ogEnrolled >= ogMin;
                      const isFull = ogEnrolled >= ogMax;

                      return (
                        <div
                          key={og.id}
                          onClick={() => { if (!isFull) setSelectedTransferGroupId(og.id); }}
                          style={{
                            padding: '0.75rem 1rem', borderRadius: 10, cursor: isFull ? 'not-allowed' : 'pointer',
                            border: isSelected ? '2px solid var(--gold)' : '1px solid var(--border)',
                            background: isSelected ? 'rgba(196,149,42,0.08)' : isFull ? '#f3f4f6' : 'var(--white)',
                            opacity: isFull ? 0.6 : 1, transition: 'all 0.15s'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '0.88rem' }}>
                              {og.group_name}
                            </div>
                            <span style={{
                              fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 100,
                              background: ogQuorum ? 'rgba(22,163,74,0.1)' : 'rgba(245,158,11,0.1)',
                              color: ogQuorum ? '#16a34a' : '#b45309'
                            }}>
                              {ogQuorum ? tr.quorumReachedBadge : tr.quorumAwaitingBadge}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: 12, marginTop: 4, fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                            <span>{tr.teacherLabelShort} {og.academy_teachers?.full_name || '—'}</span>
                            <span>{tr.capacityLabelShort} {ogEnrolled} / {ogMax}</span>
                            <span>{tr.startLabelShort} {og.start_date ? new Date(og.start_date).toLocaleDateString(dateLocale) : '—'}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    disabled={processingRefund || !selectedTransferGroupId}
                    onClick={handleConfirmTransfer}
                    style={{
                      flex: 1, padding: '0.8rem', background: 'var(--navy)', color: '#fff',
                      border: 'none', borderRadius: 9, fontWeight: 800, fontSize: '0.9rem',
                      cursor: (processingRefund || !selectedTransferGroupId) ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                      opacity: (!selectedTransferGroupId) ? 0.5 : 1
                    }}
                  >
                    <ArrowRightLeft size={16} />
                    {processingRefund ? tr.processingRefundBtn : tr.confirmTransferActionBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRefundModalStudent(null)}
                    style={{ padding: '0.8rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    {tr.cancelActionBtn}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── OFFICIAL REFUND VOUCHER MODAL (سند إرجاع مالي رسمي) ── */}
      {selectedRefundReceipt && (
        <div className="no-print-bg" style={{
          position: 'fixed', inset: 0, zIndex: 1200,
          background: 'rgba(0,19,38,0.65)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
          direction: isRtl ? 'rtl' : 'ltr', fontFamily: "'Cairo','Segoe UI',sans-serif",
          overflowY: 'auto'
        }}>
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
              onClick={() => setSelectedRefundReceipt(null)}
              style={{
                position: 'absolute', top: 12, [isRtl ? 'left' : 'right']: 12,
                background: 'var(--cream)', border: '1px solid var(--border)',
                borderRadius: '50%', width: 28, height: 28,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', color: 'var(--ink-muted)'
              }}
              title={tr.closeVoucherBtn}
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
                {tr.refundVoucherTitle} {selectedRefundReceipt.refund_number}
              </div>
            </div>

            {/* Receipt Info */}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: '0.65rem' }}>
              <span>{tr.voucherDateLabel} <strong>{new Date(selectedRefundReceipt.created_at).toLocaleDateString(dateLocale)}</strong></span>
              <span>{tr.voucherOrigReceipt} <strong>{selectedRefundReceipt.original_receipt}</strong></span>
            </div>

            {/* Details Box */}
            <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '0.75rem 0.95rem', marginBottom: '0.75rem', fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.voucherRefundTo}</span>
                <strong style={{ color: 'var(--navy)' }}>{selectedRefundReceipt.student_name}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.voucherPhone}</span>
                <span style={{ direction: 'ltr', fontWeight: 600 }}>{selectedRefundReceipt.student_phone || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.voucherForCourse}</span>
                <strong style={{ color: 'var(--navy)' }}>{selectedRefundReceipt.course_name}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed var(--border)', paddingTop: 5 }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.voucherPreviouslyPaid}</span>
                <span>{selectedRefundReceipt.amount_previously_paid.toLocaleString()} {group?.currency || (language === 'ar' ? 'د.ج' : 'DZD')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(139,92,246,0.1)', padding: '5px 8px', borderRadius: 6 }}>
                <span style={{ color: '#6d28d9', fontWeight: 700 }}>{tr.voucherRefundAmount}</span>
                <strong style={{ color: '#7c3aed', fontSize: '1.05rem' }}>
                  {selectedRefundReceipt.refund_amount.toLocaleString()} {group?.currency || (language === 'ar' ? 'د.ج' : 'DZD')} {tr.voucherFullAmountNote}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: 1 }}>
                <span>{tr.voucherMethod} <strong>{selectedRefundReceipt.payment_method === 'cash' ? tr.refundMethodCash : selectedRefundReceipt.payment_method}</strong></span>
                <span>{tr.voucherStaff} <strong>{selectedRefundReceipt.refunded_by}</strong></span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: 1 }}>
                {tr.voucherReason} <strong>{selectedRefundReceipt.reason}</strong>
              </div>
            </div>

            {/* Official Stamps & Signatures */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem', marginTop: '0.75rem', textAlign: 'center', fontSize: '0.75rem' }}>
              <div>
                <span style={{ display: 'block', color: 'var(--ink-muted)', fontWeight: 700, marginBottom: '1.25rem' }}>
                  {tr.voucherStudentAck}
                </span>
                <span style={{ borderTop: '1px dotted var(--ink-light)', paddingTop: 3, width: '85%', margin: '0 auto', display: 'block' }}>
                  {selectedRefundReceipt.student_name}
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
                onClick={() => setSelectedRefundReceipt(null)}
                style={{ padding: '0.6rem 1.1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, color: 'var(--ink)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem' }}
              >
                {tr.closeVoucherBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
