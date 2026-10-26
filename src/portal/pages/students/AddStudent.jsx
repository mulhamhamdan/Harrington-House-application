import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import {
  ArrowRight, ArrowLeft, User, Loader2, Award, Upload, Image,
  FileText, Trash2, ChevronDown, ChevronUp,
  Check, Receipt, Phone, Users, Search, X,
} from 'lucide-react';
import { uploadStudentIdCard, isPdfUrl, fileToBase64 } from '../../utils/studentStorageEngine';
import { resolveStudentPrice } from '../../utils/groupPricingEngine';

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
    dob: 'تاريخ الميلاد',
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
    dob: 'Date of Birth',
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
    dob: 'Date de naissance',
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
    receipt.payment_method === 'ccp'  ? (lang === 'ar' ? 'CCP بريد جزائر' : 'Algérie Poste — CCP') :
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
    thankYou: lang === 'ar'
      ? 'شكراً لثقتكم بمعهد هارينغتون هاوس — Thank you for choosing Harrington House'
      : 'Thank you for choosing Harrington House — Merci de votre confiance',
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
    @page { size: A4 portrait; margin: 15mm 20mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body {
      margin: 0; padding: 0;
      font-family: ${isRtl ? "'Cairo', 'Segoe UI', Arial, sans-serif" : "'Inter', -apple-system, BlinkMacSystemFont, Arial, sans-serif"};
      background: #ffffff;
      color: #0a2540;
      font-size: 13px;
      line-height: 1.6;
      direction: ${isRtl ? 'rtl' : 'ltr'};
    }
    .page { max-width: 680px; margin: 0 auto; padding: 0; }
    .header {
      border: 3px double #0a2540;
      border-radius: 8px;
      padding: 18px 24px 14px;
      text-align: center;
      margin-bottom: 20px;
    }
    .institute-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 44px; height: 44px;
      background: #0a2540;
      color: #c4952a;
      border-radius: 50%;
      font-size: 1.3rem;
      font-weight: 900;
      margin-bottom: 6px;
    }
    .institute-name-ar { font-size: 1.25rem; font-weight: 900; color: #0a2540; margin: 0; line-height: 1.2; }
    .institute-name-en { font-size: 0.65rem; font-weight: 700; color: #c4952a; letter-spacing: 0.12em; text-transform: uppercase; margin: 2px 0 12px; }
    .receipt-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #f8f9fb;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 8px 14px;
      font-size: 0.82rem;
      margin-top: 4px;
    }
    .receipt-no { font-weight: 800; color: #0a2540; }
    .receipt-no span { color: #c4952a; font-family: 'Courier New', monospace; font-size: 0.9rem; }
    .receipt-date { color: #64748b; }
    .section-title {
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #c4952a;
      border-bottom: 1px solid #c4952a;
      padding-bottom: 4px;
      margin: 16px 0 10px;
    }
    .row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      padding: 6px 0;
      border-bottom: 1px dashed #e8ecf0;
      font-size: 0.88rem;
    }
    .row:last-child { border-bottom: none; }
    .row-label { color: #64748b; font-weight: 500; }
    .row-value { font-weight: 700; color: #0a2540; text-align: ${isRtl ? 'left' : 'right'}; }
    .fin-box {
      background: #f8f9fb;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px 16px;
      margin: 12px 0;
    }
    .fin-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 5px 0;
      font-size: 0.88rem;
    }
    .fin-row + .fin-row { border-top: 1px solid #e8ecf0; }
    .fin-label { color: #64748b; }
    .fin-total-label { font-weight: 600; color: #0a2540; }
    .fin-paid { font-size: 1.05rem; font-weight: 800; color: #16a34a; }
    .fin-remaining { font-weight: 700; }
    .footer-strip {
      border-top: 2px solid #0a2540;
      margin-top: 24px;
      padding-top: 16px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      text-align: center;
      font-size: 0.78rem;
    }
    .sig-label { font-weight: 700; color: #64748b; display: block; margin-bottom: 28px; }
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
      width: 72px; height: 72px;
      border: 2px dashed #c4952a;
      border-radius: 50%;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #c4952a;
      font-weight: 800;
      font-size: 0.6rem;
      line-height: 1.3;
      text-align: center;
      transform: rotate(-8deg);
    }
    .thank-you {
      text-align: center;
      margin-top: 18px;
      font-size: 0.78rem;
      color: #64748b;
      border-top: 1px solid #e2e8f0;
      padding-top: 12px;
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

  <div class="thank-you">
    ${t.thankYou}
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
      setTimeout(() => { try { iframe.remove(); } catch (_) {} }, 3000);
    }
  }, 400);
}

function ReceiptModal({ receipt, onClose, lang = 'ar', tr }) {
  if (!receipt) return null;
  const isRtl = lang === 'ar';
  const currency = receipt.currency || (lang === 'ar' ? 'د.ج' : 'DZD');
  const paymentMethodLabel =
    receipt.payment_method === 'cash' ? tr.methodCash :
    receipt.payment_method === 'ccp'  ? tr.methodCcp :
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
      <div style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 500, padding: '2rem', boxShadow: '0 20px 60px rgba(0,0,0,0.3)', fontFamily: isRtl ? "'Cairo','Segoe UI',sans-serif" : "var(--font-sans)", direction: isRtl ? 'rtl' : 'ltr', maxHeight: '90vh', overflowY: 'auto' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.5rem', borderBottom: '2px solid var(--gold)', paddingBottom: '1.25rem' }}>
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginBottom: '1.5rem' }}>
          {rows.map(([label, val]) => val && (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.875rem', padding: '0.4rem 0', borderBottom: '1px dashed #f1f5f9' }}>
              <span style={{ color: '#64748b', fontWeight: 500 }}>{label}</span>
              <strong style={{ color: '#0a2540' }}>{val}</strong>
            </div>
          ))}
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => printReceiptIframe(receipt, lang)}
            style={{ flex: 1, padding: '0.7rem', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          >
            {tr.receiptPrintBtn}
          </button>
          <button
            onClick={onClose}
            style={{ padding: '0.7rem 1.25rem', background: '#f8f9fb', border: '1px solid #e2e8f0', borderRadius: 9, cursor: 'pointer', fontFamily: 'inherit', color: '#0a2540', fontWeight: 600 }}
          >
            {tr.receiptCloseBtn}
          </button>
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

  // ID card
  const [idCardFile, setIdCardFile] = useState(null);
  const [idCardPreview, setIdCardPreview] = useState('');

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

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const setE = (k, v) => setEForm(p => ({ ...p, [k]: v }));

  useEffect(() => {
    if (prefill) {
      setForm(p => ({
        ...p,
        student_name: prefill.student_name || p.student_name,
        phone: prefill.phone || p.phone,
        email: prefill.email || p.email,
        notes: prefill.certificate_code
          ? (lang === 'ar'
              ? `تم إجراء اختبار تحديد المستوى. رمز الشهادة: ${prefill.certificate_code}. النتيجة: ${prefill.score}/${prefill.total_questions || 50}`
              : `Placement test recorded. Certificate: ${prefill.certificate_code}. Score: ${prefill.score}/${prefill.total_questions || 50}`)
          : p.notes,
      }));
    }
  }, [prefill, lang]);

  useEffect(() => {
    async function loadGroups() {
      setLoadingGroups(true);
      const { data, error } = await portalClient.database
        .from('course_groups')
        .select('id, group_name, price, discount_info, currency, start_date, enrolled_count, max_students, courses(id, title_ar, title_en, extra_fields, teaching_language, level)')
        .in('status', ['open', 'active'])
        .order('start_date');
      if (error) console.error('Error loading open groups:', error);
      setOpenGroups(data || []);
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
    const level = (g.courses?.level || '').toLowerCase();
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
    if (!form.student_name.trim() || !form.phone.trim()) {
      setError(tr.errNamePhone);
      showToast(tr.errNamePhone, 'warning');
      return;
    }
    if (!eForm.group_id || !selectedGroup) {
      setError(tr.errSelectGroup);
      showToast(tr.errSelectGroup, 'warning');
      return;
    }
    setError('');
    setSaving(true);
    try {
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
        level: selectedCourse?.level || 'A1',
        status: 'active',
        enrollment_date: selectedGroup?.start_date || new Date().toISOString().split('T')[0],
        registration_date: new Date().toISOString(),
        notes: form.notes.trim() || null,
      };

      // Upload ID card
      if (idCardFile) {
        try {
          const up = await uploadStudentIdCard(idCardFile, form.phone.trim() || form.student_name.trim());
          studentPayload.id_card_url = up.url;
          studentPayload.id_card_key = up.key;
        } catch (upErr) { console.warn('ID card upload error:', upErr); }
      }

      // Insert student
      const { data: newStudent, error: insertErr } = await portalClient.database
        .from('academy_students').insert([studentPayload]).select().single();
      if (insertErr) {
        setError(insertErr.message);
        showToast(insertErr.message, 'error');
        return;
      }

      // Enrollment in group
      const pi = resolveStudentPrice(selectedGroup, selectedCourse, form.date_of_birth, lang);
      const totalFee = pi.applicablePrice;
      const paidAmount = parseFloat(eForm.amount_paid) || 0;
      const remaining = Math.max(0, totalFee - paidAmount);
      const receiptNo = `REC-${Date.now().toString().slice(-6)}`;
      const tierNote = `[${pi.tierLabel} - ${totalFee.toLocaleString()} ${selectedGroup.currency || tr.currency}]`;
      const dueDate = eForm.payment_status !== 'paid' ? (eForm.payment_due_date || selectedGroup.start_date || getDateAfter(7)) : null;

      await portalClient.database.from('course_enrollments').insert([{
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
      }]);

      await portalClient.database.from('course_groups')
        .update({ enrolled_count: (selectedGroup.enrolled_count || 0) + 1 })
        .eq('id', eForm.group_id);

      const resolvedCourseName = `${getCourseTitle(selectedCourse)} - ${getGroupName(selectedGroup)}`;

      if (paidAmount > 0) {
        await portalClient.database.from('academy_payments').insert([{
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
        }]);

        setReceipt({
          receipt_number: receiptNo,
          student_name: form.student_name.trim(),
          student_phone: form.phone.trim(),
          course_name: resolvedCourseName,
          total_fee: totalFee,
          amount_paid: paidAmount,
          remaining_balance: remaining,
          payment_method: eForm.payment_method,
          currency: selectedGroup.currency || tr.currency,
          received_by: profile?.full_name || tr.defaultStaff,
          _studentId: newStudent.id,
        });
        setSaving(false);
        return; // wait for receipt close
      }

      showToast(tr.toastSuccessEnroll, 'success');
      navigate(`/portal/students/${newStudent.id}`);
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
              <input id="s-phone" type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} required style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }} placeholder="+213 xxx xxx xxx" />
            </Field>
            <Field label={tr.email}>
              <input id="s-email" type="email" value={form.email} onChange={e => set('email', e.target.value)} style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }} placeholder="example@email.com" />
            </Field>
            <Field label={tr.dob}>
              <input id="s-dob" type="date" value={form.date_of_birth} onChange={e => set('date_of_birth', e.target.value)} style={{ ...INPUT_STYLE, colorScheme: 'light' }} />
            </Field>
            <Field label={tr.nationality}>
              <input id="s-nationality" type="text" value={form.nationality} onChange={e => set('nationality', e.target.value)} style={INPUT_STYLE} placeholder={tr.nationalityPlaceholder} />
            </Field>
            <Field label={tr.address}>
              <input id="s-address" type="text" value={form.address} onChange={e => set('address', e.target.value)} style={INPUT_STYLE} placeholder={tr.addressPlaceholder} />
            </Field>
          </div>

          {/* ID Card Upload */}
          <div style={{ marginTop: '0.5rem', background: 'rgba(196,149,42,0.05)', border: '1px dashed rgba(196,149,42,0.4)', borderRadius: 12, padding: '1rem' }}>
            <p style={{ margin: '0 0 0.65rem', fontSize: '0.82rem', fontWeight: 700, color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: 7 }}>
              <Image size={15} /> {tr.idCardTitle}
            </p>
            {idCardPreview ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                {isPdfUrl(idCardPreview) ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '0.6rem 1rem' }}>
                    <FileText size={22} color="#ef4444" />
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--ink)' }}>{idCardFile?.name || tr.pdfFile}</span>
                  </div>
                ) : (
                  <img src={idCardPreview} alt={tr.idCardAlt} style={{ width: 120, height: 75, objectFit: 'cover', borderRadius: 8, border: '2px solid var(--border)', boxShadow: 'var(--shadow-sm)' }} />
                )}
                <button
                  type="button"
                  onClick={() => { setIdCardFile(null); setIdCardPreview(''); }}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 7, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}
                >
                  <Trash2 size={13} /> {tr.remove}
                </button>
              </div>
            ) : (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer', padding: '0.65rem 1.25rem', borderRadius: 9, background: 'var(--cream)', border: '1px solid var(--border)' }}>
                <Upload size={16} color="var(--ink-muted)" />
                <span style={{ fontSize: '0.85rem', color: 'var(--ink-muted)', fontWeight: 500 }}>{tr.chooseFile}</span>
                <input
                  id="s-idcard" type="file" accept="image/*,.pdf" style={{ display: 'none' }}
                  onChange={async e => {
                    const f = e.target.files?.[0]; if (!f) return;
                    setIdCardFile(f);
                    if (!isPdfUrl(f.name)) setIdCardPreview(await fileToBase64(f));
                    else setIdCardPreview('pdf:' + f.name);
                  }}
                />
              </label>
            )}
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
              <input id="s-guardian-phone" type="tel" value={form.guardian_phone} onChange={e => set('guardian_phone', e.target.value)} style={{ ...INPUT_STYLE, direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }} placeholder="+213 xxx xxx xxx" />
            </Field>
          </div>
        </div>

        {/* ══ SECTION 3: Enroll in Group & Invoice ══ */}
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
      <ReceiptModal receipt={receipt} onClose={handleReceiptClose} lang={lang} tr={tr} />
    </div>
  );
}
