import React, { useEffect, useMemo, useState } from 'react';
import {
  X, RotateCcw, ArrowRightLeft, DollarSign, RefreshCw, Lock, ShieldCheck, AlertTriangle
} from 'lucide-react';
import {
  fetchTransferableGroups,
  updateCourseGroupEnrolledCount,
} from '../../repositories/courseRepository';
import {
  updateEnrollmentRefund,
  checkDuplicateEnrollment,
  fetchStudentActiveGroupIds,
  syncStudentInactiveIfNoActive,
} from '../../repositories/studentRepository';
import { fetchStudentGroupAttendance } from '../../repositories/attendanceRepository';
import {
  createAcademyExpense,
  updateAcademyPaymentByReceipt,
} from '../../repositories/financeRepository';
import { resolveStudentPrice } from '../../utils/groupPricingEngine';
import { formatLevelLabel, resolveEffectiveGroupLevel } from '../../services/courseLevelService';

const I18N = {
  ar: {
    modalTitle: 'إجراء استرداد مالي أو تحويل بين الأفواج والكورسات',
    modalSub: 'التحقق التلقائي من سجل الحضور وحساب فروقات التسعير لجميع الكورسات والأفواج',
    regReceipt: 'الوصل المسجل:',
    registeredInSystem: 'مسجل بالنظام',
    totalAmount: 'إجمالي الرسوم:',
    paidCurrently: 'المبلغ المدفوع:',
    remaining: 'المتبقي:',
    checkingAtt: 'جاري فحص سجل الحضور وجلب الكورسات والأفواج المتاحة...',
    refundBlockedTitle: 'سياسة المعهد: الاسترداد المالي ممنوع نهائياً',
    refundBlockedDesc: (count, dates) => `سجّل هذا الطالب حضوره في ${count} حصة دراسية (${dates})، لذا لا يحق له استرداد نقدي حسب سياسة المعهد.`,
    refundBlockedRule: 'يمكنك مع ذلك تحويل الطالب إلى فوج أو كورس آخر بديل مع ترحيل رصيده المدفوع.',
    altSolutionsTitle: 'التحويل إلى فوج أو كورس آخر:',
    altSolutionsDesc: 'يمكنك نقل الطالب إلى أي فوج آخر متاح (مكتمل أو قيد التشكيل) في نفس الكورس أو في كورس آخر:',
    transferBtnCta: 'تحويل الطالب إلى فوج / كورس بديل',
    refundEligibleTitle: 'مؤهل للاسترداد المالي أو التحويل الفوري',
    refundEligibleDesc: (enrolled, min) => `الطالب لم يحضر أي حصة في هذا الفوج (${enrolled} من ${min} طلاب). يحق له استرداد كامل المبلغ (100%) أو التحويل لأي فوج أو كورس آخر متاح.`,
    tabRefund: 'استرداد مالي كامل (100%)',
    tabTransfer: 'تحويل إلى فوج / كورس آخر',
    refundAmountLabel: 'المبلغ المسترجع للطالب نقداً:',
    refund100Note: '✓ استرداد كامل بنسبة 100% بدون أي خصومات.',
    refundMethodLabel: 'طريقة دفع الاسترداد من الصندوق:',
    methodCash: 'نقداً (Cash)',
    methodBank: 'تحويل بنكي / CCP',
    methodBaridi: 'بريدي موب (BaridiMob)',
    refundReasonLabel: 'سبب الاسترداد الرسمي (يُطبع بالسند):',
    reasonDelayed: 'تأخر انطلاق الفوج لعدم اكتمال النصاب الأدنى',
    reasonWrongEnroll: 'خطأ إداري في اختيار الكورس أو الفوج',
    reasonEmergency: 'ظرف عائلي / طارئ للطالب قبل بدء الكورس',
    reasonConflict: 'تعارض في أوقات الدوام مع التزامات الطالب',
    reasonOther: 'سبب آخر متفق عليه مع الإدارة',
    confirmRefundBtn: 'تأكيد الاسترداد وإصدار السند',
    processingBtn: 'جاري التنفيذ...',
    cancelBtn: 'إلغاء',
    targetCourseLabel: 'الكورس المستهدف للتحويل:',
    allCoursesOption: '🌐 جميع الكورسات المتاحة',
    currentCourseBadge: '(الكورس الحالي)',
    selectGroupPrompt: 'اختر الفوج المستهدف لنقل تسجيل الطالب وترحيل رصيده المدفوع (يشمل الأفواج المكتملة وغير المكتملة):',
    noGroupsAvailable: 'لا توجد أفواج أخرى متاحة للتحويل في هذا الاختيار حالياً.',
    quorumComplete: 'مكتمل النصاب',
    quorumIncomplete: (cur, min) => `غير مكتمل النصاب (${cur}/${min})`,
    fullBadge: 'مكتمل السعة',
    alreadyEnrolledBadge: 'مسجل مسبقاً',
    teacherLabel: 'المعلم:',
    capacityLabel: 'السعة:',
    startLabel: 'البدء:',
    priceLabel: 'سعر الفوج:',
    summaryTitle: 'معاينة التسوية المالية للتحويل:',
    newFeeLabel: 'رسوم الفوج الجديد للطالب:',
    carriedPaidLabel: 'الرصيد المدفوع المرحّل:',
    newRemainingLabel: 'المتبقي الجديد على الطالب:',
    overpaidNotice: (amt, cur) => `ملاحظة مالية: المبلغ المدفوع مسبقاً يتجاوز سعر الفوج الجديد بفائض قدره ${amt} ${cur} يُرجى تسويته مع الطالب.`,
    confirmTransferBtn: 'تأكيد التحويل وترحيل الرصيد',
    selectTargetErr: 'يرجى اختيار الفوج المراد التحويل إليه',
    duplicateErr: 'الطالب مسجل مسبقاً في هذا الفوج المستهدف.',
    transferSuccessMsg: (name, courseName, groupName, paid, cur) =>
      `تم تحويل الطالب "${name}" بنجاح إلى "${courseName} - ${groupName}" وتم ترحيل الرصيد المدفوع (${paid} ${cur}).`,
    staffFallback: 'موظف الاستقبال',
    voucherReasonPrefix: 'سبب الاسترداد:',
  },
  en: {
    modalTitle: 'Process Financial Refund or Course/Group Transfer',
    modalSub: 'Automated attendance verification and cross-course pricing calculation',
    regReceipt: 'Recorded Receipt:',
    registeredInSystem: 'System Record',
    totalAmount: 'Total Fee:',
    paidCurrently: 'Amount Paid:',
    remaining: 'Remaining:',
    checkingAtt: 'Checking attendance and loading available courses & groups...',
    refundBlockedTitle: 'Institute Policy: Financial Refund is Blocked',
    refundBlockedDesc: (count, dates) => `Student has attended ${count} session(s) (${dates}), so a cash refund is not eligible.`,
    refundBlockedRule: 'You can still transfer the student to another group or course with their paid balance carried over.',
    altSolutionsTitle: 'Transfer to Another Group or Course:',
    altSolutionsDesc: 'Move the student to any available group (complete or forming) in this course or another course:',
    transferBtnCta: 'Transfer Student to Another Group / Course',
    refundEligibleTitle: 'Eligible for Full Refund or Instant Transfer',
    refundEligibleDesc: (enrolled, min) => `Student has not attended any session (${enrolled}/${min} enrolled). Eligible for 100% refund or transfer to any available group/course.`,
    tabRefund: 'Full Refund (100%)',
    tabTransfer: 'Transfer to Group / Course',
    refundAmountLabel: 'Amount Refunded to Student:',
    refund100Note: '✓ 100% full refund with no deductions.',
    refundMethodLabel: 'Refund Payout Method:',
    methodCash: 'Cash',
    methodBank: 'Bank Transfer / CCP',
    methodBaridi: 'BaridiMob',
    refundReasonLabel: 'Official Refund Reason (Printed on Voucher):',
    reasonDelayed: 'Delayed group launch due to unmet minimum quorum',
    reasonWrongEnroll: 'Administrative error in course or group selection',
    reasonEmergency: 'Student personal/family emergency before course start',
    reasonConflict: 'Schedule conflict with student commitments',
    reasonOther: 'Other reason agreed with administration',
    confirmRefundBtn: 'Confirm Refund & Print Voucher',
    processingBtn: 'Processing...',
    cancelBtn: 'Cancel',
    targetCourseLabel: 'Target Course:',
    allCoursesOption: '🌐 All Available Courses',
    currentCourseBadge: '(Current Course)',
    selectGroupPrompt: 'Select target group to move enrollment and carry over paid balance (includes both forming and complete groups):',
    noGroupsAvailable: 'No other transferable groups are available for this selection.',
    quorumComplete: 'Quorum Reached',
    quorumIncomplete: (cur, min) => `Forming (${cur}/${min})`,
    fullBadge: 'Full',
    alreadyEnrolledBadge: 'Already Enrolled',
    teacherLabel: 'Teacher:',
    capacityLabel: 'Capacity:',
    startLabel: 'Starts:',
    priceLabel: 'Group Fee:',
    summaryTitle: 'Transfer Financial Summary:',
    newFeeLabel: 'New Group Fee for Student:',
    carriedPaidLabel: 'Paid Balance Carried Over:',
    newRemainingLabel: 'New Remaining Balance:',
    overpaidNotice: (amt, cur) => `Financial note: Prior payment exceeds the new group fee by ${amt} ${cur}. Please settle the difference with the student.`,
    confirmTransferBtn: 'Confirm Transfer & Carry Over Balance',
    selectTargetErr: 'Please select a target group',
    duplicateErr: 'The student is already enrolled in the selected target group.',
    transferSuccessMsg: (name, courseName, groupName, paid, cur) =>
      `Student "${name}" transferred successfully to "${courseName} - ${groupName}" with ${paid} ${cur} carried over.`,
    staffFallback: 'Reception Staff',
    voucherReasonPrefix: 'Reason:',
  },
  fr: {
    modalTitle: 'Remboursement ou Transfert vers un Groupe / Cours',
    modalSub: 'Vérification des présences et calcul tarifaire inter-cours automatique',
    regReceipt: 'Reçu enregistré :',
    registeredInSystem: 'Enregistré',
    totalAmount: 'Montant total :',
    paidCurrently: 'Montant payé :',
    remaining: 'Reste :',
    checkingAtt: 'Vérification des présences et chargement des cours et groupes...',
    refundBlockedTitle: 'Politique de l\'institut : Remboursement bloqué',
    refundBlockedDesc: (count, dates) => `L'étudiant a assisté à ${count} séance(s) (${dates}), le remboursement est donc bloqué.`,
    refundBlockedRule: 'Vous pouvez toutefois transférer l\'étudiant vers un autre groupe ou cours avec report du solde.',
    altSolutionsTitle: 'Transférer vers un autre groupe ou cours :',
    altSolutionsDesc: 'Déplacez l\'étudiant vers tout groupe disponible (complet ou en formation) du même cours ou d\'un autre :',
    transferBtnCta: 'Transférer vers un autre groupe / cours',
    refundEligibleTitle: 'Éligible au remboursement intégral ou au transfert',
    refundEligibleDesc: (enrolled, min) => `Aucune présence enregistrée (${enrolled}/${min} inscrits). Éligible au remboursement 100% ou au transfert.`,
    tabRefund: 'Remboursement intégral (100%)',
    tabTransfer: 'Transférer vers Groupe / Cours',
    refundAmountLabel: 'Montant remboursé à l\'étudiant :',
    refund100Note: '✓ Remboursement intégral à 100% sans retenue.',
    refundMethodLabel: 'Mode de remboursement :',
    methodCash: 'Espèces (Cash)',
    methodBank: 'Virement bancaire / CCP',
    methodBaridi: 'BaridiMob',
    refundReasonLabel: 'Motif officiel du remboursement :',
    reasonDelayed: 'Retard de démarrage faute de quorum minimum',
    reasonWrongEnroll: 'Erreur d\'inscription dans le cours ou le groupe',
    reasonEmergency: 'Urgence personnelle/familiale avant le début',
    reasonConflict: 'Conflit d\'horaire avec les engagements de l\'étudiant',
    reasonOther: 'Autre motif convenu avec la direction',
    confirmRefundBtn: 'Confirmer & Imprimer le bon',
    processingBtn: 'Traitement...',
    cancelBtn: 'Annuler',
    targetCourseLabel: 'Cours cible :',
    allCoursesOption: '🌐 Tous les cours disponibles',
    currentCourseBadge: '(Cours actuel)',
    selectGroupPrompt: 'Sélectionnez le groupe cible pour transférer l\'inscription et le solde (inclut les groupes incomplets) :',
    noGroupsAvailable: 'Aucun autre groupe disponible pour cette sélection.',
    quorumComplete: 'Quorum atteint',
    quorumIncomplete: (cur, min) => `En formation (${cur}/${min})`,
    fullBadge: 'Complet',
    alreadyEnrolledBadge: 'Déjà inscrit',
    teacherLabel: 'Enseignant :',
    capacityLabel: 'Capacité :',
    startLabel: 'Début :',
    priceLabel: 'Tarif :',
    summaryTitle: 'Aperçu financier du transfert :',
    newFeeLabel: 'Nouveau tarif du groupe :',
    carriedPaidLabel: 'Solde payé transféré :',
    newRemainingLabel: 'Nouveau solde restant :',
    overpaidNotice: (amt, cur) => `Note financière : le paiement précédent dépasse le nouveau tarif de ${amt} ${cur}. Veuillez régulariser avec l'étudiant.`,
    confirmTransferBtn: 'Confirmer le transfert',
    selectTargetErr: 'Veuillez sélectionner un groupe cible',
    duplicateErr: 'L\'étudiant est déjà inscrit dans le groupe cible.',
    transferSuccessMsg: (name, courseName, groupName, paid, cur) =>
      `L'étudiant "${name}" a été transféré vers "${courseName} - ${groupName}" avec ${paid} ${cur} reportés.`,
    staffFallback: 'Agent d\'accueil',
    voucherReasonPrefix: 'Motif :',
  },
};

function getCourseDisplayTitle(course, lang) {
  if (!course) return '';
  if (lang === 'en') return course.title_en || course.title_ar || '';
  if (lang === 'fr') return course.title_fr || course.title_en || course.title_ar || '';
  return course.title_ar || course.title_en || '';
}

const INPUT_STYLE = {
  width: '100%', boxSizing: 'border-box',
  padding: '0.65rem 0.9rem', borderRadius: 8,
  border: '1px solid var(--border)', background: 'var(--cream)',
  fontSize: '0.875rem', fontFamily: "'Cairo','Segoe UI',sans-serif", outline: 'none',
};

export default function TransferRefundModal({
  isOpen,
  onClose,
  enrollment,
  currentGroup,
  currentCourse,
  studentDob,
  lang = 'ar',
  isRtl = true,
  staffName,
  defaultTab = 'refund',
  onRefundSuccess,
  onTransferSuccess,
}) {
  const tr = I18N[lang] || I18N.ar;
  const dateLocale = lang === 'en' ? 'en-US' : lang === 'fr' ? 'fr-FR' : 'ar-DZ';

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [attendedCount, setAttendedCount] = useState(0);
  const [attendedDates, setAttendedDates] = useState([]);

  const [allAvailableGroups, setAllAvailableGroups] = useState([]);
  const [activeStudentGroupIds, setActiveStudentGroupIds] = useState([]);
  const [selectedCourseFilter, setSelectedCourseFilter] = useState('all');
  const [selectedTargetGroupId, setSelectedTargetGroupId] = useState('');

  const [refundMethod, setRefundMethod] = useState('cash');
  const [refundReason, setRefundReason] = useState('delayed_quorum');

  const currentCourseId = currentGroup?.course_id || currentCourse?.id || '';
  const currentGroupId = currentGroup?.id || enrollment?.group_id || '';
  const currencyLabel = currentGroup?.currency || (lang === 'ar' ? 'د.ج' : 'DZD');

  useEffect(() => {
    if (!isOpen || !enrollment?.id || !currentGroupId) return;

    let cancelled = false;
    setLoading(true);
    setActiveTab(defaultTab);
    setRefundMethod('cash');
    setRefundReason('delayed_quorum');
    setSelectedTargetGroupId('');
    setAttendedCount(0);
    setAttendedDates([]);

    (async () => {
      try {
        const [attData, grpData, enrolledIds] = await Promise.all([
          fetchStudentGroupAttendance(currentGroupId, enrollment.id, enrollment.student_id),
          fetchTransferableGroups(currentGroupId),
          fetchStudentActiveGroupIds(enrollment.student_id),
        ]);

        if (cancelled) return;

        const attended = (attData || []).filter(a =>
          a.status === 'present' || a.status === 'late' || (parseInt(a.late_minutes, 10) || 0) > 0
        );
        setAttendedCount(attended.length);
        setAttendedDates(attended.map(a => a.attendance_date));
        setAllAvailableGroups(grpData || []);
        setActiveStudentGroupIds(enrolledIds || []);

        const hasSameCourseOptions = (grpData || []).some(g => g.course_id === currentCourseId);
        setSelectedCourseFilter(hasSameCourseOptions ? currentCourseId : 'all');
      } catch (err) {
        console.warn('Error loading transfer/refund modal data:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [isOpen, enrollment?.id, enrollment?.student_id, currentGroupId, currentCourseId, defaultTab]);

  // Unique list of courses that have transferable groups
  const availableCourses = useMemo(() => {
    const map = new Map();
    allAvailableGroups.forEach(g => {
      if (!g.courses?.id) return;
      if (!map.has(g.courses.id)) {
        map.set(g.courses.id, g.courses);
      }
    });
    const list = Array.from(map.values());
    list.sort((a, b) => {
      if (a.id === currentCourseId) return -1;
      if (b.id === currentCourseId) return 1;
      return getCourseDisplayTitle(a, lang).localeCompare(getCourseDisplayTitle(b, lang));
    });
    return list;
  }, [allAvailableGroups, currentCourseId, lang]);

  const filteredGroups = useMemo(() => {
    if (selectedCourseFilter === 'all') return allAvailableGroups;
    return allAvailableGroups.filter(g => g.course_id === selectedCourseFilter);
  }, [allAvailableGroups, selectedCourseFilter]);

  const selectedTargetGroup = useMemo(
    () => allAvailableGroups.find(g => g.id === selectedTargetGroupId) || null,
    [allAvailableGroups, selectedTargetGroupId]
  );

  const selectedPricingPreview = useMemo(() => {
    if (!selectedTargetGroup || !enrollment) return null;
    const priceRes = resolveStudentPrice(selectedTargetGroup, selectedTargetGroup.courses, studentDob, lang);
    const targetPrice = parseFloat(priceRes?.applicablePrice ?? selectedTargetGroup.price) || 0;
    const paidAmt = parseFloat(enrollment.amount_paid) || 0;
    const newRem = Math.max(0, targetPrice - paidAmt);
    const overpaid = Math.max(0, paidAmt - targetPrice);
    const targetCurrency = selectedTargetGroup.currency || currencyLabel;
    return {
      priceRes,
      targetPrice,
      paidAmt,
      newRem,
      overpaid,
      targetCurrency,
    };
  }, [selectedTargetGroup, enrollment, studentDob, lang, currencyLabel]);

  if (!isOpen || !enrollment) return null;

  const studentName = enrollment.student_name || '';
  const studentPhone = enrollment.student_phone || '';
  const totalCurrentFee = ((parseFloat(enrollment.amount_paid) || 0) + (parseFloat(enrollment.remaining_balance) || 0)) || parseFloat(currentGroup?.price) || 0;
  const paidCurrentAmt = parseFloat(enrollment.amount_paid) || 0;
  const remCurrentAmt = parseFloat(enrollment.remaining_balance) || 0;

  async function handleConfirmRefund() {
    setProcessing(true);
    try {
      const refNumber = `REF-${Date.now().toString().slice(-6)}`;
      const courseDisplay = `${getCourseDisplayTitle(currentCourse, lang) || 'الكورس'} - ${currentGroup?.group_name || ''}`;

      const reasonsMap = {
        delayed_quorum: tr.reasonDelayed,
        wrong_enroll: tr.reasonWrongEnroll,
        emergency: tr.reasonEmergency,
        schedule_conflict: tr.reasonConflict,
        other: tr.reasonOther,
      };
      const selectedReasonText = reasonsMap[refundReason] || refundReason || tr.reasonDelayed;

      await updateEnrollmentRefund(enrollment.id, {
        status: 'refunded',
        payment_status: paidCurrentAmt > 0 ? 'refunded' : 'unpaid',
        remaining_balance: 0,
        payment_due_date: null,
        notes: `${enrollment.notes || ''} [${lang === 'ar' ? 'استرداد مالي كامل' : lang === 'fr' ? 'Remboursement intégral' : 'Full refund'}: ${paidCurrentAmt.toLocaleString()} ${currencyLabel} - ${refNumber}. ${tr.voucherReasonPrefix} ${selectedReasonText}]`.trim(),
      });

      await updateCourseGroupEnrolledCount(currentGroupId, Math.max(0, (currentGroup?.enrolled_count || 1) - 1));
      await syncStudentInactiveIfNoActive(enrollment.student_id, enrollment.id);

      if (paidCurrentAmt > 0) {
        try {
          await createAcademyExpense({
            category: 'استرداد رسوم',
            title: `استرداد رسوم دورة: ${courseDisplay} - للطالب: ${studentName}`,
            amount: paidCurrentAmt,
            paid_to: studentName,
            payment_method: refundMethod,
            notes: `سند استرجاع مالي رسمي رقم ${refNumber} بموجب الوصل الأصلي: ${enrollment.receipt_number || tr.registeredInSystem}. ${tr.voucherReasonPrefix} ${selectedReasonText}`,
            recorded_by: staffName || tr.staffFallback,
          });
        } catch (expErr) {
          console.warn('Could not insert expense for refund:', expErr);
        }
      }

      const methodsMap = {
        cash: tr.methodCash,
        bank_transfer: tr.methodBank,
        baridimob: tr.methodBaridi,
      };

      const voucherData = {
        refund_number: refNumber,
        original_receipt: enrollment.receipt_number || tr.registeredInSystem,
        student_name: studentName,
        student_phone: studentPhone,
        course_name: courseDisplay,
        total_fee: totalCurrentFee,
        amount_previously_paid: paidCurrentAmt,
        refund_amount: paidCurrentAmt,
        payment_method: methodsMap[refundMethod] || refundMethod,
        reason: selectedReasonText,
        refunded_by: staffName || tr.staffFallback,
        created_at: new Date().toISOString(),
        currency: currencyLabel,
      };

      onClose();
      if (onRefundSuccess) await onRefundSuccess(voucherData);
    } catch (err) {
      alert(err.message || 'Error processing refund');
    } finally {
      setProcessing(false);
    }
  }

  async function handleConfirmTransfer() {
    if (!selectedTargetGroup) {
      alert(tr.selectTargetErr);
      return;
    }
    setProcessing(true);
    try {
      const duplicate = await checkDuplicateEnrollment(enrollment.student_id, selectedTargetGroup.id);
      if (duplicate) {
        alert(tr.duplicateErr);
        setProcessing(false);
        return;
      }

      const targetCourseTitle = getCourseDisplayTitle(selectedTargetGroup.courses, lang) || getCourseDisplayTitle(currentCourse, lang) || 'الكورس';
      const sourceCourseTitle = getCourseDisplayTitle(currentCourse, lang) || 'الكورس';
      const { priceRes, targetPrice, paidAmt, newRem, targetCurrency } = selectedPricingPreview;

      const newPayStatus = newRem === 0 ? 'paid' : (paidAmt > 0 ? 'partial' : 'unpaid');
      const isCrossCourse = selectedTargetGroup.course_id !== currentCourseId;
      const transferAudit = isCrossCourse
        ? `[تم التحويل من "${sourceCourseTitle} - ${currentGroup?.group_name || ''}" إلى "${targetCourseTitle} - ${selectedTargetGroup.group_name}" | فئة السعر: ${priceRes?.tierLabel || ''} - ${targetPrice.toLocaleString()} ${targetCurrency}]`
        : `[تم التحويل من فوج "${currentGroup?.group_name || ''}" إلى "${selectedTargetGroup.group_name}" | فئة السعر: ${priceRes?.tierLabel || ''} - ${targetPrice.toLocaleString()} ${targetCurrency}]`;

      await updateEnrollmentRefund(enrollment.id, {
        group_id: selectedTargetGroup.id,
        status: 'confirmed',
        remaining_balance: newRem,
        payment_status: newPayStatus,
        payment_due_date: newRem === 0 ? null : (enrollment.payment_due_date || null),
        notes: `${enrollment.notes || ''} ${transferAudit}`.trim(),
      });

      await updateCourseGroupEnrolledCount(currentGroupId, Math.max(0, (currentGroup?.enrolled_count || 1) - 1));
      await updateCourseGroupEnrolledCount(selectedTargetGroup.id, (selectedTargetGroup.enrolled_count || 0) + 1);

      if (enrollment.receipt_number) {
        try {
          await updateAcademyPaymentByReceipt(enrollment.receipt_number, {
            course_name: `${targetCourseTitle} - ${selectedTargetGroup.group_name || ''}`,
            total_fee: targetPrice,
            remaining_balance: newRem,
            notes: `تحويل تسجيل: ${targetCourseTitle} - ${selectedTargetGroup.group_name || ''} (${priceRes?.tierLabel || 'Standard'})`,
          });
        } catch (payErr) {
          console.warn('Could not sync academy_payments on transfer:', payErr);
        }
      }

      const msg = tr.transferSuccessMsg(
        studentName,
        targetCourseTitle,
        selectedTargetGroup.group_name,
        paidAmt.toLocaleString(),
        targetCurrency
      );

      onClose();
      if (onTransferSuccess) await onTransferSuccess(msg);
    } catch (err) {
      alert(err.message || 'Error transferring student');
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1100,
      background: 'rgba(0,19,38,0.58)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
      direction: isRtl ? 'rtl' : 'ltr', fontFamily: "'Cairo','Segoe UI',sans-serif",
    }}>
      <div style={{
        background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 640,
        maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem',
        boxShadow: 'var(--shadow-lg)', textAlign: isRtl ? 'right' : 'left',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)', fontSize: '1.15rem' }}>
              {tr.modalTitle}
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              {tr.modalSub}
            </p>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)' }}>
            <X size={20} />
          </button>
        </div>

        {/* Student Financial Summary */}
        <div style={{
          background: 'var(--cream)', borderRadius: 12, padding: '1rem 1.25rem',
          border: '1px solid var(--border)', marginBottom: '1.15rem',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '0.98rem' }}>{studentName}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', direction: 'ltr', display: 'inline-block' }}>
                {studentPhone || '—'}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                {getCourseDisplayTitle(currentCourse, lang)} — {currentGroup?.group_name}
              </div>
            </div>
            <div style={{ textAlign: isRtl ? 'left' : 'right' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.regReceipt}</span>
              <div style={{ fontWeight: 700, color: 'var(--gold-dark)', fontSize: '0.85rem' }}>
                {enrollment.receipt_number || tr.registeredInSystem}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px dashed var(--border)' }}>
            <div>
              <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{tr.totalAmount}</span>
              <div style={{ fontWeight: 700, color: 'var(--navy)', fontSize: '0.85rem' }}>
                {totalCurrentFee.toLocaleString()} {currencyLabel}
              </div>
            </div>
            <div>
              <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{tr.paidCurrently}</span>
              <div style={{ fontWeight: 800, color: '#16a34a', fontSize: '0.85rem' }}>
                {paidCurrentAmt.toLocaleString()} {currencyLabel}
              </div>
            </div>
            <div>
              <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{tr.remaining}</span>
              <div style={{ fontWeight: 700, color: remCurrentAmt > 0 ? '#ef4444' : 'var(--ink-muted)', fontSize: '0.85rem' }}>
                {remCurrentAmt.toLocaleString()} {currencyLabel}
              </div>
            </div>
          </div>
        </div>

        {/* Attendance Verification & Mode Tabs */}
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
            <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 8px', color: 'var(--gold)' }} />
            {tr.checkingAtt}
          </div>
        ) : attendedCount > 0 ? (
          <div style={{ marginBottom: '1.15rem' }}>
            <div style={{
              background: 'rgba(239,68,68,0.08)', border: '2px solid rgba(239,68,68,0.3)',
              borderRadius: 12, padding: '1rem 1.1rem', color: '#991b1b', lineHeight: 1.6,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: '0.92rem', marginBottom: 4 }}>
                <Lock size={17} color="#ef4444" />
                <span>{tr.refundBlockedTitle}</span>
              </div>
              <p style={{ margin: '4px 0 6px', fontSize: '0.82rem' }}>
                {tr.refundBlockedDesc(attendedCount, attendedDates.slice(0, 3).map(d => new Date(d).toLocaleDateString(dateLocale)).join(', '))}
              </p>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#b91c1c' }}>{tr.refundBlockedRule}</p>
            </div>

            {activeTab !== 'transfer' && (
              <div style={{ marginTop: '0.9rem', background: 'var(--cream)', borderRadius: 10, padding: '0.95rem', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--navy)', marginBottom: 4 }}>
                  {tr.altSolutionsTitle}
                </div>
                <p style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', margin: '0 0 10px', lineHeight: 1.5 }}>
                  {tr.altSolutionsDesc}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('transfer')}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    padding: '0.75rem', background: 'var(--navy)', color: '#fff', border: 'none',
                    borderRadius: 8, fontWeight: 800, fontSize: '0.88rem', cursor: 'pointer', fontFamily: 'inherit',
                  }}
                >
                  <ArrowRightLeft size={16} /> {tr.transferBtnCta}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div style={{ marginBottom: '1.15rem' }}>
            <div style={{
              background: 'rgba(22,163,74,0.08)', border: '1px solid rgba(22,163,74,0.25)',
              borderRadius: 12, padding: '0.85rem 1.05rem', color: '#166534', marginBottom: '0.9rem',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: '0.88rem', marginBottom: 2 }}>
                <ShieldCheck size={17} color="#16a34a" />
                <span>{tr.refundEligibleTitle}</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#15803d', lineHeight: 1.5 }}>
                {tr.refundEligibleDesc(currentGroup?.enrolled_count || 0, currentGroup?.min_students || 3)}
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>
              <button
                type="button"
                onClick={() => setActiveTab('refund')}
                style={{
                  flex: 1, padding: '0.65rem', borderRadius: 8, border: 'none',
                  background: activeTab === 'refund' ? 'var(--navy)' : 'var(--cream)',
                  color: activeTab === 'refund' ? '#fff' : 'var(--navy)',
                  fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer', fontFamily: 'inherit',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                }}
              >
                <DollarSign size={15} /> {tr.tabRefund}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('transfer')}
                style={{
                  flex: 1, padding: '0.65rem', borderRadius: 8, border: 'none',
                  background: activeTab === 'transfer' ? 'var(--navy)' : 'var(--cream)',
                  color: activeTab === 'transfer' ? '#fff' : 'var(--navy)',
                  fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer', fontFamily: 'inherit',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                }}
              >
                <ArrowRightLeft size={15} /> {tr.tabTransfer}
              </button>
            </div>
          </div>
        )}

        {/* TAB 1: FULL REFUND */}
        {!loading && attendedCount === 0 && activeTab === 'refund' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div style={{ background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: 10, padding: '0.85rem 1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.refundAmountLabel}</span>
                <strong style={{ fontSize: '1.2rem', color: '#7c3aed', fontWeight: 900 }}>
                  {paidCurrentAmt.toLocaleString()} {currencyLabel}
                </strong>
              </div>
              <div style={{ fontSize: '0.72rem', color: '#6d28d9', marginTop: 4 }}>{tr.refund100Note}</div>
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                {tr.refundMethodLabel}
              </label>
              <select value={refundMethod} onChange={e => setRefundMethod(e.target.value)} style={INPUT_STYLE}>
                <option value="cash">{tr.methodCash}</option>
                <option value="bank_transfer">{tr.methodBank}</option>
                <option value="baridimob">{tr.methodBaridi}</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                {tr.refundReasonLabel}
              </label>
              <select value={refundReason} onChange={e => setRefundReason(e.target.value)} style={INPUT_STYLE}>
                <option value="delayed_quorum">{tr.reasonDelayed}</option>
                <option value="wrong_enroll">{tr.reasonWrongEnroll}</option>
                <option value="emergency">{tr.reasonEmergency}</option>
                <option value="schedule_conflict">{tr.reasonConflict}</option>
                <option value="other">{tr.reasonOther}</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: '0.35rem' }}>
              <button
                type="button"
                disabled={processing}
                onClick={handleConfirmRefund}
                style={{
                  flex: 1, padding: '0.8rem', background: '#7c3aed', color: '#fff',
                  border: 'none', borderRadius: 9, fontWeight: 800, fontSize: '0.9rem',
                  cursor: processing ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                }}
              >
                <RotateCcw size={16} />
                {processing ? tr.processingBtn : tr.confirmRefundBtn}
              </button>
              <button
                type="button"
                onClick={onClose}
                style={{ padding: '0.8rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, cursor: 'pointer', fontFamily: 'inherit' }}
              >
                {tr.cancelBtn}
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: CROSS-COURSE & GROUP TRANSFER */}
        {!loading && activeTab === 'transfer' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {/* Target Course Filter */}
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                {tr.targetCourseLabel}
              </label>
              <select
                value={selectedCourseFilter}
                onChange={(e) => {
                  setSelectedCourseFilter(e.target.value);
                  setSelectedTargetGroupId('');
                }}
                style={{ ...INPUT_STYLE, cursor: 'pointer' }}
              >
                <option value="all">{tr.allCoursesOption}</option>
                {availableCourses.map(c => (
                  <option key={c.id} value={c.id}>
                    {getCourseDisplayTitle(c, lang)}{c.id === currentCourseId ? ` ${tr.currentCourseBadge}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{tr.selectGroupPrompt}</div>

            {filteredGroups.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '1.5rem', background: 'var(--cream)', borderRadius: 10, color: 'var(--ink-light)', fontSize: '0.82rem' }}>
                {tr.noGroupsAvailable}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 240, overflowY: 'auto' }}>
                {filteredGroups.map(og => {
                  const isSelected = selectedTargetGroupId === og.id;
                  const ogEnrolled = og.enrolled_count || 0;
                  const ogMax = og.max_students || 15;
                  const ogMin = og.min_students || 3;
                  const ogQuorum = ogEnrolled >= ogMin;
                  const isFull = ogEnrolled >= ogMax || og.status === 'full';
                  const isAlreadyEnrolled = activeStudentGroupIds.includes(og.id);
                  const isDisabled = isFull || isAlreadyEnrolled;

                  const grpPriceInfo = resolveStudentPrice(og, og.courses, studentDob, lang);
                  const grpPrice = parseFloat(grpPriceInfo?.applicablePrice ?? og.price) || 0;
                  const ogCourseTitle = getCourseDisplayTitle(og.courses, lang);
                  const ogCurrency = og.currency || currencyLabel;

                  return (
                    <div
                      key={og.id}
                      onClick={() => { if (!isDisabled) setSelectedTargetGroupId(og.id); }}
                      style={{
                        padding: '0.75rem 1rem', borderRadius: 10,
                        cursor: isDisabled ? 'not-allowed' : 'pointer',
                        border: isSelected ? '2px solid var(--gold)' : '1px solid var(--border)',
                        background: isSelected ? 'rgba(196,149,42,0.08)' : isDisabled ? '#f3f4f6' : 'var(--white)',
                        opacity: isDisabled ? 0.62 : 1, transition: 'all 0.15s',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <div>
                          {(selectedCourseFilter === 'all' || og.course_id !== currentCourseId) && ogCourseTitle && (
                            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--gold-dark)', marginBottom: 2 }}>
                              {ogCourseTitle}
                            </div>
                          )}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <div style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '0.88rem' }}>
                              {og.group_name}
                            </div>
                            {resolveEffectiveGroupLevel(og, og.courses) && (
                              <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '1px 7px', borderRadius: 100, background: 'rgba(196,149,42,0.12)', color: 'var(--gold-dark)' }}>
                                {formatLevelLabel(resolveEffectiveGroupLevel(og, og.courses), lang)}
                              </span>
                            )}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          {isAlreadyEnrolled ? (
                            <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 100, background: 'rgba(239,68,68,0.12)', color: '#dc2626' }}>
                              {tr.alreadyEnrolledBadge}
                            </span>
                          ) : isFull ? (
                            <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 100, background: 'rgba(100,116,139,0.15)', color: '#475569' }}>
                              {tr.fullBadge}
                            </span>
                          ) : (
                            <span style={{
                              fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 100,
                              background: ogQuorum ? 'rgba(22,163,74,0.1)' : 'rgba(245,158,11,0.12)',
                              color: ogQuorum ? '#16a34a' : '#b45309',
                            }}>
                              {ogQuorum ? tr.quorumComplete : tr.quorumIncomplete(ogEnrolled, ogMin)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 5, fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                        <span>{tr.teacherLabel} {og.academy_teachers?.full_name || '—'}</span>
                        <span>{tr.capacityLabel} {ogEnrolled} / {ogMax}</span>
                        <span>{tr.startLabel} {og.start_date ? new Date(og.start_date).toLocaleDateString(dateLocale) : '—'}</span>
                        <span style={{ fontWeight: 700, color: 'var(--navy)' }}>
                          {tr.priceLabel} {grpPrice.toLocaleString()} {ogCurrency}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Financial Comparison Preview */}
            {selectedPricingPreview && (
              <div style={{
                background: 'rgba(0,33,71,0.04)', border: '1px solid rgba(0,33,71,0.15)',
                borderRadius: 10, padding: '0.85rem 1rem', fontSize: '0.8rem',
              }}>
                <div style={{ fontWeight: 800, color: 'var(--navy)', marginBottom: 6 }}>
                  {tr.summaryTitle}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  <div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{tr.newFeeLabel}</span>
                    <div style={{ fontWeight: 800, color: 'var(--navy)' }}>
                      {selectedPricingPreview.targetPrice.toLocaleString()} {selectedPricingPreview.targetCurrency}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{tr.carriedPaidLabel}</span>
                    <div style={{ fontWeight: 800, color: '#16a34a' }}>
                      {selectedPricingPreview.paidAmt.toLocaleString()} {selectedPricingPreview.targetCurrency}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{tr.newRemainingLabel}</span>
                    <div style={{ fontWeight: 800, color: selectedPricingPreview.newRem > 0 ? '#dc2626' : '#16a34a' }}>
                      {selectedPricingPreview.newRem.toLocaleString()} {selectedPricingPreview.targetCurrency}
                    </div>
                  </div>
                </div>

                {selectedPricingPreview.overpaid > 0 && (
                  <div style={{
                    marginTop: 8, padding: '6px 10px', borderRadius: 6,
                    background: 'rgba(139,92,246,0.1)', color: '#6d28d9',
                    fontSize: '0.76rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6,
                  }}>
                    <AlertTriangle size={14} />
                    <span>{tr.overpaidNotice(selectedPricingPreview.overpaid.toLocaleString(), selectedPricingPreview.targetCurrency)}</span>
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: '0.25rem' }}>
              <button
                type="button"
                disabled={processing || !selectedTargetGroupId}
                onClick={handleConfirmTransfer}
                style={{
                  flex: 1, padding: '0.8rem', background: 'var(--navy)', color: '#fff',
                  border: 'none', borderRadius: 9, fontWeight: 800, fontSize: '0.9rem',
                  cursor: (processing || !selectedTargetGroupId) ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  opacity: (!selectedTargetGroupId) ? 0.5 : 1,
                }}
              >
                <ArrowRightLeft size={16} />
                {processing ? tr.processingBtn : tr.confirmTransferBtn}
              </button>
              <button
                type="button"
                onClick={onClose}
                style={{ padding: '0.8rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, cursor: 'pointer', fontFamily: 'inherit' }}
              >
                {tr.cancelBtn}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
