import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import {
  ArrowRight, ArrowLeft, User, Loader2, Award, Upload, Image,
  FileText, Trash2, ChevronDown, ChevronUp,
  Check, Receipt, Phone, Users, Search, X,
  Key, Eye, EyeOff, Sparkles, Printer, MessageCircle, Copy, CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { uploadDualStudentIdCards } from '../../utils/studentStorageEngine';
import IdCardDualUploader from '../../components/students/IdCardDualUploader';
import { resolveStudentPrice, validateStudentDob, getStudentDobBounds } from '../../utils/groupPricingEngine';
import { resolveEffectiveGroupLevel } from '../../services/courseLevelService';
import {
  createStudent,
  createEnrollment,
  checkDuplicateEnrollment,
  updateGroupEnrolledCount,
  recordPaymentReceipt,
  adminSetStudentAccount,
  fetchNextStudentCodePreview,
  findStudentByPhone,
} from '../../repositories/studentRepository';
import {
  generateStudentSimplePassword,
  generateStudentLoginEmail,
  getStudentReceiptWhatsAppMessage,
  printStudentAccessSlip,
} from '../../utils/studentAccessSlip';
import { fetchOpenGroupsForAddStudent } from '../../repositories/courseRepository';
import { sanitizePhoneInput } from '../../../utils/phoneInput';

/* ─── i18n Dictionary ─── */
const ADD_STUDENT_I18N = {
  ar: {
    pageTitle: 'تسجيل طالب جديد',
    pageSubtitle: 'إدخال معلومات الطالب كاملةً في سجل المعهد',
    backBtn: 'رجوع إلى قائمة الطلاب',
    prefillTitle: 'تم استيراد البيانات من اختبار تحديد المستوى',
    certCode: 'رمز الشهادة:',
    assessedLevel: 'المستوى المقيم:',
    personalInfo: 'المعلومات الشخصية',
    fullName: 'الاسم الكامل *',
    fullNamePlaceholder: 'أدخل الاسم الكامل للطالب',
    phone: 'رقم الهاتف *',
    email: 'البريد الإلكتروني',
    dob: 'تاريخ الميلاد *',
    nationality: 'الجنسية',
    nationalityPlaceholder: 'الجزائرية',
    address: 'عنوان السكن',
    addressPlaceholder: 'المدينة، الحي',
    idCardTitle: 'صورة بطاقة الهوية الوطنية (اختياري)',
    pdfFile: 'ملف PDF',
    idCardAlt: 'بطاقة الهوية',
    remove: 'حذف',
    chooseFile: 'اختر صورة أو ملف PDF',
    guardianSection: 'ولي الأمر / جهة الاتصال للطوارئ (اختياري)',
    guardianName: 'اسم ولي الأمر',
    guardianNamePlaceholder: 'اسم ولي الأمر / الوالد / المسؤول',
    guardianPhone: 'هاتف ولي الأمر',
    enrollmentSection: 'التسجيل في المجموعة وإصدار الفاتورة *',
    selectGroupLabel: 'اختر المجموعة والكورس *',
    loadingGroups: 'جاري تحميل المجموعات المتاحة...',
    noOpenGroups: 'لا توجد مجموعات مفتوحة حالياً',
    searchPlaceholder: 'ابحث باسم الكورس، أو اسم المجموعة...',
    clickToSearch: 'انقر للبحث واختيار الكورس والمجموعة...',
    clearSelection: 'إلغاء التحديد',
    noResults: (q) => `لا توجد نتائج مطابقة لـ "${q}"`,
    seats: 'مقاعد',
    courseFallback: 'الكورس',
    currency: 'د.ج',
    dateLocale: 'ar-DZ',
    calcAge: (age) => `العمر المحسوب: ${age} سنة`,
    noDobPrice: 'لم يتم إدخال تاريخ ميلاد الطالب (يُطبق السعر الافتراضي)',
    duePrice: 'السعر المستحق',
    paymentStatus: 'حالة الدفع',
    statusUnpaid: 'لم يُدفع بعد (دفع مؤجل)',
    statusPartial: 'دفع جزئي',
    statusPaid: 'مدفوع بالكامل',
    amountLabelPaid: 'المبلغ المدفوع',
    amountLabelPartial: 'الدفعة الأولى',
    amountLabelUnpaid: 'المبلغ الإجمالي (مؤجل)',
    paymentDueDate: 'تاريخ استحقاق الدفع',
    paymentMethod: 'طريقة الدفع',
    methodCash: 'نقداً',
    methodCcp: 'بريد جزائر — CCP',
    methodBank: 'تحويل بنكي',
    methodOther: 'أخرى',
    totalFees: 'إجمالي الرسوم',
    paidNow: 'المدفوع الآن',
    remaining: 'المتبقي',
    autoReceipt: 'سيتم إصدار إيصال تلقائياً',
    notesLabel: 'ملاحظات إضافية (اختياري)',
    notesPlaceholder: 'أي معلومات أو ملاحظات إضافية...',
    errNamePhone: 'الاسم الكامل ورقم الهاتف مطلوبان.',
    errSelectGroup: 'يرجى اختيار المجموعة والكورس لتسجيل الطالب وإصدار الفاتورة.',
    savingBtn: 'جاري الحفظ والتسجيل...',
    saveBtn: 'حفظ وتسجيل في المجموعة وإصدار إيصال',
    cancelBtn: 'إلغاء',
    toastSuccessEnroll: 'تم تسجيل الطالب في المجموعة بنجاح!',
    toastSuccessReceipt: 'تم تسجيل الطالب وإصدار الإيصال بنجاح!',
    defaultReceiver: 'إدارة المعهد',
    defaultStaff: 'موظف الاستقبال',
    receiptTitle: 'وصل قبض',
    receiptPrintBtn: '🖨 طباعة الإيصال',
    receiptCloseBtn: 'إغلاق',
    receiptPaidInFull: 'خالص',
    receiptStudent: 'الطالب',
    receiptPhone: 'الهاتف',
    receiptCourse: 'المجموعة / الكورس',
    receiptTotal: 'إجمالي الرسوم',
    receiptPaid: 'المبلغ المدفوع',
    receiptRemaining: 'الرصيد المتبقي',
    receiptMethod: 'طريقة الدفع',
    receiptReceivedBy: 'استُلم بواسطة',
    sectionAccount: 'بيانات حساب الدخول للمنظومة (تفعيل فوري بنقرة واحدة)',
    sectionAccountDesc: 'يتم إنشاء حساب الطالب تلقائياً للدخول إلى الغرف الافتراضية ومتابعة الدروس وطباعة بيانات الدخول على وصل القبض.',
    studentCodeLabel: 'رمز الطالب المخصص (اسم المستخدم)',
    studentCodeDesc: 'رمز الدخول الرسمي للمنصة وحضور الحصص الافتراضية',
    passwordLabel: 'كلمة المرور الأولية للدخول *',
    passwordPlaceholder: 'مثال: Ahmed_1013',
    suggestPassword: 'توليد تلقائي',
    passwordRuleNotice: (ex) => `الصيغة المبسطة: اسم_الطالب_الرقم (مثال: ${ex})`,
    activeBadge: 'تفعيل فوري بنقرة واحدة',
    valPasswordLength: 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.',
    receiptPortalCredentials: 'بيانات الدخول للبوابة التعليمية (STUDENT PORTAL LOGIN)',
    receiptUsername: 'رمز الطالب للدخول (Username):',
    receiptPassword: 'كلمة المرور المؤقتة (Password):',
    receiptPortalUrl: 'رابط تسجيل الدخول:',
    copyWhatsApp: 'نسخ للواتساب',
    copiedWhatsAppToast: 'تم نسخ وصل القبض وبيانات الدخول للواتساب بنجاح ✓',
    printAccessSlipOnly: 'طباعة بطاقة الدخول فقط',
    duplicateStudentFoundTitle: 'تنبيه: الطالب مسجل مسبقاً في النظام!',
    duplicateStudentFoundDesc: (name, code) => `هذا الهاتف مسجل مسبقاً للطالب "${name}" (${code || 'بدون كود'}). لتفادي تكرار الحسابات، يُنصح بتسجيله في الكورس مباشرة من ملفه الشخصي.`,
    goToStudentProfileBtn: 'الانتقال لملف الطالب وتسجيله',
    dismissDuplicateBtn: 'المتابعة كطالب جديد',
    confirmDuplicateProceed: 'هذا الهاتف مسجل مسبقاً لطالب في النظام. هل أنت متأكد من رغبتك في إنشاء طالب جديد مكرر بدلاً من تسجيله من ملفه الشخصي؟',
  },
  en: {
    pageTitle: 'Register New Student',
    pageSubtitle: 'Enter complete student records into the academy database',
    backBtn: 'Back to Students List',
    prefillTitle: 'Data imported from placement test',
    certCode: 'Certificate code:',
    assessedLevel: 'Assessed level:',
    personalInfo: 'Personal Information',
    fullName: 'Full Name *',
    fullNamePlaceholder: 'Enter student full name',
    phone: 'Phone Number *',
    email: 'Email Address',
    dob: 'Date of Birth *',
    nationality: 'Nationality',
    nationalityPlaceholder: 'e.g. Algerian',
    address: 'Residential Address',
    addressPlaceholder: 'City, neighborhood',
    idCardTitle: 'National ID Card (Optional)',
    pdfFile: 'PDF Document',
    idCardAlt: 'National ID Card',
    remove: 'Remove',
    chooseFile: 'Choose image or PDF file',
    guardianSection: 'Guardian / Emergency Contact (Optional)',
    guardianName: 'Guardian Name',
    guardianNamePlaceholder: 'Guardian / Parent / Sponsor name',
    guardianPhone: 'Guardian Phone',
    enrollmentSection: 'Course Enrollment & Invoicing *',
    selectGroupLabel: 'Select Course & Group *',
    loadingGroups: 'Loading available groups...',
    noOpenGroups: 'No open groups available currently',
    searchPlaceholder: 'Search by course name or group name...',
    clickToSearch: 'Click to search and select course & group...',
    clearSelection: 'Clear selection',
    noResults: (q) => `No results matching "${q}"`,
    seats: 'seats',
    courseFallback: 'Course',
    currency: 'DZD',
    dateLocale: 'en-US',
    calcAge: (age) => `Calculated Age: ${age} years`,
    noDobPrice: 'No birthdate entered (standard rate applies)',
    duePrice: 'Due Amount',
    paymentStatus: 'Payment Status',
    statusUnpaid: 'Unpaid (Deferred payment)',
    statusPartial: 'Partial Payment',
    statusPaid: 'Paid in Full',
    amountLabelPaid: 'Amount Paid',
    amountLabelPartial: 'First Installment',
    amountLabelUnpaid: 'Total Amount (Deferred)',
    paymentDueDate: 'Payment Due Date',
    paymentMethod: 'Payment Method',
    methodCash: 'Cash',
    methodCcp: 'Algerie Poste — CCP',
    methodBank: 'Bank Transfer',
    methodOther: 'Other',
    totalFees: 'Total Fees',
    paidNow: 'Paid Now',
    remaining: 'Remaining',
    autoReceipt: 'A receipt will be issued automatically',
    notesLabel: 'Additional Notes (Optional)',
    notesPlaceholder: 'Any additional notes or observations...',
    errNamePhone: 'Full name and phone number are required.',
    errSelectGroup: 'Please select a course and group to enroll the student.',
    savingBtn: 'Saving & Enrolling...',
    saveBtn: 'Save, Enroll in Group & Issue Receipt',
    cancelBtn: 'Cancel',
    toastSuccessEnroll: 'Student enrolled in group successfully!',
    toastSuccessReceipt: 'Student enrolled and receipt issued successfully!',
    defaultReceiver: 'Institute Administration',
    defaultStaff: 'Receptionist',
    receiptTitle: 'Payment Receipt',
    receiptPrintBtn: '🖨 Print Receipt',
    receiptCloseBtn: 'Close',
    receiptPaidInFull: 'Settled',
    receiptStudent: 'Student',
    receiptPhone: 'Phone',
    receiptCourse: 'Group / Course',
    receiptTotal: 'Total Fees',
    receiptPaid: 'Amount Paid',
    receiptRemaining: 'Remaining Balance',
    receiptMethod: 'Payment Method',
    receiptReceivedBy: 'Received By',
    sectionAccount: 'Portal Login Account (Instant 1-Step Provisioning)',
    sectionAccountDesc: 'Student account is automatically created for Virtual Rooms access and printed directly on the payment receipt.',
    studentCodeLabel: 'Assigned Student Code (Username)',
    studentCodeDesc: 'Official code for portal login and virtual classes',
    passwordLabel: 'Initial Login Password *',
    passwordPlaceholder: 'e.g. Ahmed_1013',
    suggestPassword: 'Auto Generate',
    passwordRuleNotice: (ex) => `Simplified format: StudentName_StudentID (e.g. ${ex})`,
    activeBadge: 'Instant 1-Step Provisioning',
    valPasswordLength: 'Password must be at least 6 characters.',
    receiptPortalCredentials: 'STUDENT PORTAL LOGIN CREDENTIALS',
    receiptUsername: 'Student Code (Username):',
    receiptPassword: 'Initial Password:',
    receiptPortalUrl: 'Portal Login URL:',
    copyWhatsApp: 'Copy WhatsApp',
    copiedWhatsAppToast: 'Receipt details and login credentials copied for WhatsApp ✓',
    printAccessSlipOnly: 'Print Access Slip Only',
    duplicateStudentFoundTitle: 'Notice: Student already exists in system!',
    duplicateStudentFoundDesc: (name, code) => `This phone belongs to "${name}" (${code || 'No code'}). To avoid duplicate accounts, enroll them directly from their profile.`,
    goToStudentProfileBtn: 'Go to Student Profile',
    dismissDuplicateBtn: 'Continue as New Student',
    confirmDuplicateProceed: 'This phone is already registered for an existing student. Are you sure you want to create a duplicate record?',
  },
  fr: {
    pageTitle: 'Inscrire un nouvel étudiant',
    pageSubtitle: 'Saisir les informations complètes dans les registres de l\'institut',
    backBtn: 'Retour à la liste des étudiants',
    prefillTitle: 'Données importées du test de niveau',
    certCode: 'Code du certificat :',
    assessedLevel: 'Niveau évalué :',
    personalInfo: 'Informations Personnelles',
    fullName: 'Nom complet *',
    fullNamePlaceholder: 'Entrez le nom complet de l\'étudiant',
    phone: 'Numéro de téléphone *',
    email: 'Adresse e-mail',
    dob: 'Date de naissance *',
    nationality: 'Nationalité',
    nationalityPlaceholder: 'ex. Algérienne',
    address: 'Adresse du domicile',
    addressPlaceholder: 'Ville, quartier',
    idCardTitle: 'Carte d\'identité nationale (Facultatif)',
    pdfFile: 'Document PDF',
    idCardAlt: 'Carte d\'identité',
    remove: 'Supprimer',
    chooseFile: 'Choisir une image ou un fichier PDF',
    guardianSection: 'Tuteur / Contact d\'urgence (Facultatif)',
    guardianName: 'Nom du tuteur',
    guardianNamePlaceholder: 'Nom du tuteur / parent / responsable',
    guardianPhone: 'Téléphone du tuteur',
    enrollmentSection: 'Inscription au groupe & Facturation *',
    selectGroupLabel: 'Sélectionner le cours et le groupe *',
    loadingGroups: 'Chargement des groupes disponibles...',
    noOpenGroups: 'Aucun groupe ouvert disponible actuellement',
    searchPlaceholder: 'Rechercher par cours ou groupe...',
    clickToSearch: 'Cliquez pour rechercher et sélectionner le groupe...',
    clearSelection: 'Effacer la sélection',
    noResults: (q) => `Aucun résultat correspondant à "${q}"`,
    seats: 'places',
    courseFallback: 'Cours',
    currency: 'DZD',
    dateLocale: 'fr-FR',
    calcAge: (age) => `Âge calculé : ${age} ans`,
    noDobPrice: 'Date de naissance non saisie (tarif standard appliqué)',
    duePrice: 'Montant dû',
    paymentStatus: 'Statut du paiement',
    statusUnpaid: 'Non payé (Paiement différé)',
    statusPartial: 'Paiement partiel',
    statusPaid: 'Payé en totalité',
    amountLabelPaid: 'Montant payé',
    amountLabelPartial: 'Premier versement',
    amountLabelUnpaid: 'Montant total (Différé)',
    paymentDueDate: 'Date d\'échéance du paiement',
    paymentMethod: 'Mode de paiement',
    methodCash: 'Espèces',
    methodCcp: 'Algérie Poste — CCP',
    methodBank: 'Virement bancaire',
    methodOther: 'Autre',
    totalFees: 'Total des frais',
    paidNow: 'Payé maintenant',
    remaining: 'Reste à payer',
    autoReceipt: 'Un reçu sera émis automatiquement',
    notesLabel: 'Remarques supplémentaires (Facultatif)',
    notesPlaceholder: 'Toutes remarques ou détails supplémentaires...',
    errNamePhone: 'Le nom complet et le numéro de téléphone sont obligatoires.',
    errSelectGroup: 'Veuillez sélectionner un cours et un groupe pour inscrire l\'étudiant.',
    savingBtn: 'Enregistrement et inscription...',
    saveBtn: 'Enregistrer, inscrire & émettre le reçu',
    cancelBtn: 'Annuler',
    toastSuccessEnroll: 'Étudiant inscrit dans le groupe avec succès !',
    toastSuccessReceipt: 'Étudiant inscrit et reçu émis avec succès !',
    defaultReceiver: 'Direction de l\'Institut',
    defaultStaff: 'Réceptionniste',
    receiptTitle: 'Reçu de paiement',
    receiptPrintBtn: '🖨 Imprimer le reçu',
    receiptCloseBtn: 'Fermer',
    receiptPaidInFull: 'Soldé',
    receiptStudent: 'Étudiant',
    receiptPhone: 'Téléphone',
    receiptCourse: 'Groupe / Cours',
    receiptTotal: 'Total des frais',
    receiptPaid: 'Montant payé',
    receiptRemaining: 'Solde restant',
    receiptMethod: 'Mode de paiement',
    receiptReceivedBy: 'Reçu par',
    sectionAccount: 'Compte de connexion au portail (Activation instantanée)',
    sectionAccountDesc: 'Le compte étudiant est créé automatiquement pour l\'accès aux salles virtuelles et imprimé sur le reçu.',
    studentCodeLabel: 'Code étudiant attribué (Identifiant)',
    studentCodeDesc: 'Code officiel de connexion et d\'accès aux cours en ligne',
    passwordLabel: 'Mot de passe initial *',
    passwordPlaceholder: 'ex. Ahmed_1013',
    suggestPassword: 'Générer auto',
    passwordRuleNotice: (ex) => `Format simplifié : Nom_ID (ex. ${ex})`,
    activeBadge: 'Activation instantanée',
    valPasswordLength: 'Le mot de passe doit comporter au moins 6 caractères.',
    receiptPortalCredentials: 'IDENTIFIANTS DU PORTAIL ÉTUDIANT',
    receiptUsername: 'Code étudiant (Identifiant) :',
    receiptPassword: 'Mot de passe temporaire :',
    receiptPortalUrl: 'URL de connexion :',
    copyWhatsApp: 'Copier pour WhatsApp',
    copiedWhatsAppToast: 'Reçu et identifiants copiés pour WhatsApp ✓',
    printAccessSlipOnly: 'Imprimer la fiche d\'accès seule',
    duplicateStudentFoundTitle: 'Attention : Étudiant déjà enregistré !',
    duplicateStudentFoundDesc: (name, code) => `Ce numéro appartient déjà à "${name}" (${code || 'Sans code'}). Pour éviter les doublons, inscrivez-le depuis sa fiche.`,
    goToStudentProfileBtn: 'Ouvrir la fiche étudiant',
    dismissDuplicateBtn: 'Continuer comme nouvel étudiant',
    confirmDuplicateProceed: 'Ce numéro de téléphone est déjà associé à un étudiant existant. Voulez-vous vraiment créer un compte en double ?',
  },
};

/* ─── Helpers ─── */
function Field({ label, children }) {
  return (
    <div style={{ marginBottom: '1.25rem' }}>
      <label style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.5rem', letterSpacing: '0.04em', textTransform: 'uppercase', fontFamily: 'var(--font-ui)' }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function getDateAfter(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

/* ─── Styles ─── */
const INPUT_STYLE = {
  width: '100%', boxSizing: 'border-box', padding: '0.75rem 1rem',
  background: 'var(--cream)', border: '1px solid var(--border)',
  borderRadius: 8, color: 'var(--ink)', fontSize: '0.9rem', outline: 'none',
  fontFamily: 'inherit', transition: 'border-color 0.2s',
};

const IS = {
  width: '100%', boxSizing: 'border-box', padding: '0.65rem 0.9rem',
  borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)',
  fontSize: '0.875rem', fontFamily: 'inherit', outline: 'none',
};

/* ─── Receipt Modal & Print ─── */
function printReceiptIframe(receipt, lang = 'ar') {
  const old = document.getElementById('receipt-print-iframe');
  if (old) old.remove();

  const isRtl = lang === 'ar';
  const currency = receipt.currency || (lang === 'ar' ? 'د.ج' : 'DZD');
  const paymentMethodLabel =
    receipt.payment_method === 'cash' ? (lang === 'ar' ? 'نقداً' : lang === 'fr' ? 'Espèces' : 'Cash') :
      receipt.payment_method === 'ccp' ? (lang === 'ar' ? 'CCP بريد جزائر' : 'Algérie Poste — CCP') :
        receipt.payment_method === 'bank' ? (lang === 'ar' ? 'تحويل بنكي' : lang === 'fr' ? 'Virement bancaire' : 'Bank Transfer') :
          (receipt.payment_method || (lang === 'ar' ? 'نقداً' : 'Cash'));

  const locale = lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-FR' : 'en-US';
  const issueDate = new Date().toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' });
  const issueTime = new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  const remainingColor = parseFloat(receipt.remaining_balance) > 0 ? '#dc2626' : '#16a34a';
  const remainingLabel = parseFloat(receipt.remaining_balance) > 0
    ? `${parseFloat(receipt.remaining_balance).toLocaleString()} ${currency}`
    : (lang === 'ar' ? `خالص (0 ${currency})` : lang === 'fr' ? `Soldé (0 ${currency})` : `Paid in full (0 ${currency})`);

  const t = {
    title: lang === 'ar' ? 'إيصال الدفع' : lang === 'fr' ? 'Reçu de paiement' : 'Payment Receipt',
    instituteAr: 'معهد هارينغتون هاوس للغات',
    instituteEn: 'Harrington House Language Institute',
    receiptNo: lang === 'ar' ? 'وصل قبض رسمي:' : lang === 'fr' ? 'Reçu officiel N° :' : 'Official Receipt No:',
    date: lang === 'ar' ? 'التاريخ:' : 'Date:',
    studentInfo: lang === 'ar' ? 'معلومات الطالب' : lang === 'fr' ? 'Informations de l\'étudiant' : 'Student Information',
    receivedFrom: lang === 'ar' ? 'استلمنا من السيد/ة:' : lang === 'fr' ? 'Reçu de :' : 'Received From:',
    phone: lang === 'ar' ? 'رقم الهاتف:' : lang === 'fr' ? 'Téléphone :' : 'Phone Number:',
    course: lang === 'ar' ? 'مقابل الدورة / المجموعة:' : lang === 'fr' ? 'Pour le cours / groupe :' : 'For Course / Group:',
    paymentDetails: lang === 'ar' ? 'تفاصيل الدفع' : lang === 'fr' ? 'Détails du règlement' : 'Payment Details',
    totalFee: lang === 'ar' ? 'المبلغ الإجمالي للدورة:' : lang === 'fr' ? 'Montant total :' : 'Total Course Fee:',
    amountPaid: lang === 'ar' ? 'المبلغ المدفوع حالياً:' : lang === 'fr' ? 'Montant réglé :' : 'Amount Paid Now:',
    remainingBal: lang === 'ar' ? 'الرصيد المتبقي:' : lang === 'fr' ? 'Solde restant :' : 'Remaining Balance:',
    method: lang === 'ar' ? 'طريقة الدفع:' : lang === 'fr' ? 'Mode de paiement :' : 'Payment Method:',
    receivedBy: lang === 'ar' ? 'استُلم بواسطة:' : lang === 'fr' ? 'Reçu par :' : 'Received By:',
    recipientSig: lang === 'ar' ? 'توقيع المستلم' : lang === 'fr' ? 'Signature autorisée' : 'Authorized Signature',
    officialSeal: lang === 'ar' ? 'ختم المعهد الرسمي' : lang === 'fr' ? 'Cachet officiel' : 'Official Institute Seal',
  };

  const html = `<!DOCTYPE html>
<html lang="${lang}" dir="${isRtl ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8" />
  <title>${t.title} — ${receipt.receipt_number}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    @page { size: A4 portrait; margin: 10mm 15mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body {
      margin: 0; padding: 0;
      background: #ffffff;
    }
    body {
      font-family: ${isRtl ? "'Cairo', 'Segoe UI', Arial, sans-serif" : "'Inter', -apple-system, BlinkMacSystemFont, Arial, sans-serif"};
      color: #0a2540;
      font-size: 12.5px;
      line-height: 1.5;
      direction: ${isRtl ? 'rtl' : 'ltr'};
    }
    .page {
      max-width: 680px;
      margin: 0 auto;
      padding: 0;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .header {
      border: 2.5px double #0a2540;
      border-radius: 8px;
      padding: 12px 20px 10px;
      text-align: center;
      margin-bottom: 12px;
    }
    .institute-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 40px; height: 40px;
      background: #0a2540;
      color: #c4952a;
      border-radius: 50%;
      font-size: 1.2rem;
      font-weight: 900;
      margin-bottom: 4px;
    }
    .institute-name-ar { font-size: 1.15rem; font-weight: 900; color: #0a2540; margin: 0; line-height: 1.2; }
    .institute-name-en { font-size: 0.62rem; font-weight: 700; color: #c4952a; letter-spacing: 0.12em; text-transform: uppercase; margin: 2px 0 8px; }
    .receipt-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #f8f9fb;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 6px 12px;
      font-size: 0.8rem;
      margin-top: 4px;
    }
    .receipt-no { font-weight: 800; color: #0a2540; }
    .receipt-no span { color: #c4952a; font-family: 'Courier New', monospace; font-size: 0.88rem; }
    .receipt-date { color: #64748b; font-size: 0.78rem; }
    .section-title {
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #c4952a;
      border-bottom: 1px solid #c4952a;
      padding-bottom: 3px;
      margin: 10px 0 6px;
    }
    .row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      padding: 4px 0;
      border-bottom: 1px dashed #e8ecf0;
      font-size: 0.85rem;
    }
    .row:last-child { border-bottom: none; }
    .row-label { color: #64748b; font-weight: 500; }
    .row-value { font-weight: 700; color: #0a2540; text-align: ${isRtl ? 'left' : 'right'}; }
    .fin-box {
      background: #f8f9fb;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 8px 14px;
      margin: 8px 0;
    }
    .fin-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 4px 0;
      font-size: 0.85rem;
    }
    .fin-row + .fin-row { border-top: 1px solid #e8ecf0; }
    .fin-label { color: #64748b; }
    .fin-total-label { font-weight: 600; color: #0a2540; }
    .fin-paid { font-size: 1rem; font-weight: 800; color: #16a34a; }
    .fin-remaining { font-weight: 700; }
    .footer-strip {
      border-top: 2px solid #0a2540;
      margin-top: 14px;
      padding-top: 12px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      text-align: center;
      font-size: 0.75rem;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .sig-label { font-weight: 700; color: #64748b; display: block; margin-bottom: 22px; }
    .sig-line {
      border-top: 1px dotted #64748b;
      padding-top: 4px;
      display: block;
      width: 85%;
      margin: 0 auto;
      color: #0a2540;
      font-weight: 600;
    }
    .stamp-circle {
      width: 66px; height: 66px;
      border: 2px dashed #c4952a;
      border-radius: 50%;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #c4952a;
      font-weight: 800;
      font-size: 0.58rem;
      line-height: 1.3;
      text-align: center;
      transform: rotate(-8deg);
    }
  </style>
</head>
<body>
<div class="page">
  <div class="header">
    <div class="institute-badge">H</div>
    <h1 class="institute-name-ar">${t.instituteAr}</h1>
    <p class="institute-name-en">${t.instituteEn}</p>
    <div class="receipt-meta">
      <span class="receipt-no">${t.receiptNo} <span>${receipt.receipt_number}</span></span>
      <span class="receipt-date">${t.date} ${issueDate} — ${issueTime}</span>
    </div>
  </div>

  <div class="section-title">${t.studentInfo}</div>
  <div class="row"><span class="row-label">${t.receivedFrom}</span><span class="row-value">${receipt.student_name || '—'}</span></div>
  <div class="row"><span class="row-label">${t.phone}</span><span class="row-value" style="direction:ltr">${receipt.student_phone || '—'}</span></div>
  <div class="row"><span class="row-label">${t.course}</span><span class="row-value">${receipt.course_name || '—'}</span></div>

  <div class="section-title">${t.paymentDetails}</div>
  <div class="fin-box">
    <div class="fin-row">
      <span class="fin-label">${t.totalFee}</span>
      <span class="fin-total-label">${parseFloat(receipt.total_fee || 0).toLocaleString()} ${currency}</span>
    </div>
    <div class="fin-row">
      <span class="fin-label">${t.amountPaid}</span>
      <span class="fin-paid">${parseFloat(receipt.amount_paid || 0).toLocaleString()} ${currency}</span>
    </div>
    <div class="fin-row">
      <span class="fin-label">${t.remainingBal}</span>
      <span class="fin-remaining" style="color:${remainingColor}">${remainingLabel}</span>
    </div>
  </div>
  <div class="row"><span class="row-label">${t.method}</span><span class="row-value">${paymentMethodLabel}</span></div>
  <div class="row"><span class="row-label">${t.receivedBy}</span><span class="row-value">${receipt.received_by || (lang === 'ar' ? 'إدارة المعهد' : 'Harrington House Staff')}</span></div>

  ${receipt.student_code ? `
  <div class="section-title" style="margin-top: 10px; border-bottom: 1.5px solid #0a2540; padding-bottom: 3px; display: flex; justify-content: space-between; align-items: center;">
    <span>${isRtl ? 'بيانات الدخول للبوابة التعليمية (STUDENT PORTAL LOGIN)' : 'STUDENT PORTAL LOGIN CREDENTIALS'}</span>
    <span style="font-size: 9.5px; font-weight: 800; background: #0a2540; color: #c4952a; padding: 2px 7px; border-radius: 4px;">حساب مفعل ✓</span>
  </div>
  <div style="background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 8px; padding: 8px 12px; margin: 8px 0 10px;">
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 4px 0; border-bottom: 1px dashed #e2e8f0; font-size: 12px;">
      <span style="color: #475569; font-weight: 700;">${isRtl ? 'رمز الطالب للدخول (Username):' : 'Student Code (Username):'}</span>
      <span style="background: #0a2540; color: #ffffff; padding: 2px 10px; border-radius: 5px; font-family: monospace; font-weight: 800; font-size: 13px; letter-spacing: 0.5px;">${receipt.student_code}</span>
    </div>
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 4px 0; border-bottom: 1px dashed #e2e8f0; font-size: 12px;">
      <span style="color: #475569; font-weight: 700;">${isRtl ? 'كلمة المرور المؤقتة (Password):' : 'Initial Password:'}</span>
      <span style="background: #fffbeb; border: 1px solid #c4952a; color: #b45309; padding: 2px 10px; border-radius: 5px; font-family: monospace; font-weight: 800; font-size: 13px;">${receipt.password || 'مسجلة'}</span>
    </div>
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 4px 0; font-size: 11px;">
      <span style="color: #475569; font-weight: 700;">${isRtl ? 'رابط المنصة التعليمية:' : 'Portal Login URL:'}</span>
      <span style="font-family: monospace; color: #0284c7; direction: ltr; font-weight: 700;">${receipt.portal_url || window.location.origin + '/portal/login'}</span>
    </div>
    <div style="margin-top: 5px; font-size: 10px; color: #713f12; background: #fef9c3; border: 1px solid #facc15; border-radius: 6px; padding: 5px 8px; line-height: 1.4;">
      ${isRtl
        ? '💡 <strong>إرشادات:</strong> استخدم رمز الطالب وكلمة المرور أعلاه لتسجيل الدخول وحضور الحصص الافتراضية، تحميل مذكرات الدروس، والتواصل مع أستاذك مباشرة.'
        : '💡 <strong>Notice:</strong> Use your Student Code and Password to access your virtual classes, course materials, and communicate with your instructor.'}
    </div>
  </div>
  ` : ''}

  <div class="footer-strip">
    <div>
      <span class="sig-label">${t.recipientSig}</span>
      <span class="sig-line">${receipt.received_by || (lang === 'ar' ? 'إدارة المعهد' : 'Staff')}</span>
    </div>
    <div>
      <span class="sig-label">${t.officialSeal}</span>
      <div class="stamp-circle">HARRINGTON<br>HOUSE<br>SEAL</div>
    </div>
  </div>
</div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.id = 'receipt-print-iframe';
  Object.assign(iframe.style, {
    position: 'fixed', right: '0', bottom: '0',
    width: '0', height: '0', border: '0',
    visibility: 'hidden', zIndex: '-9999',
  });
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
  iframeDoc.open();
  iframeDoc.write(html);
  iframeDoc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (err) {
      console.warn('Iframe print failed, fallback to window.print():', err);
      window.print();
    } finally {
      setTimeout(() => { try { iframe.remove(); } catch (_) { } }, 3000);
    }
  }, 400);
}

function ReceiptModal({ receipt, onClose, lang = 'ar', tr, showToast }) {
  if (!receipt) return null;
  const isRtl = lang === 'ar';
  const currency = receipt.currency || (lang === 'ar' ? 'د.ج' : 'DZD');
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);
  const paymentMethodLabel =
    receipt.payment_method === 'cash' ? tr.methodCash :
      receipt.payment_method === 'ccp' ? tr.methodCcp :
        receipt.payment_method === 'bank' ? tr.methodBank :
          (receipt.payment_method || tr.methodCash);

  const remainingVal = parseFloat(receipt.remaining_balance) > 0
    ? `${parseFloat(receipt.remaining_balance).toLocaleString()} ${currency}`
    : `${tr.receiptPaidInFull} (0 ${currency})`;

  const rows = [
    [tr.receiptStudent, receipt.student_name],
    [tr.receiptPhone, receipt.student_phone],
    [tr.receiptCourse, receipt.course_name],
    [tr.receiptTotal, `${parseFloat(receipt.total_fee || 0).toLocaleString()} ${currency}`],
    [tr.receiptPaid, `${parseFloat(receipt.amount_paid || 0).toLocaleString()} ${currency}`],
    [tr.receiptRemaining, remainingVal],
    [tr.receiptMethod, paymentMethodLabel],
    [tr.receiptReceivedBy, receipt.received_by],
  ];

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(0,19,38,0.55)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 520, padding: '2rem', boxShadow: '0 20px 60px rgba(0,0,0,0.3)', fontFamily: isRtl ? "'Cairo','Segoe UI',sans-serif" : "var(--font-sans)", direction: isRtl ? 'rtl' : 'ltr', maxHeight: '92vh', overflowY: 'auto' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.25rem', borderBottom: '2px solid var(--gold)', paddingBottom: '1.1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 4 }}>
            <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#0a2540', color: '#c4952a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '1.1rem' }}>H</div>
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: '#0a2540' }}>{lang === 'ar' ? 'معهد هارينغتون هاوس للغات' : 'Harrington House Language Institute'}</h2>
          </div>
          <p style={{ margin: '0 0 10px', fontSize: '0.68rem', fontWeight: 700, color: '#c4952a', letterSpacing: '0.1em' }}>HARRINGTON HOUSE LANGUAGE INSTITUTE</p>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8f9fb', border: '1px solid #e2e8f0', borderRadius: 8, padding: '6px 14px', fontSize: '0.8rem' }}>
            <span style={{ fontWeight: 800, color: '#0a2540' }}>{tr.receiptTitle}: <span style={{ color: '#c4952a', fontFamily: 'monospace' }}>{receipt.receipt_number}</span></span>
            <span style={{ color: '#64748b' }}>{new Date().toLocaleDateString(tr.dateLocale)}</span>
          </div>
        </div>

        {/* Rows */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginBottom: '1.25rem' }}>
          {rows.map(([label, val]) => val && (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.875rem', padding: '0.35rem 0', borderBottom: '1px dashed #f1f5f9' }}>
              <span style={{ color: '#64748b', fontWeight: 500 }}>{label}</span>
              <strong style={{ color: '#0a2540' }}>{val}</strong>
            </div>
          ))}
        </div>

        {/* Student Portal Account Box if provisioned */}
        {receipt.student_code && (
          <div style={{
            background: '#f8fafc',
            border: '1.5px solid #cbd5e1',
            borderRadius: 12,
            padding: '0.9rem 1.15rem',
            marginBottom: '1.25rem',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Key size={15} color="var(--gold)" />
                {tr.receiptPortalCredentials}
              </span>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, background: 'rgba(22,163,74,0.12)', color: '#16a34a', border: '1px solid rgba(22,163,74,0.3)', padding: '2px 8px', borderRadius: 100 }}>
                ✓ {isRtl ? 'حساب مفعّل' : 'Active'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontSize: '0.85rem' }}>
              <span style={{ color: '#64748b', fontWeight: 600 }}>{tr.receiptUsername}</span>
              <span style={{ background: '#002147', color: '#fff', padding: '2px 10px', borderRadius: 6, fontFamily: 'monospace', fontWeight: 800, fontSize: '0.92rem' }}>
                {receipt.student_code}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontSize: '0.85rem' }}>
              <span style={{ color: '#64748b', fontWeight: 600 }}>{tr.receiptPassword}</span>
              <span style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#b45309', padding: '2px 10px', borderRadius: 6, fontFamily: 'monospace', fontWeight: 800, fontSize: '0.92rem' }}>
                {receipt.password}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: '#64748b' }}>
              <span>{tr.receiptPortalUrl}</span>
              <span style={{ color: '#0284c7', direction: 'ltr', fontFamily: 'monospace', fontWeight: 700 }}>
                {receipt.portal_url || window.location.origin + '/portal/login'}
              </span>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => printReceiptIframe(receipt, lang)}
              style={{ flex: 1, padding: '0.7rem', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0 2px 8px rgba(0,33,71,0.2)' }}
            >
              <Printer size={16} />
              {tr.receiptPrintBtn}
            </button>
            <button
              onClick={() => {
                const text = getStudentReceiptWhatsAppMessage({
                  receipt,
                  credentials: {
                    studentCode: receipt.student_code,
                    password: receipt.password,
                    studentName: receipt.student_name
                  }
                });
                navigator.clipboard.writeText(text);
                setCopiedWhatsApp(true);
                if (showToast) showToast(tr.copiedWhatsAppToast, 'success');
                setTimeout(() => setCopiedWhatsApp(false), 3000);
              }}
              style={{
                flex: 1, padding: '0.7rem',
                background: copiedWhatsApp ? '#15803d' : '#16a34a',
                color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700,
                cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                boxShadow: '0 2px 8px rgba(22,163,74,0.2)'
              }}
            >
              {copiedWhatsApp ? <Check size={16} /> : <MessageCircle size={16} />}
              {copiedWhatsApp ? (isRtl ? 'تم النسخ!' : 'Copied!') : tr.copyWhatsApp}
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => printStudentAccessSlip({
                studentName: receipt.student_name,
                studentCode: receipt.student_code,
                loginEmail: receipt.login_email,
                password: receipt.password,
                courseName: receipt.course_name,
                phone: receipt.student_phone,
              })}
              style={{
                flex: 1, padding: '0.6rem', background: 'var(--cream)',
                border: '1px solid var(--border)', borderRadius: 9,
                color: 'var(--navy)', cursor: 'pointer', fontFamily: 'inherit',
                fontSize: '0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
              }}
            >
              <FileText size={14} />
              {tr.printAccessSlipOnly}
            </button>
            <button
              onClick={onClose}
              style={{ padding: '0.6rem 1.25rem', background: '#f8f9fb', border: '1px solid #e2e8f0', borderRadius: 9, cursor: 'pointer', fontFamily: 'inherit', color: '#0a2540', fontWeight: 600, fontSize: '0.85rem' }}
            >
              {tr.receiptCloseBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════ */
export default function AddStudent() {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useAuth();
  const { language, isRtl } = useLanguage();
  const lang = language || 'ar';
  const tr = ADD_STUDENT_I18N[lang] || ADD_STUDENT_I18N.ar;
  const prefill = location.state?.prefill;
  const { showToast } = useToast();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  // Portal Account Credentials (Instant 1-Step Provisioning)
  const [nextCode, setNextCode] = useState('STU-1013');
  const [password, setPassword] = useState('');
  const [passwordDirty, setPasswordDirty] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Fetch next student code preview
  useEffect(() => {
    fetchNextStudentCodePreview().then(code => {
      if (code) {
        setNextCode(code);
        if (!passwordDirty) {
          setPassword(generateStudentSimplePassword(form.student_name, code));
        }
      }
    });
  }, []);

  // ID card (Front + Back)
  const [idCardFile, setIdCardFile] = useState(null);
  const [idCardPreview, setIdCardPreview] = useState('');
  const [idCardBackFile, setIdCardBackFile] = useState(null);
  const [idCardBackPreview, setIdCardBackPreview] = useState('');

  // Open groups & dropdown state
  const [openGroups, setOpenGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [groupDropdownOpen, setGroupDropdownOpen] = useState(false);
  const [groupSearchQuery, setGroupSearchQuery] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setGroupDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Student form
  const [form, setForm] = useState({
    student_name: prefill?.student_name || '',
    phone: prefill?.phone || '',
    email: prefill?.email || '',
    date_of_birth: '',
    nationality: '',
    address: '',
    guardian_name: '',
    guardian_phone: '',
    status: 'active',
    notes: prefill?.certificate_code
      ? `Placement Exam — Certificate: ${prefill.certificate_code}. Score: ${prefill.score}/${prefill.total_questions || 50}`
      : '',
  });

  // Enrollment form
  const [eForm, setEForm] = useState({
    group_id: '',
    payment_status: 'unpaid',
    amount_paid: '',
    payment_method: 'cash',
    payment_due_date: getDateAfter(7),
  });

  // Duplicate student detection state
  const [existingStudentAlert, setExistingStudentAlert] = useState(null);

  // Check for existing student duplicate by phone
  useEffect(() => {
    const raw = (form.phone || '').trim();
    if (raw.length < 8) {
      setExistingStudentAlert(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const found = await findStudentByPhone(raw);
        if (found?.id) {
          setExistingStudentAlert(found);
        } else {
          setExistingStudentAlert(null);
        }
      } catch (err) {
        console.warn('Check duplicate student error:', err);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [form.phone]);

  const set = (k, v) => {
    setForm(p => {
      const next = { ...p, [k]: v };
      if (k === 'student_name' && !passwordDirty) {
        setPassword(generateStudentSimplePassword(v, nextCode));
      }
      return next;
    });
  };
  const setE = (k, v) => setEForm(p => ({ ...p, [k]: v }));

  useEffect(() => {
    if (prefill) {
      setForm(p => {
        const next = {
          ...p,
          student_name: prefill.student_name || p.student_name,
          phone: prefill.phone || p.phone,
          email: prefill.email || p.email,
          notes: prefill.certificate_code
            ? (lang === 'ar'
              ? `تم إجراء اختبار تحديد المستوى. رمز الشهادة: ${prefill.certificate_code}. النتيجة: ${prefill.score}/${prefill.total_questions || 50}`
              : `Placement test recorded. Certificate: ${prefill.certificate_code}. Score: ${prefill.score}/${prefill.total_questions || 50}`)
            : p.notes,
        };
        if (!passwordDirty && next.student_name) {
          setPassword(generateStudentSimplePassword(next.student_name, nextCode));
        }
        return next;
      });
    }
  }, [prefill, lang, nextCode, passwordDirty]);

  useEffect(() => {
    async function loadGroups() {
      setLoadingGroups(true);
      const data = await fetchOpenGroupsForAddStudent().catch(e => { console.error('Error loading open groups:', e); return []; });
      setOpenGroups(data);
      setLoadingGroups(false);
    }
    loadGroups();
  }, []);

  const selectedGroup = openGroups.find(g => g.id === eForm.group_id) || null;
  const selectedCourse = selectedGroup?.courses || null;
  const priceInfo = selectedGroup ? resolveStudentPrice(selectedGroup, selectedCourse, form.date_of_birth, lang) : null;
  const applicablePrice = priceInfo?.applicablePrice ?? 0;

  const getCourseTitle = (c) => {
    if (!c) return tr.courseFallback;
    return lang === 'en'
      ? (c.title_en || c.title_ar || tr.courseFallback)
      : lang === 'fr'
        ? (c.title_fr || c.title_en || c.title_ar || tr.courseFallback)
        : (c.title_ar || tr.courseFallback);
  };

  const getGroupName = (g) => {
    if (!g?.group_name) return '';
    if (lang !== 'ar' && g.group_name.startsWith('مجموعة ')) {
      const rest = g.group_name.replace('مجموعة ', '');
      return lang === 'fr' ? `Groupe ${rest}` : `Group ${rest}`;
    }
    return g.group_name;
  };

  const filteredGroups = openGroups.filter(g => {
    if (!groupSearchQuery.trim()) return true;
    const q = groupSearchQuery.trim().toLowerCase();
    const courseTitle = (g.courses?.title_ar || '').toLowerCase() + ' ' + (g.courses?.title_en || '').toLowerCase();
    const groupName = (g.group_name || '').toLowerCase();
    const level = resolveEffectiveGroupLevel(g, g.courses).toLowerCase();
    return courseTitle.includes(q) || groupName.includes(q) || level.includes(q);
  });

  // Auto-set amount when group / payment status / dob changes
  useEffect(() => {
    if (!selectedGroup) return;
    if (eForm.payment_status === 'paid') {
      setEForm(p => ({ ...p, amount_paid: applicablePrice }));
    } else if (eForm.payment_status === 'partial') {
      setEForm(p => ({ ...p, amount_paid: Math.round(applicablePrice / 2) }));
    } else {
      setEForm(p => ({ ...p, amount_paid: 0 }));
    }
  }, [eForm.group_id, eForm.payment_status, form.date_of_birth, applicablePrice]);

  /* ── submit ── */
  async function handleSubmit(e) {
    e.preventDefault();
    if (saving) return;
    if (!form.student_name.trim() || !form.phone.trim()) {
      setError(tr.errNamePhone);
      showToast(tr.errNamePhone, 'warning');
      return;
    }
    const dobCheck = validateStudentDob(form.date_of_birth, lang, { required: true });
    if (!dobCheck.valid) {
      setError(dobCheck.error);
      showToast(dobCheck.error, 'warning');
      return;
    }
    if (!eForm.group_id || !selectedGroup) {
      setError(tr.errSelectGroup);
      showToast(tr.errSelectGroup, 'warning');
      return;
    }

    if (existingStudentAlert) {
      const ok = window.confirm(tr.confirmDuplicateProceed);
      if (!ok) return;
    }

    const cleanPassword = (password && password.trim().length >= 6)
      ? password.trim()
      : generateStudentSimplePassword(form.student_name, nextCode);

    if (cleanPassword.length < 6) {
      setError(tr.valPasswordLength);
      showToast(tr.valPasswordLength, 'warning');
      return;
    }

    setError('');
    setSaving(true);
    try {
      // Check if an active enrollment with the same student name already exists in this group
      const nameDup = await checkDuplicateEnrollment(
        existingStudentAlert?.id || null,
        eForm.group_id,
        { studentName: form.student_name.trim() }
      );
      if (nameDup) {
        const confirmMsg = lang === 'en'
          ? `A student named "${nameDup.student_name}" is already enrolled in this group. Are you sure this is a different person?`
          : lang === 'fr'
            ? `Un étudiant nommé "${nameDup.student_name}" est déjà inscrit dans ce groupe. Êtes-vous sûr qu'il s'agit d'une autre personne ?`
            : `يوجد طالب مسجل مسبقاً بنفس الاسم "${nameDup.student_name}" في هذه المجموعة. هل أنت متأكد أنه شخص مختلف؟`;
        if (!window.confirm(confirmMsg)) {
          return;
        }
      }

      // Build student payload
      const studentPayload = {
        student_name: form.student_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        date_of_birth: form.date_of_birth || null,
        nationality: form.nationality.trim() || null,
        address: form.address.trim() || null,
        guardian_name: form.guardian_name.trim() || null,
        guardian_phone: form.guardian_phone.trim() || null,
        target_language: selectedCourse?.teaching_language || 'english',
        level: resolveEffectiveGroupLevel(selectedGroup, selectedCourse) || 'A1',
        status: 'active',
        enrollment_date: selectedGroup?.start_date || new Date().toISOString().split('T')[0],
        registration_date: new Date().toISOString(),
        notes: form.notes.trim() || null,
      };

      // Upload ID card (Front & Back in parallel)
      if (idCardFile || idCardBackFile) {
        try {
          const uploadedCards = await uploadDualStudentIdCards({
            frontFile: idCardFile,
            backFile: idCardBackFile,
            identifier: form.phone.trim() || form.student_name.trim(),
          });
          if (uploadedCards.id_card_url) {
            studentPayload.id_card_url = uploadedCards.id_card_url;
            studentPayload.id_card_key = uploadedCards.id_card_key;
          }
          if (uploadedCards.id_card_back_url) {
            studentPayload.id_card_back_url = uploadedCards.id_card_back_url;
            studentPayload.id_card_back_key = uploadedCards.id_card_back_key;
          }
        } catch (upErr) { console.warn('ID card upload error:', upErr); }
      }

      // Insert student
      let newStudent;
      try {
        newStudent = await createStudent(studentPayload);
      } catch (insertErr) {
        setError(insertErr.message);
        showToast(insertErr.message, 'error');
        return;
      }

      // 1-Step Portal Account Provisioning via RPC: creates auth.users + user_profiles + links student!
      let rpcRes = null;
      try {
        rpcRes = await adminSetStudentAccount({
          studentId: newStudent.id,
          password: cleanPassword,
          customCode: newStudent.student_code || nextCode,
          loginEmail: generateStudentLoginEmail(newStudent.student_code || nextCode),
        });
      } catch (accErr) {
        console.warn('Student account creation warning:', accErr);
      }

      const assignedCode = rpcRes?.student_code || newStudent.student_code || nextCode;
      const loginEmail = rpcRes?.email || generateStudentLoginEmail(assignedCode);

      // Enrollment in group
      const pi = resolveStudentPrice(selectedGroup, selectedCourse, form.date_of_birth, lang);
      const totalFee = pi.applicablePrice;
      const paidAmount = parseFloat(eForm.amount_paid) || 0;
      const remaining = Math.max(0, totalFee - paidAmount);
      const receiptNo = `REC-${Date.now().toString().slice(-6)}`;
      const tierNote = `[${pi.tierLabel} - ${totalFee.toLocaleString()} ${selectedGroup.currency || tr.currency}]`;
      const dueDate = eForm.payment_status !== 'paid' ? (eForm.payment_due_date || selectedGroup.start_date || getDateAfter(7)) : null;

      await createEnrollment({
        group_id: eForm.group_id,
        student_id: newStudent.id,
        student_name: form.student_name.trim(),
        student_phone: form.phone.trim(),
        guardian_name: form.guardian_name.trim() || null,
        guardian_phone: form.guardian_phone.trim() || null,
        status: 'confirmed',
        payment_status: eForm.payment_status,
        payment_due_date: dueDate,
        amount_paid: paidAmount,
        remaining_balance: remaining,
        receipt_number: paidAmount > 0 ? receiptNo : null,
        notes: `${tierNote}${form.notes ? ' ' + form.notes : ''}`.trim(),
        enrolled_by: profile?.full_name || tr.defaultStaff,
      });

      await updateGroupEnrolledCount(eForm.group_id, (selectedGroup.enrolled_count || 0) + 1);

      const resolvedCourseName = `${getCourseTitle(selectedCourse)} - ${getGroupName(selectedGroup)}`;

      if (paidAmount > 0) {
        await recordPaymentReceipt({
          receipt_number: receiptNo,
          student_id: newStudent.id,
          student_name: form.student_name.trim(),
          student_phone: form.phone.trim(),
          course_name: resolvedCourseName,
          total_fee: totalFee,
          amount_paid: paidAmount,
          remaining_balance: remaining,
          payment_method: eForm.payment_method || 'cash',
          notes: `${lang === 'ar' ? 'تسجيل جديد' : lang === 'fr' ? 'Nouvelle inscription' : 'New Registration'} — ${getGroupName(selectedGroup)} (${pi.tierLabel}).`,
          received_by: profile?.full_name || tr.defaultStaff,
        });
      }

      // Display unified receipt with payment summary + student login credentials
      setReceipt({
        receipt_number: receiptNo,
        student_name: form.student_name.trim(),
        student_phone: form.phone.trim(),
        course_name: resolvedCourseName,
        total_fee: totalFee,
        amount_paid: paidAmount,
        remaining_balance: remaining,
        payment_method: eForm.payment_method || 'cash',
        currency: selectedGroup.currency || tr.currency,
        received_by: profile?.full_name || tr.defaultStaff,
        _studentId: newStudent.id,
        student_code: assignedCode,
        login_email: loginEmail,
        password: cleanPassword,
        portal_url: `${window.location.origin}/portal/login`,
      });
      setSaving(false);
      return; // wait for receipt close
    } catch (err) {
      setError(tr.unexpectedErr + err.message);
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function handleReceiptClose() {
    const sid = receipt?._studentId;
    setReceipt(null);
    showToast(tr.toastSuccessReceipt, 'success');
    if (sid) {
      navigate(`/portal/students/${sid}`);
    } else {
      navigate('/portal/students');
    }
  }

  const sectionStyle = {
    background: 'var(--white)', border: '1px solid var(--border)',
    borderRadius: 14, padding: '1.75rem', marginBottom: '1.5rem', boxShadow: 'var(--shadow-sm)',
  };
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  return (
    <div style={{
      padding: '2rem',
      direction: isRtl ? 'rtl' : 'ltr',
      textAlign: isRtl ? 'right' : 'left',
      fontFamily: isRtl ? "'Cairo','Segoe UI',sans-serif" : "var(--font-sans)",
      color: 'var(--ink)',
      maxWidth: 960,
      margin: '0 auto',
    }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '2rem' }}>
        <button
          onClick={() => navigate('/portal/students')}
          title={tr.backBtn}
          style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--navy)', flexShrink: 0 }}
        >
          <BackIcon size={16} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {tr.pageTitle}
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.85rem' }}>
            {tr.pageSubtitle}
          </p>
        </div>
      </div>

      {/* Prefill banner */}
      {prefill && (
        <div style={{ background: 'rgba(196,149,42,0.1)', border: '1px solid rgba(196,149,42,0.3)', borderRadius: 12, padding: '1rem 1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: 12, color: 'var(--navy)' }}>
          <Award size={24} style={{ color: 'var(--gold)', flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{tr.prefillTitle}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', marginTop: 2 }}>
              {tr.certCode} <strong>{prefill.certificate_code || '—'}</strong> | {tr.assessedLevel} <span style={{ color: 'var(--gold)', fontWeight: 700 }}>{prefill.level}</span>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>

        {/* ══ SECTION 1: Personal Info ══ */}
        <div style={sectionStyle}>
          <h3 style={{ margin: '0 0 1.5rem', color: 'var(--gold)', fontSize: '0.9rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
            <User size={16} /> {tr.personalInfo}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: '0 1.5rem' }}>
            <Field label={tr.fullName}>
              <input id="s-name" type="text" value={form.student_name} onChange={e => set('student_name', e.target.value)} required style={INPUT_STYLE} placeholder={tr.fullNamePlaceholder} />
            </Field>
            <Field label={tr.phone}>
              <input id="s-phone" type="tel" inputMode="tel" value={form.phone} onChange={e => set('phone', sanitizePhoneInput(e.target.value))} required style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }} placeholder="+213 xxx xxx xxx" />
            </Field>
            <Field label={tr.email}>
              <input id="s-email" type="email" value={form.email} onChange={e => set('email', e.target.value)} style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }} placeholder="example@email.com" />
            </Field>
            <Field label={tr.dob}>
              {(() => {
                const dobBounds = getStudentDobBounds();
                const dobCheck = form.date_of_birth ? validateStudentDob(form.date_of_birth, lang, { required: false }) : null;
                return (
                  <>
                    <input
                      id="s-dob"
                      type="date"
                      required
                      min={dobBounds.minDate}
                      max={dobBounds.maxDate}
                      value={form.date_of_birth}
                      onChange={e => set('date_of_birth', e.target.value)}
                      style={{
                        ...INPUT_STYLE,
                        colorScheme: 'light',
                        ...(dobCheck && !dobCheck.valid ? { borderColor: '#dc2626' } : {}),
                      }}
                    />
                    {dobCheck && !dobCheck.valid && (
                      <div style={{ fontSize: '0.72rem', color: '#dc2626', fontWeight: 700, marginTop: 4 }}>
                        {dobCheck.error}
                      </div>
                    )}
                  </>
                );
              })()}
            </Field>
            <Field label={tr.nationality}>
              <input id="s-nationality" type="text" value={form.nationality} onChange={e => set('nationality', e.target.value)} style={INPUT_STYLE} placeholder={tr.nationalityPlaceholder} />
            </Field>
            <Field label={tr.address}>
              <input id="s-address" type="text" value={form.address} onChange={e => set('address', e.target.value)} style={INPUT_STYLE} placeholder={tr.addressPlaceholder} />
            </Field>
          </div>

          {/* Duplicate student detection banner */}
          {existingStudentAlert && (
            <div style={{
              margin: '1rem 0 0.5rem',
              background: '#fffbeb',
              border: '1.5px solid #f59e0b',
              borderRadius: 10,
              padding: '0.85rem 1.15rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              direction: isRtl ? 'rtl' : 'ltr',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <AlertTriangle size={22} color="#d97706" style={{ flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#92400e' }}>
                    {tr.duplicateStudentFoundTitle} — <strong>{existingStudentAlert.student_name}</strong>
                    {existingStudentAlert.student_code && (
                      <span style={{ marginInlineStart: 8, background: 'var(--navy)', color: '#fff', padding: '1px 8px', borderRadius: 4, fontFamily: 'monospace', fontSize: '0.75rem' }}>
                        {existingStudentAlert.student_code}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#b45309', marginTop: 3 }}>
                    {tr.duplicateStudentFoundDesc(existingStudentAlert.student_name, existingStudentAlert.student_code)}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => navigate(`/portal/students/${existingStudentAlert.id}`)}
                  style={{
                    padding: '0.5rem 1rem',
                    background: 'var(--navy)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 6,
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <Users size={14} /> {tr.goToStudentProfileBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setExistingStudentAlert(null)}
                  style={{
                    padding: '0.5rem 0.85rem',
                    background: '#fff',
                    color: '#92400e',
                    border: '1px solid #d97706',
                    borderRadius: 6,
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                    fontFamily: 'inherit'
                  }}
                >
                  {tr.dismissDuplicateBtn}
                </button>
              </div>
            </div>
          )}

          {/* ID Card Upload (Dual-Sided: Front + Back) */}
          <div style={{ marginTop: '0.5rem' }}>
            <IdCardDualUploader
              frontPreview={idCardPreview}
              backPreview={idCardBackPreview}
              frontFileName={idCardFile?.name || ''}
              backFileName={idCardBackFile?.name || ''}
              onFrontSelect={(file, preview) => { setIdCardFile(file); setIdCardPreview(preview); }}
              onFrontClear={() => { setIdCardFile(null); setIdCardPreview(''); }}
              onBackSelect={(file, preview) => { setIdCardBackFile(file); setIdCardBackPreview(preview); }}
              onBackClear={() => { setIdCardBackFile(null); setIdCardBackPreview(''); }}
              lang={lang}
            />
          </div>
        </div>

        {/* ══ SECTION 2: Guardian / Emergency ══ */}
        <div style={sectionStyle}>
          <h3 style={{ margin: '0 0 1.5rem', color: 'var(--navy)', fontSize: '0.9rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
            <Phone size={16} /> {tr.guardianSection}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: '0 1.5rem' }}>
            <Field label={tr.guardianName}>
              <input id="s-guardian-name" type="text" value={form.guardian_name} onChange={e => set('guardian_name', e.target.value)} style={INPUT_STYLE} placeholder={tr.guardianNamePlaceholder} />
            </Field>
            <Field label={tr.guardianPhone}>
              <input id="s-guardian-phone" type="tel" inputMode="tel" value={form.guardian_phone} onChange={e => set('guardian_phone', sanitizePhoneInput(e.target.value))} style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }} placeholder="+213 xxx xxx xxx" />
            </Field>
          </div>
        </div>

        {/* ══ SECTION 3: Portal Login Account (Instant 1-Step Provisioning) ══ */}
        <div style={sectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: 8 }}>
            <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '0.9rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
              <Key size={16} color="var(--gold)" /> {tr.sectionAccount}
            </h3>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, background: 'rgba(196,149,42,0.12)', color: 'var(--gold)', border: '1px solid rgba(196,149,42,0.3)', padding: '3px 10px', borderRadius: 20 }}>
              {tr.activeBadge}
            </span>
          </div>
          <p style={{ margin: '0 0 1.25rem', color: 'var(--ink-muted)', fontSize: '0.82rem' }}>
            {tr.sectionAccountDesc}
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: '0 1.5rem' }}>
            {/* Student Code Preview */}
            <Field label={tr.studentCodeLabel}>
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '0.72rem 1rem', background: 'var(--cream)', border: '1px solid var(--border)',
                borderRadius: 8
              }}>
                <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.95rem', color: 'var(--navy)', letterSpacing: '0.05em' }}>
                  {nextCode}
                </span>
                <span style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: 700, background: 'rgba(22,163,74,0.1)', padding: '2px 8px', borderRadius: 6 }}>
                  ✓ {isRtl ? 'يُولد تلقائياً' : 'Auto Generated'}
                </span>
              </div>
              <div style={{ color: 'var(--ink-light)', fontSize: '0.72rem', marginTop: 4 }}>
                {tr.studentCodeDesc}
              </div>
            </Field>

            {/* Initial Password */}
            <Field label={tr.passwordLabel}>
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ position: 'relative', flex: 1 }}>
                  <input
                    id="s-portal-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => {
                      setPassword(e.target.value);
                      setPasswordDirty(true);
                    }}
                    required
                    style={{
                      ...INPUT_STYLE,
                      fontFamily: 'monospace',
                      direction: 'ltr',
                      fontWeight: 700,
                      letterSpacing: '0.5px',
                      paddingRight: isRtl ? '1rem' : '2.5rem',
                      paddingLeft: isRtl ? '2.5rem' : '1rem'
                    }}
                    placeholder={tr.passwordPlaceholder}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: isRtl ? 'auto' : 10,
                      left: isRtl ? 10 : 'auto',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--ink-muted)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      padding: 2
                    }}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const newP = generateStudentSimplePassword(form.student_name, nextCode);
                    setPassword(newP);
                    setPasswordDirty(false);
                    setShowPassword(true);
                  }}
                  title={tr.suggestPassword}
                  style={{
                    padding: '0 0.85rem',
                    borderRadius: 8,
                    background: 'rgba(196,149,42,0.1)',
                    border: '1px solid rgba(196,149,42,0.3)',
                    color: 'var(--navy)',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    whiteSpace: 'nowrap'
                  }}
                >
                  <Sparkles size={14} color="var(--gold)" />
                  <span>⚡ {tr.suggestPassword}</span>
                </button>
              </div>
              <div style={{ color: 'var(--ink-light)', fontSize: '0.72rem', marginTop: 4 }}>
                {tr.passwordRuleNotice(generateStudentSimplePassword(form.student_name || 'Ahmed', nextCode))}
              </div>
            </Field>
          </div>
        </div>

        {/* ══ SECTION 4: Enroll in Group & Invoice ══ */}
        <div style={sectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '0.95rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
              <Users size={18} color="var(--gold)" /> {tr.enrollmentSection}
            </h3>
            {selectedGroup && (
              <span style={{ fontSize: '0.8rem', background: 'rgba(196,149,42,0.1)', color: 'var(--gold)', padding: '3px 10px', borderRadius: 20, fontWeight: 700 }}>
                {getCourseTitle(selectedCourse)} — {getGroupName(selectedGroup)}
              </span>
            )}
          </div>

          {/* Searchable Dropdown for Groups */}
          <div style={{ marginBottom: '1.25rem', position: 'relative' }} ref={dropdownRef}>
            <label style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.8rem', fontWeight: 700, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-ui)' }}>
              {tr.selectGroupLabel}
            </label>

            {loadingGroups ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--ink-muted)', fontSize: '0.85rem', padding: '0.8rem 1rem', background: 'var(--cream)', borderRadius: 10, border: '1px solid var(--border)' }}>
                <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> {tr.loadingGroups}
              </div>
            ) : openGroups.length === 0 ? (
              <div style={{ padding: '0.85rem 1rem', background: 'var(--cream)', borderRadius: 10, border: '1px solid var(--border)', color: 'var(--ink-muted)', fontSize: '0.85rem', textAlign: 'center' }}>
                {tr.noOpenGroups}
              </div>
            ) : (
              <>
                {/* Dropdown trigger bar */}
                <div
                  id="group-select-trigger"
                  onClick={() => setGroupDropdownOpen(prev => !prev)}
                  style={{
                    width: '100%', boxSizing: 'border-box', padding: '0.75rem 1rem',
                    background: 'var(--cream)',
                    border: groupDropdownOpen ? '2px solid var(--gold)' : selectedGroup ? '1.5px solid var(--gold)' : '1px solid var(--border)',
                    borderRadius: 10, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    boxShadow: groupDropdownOpen ? '0 0 0 3px rgba(196,149,42,0.15)' : 'none',
                    transition: 'all 0.15s ease-in-out',
                  }}
                >
                  {selectedGroup ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                      <div style={{ width: 28, height: 28, borderRadius: 6, background: 'rgba(196,149,42,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Users size={15} color="var(--gold)" />
                      </div>
                      <div style={{ minWidth: 0, flex: 1, textAlign: isRtl ? 'right' : 'left' }}>
                        <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--navy)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {getCourseTitle(selectedCourse)} — <span style={{ color: 'var(--gold)' }}>{getGroupName(selectedGroup)}</span>
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', display: 'flex', gap: 12, marginTop: 2 }}>
                          {selectedGroup.start_date && <span>📅 {new Date(selectedGroup.start_date).toLocaleDateString(tr.dateLocale, { dateStyle: 'medium' })}</span>}
                          <span>👥 {selectedGroup.enrolled_count || 0}/{selectedGroup.max_students || 15} {tr.seats}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--ink-muted)', fontSize: '0.88rem' }}>
                      <Search size={16} color="var(--ink-muted)" />
                      <span>{tr.clickToSearch}</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, marginRight: isRtl ? 10 : 0, marginLeft: !isRtl ? 10 : 0 }}>
                    {selectedGroup && (
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          setE('group_id', '');
                        }}
                        style={{ padding: 4, borderRadius: 6, color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        title={tr.clearSelection}
                      >
                        <X size={15} />
                      </span>
                    )}
                    <span style={{ color: 'var(--ink-muted)', display: 'flex', alignItems: 'center' }}>
                      {groupDropdownOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </span>
                  </div>
                </div>

                {/* Floating Search Popover */}
                {groupDropdownOpen && (
                  <div
                    style={{
                      position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0,
                      background: 'var(--white)',
                      border: '1px solid var(--border)',
                      borderRadius: 12,
                      boxShadow: '0 16px 40px rgba(0,0,0,0.15)',
                      zIndex: 100,
                      overflow: 'hidden',
                    }}
                  >
                    {/* Search input header */}
                    <div style={{ padding: '0.75rem 1rem', background: 'var(--cream)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Search size={16} color="var(--gold)" />
                      <input
                        id="group-search-input"
                        type="text"
                        autoFocus
                        value={groupSearchQuery}
                        onChange={e => setGroupSearchQuery(e.target.value)}
                        placeholder={tr.searchPlaceholder}
                        style={{
                          flex: 1, background: 'transparent', border: 'none',
                          outline: 'none', fontSize: '0.875rem', color: 'var(--ink)',
                          fontFamily: 'inherit',
                        }}
                      />
                      {groupSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setGroupSearchQuery('')}
                          style={{ background: 'transparent', border: 'none', padding: 2, cursor: 'pointer', color: 'var(--ink-muted)', display: 'flex' }}
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>

                    {/* Groups list inside dropdown */}
                    <div style={{ maxHeight: 260, overflowY: 'auto', padding: '0.35rem 0' }}>
                      {filteredGroups.length === 0 ? (
                        <div style={{ padding: '1.75rem 1rem', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
                          <Search size={22} style={{ margin: '0 auto 6px', display: 'block', opacity: 0.35 }} />
                          {tr.noResults(groupSearchQuery)}
                        </div>
                      ) : (
                        filteredGroups.map(g => {
                          const isSelected = eForm.group_id === g.id;
                          const maxSt = g.max_students || g.capacity || 0;
                          const pct = maxSt > 0 ? Math.round(((g.enrolled_count || 0) / maxSt) * 100) : null;
                          const pi = resolveStudentPrice(g, g.courses, form.date_of_birth, lang);
                          return (
                            <div
                              key={g.id}
                              onClick={() => {
                                setE('group_id', g.id);
                                setGroupDropdownOpen(false);
                                setGroupSearchQuery('');
                              }}
                              style={{
                                padding: '0.75rem 1rem',
                                cursor: 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                background: isSelected ? 'rgba(196,149,42,0.08)' : 'transparent',
                                borderRight: isSelected && isRtl ? '3px solid var(--gold)' : '3px solid transparent',
                                borderLeft: isSelected && !isRtl ? '3px solid var(--gold)' : '3px solid transparent',
                                transition: 'background 0.15s',
                              }}
                              onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'rgba(0,0,0,0.025)'; }}
                              onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <div style={{
                                  width: 20, height: 20, borderRadius: '50%',
                                  border: '2px solid ' + (isSelected ? 'var(--gold)' : 'var(--border)'),
                                  background: isSelected ? 'var(--gold)' : 'transparent',
                                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                                }}>
                                  {isSelected && <Check size={12} color="#fff" />}
                                </div>
                                <div>
                                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: isSelected ? 'var(--navy)' : 'var(--ink)' }}>
                                    {getCourseTitle(g.courses)} — <span style={{ color: 'var(--gold)' }}>{getGroupName(g)}</span>
                                  </div>
                                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: 2, display: 'flex', gap: 12 }}>
                                    {g.start_date && <span>📅 {new Date(g.start_date).toLocaleDateString(tr.dateLocale, { dateStyle: 'medium' })}</span>}
                                    {pct !== null && <span>👥 {g.enrolled_count || 0}/{maxSt} ({pct}%)</span>}
                                  </div>
                                </div>
                              </div>

                              <div style={{ textAlign: isRtl ? 'left' : 'right', flexShrink: 0, paddingRight: isRtl ? 12 : 0, paddingLeft: !isRtl ? 12 : 0 }}>
                                <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--navy)' }}>
                                  {pi.applicablePrice.toLocaleString()} {g.currency || tr.currency}
                                </div>
                                <div style={{ fontSize: '0.68rem', color: 'var(--ink-muted)' }}>{pi.tierLabel}</div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Age / price badge */}
          {selectedGroup && priceInfo && (
            <div style={{
              background: priceInfo.isChild ? 'rgba(59,130,246,0.08)' : 'rgba(16,185,129,0.08)',
              border: `1px solid ${priceInfo.isChild ? 'rgba(59,130,246,0.3)' : 'rgba(16,185,129,0.3)'}`,
              borderRadius: 10, padding: '0.75rem 1rem', marginBottom: '1.25rem',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '1.4rem' }}>{priceInfo.isChild ? '🧒' : '🧑'}</span>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.85rem', color: 'var(--navy)' }}>{priceInfo.badgeText}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                    {form.date_of_birth ? tr.calcAge(priceInfo.age) : tr.noDobPrice}
                  </div>
                </div>
              </div>
              <div style={{ textAlign: isRtl ? 'left' : 'right' }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)', display: 'block' }}>{tr.duePrice}</span>
                <strong style={{ fontSize: '1.15rem', color: 'var(--navy)' }}>{applicablePrice.toLocaleString()} {selectedGroup.currency || tr.currency}</strong>
              </div>
            </div>
          )}

          {/* Payment fields */}
          {selectedGroup && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: '1.25rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em', fontFamily: 'var(--font-ui)' }}>
                    {tr.paymentStatus}
                  </label>
                  <select style={{ ...IS, cursor: 'pointer' }} value={eForm.payment_status} onChange={e => setE('payment_status', e.target.value)}>
                    <option value="unpaid">{tr.statusUnpaid}</option>
                    <option value="partial">{tr.statusPartial}</option>
                    <option value="paid">{tr.statusPaid}</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em', fontFamily: 'var(--font-ui)' }}>
                    {eForm.payment_status === 'paid' ? tr.amountLabelPaid : eForm.payment_status === 'partial' ? tr.amountLabelPartial : tr.amountLabelUnpaid}
                  </label>
                  <input
                    type="number" min="0"
                    readOnly={eForm.payment_status === 'unpaid'}
                    style={{ ...IS, direction: 'ltr', opacity: eForm.payment_status === 'unpaid' ? 0.6 : 1 }}
                    value={eForm.payment_status === 'unpaid' ? applicablePrice : (eForm.amount_paid ?? '')}
                    onChange={e => eForm.payment_status !== 'unpaid' && setE('amount_paid', parseFloat(e.target.value) || 0)}
                  />
                </div>

                {eForm.payment_status !== 'paid' && (
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em', fontFamily: 'var(--font-ui)' }}>
                      {tr.paymentDueDate}
                    </label>
                    <input type="date" style={{ ...IS, direction: 'ltr', colorScheme: 'light' }} value={eForm.payment_due_date} onChange={e => setE('payment_due_date', e.target.value)} />
                  </div>
                )}

                {eForm.payment_status !== 'unpaid' && (
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em', fontFamily: 'var(--font-ui)' }}>
                      {tr.paymentMethod}
                    </label>
                    <select style={{ ...IS, cursor: 'pointer' }} value={eForm.payment_method} onChange={e => setE('payment_method', e.target.value)}>
                      <option value="cash">{tr.methodCash}</option>
                      <option value="ccp">{tr.methodCcp}</option>
                      <option value="bank">{tr.methodBank}</option>
                      <option value="other">{tr.methodOther}</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Summary bar */}
              {eForm.payment_status !== 'unpaid' && parseFloat(eForm.amount_paid) > 0 && (
                <div style={{ background: 'rgba(22,163,74,0.07)', border: '1px solid rgba(22,163,74,0.2)', borderRadius: 10, padding: '0.85rem 1.1rem', display: 'flex', gap: 28, flexWrap: 'wrap', alignItems: 'center', marginBottom: '1.25rem' }}>
                  {[
                    [tr.totalFees, `${applicablePrice.toLocaleString()} ${selectedGroup.currency || tr.currency}`, 'var(--navy)'],
                    [tr.paidNow, `${parseFloat(eForm.amount_paid || 0).toLocaleString()} ${selectedGroup.currency || tr.currency}`, '#16a34a'],
                    [tr.remaining, `${Math.max(0, applicablePrice - parseFloat(eForm.amount_paid || 0)).toLocaleString()} ${selectedGroup.currency || tr.currency}`,
                    Math.max(0, applicablePrice - parseFloat(eForm.amount_paid || 0)) > 0 ? '#f59e0b' : '#16a34a'],
                  ].map(([label, val, color]) => (
                    <div key={label}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{label}</div>
                      <strong style={{ color }}>{val}</strong>
                    </div>
                  ))}
                  <div style={{ [isRtl ? 'marginRight' : 'marginLeft']: 'auto', display: 'flex', alignItems: 'center', gap: 5, color: 'var(--gold)', fontWeight: 700, fontSize: '0.82rem' }}>
                    <Receipt size={14} /> {tr.autoReceipt}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Notes field */}
          <div style={{ marginTop: '0.5rem' }}>
            <label style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.5rem', letterSpacing: '0.04em', textTransform: 'uppercase', fontFamily: 'var(--font-ui)' }}>
              {tr.notesLabel}
            </label>
            <textarea id="s-notes" value={form.notes} onChange={e => set('notes', e.target.value)} rows={3} style={{ ...INPUT_STYLE, resize: 'vertical', lineHeight: 1.6 }} placeholder={tr.notesPlaceholder} />
          </div>
        </div>

        {/* Error */}
        {error && (
          <div style={{ background: 'rgba(220,50,50,0.12)', border: '1px solid rgba(220,50,50,0.35)', borderRadius: 8, padding: '0.75rem 1rem', marginBottom: '1.25rem', color: '#ff8080', fontSize: '0.875rem' }}>
            {error}
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 12, justifyContent: isRtl ? 'flex-start' : 'flex-end' }}>
          <button
            id="save-student-btn" type="submit" disabled={saving}
            style={{ display: 'flex', alignItems: 'center', gap: 8, background: saving ? 'rgba(196,149,42,0.4)' : 'var(--gold)', border: 'none', borderRadius: 10, color: 'var(--white)', fontWeight: 700, fontSize: '0.95rem', padding: '0.8rem 2rem', cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}
          >
            {saving ? (
              <><Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> {tr.savingBtn}</>
            ) : (
              <><Receipt size={18} /> {tr.saveBtn}</>
            )}
          </button>
          <button type="button" onClick={() => navigate('/portal/students')} style={{ padding: '0.8rem 1.5rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.9rem' }}>
            {tr.cancelBtn}
          </button>
        </div>
      </form>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* Receipt Modal */}
      <ReceiptModal receipt={receipt} onClose={handleReceiptClose} lang={lang} tr={tr} showToast={showToast} />
    </div>
  );
}
