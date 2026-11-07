import React, { useEffect, useState } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { DollarSign, TrendingUp, TrendingDown, CreditCard, Plus, Receipt, Download, Search, CheckCircle, FileText, X, Printer, Filter } from 'lucide-react';

const FINANCE_I18N = {
  ar: {
    pageTitle: 'إدارة الماليات والإيرادات',
    pageSubtitleAdmin: 'سندات القبض، المصاريف التشغيلية، وصافي الأرباح',
    pageSubtitleStaff: 'سندات القبض، مستحقات الطلاب، وإيرادات التسجيل',
    btnRecordPayment: 'تسجيل مستحقات / سند قبض',
    btnRecordExpense: 'تسجيل مصروف',
    kpiRevenue: 'إجمالي المقبوضات',
    kpiExpenses: 'إجمالي المصاريف',
    kpiProfit: 'صافي الأرباح',
    kpiPending: 'المتبقي (أقساط غير مدفوعة)',
    currency: 'د.ج',
    tabPayments: (count) => `سندات المقبوضات (${count})`,
    tabExpenses: (count) => `سجل المصاريف (${count})`,
    loading: 'جاري التحميل...',
    noPayments: 'لا توجد سندات قبض بعد',
    noExpenses: 'لا توجد مصاريف مسجلة بعد',
    colReceiptNo: 'رقم السند',
    colStudentName: 'اسم الطالب',
    colPhone: 'الهاتف',
    colCourse: 'الدورة / المستوى',
    colAmountPaid: 'المبلغ المدفوع',
    colRemaining: 'المتبقي',
    colPaymentMethod: 'طريقة الدفع',
    colReceiver: 'المستلم',
    colDate: 'التاريخ',
    colActions: 'إجراءات',
    btnViewReceipt: 'عرض الوصل',
    paidInFull: 'خالص',
    methodCash: 'نقداً',
    methodTransfer: 'تحويل بانكي',
    colCategory: 'الفئة',
    colExpenseTitle: 'بيان المصروف',
    colAmount: 'المبلغ',
    colPaidTo: 'مدفوع إلى',
    colRecorder: 'المسجّل',
    catSalaries: 'رواتب وأجور',
    catRent: 'إيجار المقر',
    catUtilities: 'فواتير (كهرباء / إنترنت)',
    catMarketing: 'تسويق وإعلانات',
    catEquipment: 'تجهيزات ومستلزمات',
    catRefunds: 'استرداد رسوم دورات',
    modalPaymentTitle: 'تسجيل مستحقات / سند قبض جديد',
    labelStudentName: 'اسم الطالب *',
    labelPhone: 'رقم الهاتف',
    labelCourseName: 'اسم الدورة / المادة',
    labelTotalFee: (curr) => `المبلغ الكلي للدورة (${curr}) *`,
    labelAmountPaidNow: (curr) => `المبلغ المدفوع حالياً (${curr}) *`,
    labelPaymentMethod: 'طريقة الدفع',
    labelNotes: 'ملاحظات',
    btnSubmitPayment: 'إصدار سند القبض',
    modalExpenseTitle: 'تسجيل مصروف جديد',
    labelExpenseCategory: 'فئة المصروف',
    labelExpenseTitle: 'بيان المصروف *',
    placeholderExpenseTitle: 'مثال: دفع راتب أستاذ الفرنسية',
    labelExpenseAmount: (curr) => `المبلغ (${curr}) *`,
    labelPaidTo: 'مدفوع إلى',
    btnSubmitExpense: 'حفظ المصروف',
    errAddPayment: 'خطأ أثناء إضافة سند القبض',
    errAddExpense: 'خطأ أثناء تسجيل المصروف',
    receiptInstituteName: 'معهد هارينغتون هاوس للغات',
    receiptOfficialTitle: 'وصل قبض رسمي:',
    receiptDateLabel: 'التاريخ:',
    receiptReceivedFrom: 'استلمنا من السيد(ة):',
    receiptPhoneLabel: 'رقم الهاتف:',
    receiptForCourse: 'مقابل الدورة / المادة:',
    receiptTotalCourseFee: 'المبلغ الإجمالي للدورة:',
    receiptAmountPaidNow: 'المبلغ المدفوع حالياً:',
    receiptRemainingBal: 'المبلغ المتبقي:',
    receiptPaidInFullBadge: (curr) => `خالص (0 ${curr})`,
    receiptMethodLabel: 'طريقة الدفع:',
    receiptReceiverLabel: 'المستلم:',
    receiptReceiverSignature: 'توقيع المستلم',
    receiptOfficialStamp: 'ختم المعهد الرسمي',
    receiptSealText: 'HARRINGTON\nSEAL',
    receiptManagementFallback: 'إدارة المعهد',
    receptionistFallback: 'موظف الاستقبال',
    managerFallback: 'المدير',
    btnPrintReceipt: 'طباعة الوصل الرسمية',
    btnClose: 'إغلاق',
  },
  en: {
    pageTitle: 'Finance & Revenue Management',
    pageSubtitleAdmin: 'Receipt vouchers, operating expenses, and net profit',
    pageSubtitleStaff: 'Receipt vouchers, student dues, and registration revenue',
    btnRecordPayment: 'Record Payment / Receipt',
    btnRecordExpense: 'Record Expense',
    kpiRevenue: 'Total Receipts',
    kpiExpenses: 'Total Expenses',
    kpiProfit: 'Net Profit',
    kpiPending: 'Outstanding Balance (Unpaid)',
    currency: 'DZD',
    tabPayments: (count) => `Receipt Vouchers (${count})`,
    tabExpenses: (count) => `Expense Log (${count})`,
    loading: 'Loading...',
    noPayments: 'No receipts recorded yet',
    noExpenses: 'No expenses recorded yet',
    colReceiptNo: 'Receipt No.',
    colStudentName: 'Student Name',
    colPhone: 'Phone',
    colCourse: 'Course / Level',
    colAmountPaid: 'Amount Paid',
    colRemaining: 'Remaining',
    colPaymentMethod: 'Payment Method',
    colReceiver: 'Received By',
    colDate: 'Date',
    colActions: 'Actions',
    btnViewReceipt: 'View Receipt',
    paidInFull: 'Paid in full',
    methodCash: 'Cash',
    methodTransfer: 'Bank Transfer',
    colCategory: 'Category',
    colExpenseTitle: 'Expense Description',
    colAmount: 'Amount',
    colPaidTo: 'Paid To',
    colRecorder: 'Recorded By',
    catSalaries: 'Salaries & Wages',
    catRent: 'Premises Rent',
    catUtilities: 'Utilities (Electric / Internet)',
    catMarketing: 'Marketing & Ads',
    catEquipment: 'Equipment & Supplies',
    catRefunds: 'Course Refunds',
    modalPaymentTitle: 'Record New Payment / Receipt Voucher',
    labelStudentName: 'Student Name *',
    labelPhone: 'Phone Number',
    labelCourseName: 'Course / Subject Name',
    labelTotalFee: (curr) => `Total Course Fee (${curr}) *`,
    labelAmountPaidNow: (curr) => `Amount Paid Now (${curr}) *`,
    labelPaymentMethod: 'Payment Method',
    labelNotes: 'Notes',
    btnSubmitPayment: 'Issue Receipt Voucher',
    modalExpenseTitle: 'Record New Expense',
    labelExpenseCategory: 'Expense Category',
    labelExpenseTitle: 'Expense Description *',
    placeholderExpenseTitle: 'e.g. Monthly teacher salary payment',
    labelExpenseAmount: (curr) => `Amount (${curr}) *`,
    labelPaidTo: 'Paid To',
    btnSubmitExpense: 'Save Expense',
    errAddPayment: 'Error adding receipt voucher',
    errAddExpense: 'Error recording expense',
    receiptInstituteName: 'Harrington House Language Institute',
    receiptOfficialTitle: 'Official Receipt Voucher:',
    receiptDateLabel: 'Date:',
    receiptReceivedFrom: 'Received from Mr/Ms:',
    receiptPhoneLabel: 'Phone Number:',
    receiptForCourse: 'For Course / Subject:',
    receiptTotalCourseFee: 'Total Course Fee:',
    receiptAmountPaidNow: 'Amount Paid Now:',
    receiptRemainingBal: 'Remaining Balance:',
    receiptPaidInFullBadge: (curr) => `Paid in full (0 ${curr})`,
    receiptMethodLabel: 'Payment Method:',
    receiptReceiverLabel: 'Received By:',
    receiptReceiverSignature: 'Receiver Signature',
    receiptOfficialStamp: 'Official Institute Stamp',
    receiptSealText: 'HARRINGTON\nSEAL',
    receiptManagementFallback: 'Institute Management',
    receptionistFallback: 'Receptionist',
    managerFallback: 'Director',
    btnPrintReceipt: 'Print Official Receipt',
    btnClose: 'Close',
  },
  fr: {
    pageTitle: 'Gestion des Finances & Revenus',
    pageSubtitleAdmin: 'Bons d\'encaissement, dépenses d\'exploitation et bénéfice net',
    pageSubtitleStaff: 'Bons d\'encaissement, cotisations des étudiants et revenus des inscriptions',
    btnRecordPayment: 'Enregistrer un paiement / reçu',
    btnRecordExpense: 'Enregistrer une dépense',
    kpiRevenue: 'Recettes totales',
    kpiExpenses: 'Dépenses totales',
    kpiProfit: 'Bénéfice net',
    kpiPending: 'Solde restant (impayé)',
    currency: 'DZD',
    tabPayments: (count) => `Bons d'encaissement (${count})`,
    tabExpenses: (count) => `Registre des dépenses (${count})`,
    loading: 'Chargement...',
    noPayments: 'Aucun reçu enregistré pour le moment',
    noExpenses: 'Aucune dépense enregistrée pour le moment',
    colReceiptNo: 'N° de reçu',
    colStudentName: 'Nom de l\'étudiant',
    colPhone: 'Téléphone',
    colCourse: 'Cours / Niveau',
    colAmountPaid: 'Montant payé',
    colRemaining: 'Reste',
    colPaymentMethod: 'Mode de paiement',
    colReceiver: 'Reçu par',
    colDate: 'Date',
    colActions: 'Actions',
    btnViewReceipt: 'Voir le reçu',
    paidInFull: 'Soldé',
    methodCash: 'Espèces',
    methodTransfer: 'Virement bancaire',
    colCategory: 'Catégorie',
    colExpenseTitle: 'Description de la dépense',
    colAmount: 'Montant',
    colPaidTo: 'Payé à',
    colRecorder: 'Enregistré par',
    catSalaries: 'Salaires & Rémunérations',
    catRent: 'Loyer des locaux',
    catUtilities: 'Factures (Électricité / Internet)',
    catMarketing: 'Marketing & Publicité',
    catEquipment: 'Équipements & Fournitures',
    catRefunds: 'Remboursements de cours',
    modalPaymentTitle: 'Enregistrer un nouveau paiement / reçu',
    labelStudentName: 'Nom de l\'étudiant *',
    labelPhone: 'Numéro de téléphone',
    labelCourseName: 'Nom du cours / matière',
    labelTotalFee: (curr) => `Tarif total du cours (${curr}) *`,
    labelAmountPaidNow: (curr) => `Montant payé maintenant (${curr}) *`,
    labelPaymentMethod: 'Mode de paiement',
    labelNotes: 'Remarques',
    btnSubmitPayment: 'Émettre le bon de caisse',
    modalExpenseTitle: 'Enregistrer une nouvelle dépense',
    labelExpenseCategory: 'Catégorie de dépense',
    labelExpenseTitle: 'Description de la dépense *',
    placeholderExpenseTitle: 'Ex : Paiement du salaire mensuel de l\'enseignant',
    labelExpenseAmount: (curr) => `Montant (${curr}) *`,
    labelPaidTo: 'Payé à',
    btnSubmitExpense: 'Enregistrer la dépense',
    errAddPayment: 'Erreur lors de l\'ajout du reçu',
    errAddExpense: 'Erreur lors de l\'enregistrement de la dépense',
    receiptInstituteName: 'Institut de langues Harrington House',
    receiptOfficialTitle: 'Bon de caisse officiel :',
    receiptDateLabel: 'Date :',
    receiptReceivedFrom: 'Reçu de M./Mme :',
    receiptPhoneLabel: 'Téléphone :',
    receiptForCourse: 'Pour le cours / la matière :',
    receiptTotalCourseFee: 'Montant total du cours :',
    receiptAmountPaidNow: 'Montant payé actuellement :',
    receiptRemainingBal: 'Solde restant :',
    receiptPaidInFullBadge: (curr) => `Soldé (0 ${curr})`,
    receiptMethodLabel: 'Mode de paiement :',
    receiptReceiverLabel: 'Reçu par :',
    receiptReceiverSignature: 'Signature du réceptionnaire',
    receiptOfficialStamp: 'Cachet officiel de l\'institut',
    receiptSealText: 'HARRINGTON\nSEAL',
    receiptManagementFallback: 'Direction de l\'institut',
    receptionistFallback: 'Réceptionniste',
    managerFallback: 'Directeur',
    btnPrintReceipt: 'Imprimer le reçu officiel',
    btnClose: 'Fermer',
  }
};

const EXPENSE_CATEGORY_NAMES = {
  ar: {
    'رواتب': 'رواتب وأجور',
    'إيجار': 'إيجار المقر',
    'فواتير': 'فواتير (كهرباء / إنترنت)',
    'تسويق': 'تسويق وإعلانات',
    'تجهيزات': 'تجهيزات ومستلزمات',
    'استرداد رسوم': 'استرداد رسوم دورات',
  },
  en: {
    'رواتب': 'Salaries & Wages',
    'إيجار': 'Premises Rent',
    'فواتير': 'Utilities',
    'تسويق': 'Marketing & Ads',
    'تجهيزات': 'Equipment & Supplies',
    'استرداد رسوم': 'Course Refunds',
  },
  fr: {
    'رواتب': 'Salaires & Rémunérations',
    'إيجار': 'Loyer des locaux',
    'فواتير': 'Factures & Charges',
    'تسويق': 'Marketing & Publicité',
    'تجهيزات': 'Équipements & Fournitures',
    'استرداد رسوم': 'Remboursements de cours',
  }
};

export default function FinanceOverview() {
  const { profile, isAdmin, isAccountant } = useAuth();
  const { language, isRtl } = useLanguage();
  const tr = FINANCE_I18N[language] || FINANCE_I18N.en;
  const canViewInstitutionalFinances = isAdmin || isAccountant;

  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('payments'); // 'payments' | 'expenses'

  // Modals
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  // Forms
  const [paymentForm, setPaymentForm] = useState({
    student_name: '', student_phone: '', course_name: 'English for Starters',
    total_fee: 15000, amount_paid: 15000, payment_method: 'cash', notes: ''
  });

  const [expenseForm, setExpenseForm] = useState({
    category: 'رواتب', title: '', amount: '', paid_to: '', notes: ''
  });

  const dateLocale = language === 'ar' ? 'ar-DZ' : language === 'fr' ? 'fr-FR' : 'en-US';

  async function loadFinancials() {
    setLoading(true);
    try {
      const { data: pData } = await portalClient.database
        .from('academy_payments')
        .select('*')
        .order('created_at', { ascending: false });

      let eData = [];
      if (canViewInstitutionalFinances) {
        const { data } = await portalClient.database
          .from('academy_expenses')
          .select('*')
          .order('created_at', { ascending: false });
        eData = data || [];
      }

      setPayments(pData || []);
      setExpenses(eData);
    } catch (err) {
      console.warn('Finance load error:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFinancials();
  }, [canViewInstitutionalFinances]);

  // Calculate KPIs
  const totalRevenue = payments.reduce((acc, p) => acc + (parseFloat(p.amount_paid) || 0), 0);
  const totalExpenses = expenses.reduce((acc, e) => acc + (parseFloat(e.amount) || 0), 0);
  const netProfit = totalRevenue - totalExpenses;
  const pendingBalance = payments.reduce((acc, p) => acc + (parseFloat(p.remaining_balance) || 0), 0);

  async function handleAddPayment(e) {
    e.preventDefault();
    try {
      const receiptNo = `REC-${Date.now().toString().slice(-6)}`;
      const total = parseFloat(paymentForm.total_fee) || 0;
      const paid = parseFloat(paymentForm.amount_paid) || 0;
      const remaining = Math.max(0, total - paid);

      const payload = {
        receipt_number: receiptNo,
        student_name: paymentForm.student_name,
        student_phone: paymentForm.student_phone,
        course_name: paymentForm.course_name,
        total_fee: total,
        amount_paid: paid,
        remaining_balance: remaining,
        payment_method: paymentForm.payment_method,
        notes: paymentForm.notes,
        received_by: profile?.full_name || tr.receptionistFallback
      };

      const { data, error } = await portalClient.database
        .from('academy_payments')
        .insert([payload])
        .select()
        .single();

      if (error) throw error;

      setShowAddPayment(false);
      loadFinancials();
      setSelectedReceipt(data || payload);
    } catch (err) {
      alert(err.message || tr.errAddPayment);
    }
  }

  async function handleAddExpense(e) {
    e.preventDefault();
    try {
      const payload = {
        category: expenseForm.category,
        title: expenseForm.title,
        amount: parseFloat(expenseForm.amount) || 0,
        paid_to: expenseForm.paid_to,
        notes: expenseForm.notes,
        recorded_by: profile?.full_name || tr.managerFallback
      };

      const { error } = await portalClient.database
        .from('academy_expenses')
        .insert([payload]);

      if (error) throw error;

      setShowAddExpense(false);
      loadFinancials();
    } catch (err) {
      alert(err.message || tr.errAddExpense);
    }
  }

  return (
    <div style={{
      padding: '2rem',
      direction: isRtl ? 'rtl' : 'ltr',
      fontFamily: isRtl ? "'Cairo','Segoe UI',sans-serif" : "'Inter',-apple-system,BlinkMacSystemFont,sans-serif",
      color: 'var(--ink)'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {tr.pageTitle}
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            {canViewInstitutionalFinances ? tr.pageSubtitleAdmin : tr.pageSubtitleStaff}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => setShowAddPayment(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--gold)', border: 'none', borderRadius: 10,
              color: 'var(--white)', fontWeight: 700, fontSize: '0.875rem',
              padding: '0.65rem 1.25rem', cursor: 'pointer', fontFamily: 'inherit', boxShadow: 'var(--shadow-sm)'
            }}
          >
            <Plus size={16} /> {tr.btnRecordPayment}
          </button>
          {canViewInstitutionalFinances && (
            <button
              onClick={() => setShowAddExpense(true)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: 'var(--navy)', border: 'none', borderRadius: 10,
                color: 'var(--white)', fontWeight: 700, fontSize: '0.875rem',
                padding: '0.65rem 1.25rem', cursor: 'pointer', fontFamily: 'inherit', boxShadow: 'var(--shadow-sm)'
              }}
            >
              <Plus size={16} /> {tr.btnRecordExpense}
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ color: 'var(--ink-muted)', fontSize: '0.82rem', fontWeight: 600 }}>{tr.kpiRevenue}</span>
            <div style={{ background: 'rgba(34,197,94,0.1)', color: '#16a34a', padding: 6, borderRadius: 8 }}><TrendingUp size={18} /></div>
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#16a34a' }}>
            {totalRevenue.toLocaleString(dateLocale)} <span style={{ fontSize: '0.85rem' }}>{tr.currency}</span>
          </div>
        </div>

        {canViewInstitutionalFinances && (
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ color: 'var(--ink-muted)', fontSize: '0.82rem', fontWeight: 600 }}>{tr.kpiExpenses}</span>
              <div style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: 6, borderRadius: 8 }}><TrendingDown size={18} /></div>
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#ef4444' }}>
              {totalExpenses.toLocaleString(dateLocale)} <span style={{ fontSize: '0.85rem' }}>{tr.currency}</span>
            </div>
          </div>
        )}

        {canViewInstitutionalFinances && (
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ color: 'var(--ink-muted)', fontSize: '0.82rem', fontWeight: 600 }}>{tr.kpiProfit}</span>
              <div style={{ background: 'rgba(196,149,42,0.1)', color: 'var(--gold)', padding: 6, borderRadius: 8 }}><DollarSign size={18} /></div>
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)' }}>
              {netProfit.toLocaleString(dateLocale)} <span style={{ fontSize: '0.85rem' }}>{tr.currency}</span>
            </div>
          </div>
        )}

        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ color: 'var(--ink-muted)', fontSize: '0.82rem', fontWeight: 600 }}>{tr.kpiPending}</span>
            <div style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b', padding: 6, borderRadius: 8 }}><CreditCard size={18} /></div>
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f59e0b' }}>
            {pendingBalance.toLocaleString(dateLocale)} <span style={{ fontSize: '0.85rem' }}>{tr.currency}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      {canViewInstitutionalFinances && (
        <div style={{ display: 'flex', gap: 10, marginBottom: '1.25rem' }}>
          <button
            onClick={() => setActiveTab('payments')}
            style={{
              padding: '0.65rem 1.5rem', borderRadius: 10, border: '1px solid var(--border)',
              background: activeTab === 'payments' ? 'var(--navy)' : 'var(--white)',
              color: activeTab === 'payments' ? 'var(--white)' : 'var(--navy)',
              fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem'
            }}
          >
            {tr.tabPayments(payments.length)}
          </button>

          <button
            onClick={() => setActiveTab('expenses')}
            style={{
              padding: '0.65rem 1.5rem', borderRadius: 10, border: '1px solid var(--border)',
              background: activeTab === 'expenses' ? 'var(--navy)' : 'var(--white)',
              color: activeTab === 'expenses' ? 'var(--white)' : 'var(--navy)',
              fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem'
            }}
          >
            {tr.tabExpenses(expenses.length)}
          </button>
        </div>
      )}

      {/* Tab 1: Payments Table */}
      {activeTab === 'payments' && (
        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>{tr.loading}</div>
          ) : payments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>{tr.noPayments}</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--cream)' }}>
                    {[
                      tr.colReceiptNo,
                      tr.colStudentName,
                      tr.colPhone,
                      tr.colCourse,
                      tr.colAmountPaid,
                      tr.colRemaining,
                      tr.colPaymentMethod,
                      tr.colReceiver,
                      tr.colDate,
                      tr.colActions
                    ].map(h => (
                      <th key={h} style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 600, fontSize: '0.78rem' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {payments.map(p => (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.9rem 1rem', fontFamily: 'monospace', fontWeight: 700, color: 'var(--gold)' }}>{p.receipt_number}</td>
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 700, color: 'var(--navy)' }}>{p.student_name}</td>
                      <td style={{ padding: '0.9rem 1rem', direction: 'ltr', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)' }}>{p.student_phone || '—'}</td>
                      <td style={{ padding: '0.9rem 1rem' }}>{p.course_name}</td>
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 800, color: '#16a34a' }}>
                        {parseFloat(p.amount_paid).toLocaleString(dateLocale)} {tr.currency}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 700, color: parseFloat(p.remaining_balance) > 0 ? '#ef4444' : 'var(--ink-light)' }}>
                        {parseFloat(p.remaining_balance) > 0 ? `${parseFloat(p.remaining_balance).toLocaleString(dateLocale)} ${tr.currency}` : tr.paidInFull}
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span style={{ background: 'var(--cream)', border: '1px solid var(--border)', padding: '2px 8px', borderRadius: 6, fontSize: '0.75rem' }}>
                          {p.payment_method === 'cash' ? tr.methodCash : tr.methodTransfer}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{p.received_by || '—'}</td>
                      <td style={{ padding: '0.9rem 1rem', fontSize: '0.78rem', color: 'var(--ink-light)', whiteSpace: 'nowrap' }}>
                        {new Date(p.created_at).toLocaleDateString(dateLocale)}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', whiteSpace: 'nowrap' }}>
                        <button
                          onClick={() => setSelectedReceipt(p)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '0.35rem 0.75rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--navy)', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700 }}
                        >
                          <Receipt size={13} /> {tr.btnViewReceipt}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Expenses Table */}
      {canViewInstitutionalFinances && activeTab === 'expenses' && (
        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>{tr.loading}</div>
          ) : expenses.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>{tr.noExpenses}</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--cream)' }}>
                    {[
                      tr.colCategory,
                      tr.colExpenseTitle,
                      tr.colAmount,
                      tr.colPaidTo,
                      tr.colRecorder,
                      tr.colDate
                    ].map(h => (
                      <th key={h} style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 600, fontSize: '0.78rem' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {expenses.map(e => (
                    <tr key={e.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)', padding: '2px 10px', borderRadius: 100, fontSize: '0.78rem', fontWeight: 700 }}>
                          {EXPENSE_CATEGORY_NAMES[language]?.[e.category] || e.category}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 700, color: 'var(--navy)' }}>{e.title}</td>
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 800, color: '#ef4444' }}>
                        {parseFloat(e.amount).toLocaleString(dateLocale)} {tr.currency}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', color: 'var(--ink-muted)' }}>{e.paid_to || '—'}</td>
                      <td style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{e.recorded_by || '—'}</td>
                      <td style={{ padding: '0.9rem 1rem', fontSize: '0.78rem', color: 'var(--ink-light)', whiteSpace: 'nowrap' }}>
                        {new Date(e.created_at).toLocaleDateString(dateLocale)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL: ADD PAYMENT */}
      {showAddPayment && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', direction: isRtl ? 'rtl' : 'ltr' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 500, padding: '1.5rem', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)', fontFamily: 'inherit' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.1rem', fontWeight: 800 }}>{tr.modalPaymentTitle}</h3>
              <button onClick={() => setShowAddPayment(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleAddPayment} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelStudentName}</label>
                <input type="text" required value={paymentForm.student_name} onChange={e => setPaymentForm({ ...paymentForm, student_name: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box', fontFamily: 'inherit' }} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelPhone}</label>
                <input type="tel" value={paymentForm.student_phone} onChange={e => setPaymentForm({ ...paymentForm, student_phone: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box', direction: 'ltr', textAlign: isRtl ? 'right' : 'left', fontFamily: 'inherit' }} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelCourseName}</label>
                <input type="text" value={paymentForm.course_name} onChange={e => setPaymentForm({ ...paymentForm, course_name: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box', fontFamily: 'inherit' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelTotalFee(tr.currency)}</label>
                  <input type="number" required value={paymentForm.total_fee} onChange={e => setPaymentForm({ ...paymentForm, total_fee: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box', fontFamily: 'inherit' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelAmountPaidNow(tr.currency)}</label>
                  <input type="number" required value={paymentForm.amount_paid} onChange={e => setPaymentForm({ ...paymentForm, amount_paid: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box', fontFamily: 'inherit' }} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelPaymentMethod}</label>
                <select value={paymentForm.payment_method} onChange={e => setPaymentForm({ ...paymentForm, payment_method: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box', fontFamily: 'inherit' }}>
                  <option value="cash">{tr.methodCash}</option>
                  <option value="bank_transfer">{tr.methodTransfer}</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: '1rem' }}>
                <button type="submit" style={{ flex: 1, padding: '0.75rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                  {tr.btnSubmitPayment}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD EXPENSE */}
      {canViewInstitutionalFinances && showAddExpense && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', direction: isRtl ? 'rtl' : 'ltr' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 500, padding: '1.5rem', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)', fontFamily: 'inherit' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.1rem', fontWeight: 800 }}>{tr.modalExpenseTitle}</h3>
              <button onClick={() => setShowAddExpense(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleAddExpense} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelExpenseCategory}</label>
                <select value={expenseForm.category} onChange={e => setExpenseForm({ ...expenseForm, category: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', fontFamily: 'inherit' }}>
                  <option value="رواتب">{tr.catSalaries}</option>
                  <option value="إيجار">{tr.catRent}</option>
                  <option value="فواتير">{tr.catUtilities}</option>
                  <option value="تسويق">{tr.catMarketing}</option>
                  <option value="تجهيزات">{tr.catEquipment}</option>
                  <option value="استرداد رسوم">{tr.catRefunds}</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelExpenseTitle}</label>
                <input type="text" required placeholder={tr.placeholderExpenseTitle} value={expenseForm.title} onChange={e => setExpenseForm({ ...expenseForm, title: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box', fontFamily: 'inherit' }} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelExpenseAmount(tr.currency)}</label>
                <input type="number" required value={expenseForm.amount} onChange={e => setExpenseForm({ ...expenseForm, amount: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box', fontFamily: 'inherit' }} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>{tr.labelPaidTo}</label>
                <input type="text" value={expenseForm.paid_to} onChange={e => setExpenseForm({ ...expenseForm, paid_to: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box', fontFamily: 'inherit' }} />
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: '1rem' }}>
                <button type="submit" style={{ flex: 1, padding: '0.75rem', background: 'var(--navy)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                  {tr.btnSubmitExpense}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINTABLE RECEIPT MODAL */}
      {selectedReceipt && (
        <div className="no-print-bg" style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,19,38,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', direction: isRtl ? 'rtl' : 'ltr' }}>
          <div className="printable-receipt-container" style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 540, padding: '2rem', boxShadow: 'var(--shadow-md)', border: '2px solid var(--navy)', fontFamily: 'inherit', color: 'var(--ink)' }}>
            
            {/* Header */}
            <div style={{ textAlign: 'center', borderBottom: '2px solid var(--gold)', paddingBottom: '1.25rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 4 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--navy)', color: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '1.1rem' }}>H</div>
                <h2 style={{ margin: 0, color: 'var(--navy)', fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800 }}>{tr.receiptInstituteName}</h2>
              </div>
              <p style={{ margin: '0', color: 'var(--gold)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.1em' }}>HARRINGTON HOUSE LANGUAGE INSTITUTE</p>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', background: 'var(--cream)', padding: '0.5rem 1rem', borderRadius: 8, fontSize: '0.82rem' }}>
                <span style={{ fontWeight: 800, color: 'var(--navy)' }}>{tr.receiptOfficialTitle} <span style={{ color: 'var(--gold)', fontFamily: 'monospace' }}>{selectedReceipt.receipt_number}</span></span>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.receiptDateLabel} {new Date(selectedReceipt.created_at || Date.now()).toLocaleDateString(dateLocale)}</span>
              </div>
            </div>

            {/* Receipt Content Body */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.88rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: 6 }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.receiptReceivedFrom}</span>
                <strong style={{ color: 'var(--navy)', fontSize: '0.95rem' }}>{selectedReceipt.student_name}</strong>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: 6 }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.receiptPhoneLabel}</span>
                <strong style={{ direction: 'ltr' }}>{selectedReceipt.student_phone || '—'}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: 6 }}>
                <span style={{ color: 'var(--ink-muted)' }}>{tr.receiptForCourse}</span>
                <strong>{selectedReceipt.course_name}</strong>
              </div>

              <div style={{ background: 'var(--cream)', padding: '0.85rem', borderRadius: 10, border: '1px solid var(--border)', marginTop: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: 'var(--ink-muted)' }}>{tr.receiptTotalCourseFee}</span>
                  <span style={{ fontWeight: 700 }}>{parseFloat(selectedReceipt.total_fee || selectedReceipt.amount_paid).toLocaleString(dateLocale)} {tr.currency}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: 'var(--ink-muted)' }}>{tr.receiptAmountPaidNow}</span>
                  <strong style={{ color: '#16a34a', fontSize: '1.05rem' }}>{parseFloat(selectedReceipt.amount_paid).toLocaleString(dateLocale)} {tr.currency}</strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 6 }}>
                  <span style={{ color: 'var(--ink-muted)' }}>{tr.receiptRemainingBal}</span>
                  <strong style={{ color: parseFloat(selectedReceipt.remaining_balance) > 0 ? '#ef4444' : '#16a34a' }}>
                    {parseFloat(selectedReceipt.remaining_balance) > 0 ? `${parseFloat(selectedReceipt.remaining_balance).toLocaleString(dateLocale)} ${tr.currency}` : tr.receiptPaidInFullBadge(tr.currency)}
                  </strong>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                <span>{tr.receiptMethodLabel} <strong>{selectedReceipt.payment_method === 'cash' ? tr.methodCash : tr.methodTransfer}</strong></span>
                <span>{tr.receiptReceiverLabel} <strong>{selectedReceipt.received_by || tr.receiptManagementFallback}</strong></span>
              </div>
            </div>

            {/* Official Stamps and Signatures (Printed document ONLY - Hidden on screen interface) */}
            <div className="print-only" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1.25rem', marginTop: '1rem', textAlign: 'center', fontSize: '0.78rem' }}>
              <div>
                <span style={{ display: 'block', color: 'var(--ink-muted)', fontWeight: 700, marginBottom: '2.5rem' }}>{tr.receiptReceiverSignature}</span>
                <span style={{ borderTop: '1px dotted var(--ink-light)', paddingTop: 4, width: '80%', margin: '0 auto', display: 'block' }}>{selectedReceipt.received_by || tr.receiptManagementFallback}</span>
              </div>

              <div>
                <span style={{ display: 'block', color: 'var(--ink-muted)', fontWeight: 700, marginBottom: '0.5rem' }}>{tr.receiptOfficialStamp}</span>
                <div style={{ width: 70, height: 70, border: '2px dashed var(--gold)', borderRadius: '50%', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gold)', fontWeight: 800, fontSize: '0.65rem', transform: 'rotate(-10deg)', whiteSpace: 'pre-line' }}>
                  {tr.receiptSealText}
                </div>
              </div>
            </div>

            {/* Print Action Buttons (Hidden when printing) */}
            <div className="no-print" style={{ display: 'flex', gap: 10, justifyContent: 'center', borderTop: '1px solid var(--border)', paddingTop: '1.25rem', marginTop: '1.5rem' }}>
              <button
                onClick={() => window.print()}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0.7rem 1.75rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem' }}
              >
                <Printer size={16} /> {tr.btnPrintReceipt}
              </button>
              <button
                onClick={() => setSelectedReceipt(null)}
                style={{ padding: '0.7rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem' }}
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
