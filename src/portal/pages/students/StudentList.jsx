import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useStudents } from '../../hooks/useStudents';
import { useLanguage } from '../../../context/LanguageContext';
import EmptyState from '../../components/EmptyState';
import {
  Search, Plus, User, Phone, Mail, Globe, Filter, Eye, Trash2,
  CheckCircle, XCircle, Clock, AlertTriangle, MessageCircle,
  BookOpen, CreditCard, ChevronRight, Download, Printer,
  UserCheck, ShieldAlert, Award, Calendar, RefreshCw, X, ArrowUpRight, Check, RotateCcw
} from 'lucide-react';
import { ABSENCE_LIMIT } from '../../utils/attendanceEngine';
import { resolveStudentPrice, parseGroupPricing } from '../../utils/groupPricingEngine';

const LANG_COLORS = {
  english: '#3b82f6',
  french:  '#8b5cf6',
  german:  '#f59e0b',
  spanish: '#ec4899',
  italian: '#10b981',
};

const LANG_LABELS = {
  english: { ar: 'الإنجليزية', en: 'English', fr: 'Anglais' },
  french:  { ar: 'الفرنسية',  en: 'French',  fr: 'Français' },
  german:  { ar: 'الألمانية',  en: 'German',  fr: 'Allemand' },
  spanish: { ar: 'الإسبانية',  en: 'Spanish', fr: 'Espagnol' },
  italian: { ar: 'الإيطالية',  en: 'Italian', fr: 'Italien' },
};

const STATUS_CONFIG = {
  active:    { label: { ar: 'نشط', en: 'Active', fr: 'Actif' }, color: '#16a34a', bg: 'rgba(22,163,74,0.1)' },
  inactive:  { label: { ar: 'غير نشط', en: 'Inactive', fr: 'Inactif' }, color: '#dc2626', bg: 'rgba(220,38,38,0.1)' },
  graduated: { label: { ar: 'متخرج', en: 'Graduated', fr: 'Diplômé' }, color: '#2563eb', bg: 'rgba(37,99,235,0.1)' },
  suspended: { label: { ar: 'موقوف', en: 'Suspended', fr: 'Suspendu' }, color: '#d97706', bg: 'rgba(217,119,6,0.1)' },
};

export default function StudentList() {
  const { isAdmin, isReceptionist, profile, isTeacher, role } = useAuth();
  const userIsTeacher = isTeacher || role === 'teacher' || profile?.role === 'teacher';
  const canViewFinances = !userIsTeacher && (isAdmin || isReceptionist || profile?.role === 'accountant');
  const canViewPhoneNumbers = !userIsTeacher;
  const { language, isRtl } = useLanguage();
  const navigate = useNavigate();

  const { students: hookStudents, openGroups: hookOpenGroups, loading: hookLoading, reload, quickEnroll: hookQuickEnroll, removeStudent } = useStudents();

  // Filters state
  const [search, setSearch] = useState('');
  const [filterLang, setFilterLang] = useState('');
  const [filterPayment, setFilterPayment] = useState('');
  const [filterAttendance, setFilterAttendance] = useState('');
  const [filterEnrollment, setFilterEnrollment] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Quick WhatsApp Modal state
  const [waModalStudent, setWaModalStudent] = useState(null);
  const [waTemplate, setWaTemplate] = useState('reminder');
  const [waCustomText, setWaCustomText] = useState('');

  // Quick Enroll Modal state
  const [enrollModalStudent, setEnrollModalStudent] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [enrollPayStatus, setEnrollPayStatus] = useState('paid');
  const [enrollAmountPaid, setEnrollAmountPaid] = useState('');
  const [enrollDueDate, setEnrollDueDate] = useState('');
  const [enrolling, setEnrolling] = useState(false);

  // Pagination
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 25;

  const students   = hookStudents;
  const openGroups = hookOpenGroups;
  const loading    = hookLoading;

  async function loadData() { return reload(); }

  // Compute student summary statistics
  const summaryStats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    let totalEnrolled = 0;
    let overdueCount = 0;
    let totalDueAmount = 0;
    let attendanceWarningCount = 0;
    let disqualifiedCount = 0;

    students.forEach(s => {
      const ens = (s.course_enrollments || []).filter(e => e.status !== 'refunded' && e.status !== 'cancelled');
      if (ens.length > 0) totalEnrolled++;

      let hasOverdue = false;
      let hasWarning = false;
      let hasDisqualified = false;

      ens.forEach(e => {
        const bal = parseFloat(e.remaining_balance) || 0;
        if (bal > 0) {
          totalDueAmount += bal;
          if (e.payment_due_date && e.payment_due_date <= today) {
            hasOverdue = true;
          } else if (e.payment_status === 'unpaid') {
            hasOverdue = true;
          }
        }
        const abs = parseInt(e.absence_count, 10) || 0;
        if (abs >= ABSENCE_LIMIT) {
          hasDisqualified = true;
        } else if (abs === ABSENCE_LIMIT - 1) {
          hasWarning = true;
        }
      });

      if (hasOverdue) overdueCount++;
      if (hasWarning) attendanceWarningCount++;
      if (hasDisqualified) disqualifiedCount++;
    });

    return {
      total: students.length,
      enrolled: totalEnrolled,
      notEnrolled: students.length - totalEnrolled,
      overdue: overdueCount,
      totalDueAmount,
      warnings: attendanceWarningCount,
      disqualified: disqualifiedCount,
    };
  }, [students]);

  // Client-side filtering
  const filteredStudents = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const q = search.trim().toLowerCase();

    return students.filter(s => {
      // 1. Text Search
      if (q) {
        const nameMatch = s.student_name?.toLowerCase().includes(q);
        const phoneMatch = s.phone?.includes(q);
        const emailMatch = s.email?.toLowerCase().includes(q);
        const guardianMatch = s.guardian_name?.toLowerCase().includes(q) || s.guardian_phone?.includes(q);
        const courseMatch = s.course_enrollments?.some(e =>
          e.course_groups?.courses?.title_ar?.toLowerCase().includes(q) ||
          e.course_groups?.courses?.title_en?.toLowerCase().includes(q) ||
          e.course_groups?.group_name?.toLowerCase().includes(q)
        );
        if (!nameMatch && !phoneMatch && !emailMatch && !guardianMatch && !courseMatch) {
          return false;
        }
      }

      // 2. Language Filter
      if (filterLang && s.target_language !== filterLang) return false;

      // 3. Status Filter
      if (filterStatus && s.status !== filterStatus) return false;

      // 4. Enrollment Filter
      const ens = s.course_enrollments || [];
      const activeEnrollments = ens.filter(e => e.status !== 'refunded' && e.status !== 'cancelled');
      const refundedEnrollments = ens.filter(e => e.status === 'refunded' || e.payment_status === 'refunded');

      if (filterEnrollment === 'enrolled' && activeEnrollments.length === 0) return false;
      if (filterEnrollment === 'not_enrolled' && activeEnrollments.length > 0) return false;

      // 5. Payment Status Filter
      if (filterPayment) {
        let studentPayStatus = 'none';

        if (activeEnrollments.length > 0) {
          let hasOverdue = false;
          let hasDeferred = false;
          let hasPartial = false;
          let allPaid = true;

          activeEnrollments.forEach(e => {
            const bal = parseFloat(e.remaining_balance) || 0;
            if (bal > 0) {
              allPaid = false;
              if (e.payment_due_date && e.payment_due_date <= today) {
                hasOverdue = true;
              } else if (e.payment_due_date && e.payment_due_date > today) {
                hasDeferred = true;
              } else if (e.payment_status === 'partial') {
                hasPartial = true;
              } else {
                hasOverdue = true;
              }
            } else if (e.payment_status !== 'paid') {
              allPaid = false;
            }
          });

          if (hasOverdue) studentPayStatus = 'overdue';
          else if (hasDeferred) studentPayStatus = 'deferred';
          else if (hasPartial) studentPayStatus = 'partial';
          else if (allPaid) studentPayStatus = 'paid';
        } else if (refundedEnrollments.length > 0) {
          studentPayStatus = 'refunded';
        }

        if (filterPayment === 'paid' && studentPayStatus !== 'paid') return false;
        if (filterPayment === 'overdue' && studentPayStatus !== 'overdue') return false;
        if (filterPayment === 'deferred' && studentPayStatus !== 'deferred') return false;
        if (filterPayment === 'due' && studentPayStatus !== 'partial' && studentPayStatus !== 'overdue') return false;
        if (filterPayment === 'refunded' && studentPayStatus !== 'refunded') return false;
      }

      // 6. Attendance Filter
      if (filterAttendance) {
        if (activeEnrollments.length === 0) return false;
        const maxAbs = Math.max(0, ...activeEnrollments.map(e => parseInt(e.absence_count, 10) || 0));
        const totalLate = activeEnrollments.reduce((sum, e) => sum + (parseInt(e.total_late_minutes, 10) || 0), 0);
        if (filterAttendance === 'regular' && maxAbs > 1) return false;
        if (filterAttendance === 'warning' && maxAbs !== ABSENCE_LIMIT - 1) return false;
        if (filterAttendance === 'disqualified' && maxAbs < ABSENCE_LIMIT) return false;
        if (filterAttendance === 'tardy' && totalLate === 0) return false;
      }

      return true;
    });
  }, [students, search, filterLang, filterStatus, filterEnrollment, filterPayment, filterAttendance]);

  // Paginated slice
  const paginatedStudents = useMemo(() => {
    return filteredStudents.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  }, [filteredStudents, page]);

  const currencyLabel = language === 'ar' ? 'د.ج' : 'DZD';
  const dateLocale = language === 'ar' ? 'ar-DZ' : language === 'fr' ? 'fr-FR' : 'en-US';

  async function handleDelete(id, name) {
    const confirmMsg = language === 'en'
      ? `Are you sure you want to delete student "${name}"?`
      : language === 'fr'
      ? `Êtes-vous sûr de vouloir supprimer l'étudiant "${name}" ?`
      : `هل أنت متأكد من حذف الطالب "${name}"؟`;
    if (!window.confirm(confirmMsg)) return;
    try {
      await removeStudent(id);
    } catch (err) {
      alert(err.message || (language === 'en' ? 'Error deleting student' : language === 'fr' ? 'Erreur de suppression de l\'étudiant' : 'خطأ أثناء حذف الطالب'));
    }
  }

  // Handle Quick Enroll
  async function handleQuickEnroll() {
    if (enrolling || !enrollModalStudent || !selectedGroup) return;
    setEnrolling(true);
    try {
      const group = openGroups.find(g => g.id === selectedGroup);
      const priceInfo = resolveStudentPrice(group, group?.courses, enrollModalStudent.date_of_birth, language || 'ar');
      const studentPrice = priceInfo.applicablePrice;
      let paid = 0;
      let due = null;

      if (enrollPayStatus === 'paid') {
        paid = parseFloat(enrollAmountPaid) || studentPrice;
      } else if (enrollPayStatus === 'partial') {
        paid = parseFloat(enrollAmountPaid) || 0;
        due = enrollDueDate || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
      } else {
        paid = 0;
        due = enrollDueDate || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
      }

      const remaining = Math.max(0, studentPrice - paid);
      const receiptNo = paid > 0 ? `REC-${Date.now().toString().slice(-6)}` : null;

      const tierNote = language === 'en'
        ? `[Price Tier: ${priceInfo.tierLabel} - ${studentPrice.toLocaleString()} ${currencyLabel}]`
        : language === 'fr'
        ? `[Tarif: ${priceInfo.tierLabel} - ${studentPrice.toLocaleString()} ${currencyLabel}]`
        : `[فئة السعر: ${priceInfo.tierLabel} - ${studentPrice.toLocaleString()} ${group?.currency || 'د.ج'}]`;

      const enrollPayload = {
        student_name: enrollModalStudent.student_name,
        student_phone: enrollModalStudent.phone,
        guardian_name: enrollModalStudent.guardian_name || '',
        guardian_phone: enrollModalStudent.guardian_phone || '',
        status: 'confirmed',
        payment_status: enrollPayStatus,
        payment_due_date: due,
        amount_paid: paid,
        remaining_balance: remaining,
        receipt_number: receiptNo,
        notes: tierNote,
        enrolled_by: profile?.full_name || (language === 'en' ? 'Reception Desk' : language === 'fr' ? 'Réception' : 'موظف الاستقبال'),
      };

      let paymentPayload = null;
      if (paid > 0) {
        const courseTitle = (language === 'en' ? (group?.courses?.title_en || group?.courses?.title_ar) : group?.courses?.title_ar) || (language === 'en' ? 'Course' : 'الكورس');
        paymentPayload = {
          receipt_number: receiptNo,
          student_id: enrollModalStudent.id,
          student_name: enrollModalStudent.student_name,
          student_phone: enrollModalStudent.phone,
          course_name: `${courseTitle} - ${group?.group_name || ''}`,
          total_fee: studentPrice,
          amount_paid: paid,
          remaining_balance: remaining,
          payment_method: 'cash',
          notes: language === 'en'
            ? `Quick enrollment from student list (${priceInfo.tierLabel})`
            : language === 'fr'
            ? `Inscription rapide depuis la liste (${priceInfo.tierLabel})`
            : `تسجيل سريع من قائمة الطلاب (${priceInfo.tierLabel})`,
          received_by: profile?.full_name || (language === 'en' ? 'Reception Desk' : language === 'fr' ? 'Réception' : 'موظف الاستقبال'),
        };
      }

      const newGroupCount = (group?.enrolled_count || 0) + 1;

      await hookQuickEnroll(enrollModalStudent.id, selectedGroup, enrollPayload, paymentPayload, newGroupCount);

      setEnrollModalStudent(null);
      setSelectedGroup('');
      setEnrollAmountPaid('');
      setEnrollDueDate('');
    } catch (err) {
      alert(err.message || (language === 'en' ? 'Error enrolling student in group' : language === 'fr' ? 'Erreur lors de l\'inscription de l\'étudiant' : 'خطأ أثناء تسجيل الطالب في المجموعة'));
    } finally {
      setEnrolling(false);
    }
  }

  // Generate WhatsApp text based on template
  function getWhatsAppMessage(student) {
    if (waCustomText) return waCustomText;
    const ens = student.course_enrollments || [];
    const activeEn = ens[0];
    const courseTitle = language === 'en'
      ? (activeEn?.course_groups?.courses?.title_en || activeEn?.course_groups?.courses?.title_ar || 'Academic Course')
      : language === 'fr'
      ? (activeEn?.course_groups?.courses?.title_fr || activeEn?.course_groups?.courses?.title_en || activeEn?.course_groups?.courses?.title_ar || 'Cours Académique')
      : (activeEn?.course_groups?.courses?.title_ar || 'الكورس الأكاديمي');
    const remaining = activeEn ? (parseFloat(activeEn.remaining_balance) || 0) : 0;
    const dueDate = activeEn?.payment_due_date || '';
    const absences = activeEn ? (parseInt(activeEn.absence_count, 10) || 0) : 0;

    if (language === 'en') {
      if (waTemplate === 'reminder') {
        return `Hello ${student.student_name}, this is a reminder from Harrington House Academy regarding an outstanding payment of ${remaining.toLocaleString()} DZD for the course "${courseTitle}" ${dueDate ? `(Due date: ${dueDate})` : ''}. Please arrange to settle it at your earliest convenience. Thank you!`;
      }
      if (waTemplate === 'attendance') {
        return `Hello ${student.student_name}, this is an attendance notice from Harrington House Academy administration: your recorded absences for "${courseTitle}" have reached ${absences} of the 3-day maximum limit. Please ensure consistent attendance to remain eligible for your certificate.`;
      }
      return `Hello ${student.student_name}, we are reaching out from Harrington House Language Academy regarding your studies. Please let us know if we can assist you with anything!`;
    }

    if (language === 'fr') {
      if (waTemplate === 'reminder') {
        return `Bonjour ${student.student_name}, nous vous rappelons de la part de Harrington House Academy qu'un versement de ${remaining.toLocaleString()} DZD est dû pour le cours "${courseTitle}" ${dueDate ? `(Échéance : ${dueDate})` : ''}. Merci de bien vouloir régulariser votre solde.`;
      }
      if (waTemplate === 'attendance') {
        return `Bonjour ${student.student_name}, l'administration de Harrington House Academy vous informe que vos absences pour "${courseTitle}" ont atteint ${absences} sur un maximum de 3 jours. Merci de respecter vos cours pour conserver votre droit au certificat.`;
      }
      return `Bonjour ${student.student_name}, nous vous contactons de la part de Harrington House Academy concernant vos études. N'hésitez pas si vous avez des questions !`;
    }

    if (waTemplate === 'reminder') {
      return `مرحباً ${student.student_name}، نود تذكيرك من أكاديمية Harrington House بأن هناك دفعة مستحقة بقيمة ${remaining.toLocaleString()} د.ج لكورس "${courseTitle}" ${dueDate ? `(تاريخ الاستحقاق: ${dueDate})` : ''}. يرجى التنسيق لتسديدها. نشكر تعاونك!`;
    }
    if (waTemplate === 'attendance') {
      return `مرحباً ${student.student_name}، نود إحاطتك من إدارة أكاديمية Harrington House بأن عدد أيام غيابك المسجلة في كورس "${courseTitle}" بلغت ${absences} من أصل 3 أيام كحد أقصى. يرجى الحرص على الالتزام بالجلسات تفادياً للحرمان من الشهادة.`;
    }
    return `مرحباً ${student.student_name}، نتواصل معك من أكاديمية Harrington House للغات بخصوص دراستك معنا. هل يمكننا مساعدتك بأي استفسار؟`;
  }

  function handleSendWhatsApp(student) {
    const rawPhone = student.phone?.replace(/[^0-9]/g, '') || '';
    if (!rawPhone) {
      alert(language === 'en' ? 'No valid phone number for this student' : language === 'fr' ? 'Aucun numéro de téléphone valide pour cet étudiant' : 'لا يوجد رقم هاتف صالح لهذا الطالب');
      return;
    }
    // format international for Algeria (+213) if starting with 0
    let intlPhone = rawPhone;
    if (rawPhone.startsWith('0')) intlPhone = '213' + rawPhone.slice(1);
    else if (!rawPhone.startsWith('213') && rawPhone.length === 9) intlPhone = '213' + rawPhone;

    const text = getWhatsAppMessage(student);
    const url = `https://wa.me/${intlPhone}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
    setWaModalStudent(null);
  }

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div style={{
      padding: '2rem',
      direction: isRtl ? 'rtl' : 'ltr',
      textAlign: isRtl ? 'right' : 'left',
      fontFamily: "'Cairo','Segoe UI',sans-serif",
      color: 'var(--ink)',
      minHeight: '100%',
    }}>
      {/* Print-specific style */}
      <style>{`
        @media print {
          body { background: #fff !important; color: #000 !important; }
          header, aside, .no-print, button, input, select { display: none !important; }
          .print-header { display: block !important; margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 10px; }
          table { width: 100% !important; border: 1px solid #ddd !important; }
          th, td { border: 1px solid #ddd !important; padding: 6px 8px !important; font-size: 11px !important; }
        }
        .print-header { display: none; }
      `}</style>

      {/* Print only header */}
      <div className="print-header">
        <h2 style={{ margin: 0 }}>
          {language === 'en' ? 'Harrington House — Student Academic Roster' : language === 'fr' ? 'Harrington House — Relevé Académique des Étudiants' : 'Harrington House — كشف بيانات الطلاب الأكاديمي'}
        </h2>
        <p style={{ margin: '4px 0', fontSize: '0.85rem' }}>
          {language === 'en' ? 'Extraction Date: ' : language === 'fr' ? 'Date d\'extraction : ' : 'تاريخ الاستخراج: '}
          {new Date().toLocaleDateString(dateLocale)}
        </p>
      </div>

      {/* Main Page Header */}
      <div className="no-print" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '1.75rem',
        flexWrap: 'wrap',
        gap: '1rem',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 style={{ margin: 0, fontSize: '1.65rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
              {language === 'en' ? 'Student Roster & Academic Status' : language === 'fr' ? 'Liste des Étudiants et Suivi' : 'قائمة الطلاب والمتابعة الشاملة'}
            </h1>
            <span style={{
              background: 'var(--navy)',
              color: 'var(--gold)',
              fontSize: '0.75rem',
              fontWeight: 800,
              padding: '2px 10px',
              borderRadius: 100,
              letterSpacing: '0.02em',
            }}>
              {filteredStudents.length} {language === 'en' ? 'students' : language === 'fr' ? 'étudiants' : 'طالب'}
            </span>
          </div>
          <p style={{ color: 'var(--ink-muted)', margin: '6px 0 0', fontSize: '0.88rem' }}>
            {language === 'en'
              ? 'Complete overview of student enrollments, payment health, attendance compliance, and direct contact.'
              : language === 'fr'
              ? 'Aperçu complet des inscriptions, état des paiements, assiduité et contact direct.'
              : 'متابعة مباشرة لكورسات الطلاب، مستحقات الدفع والديون، نسبة الحضور والغياب، مع قنوات تواصل سريعة.'}
          </p>
        </div>

        {/* Top Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            onClick={() => window.print()}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'var(--white)', border: '1px solid var(--border)',
              borderRadius: 10, color: 'var(--navy)', fontWeight: 600, fontSize: '0.85rem',
              padding: '0.65rem 1rem', cursor: 'pointer', fontFamily: 'inherit',
              boxShadow: 'var(--shadow-sm)', transition: 'all 0.15s',
            }}
            title={language === 'en' ? 'Print Student Roster' : language === 'fr' ? 'Imprimer la liste des étudiants' : 'طباعة كشف الطلاب'}
          >
            <Printer size={16} />
            <span>{language === 'en' ? 'Print Roster' : language === 'fr' ? 'Imprimer' : 'طباعة الكشف'}</span>
          </button>

          <button
            onClick={loadData}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'var(--white)', border: '1px solid var(--border)',
              borderRadius: 10, color: 'var(--ink-muted)', fontWeight: 600, fontSize: '0.85rem',
              padding: '0.65rem 0.9rem', cursor: 'pointer', fontFamily: 'inherit',
              boxShadow: 'var(--shadow-sm)',
            }}
            title={language === 'en' ? 'Refresh Data' : language === 'fr' ? 'Actualiser les données' : 'تحديث البيانات'}
          >
            <RefreshCw size={15} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
          </button>

          {(isAdmin || isReceptionist) && (
            <button
              id="add-student-btn"
              onClick={() => navigate('/portal/students/add')}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: 'linear-gradient(135deg, #c4952a, #d4a835)',
                border: 'none', borderRadius: 10, color: '#001326',
                fontWeight: 700, fontSize: '0.9rem', padding: '0.65rem 1.3rem',
                cursor: 'pointer', fontFamily: 'inherit',
                boxShadow: '0 4px 14px rgba(196,149,42,0.3)',
              }}
            >
              <Plus size={18} />
              {language === 'en' ? 'Register New Student' : language === 'fr' ? 'Ajouter un étudiant' : 'تسجيل طالب جديد'}
            </button>
          )}
        </div>
      </div>

      {/* KPI Highlights Bar */}
      <div className="no-print" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '1rem',
        marginBottom: '1.75rem',
      }}>
        {/* Card 1: Total Registered */}
        <div style={{
          background: 'var(--white)', border: '1px solid var(--border)',
          borderRadius: 14, padding: '1.15rem 1.25rem',
          boxShadow: 'var(--shadow-sm)', display: 'flex', alignItems: 'center', gap: 14,
        }}>
          <div style={{
            width: 46, height: 46, borderRadius: 12,
            background: 'rgba(10,25,47,0.06)', border: '1px solid rgba(10,25,47,0.1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--navy)', flexShrink: 0,
          }}>
            <User size={22} />
          </div>
          <div>
            <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
              {language === 'en' ? 'Total Registered Students' : language === 'fr' ? 'Total étudiants inscrits' : 'إجمالي الطلاب المسجلين'}
            </span>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--navy)', lineHeight: 1.2, marginTop: 2 }}>
              {summaryStats.total}
            </div>
          </div>
        </div>

        {/* Card 2: Enrolled in Courses */}
        <div style={{
          background: 'var(--white)', border: '1px solid var(--border)',
          borderRadius: 14, padding: '1.15rem 1.25rem',
          boxShadow: 'var(--shadow-sm)', display: 'flex', alignItems: 'center', gap: 14,
        }}>
          <div style={{
            width: 46, height: 46, borderRadius: 12,
            background: 'rgba(22,163,74,0.08)', border: '1px solid rgba(22,163,74,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#16a34a', flexShrink: 0,
          }}>
            <BookOpen size={22} />
          </div>
          <div>
            <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
              {language === 'en' ? 'Active in Groups & Courses' : language === 'fr' ? 'Actifs en groupes et cours' : 'النشطون في مجموعات وكورسات'}
            </span>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#16a34a', lineHeight: 1.2, marginTop: 2 }}>
              {summaryStats.enrolled}
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)', [isRtl ? 'marginRight' : 'marginLeft']: 6 }}>
                ({summaryStats.notEnrolled} {language === 'en' ? 'not enrolled yet' : language === 'fr' ? 'non inscrits' : 'غير مسجل بعد'})
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Payments Overdue / Due (Finances only) */}
        {canViewFinances && (
          <div style={{
            background: 'var(--white)', border: '1px solid var(--border)',
            borderRadius: 14, padding: '1.15rem 1.25rem',
            boxShadow: 'var(--shadow-sm)', display: 'flex', alignItems: 'center', gap: 14,
          }}>
            <div style={{
              width: 46, height: 46, borderRadius: 12,
              background: summaryStats.overdue > 0 ? 'rgba(239,68,68,0.1)' : 'rgba(217,119,6,0.1)',
              border: summaryStats.overdue > 0 ? '1px solid rgba(239,68,68,0.25)' : '1px solid rgba(217,119,6,0.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: summaryStats.overdue > 0 ? '#ef4444' : '#d97706', flexShrink: 0,
            }}>
              <CreditCard size={22} />
            </div>
            <div>
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
                {language === 'en' ? 'Due & Overdue Payments' : language === 'fr' ? 'Paiements échus & dus' : 'دفعات مستحقة ومتأخرات'}
              </span>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: summaryStats.overdue > 0 ? '#ef4444' : 'var(--navy)', lineHeight: 1.2, marginTop: 2 }}>
                {summaryStats.overdue}
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#ef4444', [isRtl ? 'marginRight' : 'marginLeft']: 6 }}>
                  ({summaryStats.totalDueAmount.toLocaleString()} {currencyLabel})
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Card 4: Attendance Warnings (2 or >=3 absences) */}
        <div style={{
          background: 'var(--white)', border: '1px solid var(--border)',
          borderRadius: 14, padding: '1.15rem 1.25rem',
          boxShadow: 'var(--shadow-sm)', display: 'flex', alignItems: 'center', gap: 14,
        }}>
          <div style={{
            width: 46, height: 46, borderRadius: 12,
            background: (summaryStats.warnings > 0 || summaryStats.disqualified > 0) ? 'rgba(239,68,68,0.1)' : 'rgba(100,116,139,0.08)',
            border: (summaryStats.warnings > 0 || summaryStats.disqualified > 0) ? '1px solid rgba(239,68,68,0.25)' : '1px solid rgba(100,116,139,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: (summaryStats.warnings > 0 || summaryStats.disqualified > 0) ? '#ef4444' : '#64748b', flexShrink: 0,
          }}>
            <ShieldAlert size={22} />
          </div>
          <div>
            <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
              {language === 'en' ? 'Absence Warnings & Exclusions (Max 3)' : language === 'fr' ? 'Avertissements & exclusions (Max 3)' : 'إنذارات وحرمان الغياب (حد 3)'}
            </span>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: summaryStats.disqualified > 0 ? '#ef4444' : (summaryStats.warnings > 0 ? '#d97706' : 'var(--navy)'), lineHeight: 1.2, marginTop: 2 }}>
              {summaryStats.warnings + summaryStats.disqualified}
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', [isRtl ? 'marginRight' : 'marginLeft']: 6 }}>
                {language === 'en'
                  ? `(${summaryStats.warnings} warning${summaryStats.warnings === 1 ? '' : 's'} | ${summaryStats.disqualified} excluded)`
                  : language === 'fr'
                  ? `(${summaryStats.warnings} avert. | ${summaryStats.disqualified} exclu${summaryStats.disqualified === 1 ? '' : 's'})`
                  : `(${summaryStats.warnings} إنذار | ${summaryStats.disqualified} محروم)`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Comprehensive Filter Toolbar */}
      <div className="no-print" style={{
        background: 'var(--white)', border: '1px solid var(--border)',
        borderRadius: 14, padding: '1.15rem 1.25rem', marginBottom: '1.5rem',
        display: 'flex', gap: '0.85rem', flexWrap: 'wrap', alignItems: 'center',
        boxShadow: 'var(--shadow-sm)',
      }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: '1 1 240px', minWidth: 220 }}>
          <Search size={16} style={{
            position: 'absolute',
            right: isRtl ? 12 : 'auto',
            left: isRtl ? 'auto' : 12,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--ink-light)',
          }} />
          <input
            id="student-search"
            type="text"
            placeholder={
              language === 'en'
                ? 'Search by name, phone, course, guardian...'
                : language === 'fr'
                ? 'Recherche par nom, tél, cours, tuteur...'
                : 'بحث بالاسم، الهاتف، الكورس، المجموعة، أو ولي الأمر...'
            }
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(0); }}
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
          {search && (
            <button
              onClick={() => setSearch('')}
              style={{
                position: 'absolute',
                left: isRtl ? 10 : 'auto',
                right: isRtl ? 'auto' : 10,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--ink-muted)', padding: 0,
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filter: Enrollment Status */}
        <select
          value={filterEnrollment}
          onChange={e => { setFilterEnrollment(e.target.value); setPage(0); }}
          style={{
            padding: '0.65rem 0.9rem', background: 'var(--cream)',
            border: '1px solid var(--border)', borderRadius: 8,
            color: filterEnrollment ? 'var(--navy)' : 'var(--ink)',
            fontWeight: filterEnrollment ? 700 : 500,
            fontSize: '0.85rem', cursor: 'pointer', outline: 'none', fontFamily: 'inherit',
          }}
        >
          <option value="">{language === 'en' ? 'All Enrollment Statuses' : language === 'fr' ? 'Tous les statuts d\'inscription' : 'كل حالات التسجيل (المسجلون وغيرهم)'}</option>
          <option value="enrolled">{language === 'en' ? '🎓 Currently Enrolled' : language === 'fr' ? '🎓 Actuellement inscrit' : '🎓 مسجل في كورس حالياً'}</option>
          <option value="not_enrolled">{language === 'en' ? '⚪ Not Enrolled Yet' : language === 'fr' ? '⚪ Pas encore inscrit' : '⚪ غير مسجل في أي كورس بعد'}</option>
        </select>

        {/* Filter: Payment Health (Finances only) */}
        {canViewFinances && (
          <select
            value={filterPayment}
            onChange={e => { setFilterPayment(e.target.value); setPage(0); }}
            style={{
              padding: '0.65rem 0.9rem', background: 'var(--cream)',
              border: '1px solid var(--border)', borderRadius: 8,
              color: filterPayment ? 'var(--navy)' : 'var(--ink)',
              fontWeight: filterPayment ? 700 : 500,
              fontSize: '0.85rem', cursor: 'pointer', outline: 'none', fontFamily: 'inherit',
            }}
          >
            <option value="">{language === 'en' ? 'All Financial Statuses' : language === 'fr' ? 'Tous les statuts financiers' : 'كل الأوضاع المالية'}</option>
            <option value="paid">{language === 'en' ? '🟢 Fully Paid' : language === 'fr' ? '🟢 Totalement réglé' : '🟢 مسدد بالكامل (خالص)'}</option>
            <option value="due">{language === 'en' ? '🟡 Balance Due / Partial' : language === 'fr' ? '🟡 Solde restant / Partiel' : '🟡 عليه رصيد متبقٍ / دفع جزئي'}</option>
            <option value="overdue">{language === 'en' ? '🔴 Overdue Payments' : language === 'fr' ? '🔴 Paiements en retard' : '🔴 متأخرات مالية مستحقة الآن'}</option>
            <option value="deferred">{language === 'en' ? '🟠 Deferred (Upcoming)' : language === 'fr' ? '🟠 Paiements différés' : '🟠 دفعات مؤجلة بتاريخ لاحق'}</option>
            <option value="refunded">{language === 'en' ? '↩️ Fully Refunded' : language === 'fr' ? '↩️ Intégralement remboursé' : '↩️ مسترد بالكامل'}</option>
          </select>
        )}

        {/* Filter: Attendance & Disciplinary Health */}
        <select
          value={filterAttendance}
          onChange={e => { setFilterAttendance(e.target.value); setPage(0); }}
          style={{
            padding: '0.65rem 0.9rem', background: 'var(--cream)',
            border: '1px solid var(--border)', borderRadius: 8,
            color: filterAttendance ? 'var(--navy)' : 'var(--ink)',
            fontWeight: filterAttendance ? 700 : 500,
            fontSize: '0.85rem', cursor: 'pointer', outline: 'none', fontFamily: 'inherit',
          }}
        >
          <option value="">{language === 'en' ? 'All Attendance Statuses' : language === 'fr' ? 'Tous les statuts d\'assiduité' : 'كل حالات الحضور والغياب'}</option>
          <option value="regular">{language === 'en' ? '🟢 Regular (0-1 absence)' : language === 'fr' ? '🟢 Régulier (0-1 absence)' : '🟢 منتظم (0-1 غياب)'}</option>
          <option value="warning">{language === 'en' ? '⚠️ Final Warning (2 absences)' : language === 'fr' ? '⚠️ Dernier avertissement (2 abs)' : '⚠️ إنذار أخير (2 غياب - خطر)'}</option>
          <option value="disqualified">{language === 'en' ? '❌ Excluded from Certificate (3+)' : language === 'fr' ? '❌ Exclu du certificat (3+ abs)' : '❌ محروم من الشهادة (3+ غياب)'}</option>
          <option value="tardy">{language === 'en' ? '⏱️ Has Recorded Tardiness' : language === 'fr' ? '⏱️ Retards enregistrés' : '⏱️ لديه تأخير مسجل بالدقائق'}</option>
        </select>

        {/* Filter: Target Language */}
        <select
          value={filterLang}
          onChange={e => { setFilterLang(e.target.value); setPage(0); }}
          style={{
            padding: '0.65rem 0.9rem', background: 'var(--cream)',
            border: '1px solid var(--border)', borderRadius: 8,
            color: filterLang ? 'var(--navy)' : 'var(--ink)',
            fontWeight: filterLang ? 700 : 500,
            fontSize: '0.85rem', cursor: 'pointer', outline: 'none', fontFamily: 'inherit',
          }}
        >
          <option value="">{language === 'en' ? 'All Target Languages' : language === 'fr' ? 'Toutes les langues cibles' : 'كل اللغات المستهدفة'}</option>
          <option value="english">🇬🇧 {LANG_LABELS.english[language] || LANG_LABELS.english.ar}</option>
          <option value="french">🇫🇷 {LANG_LABELS.french[language] || LANG_LABELS.french.ar}</option>
          <option value="german">🇩🇪 {LANG_LABELS.german[language] || LANG_LABELS.german.ar}</option>
          <option value="spanish">🇪🇸 {LANG_LABELS.spanish[language] || LANG_LABELS.spanish.ar}</option>
        </select>

        {/* Filter: Account Status */}
        <select
          value={filterStatus}
          onChange={e => { setFilterStatus(e.target.value); setPage(0); }}
          style={{
            padding: '0.65rem 0.9rem', background: 'var(--cream)',
            border: '1px solid var(--border)', borderRadius: 8,
            color: filterStatus ? 'var(--navy)' : 'var(--ink)',
            fontWeight: filterStatus ? 700 : 500,
            fontSize: '0.85rem', cursor: 'pointer', outline: 'none', fontFamily: 'inherit',
          }}
        >
          <option value="">{language === 'en' ? 'All Account Statuses' : language === 'fr' ? 'Tous les statuts' : 'كل الحالات'}</option>
          <option value="active">{STATUS_CONFIG.active.label[language] || STATUS_CONFIG.active.label.ar}</option>
          <option value="inactive">{STATUS_CONFIG.inactive.label[language] || STATUS_CONFIG.inactive.label.ar}</option>
          <option value="graduated">{STATUS_CONFIG.graduated.label[language] || STATUS_CONFIG.graduated.label.ar}</option>
          <option value="suspended">{STATUS_CONFIG.suspended.label[language] || STATUS_CONFIG.suspended.label.ar}</option>
        </select>

        {/* Clear Filters Button */}
        {(search || filterLang || filterPayment || filterAttendance || filterEnrollment || filterStatus) && (
          <button
            onClick={() => {
              setSearch('');
              setFilterLang('');
              setFilterPayment('');
              setFilterAttendance('');
              setFilterEnrollment('');
              setFilterStatus('');
              setPage(0);
            }}
            style={{
              padding: '0.65rem 0.9rem', background: 'rgba(239,68,68,0.08)',
              border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8,
              color: '#ef4444', fontWeight: 600, fontSize: '0.82rem',
              cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 4,
            }}
          >
            <X size={14} /> {language === 'en' ? 'Clear Filters' : language === 'fr' ? 'Effacer les filtres' : 'مسح الفلاتر'}
          </button>
        )}
      </div>

      {/* Main Student Table */}
      <div style={{
        background: 'var(--white)', border: '1px solid var(--border)',
        borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)'
      }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '5rem 2rem', color: 'var(--ink-light)' }}>
            <RefreshCw size={28} style={{ animation: 'spin 1s linear infinite', marginBottom: 10, display: 'inline-block' }} />
            <p style={{ margin: 0, fontWeight: 600 }}>
              {language === 'en' ? 'Loading student records, courses, and balances...' : language === 'fr' ? 'Chargement des étudiants, cours et soldes...' : 'جاري تحميل بيانات الطلاب والكورسات والمستحقات...'}
            </p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <EmptyState
            title={language === 'en' ? 'No students found' : language === 'fr' ? 'Aucun étudiant trouvé' : 'لم يتم العثور على أي طالب'}
            description={search || filterPayment || filterAttendance || filterLang || filterEnrollment || filterStatus
              ? (language === 'en'
                  ? 'No results match the selected filters. Try changing your search query or resetting filters.'
                  : language === 'fr'
                  ? 'Aucun résultat ne correspond aux filtres sélectionnés. Essayez de modifier la recherche ou de réinitialiser.'
                  : 'لا توجد نتائج تطابق الفلاتر المحددة حالياً. جرب تغيير كلمة البحث أو إعادة تعيين الفلاتر.')
              : (language === 'en'
                  ? 'No students are currently registered in the academy.'
                  : language === 'fr'
                  ? 'Aucun étudiant n\'est actuellement inscrit à l\'académie.'
                  : 'لا يوجد طلاب مسجلون حالياً في الأكاديمية.')}
            icon={User}
            actionLabel={language === 'en' ? 'Register New Student' : language === 'fr' ? 'Ajouter un étudiant' : 'تسجيل طالب جديد'}
            onAction={() => navigate('/portal/students/add')}
          />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--cream)' }}>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                    {language === 'en' ? 'Student & Details' : language === 'fr' ? 'Étudiant & Détails' : 'الطالب والبيانات'}
                  </th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                    {language === 'en' ? 'Contact & Guardian' : language === 'fr' ? 'Contact & Tuteur' : 'التواصل والولي'}
                  </th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                    {language === 'en' ? 'Enrolled Course & Group' : language === 'fr' ? 'Cours & Groupe inscrits' : 'الكورس والمجموعة المسجل بها'}
                  </th>
                  {canViewFinances && (
                    <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                      {language === 'en' ? 'Financial Status & Payments' : language === 'fr' ? 'Statut financier & Paiements' : 'الوضع المالي والدفعات'}
                    </th>
                  )}
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                    {language === 'en' ? 'Attendance & Tardiness' : language === 'fr' ? 'Assiduité & Retards' : 'الحضور والغياب والتأخير'}
                  </th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                    {language === 'en' ? 'Language & Level' : language === 'fr' ? 'Langue & Niveau' : 'اللغة والمستوى'}
                  </th>
                  <th className="no-print" style={{ padding: '0.9rem 1rem', textAlign: 'center', color: 'var(--ink-muted)', fontWeight: 700, whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                    {language === 'en' ? 'Quick Actions' : language === 'fr' ? 'Actions rapides' : 'إجراءات سريعة'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedStudents.map(s => {
                  const enrollments = s.course_enrollments || [];
                  const activeEnrollments = enrollments.filter(e => e.status !== 'refunded' && e.status !== 'cancelled');
                  const refundedEnrollments = enrollments.filter(e => e.status === 'refunded' || e.payment_status === 'refunded');
                  const activeEn = activeEnrollments[0] || enrollments[0]; // primary enrollment
                  const st = STATUS_CONFIG[s.status] || STATUS_CONFIG.active;
                  const langColor = LANG_COLORS[s.target_language] || 'var(--gold)';

                  // Payment calculation
                  let payStatusType = 'none'; // 'paid' | 'overdue' | 'deferred' | 'partial' | 'refunded' | 'none'
                  let totalRemaining = 0;
                  let nextDueDate = null;

                  if (activeEnrollments.length > 0) {
                    let hasOverdue = false;
                    let hasDeferred = false;
                    let hasPartial = false;
                    let allPaid = true;

                    activeEnrollments.forEach(e => {
                      const bal = parseFloat(e.remaining_balance) || 0;
                      totalRemaining += bal;
                      if (bal > 0) {
                        allPaid = false;
                        if (e.payment_due_date && e.payment_due_date <= todayStr) {
                          hasOverdue = true;
                          nextDueDate = e.payment_due_date;
                        } else if (e.payment_due_date && e.payment_due_date > todayStr) {
                          hasDeferred = true;
                          nextDueDate = e.payment_due_date;
                        } else if (e.payment_status === 'partial') {
                          hasPartial = true;
                        } else {
                          hasOverdue = true;
                        }
                      } else if (e.payment_status !== 'paid') {
                        allPaid = false;
                      }
                    });

                    if (hasOverdue) payStatusType = 'overdue';
                    else if (hasDeferred) payStatusType = 'deferred';
                    else if (hasPartial) payStatusType = 'partial';
                    else if (allPaid) payStatusType = 'paid';
                  } else if (refundedEnrollments.length > 0) {
                    payStatusType = 'refunded';
                  }

                  // Attendance calculation
                  const maxAbsence = Math.max(0, ...activeEnrollments.map(e => parseInt(e.absence_count, 10) || 0));
                  const totalLateMinutes = activeEnrollments.reduce((sum, e) => sum + (parseInt(e.total_late_minutes, 10) || 0), 0);
                  const isDisqualified = activeEnrollments.length > 0 && maxAbsence >= ABSENCE_LIMIT;
                  const isWarning = activeEnrollments.length > 0 && maxAbsence === ABSENCE_LIMIT - 1;

                  return (
                    <tr
                      key={s.id}
                      style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(196,149,42,0.03)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      {/* 1. Student Identity */}
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
                            background: `${langColor}18`, border: `2px solid ${langColor}40`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: langColor, fontWeight: 800, fontSize: '0.9rem',
                          }}>
                            {s.student_name?.[0]?.toUpperCase() || '?'}
                          </div>
                          <div>
                            <div
                              onClick={() => navigate(`/portal/students/${s.id}`)}
                              style={{ fontWeight: 700, color: 'var(--navy)', cursor: 'pointer', fontSize: '0.92rem' }}
                              title={language === 'en' ? 'Open Full Profile' : language === 'fr' ? 'Voir le profil complet' : 'فتح الملف الشامل'}
                            >
                              {s.student_name}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                              {language === 'en' ? 'Registered: ' : language === 'fr' ? 'Inscrit le : ' : 'مسجل منذ: '}
                              {s.created_at ? new Date(s.created_at).toLocaleDateString(dateLocale) : '—'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 2. Contact & Guardian */}
                      <td style={{ padding: '0.9rem 1rem' }}>
                        {canViewPhoneNumbers ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontWeight: 600, color: 'var(--ink)', direction: 'ltr', fontSize: '0.85rem' }}>
                              {s.phone}
                            </span>
                            {/* Direct Call */}
                            <a
                              href={`tel:${s.phone}`}
                              style={{
                                width: 24, height: 24, borderRadius: 6,
                                background: 'var(--cream)', border: '1px solid var(--border)',
                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                color: 'var(--navy)', textDecoration: 'none',
                              }}
                              title={language === 'en' ? `Call ${s.student_name}` : language === 'fr' ? `Appeler ${s.student_name}` : `اتصال بـ ${s.student_name}`}
                            >
                              <Phone size={12} />
                            </a>
                            {/* Direct WhatsApp Modal */}
                            <button
                              onClick={() => {
                                setWaModalStudent(s);
                                setWaCustomText('');
                              }}
                              style={{
                                width: 24, height: 24, borderRadius: 6,
                                background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)',
                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                color: '#16a34a', cursor: 'pointer',
                              }}
                              title={language === 'en' ? 'Quick WhatsApp Message' : language === 'fr' ? 'Message WhatsApp rapide' : 'مراسلة سريعة عبر واتساب'}
                            >
                              <MessageCircle size={12} />
                            </button>
                          </div>
                        ) : (
                          <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                            {s.email || '—'}
                          </div>
                        )}
                        {s.guardian_name && (
                          <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: 3 }}>
                            {language === 'en' ? 'Guardian: ' : language === 'fr' ? 'Tuteur : ' : 'ولي الأمر: '}
                            {s.guardian_name} {canViewPhoneNumbers && s.guardian_phone ? `(${s.guardian_phone})` : ''}
                          </div>
                        )}
                      </td>

                      {/* 3. Enrolled Course & Group */}
                      <td style={{ padding: '0.9rem 1rem' }}>
                        {enrollments.length === 0 ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{
                              fontSize: '0.75rem', color: 'var(--ink-light)',
                              background: 'var(--cream)', padding: '2px 8px', borderRadius: 6,
                              border: '1px dashed var(--border)'
                            }}>
                              {language === 'en' ? 'Not enrolled in a course yet' : language === 'fr' ? 'Pas encore inscrit' : 'غير مسجل في كورس بعد'}
                            </span>
                            {(isAdmin || isReceptionist) && (
                              <button
                                onClick={() => {
                                  setEnrollModalStudent(s);
                                  setSelectedGroup('');
                                  setEnrollAmountPaid('');
                                  setEnrollDueDate('');
                                }}
                                style={{
                                  background: 'rgba(196,149,42,0.12)', border: '1px solid rgba(196,149,42,0.3)',
                                  color: 'var(--gold-dark)', borderRadius: 6, padding: '2px 8px',
                                  fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                                }}
                              >
                                {language === 'en' ? '➕ Enroll in Course' : language === 'fr' ? '➕ Inscrire au cours' : '➕ تسجيل في كورس'}
                              </button>
                            )}
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {enrollments.map(e => {
                              const isRef = e.status === 'refunded' || e.payment_status === 'refunded';
                              const cTitle = language === 'en'
                                ? (e.course_groups?.courses?.title_en || (e.course_groups?.courses?.teaching_language && LANG_LABELS[e.course_groups.courses.teaching_language]?.[language]) || e.course_groups?.courses?.title_ar || 'Course')
                                : language === 'fr'
                                ? (e.course_groups?.courses?.title_fr || (e.course_groups?.courses?.teaching_language && LANG_LABELS[e.course_groups.courses.teaching_language]?.[language]) || e.course_groups?.courses?.title_en || e.course_groups?.courses?.title_ar || 'Cours')
                                : (e.course_groups?.courses?.title_ar || e.course_groups?.courses?.title_en || 'الكورس');
                              const gName = e.course_groups?.group_name || (language === 'en' ? 'Group' : language === 'fr' ? 'Groupe' : 'مجموعة');
                              const cId = e.course_groups?.courses?.id;
                              const gId = e.group_id;

                              return (
                                <div
                                  key={e.id}
                                  onClick={() => cId && gId && navigate(`/portal/courses/${cId}/groups/${gId}`)}
                                  style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 6,
                                    background: isRef ? 'rgba(139,92,246,0.06)' : 'rgba(10,25,47,0.04)',
                                    border: isRef ? '1px dashed rgba(139,92,246,0.35)' : '1px solid var(--border)',
                                    borderRadius: 6, padding: '2px 8px', cursor: 'pointer',
                                    fontSize: '0.8rem', color: isRef ? '#7c3aed' : 'var(--navy)', fontWeight: 600,
                                    width: 'fit-content', opacity: isRef ? 0.85 : 1
                                  }}
                                  title={language === 'en' ? 'Open group details and attendance' : language === 'fr' ? 'Voir les détails du groupe et l\'assiduité' : 'فتح تفاصيل المجموعة ومتابعة الحضور'}
                                >
                                  <BookOpen size={12} color={isRef ? '#7c3aed' : 'var(--gold)'} />
                                  <span style={{ textDecoration: isRef ? 'line-through' : 'none' }}>{cTitle} — {gName}</span>
                                  {isRef && (
                                    <span style={{
                                      fontSize: '0.68rem', fontWeight: 800,
                                      background: 'rgba(139,92,246,0.15)', color: '#7c3aed',
                                      padding: '1px 5px', borderRadius: 4, marginInlineStart: 4
                                    }}>
                                      {language === 'en' ? 'Refunded' : language === 'fr' ? 'Remboursé' : 'مسترد'}
                                    </span>
                                  )}
                                  <ArrowUpRight size={11} color="var(--ink-muted)" />
                                </div>
                              );
                            })}
                            {activeEnrollments.length === 0 && (isAdmin || isReceptionist) && (
                              <button
                                onClick={() => {
                                  setEnrollModalStudent(s);
                                  setSelectedGroup('');
                                  setEnrollAmountPaid('');
                                  setEnrollDueDate('');
                                }}
                                style={{
                                  background: 'rgba(196,149,42,0.12)', border: '1px solid rgba(196,149,42,0.3)',
                                  color: 'var(--gold-dark)', borderRadius: 6, padding: '2px 8px',
                                  fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                                  width: 'fit-content', marginTop: 2
                                }}
                              >
                                {language === 'en' ? '➕ Enroll in New Course' : language === 'fr' ? '➕ Inscrire à un nouveau cours' : '➕ تسجيل في كورس جديد'}
                              </button>
                            )}
                          </div>
                        )}
                      </td>

                      {/* 4. Financial & Payment Status (Finances only) */}
                      {canViewFinances && (
                        <td style={{ padding: '0.9rem 1rem' }}>
                          {enrollments.length === 0 ? (
                            <span style={{ fontSize: '0.75rem', color: 'var(--ink-light)' }}>
                              {language === 'en' ? '— No payments' : language === 'fr' ? '— Aucun paiement' : '— لا توجد دفعات'}
                            </span>
                          ) : payStatusType === 'refunded' ? (
                            <div>
                              <span style={{
                                display: 'inline-flex', alignItems: 'center', gap: 4,
                                background: 'rgba(139,92,246,0.12)', color: '#7c3aed',
                                border: '1px solid rgba(139,92,246,0.3)',
                                padding: '3px 10px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 800,
                              }}>
                                <RotateCcw size={12} />
                                {language === 'en' ? 'Fully Refunded' : language === 'fr' ? 'Remboursé intégralement' : 'مسترد بالكامل'}
                              </span>
                              {refundedEnrollments[0]?.notes?.includes('REF-') && (
                                <div style={{ fontSize: '0.7rem', color: '#7c3aed', fontWeight: 700, marginTop: 2, fontFamily: 'monospace' }}>
                                  {refundedEnrollments[0].notes.match(/REF-\d+/)?.[0]}
                                </div>
                              )}
                            </div>
                          ) : payStatusType === 'paid' ? (
                            <div>
                              <span style={{
                                display: 'inline-flex', alignItems: 'center', gap: 4,
                                background: 'rgba(22,163,74,0.1)', color: '#16a34a',
                                border: '1px solid rgba(22,163,74,0.25)',
                                padding: '2px 8px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700,
                              }}>
                                <CheckCircle size={12} /> {language === 'en' ? 'Fully Paid' : language === 'fr' ? 'Totalement réglé' : 'خالص ومسدد'}
                              </span>
                              {activeEn?.amount_paid > 0 && (
                                <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                                  {parseFloat(activeEn.amount_paid).toLocaleString()} {currencyLabel}
                                </div>
                              )}
                            </div>
                          ) : payStatusType === 'overdue' ? (
                            <div>
                              <span style={{
                                display: 'inline-flex', alignItems: 'center', gap: 4,
                                background: 'rgba(239,68,68,0.1)', color: '#ef4444',
                                border: '1px solid rgba(239,68,68,0.3)',
                                padding: '2px 8px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700,
                              }}>
                                <AlertTriangle size={12} /> {language === 'en' ? `Overdue ${totalRemaining.toLocaleString()} ${currencyLabel} 🔔` : language === 'fr' ? `En retard ${totalRemaining.toLocaleString()} ${currencyLabel} 🔔` : `متأخر ${totalRemaining.toLocaleString()} د.ج 🔔`}
                              </span>
                              {nextDueDate && (
                                <div style={{ fontSize: '0.72rem', color: '#ef4444', fontWeight: 600, marginTop: 2 }}>
                                  {language === 'en' ? 'Due on: ' : language === 'fr' ? 'Échu le : ' : 'استحق في: '}{nextDueDate}
                                </div>
                              )}
                            </div>
                          ) : payStatusType === 'deferred' ? (
                            <div>
                              <span style={{
                                display: 'inline-flex', alignItems: 'center', gap: 4,
                                background: 'rgba(217,119,6,0.1)', color: '#d97706',
                                border: '1px solid rgba(217,119,6,0.3)',
                                padding: '2px 8px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700,
                              }}>
                                <Clock size={12} /> {language === 'en' ? `Deferred ${totalRemaining.toLocaleString()} ${currencyLabel}` : language === 'fr' ? `Différé ${totalRemaining.toLocaleString()} ${currencyLabel}` : `مؤجل ${totalRemaining.toLocaleString()} د.ج`}
                              </span>
                              {nextDueDate && (
                                <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                                  {language === 'en' ? 'Due on: ' : language === 'fr' ? 'Échéance : ' : 'يستحق في: '}{nextDueDate}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div>
                              <span style={{
                                display: 'inline-flex', alignItems: 'center', gap: 4,
                                background: 'rgba(234,179,8,0.12)', color: '#ca8a04',
                                border: '1px solid rgba(234,179,8,0.3)',
                                padding: '2px 8px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700,
                              }}>
                                {language === 'en'
                                  ? `Partial (${totalRemaining.toLocaleString()} ${currencyLabel} remaining)`
                                  : language === 'fr'
                                  ? `Partiel (reste ${totalRemaining.toLocaleString()} ${currencyLabel})`
                                  : `دفع جزئي (باقٍ ${totalRemaining.toLocaleString()} د.ج)`}
                              </span>
                            </div>
                          )}
                        </td>
                      )}

                      {/* 5. Attendance & Tardiness Health */}
                      <td style={{ padding: '0.9rem 1rem' }}>
                        {activeEnrollments.length === 0 ? (
                          <span style={{ fontSize: '0.75rem', color: 'var(--ink-light)' }}>
                            {refundedEnrollments.length > 0
                              ? (language === 'en' ? '— (Refunded)' : language === 'fr' ? '— (Remboursé)' : '— (مسترد)')
                              : (language === 'en' ? '— Not started yet' : language === 'fr' ? '— Pas encore commencé' : '— لم يبدأ بعد')}
                          </span>
                        ) : (
                          <div>
                            {/* Absence badge */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span style={{
                                display: 'inline-flex', alignItems: 'center', gap: 4,
                                padding: '2px 8px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700,
                                background: isDisqualified
                                  ? 'rgba(239,68,68,0.12)'
                                  : isWarning
                                  ? 'rgba(217,119,6,0.12)'
                                  : 'rgba(22,163,74,0.08)',
                                color: isDisqualified
                                  ? '#ef4444'
                                  : isWarning
                                  ? '#d97706'
                                  : '#16a34a',
                                border: isDisqualified
                                  ? '1px solid rgba(239,68,68,0.3)'
                                  : isWarning
                                  ? '1px solid rgba(217,119,6,0.3)'
                                  : '1px solid rgba(22,163,74,0.2)',
                              }}>
                                {isDisqualified ? (
                                  <>❌ {maxAbsence}/3 {language === 'en' ? 'absences (Disqualified)' : language === 'fr' ? 'absences (Exclu)' : 'غياب (محروم من الشهادة)'}</>
                                ) : isWarning ? (
                                  <>⚠️ {maxAbsence}/3 {language === 'en' ? 'absences (Final Warning!)' : language === 'fr' ? 'absences (Dernier avertissement !)' : 'غياب (إنذار أخير!)'}</>
                                ) : (
                                  <>🟢 {maxAbsence}/3 {language === 'en' ? 'absences (Regular & Eligible)' : language === 'fr' ? 'absences (Assidu & Éligible)' : 'غياب (منتظم ومؤهل)'}</>
                                )}
                              </span>
                            </div>

                            {/* Tardiness info if any */}
                            {totalLateMinutes > 0 && (
                              <div style={{ fontSize: '0.72rem', color: '#ea580c', fontWeight: 600, marginTop: 3 }}>
                                {language === 'en'
                                  ? `⏱️ Total Tardiness: ${totalLateMinutes} min${totalLateMinutes === 1 ? '' : 's'}`
                                  : language === 'fr'
                                  ? `⏱️ Retard total : ${totalLateMinutes} min`
                                  : `⏱️ إجمالي التأخير: ${totalLateMinutes} دقيقة`}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* 6. Target Language & Level */}
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{
                            background: `${langColor}10`, border: `1px solid ${langColor}30`,
                            color: langColor, padding: '2px 8px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700,
                          }}>
                            {LANG_LABELS[s.target_language]?.[language] || LANG_LABELS[s.target_language]?.ar || s.target_language}
                          </span>
                          <span style={{
                            background: 'var(--cream)', border: '1px solid var(--border)',
                            color: 'var(--navy)', padding: '2px 7px', borderRadius: 6, fontWeight: 700, fontSize: '0.75rem',
                          }}>
                            {s.level || 'A2'}
                          </span>
                        </div>
                      </td>

                      {/* 7. Quick Actions */}
                      <td className="no-print" style={{ padding: '0.9rem 1rem', textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                          {/* View Profile */}
                          <button
                            onClick={() => navigate(`/portal/students/${s.id}`)}
                            style={{
                              width: 32, height: 32, borderRadius: 8,
                              background: 'rgba(96,165,250,0.12)', border: '1px solid rgba(96,165,250,0.25)',
                              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                              color: '#2563eb',
                            }}
                            title={language === 'en' ? 'View Full Profile' : language === 'fr' ? 'Voir le profil complet' : 'عرض الملف الشامل'}
                          >
                            <Eye size={15} />
                          </button>

                          {/* Quick WhatsApp */}
                          {canViewPhoneNumbers && (
                            <button
                              onClick={() => {
                                setWaModalStudent(s);
                                setWaCustomText('');
                              }}
                              style={{
                                width: 32, height: 32, borderRadius: 8,
                                background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.25)',
                                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                color: '#16a34a',
                              }}
                              title={language === 'en' ? 'Send WhatsApp message' : language === 'fr' ? 'Envoyer un message WhatsApp' : 'إرسال رسالة واتساب للطالب'}
                            >
                              <MessageCircle size={15} />
                            </button>
                          )}

                          {/* Quick Enroll if not in group */}
                          {enrollments.length === 0 && (isAdmin || isReceptionist) && (
                            <button
                              onClick={() => {
                                setEnrollModalStudent(s);
                                setSelectedGroup('');
                                setEnrollAmountPaid('');
                                setEnrollDueDate('');
                              }}
                              style={{
                                width: 32, height: 32, borderRadius: 8,
                                background: 'rgba(196,149,42,0.12)', border: '1px solid rgba(196,149,42,0.3)',
                                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                color: 'var(--gold-dark)',
                              }}
                              title={language === 'en' ? 'Enroll in Course Group' : language === 'fr' ? 'Inscrire dans un groupe' : 'تسجيل في مجموعة كورس'}
                            >
                              <Plus size={15} />
                            </button>
                          )}

                          {/* Admin Delete */}
                          {isAdmin && (
                            <button
                              onClick={() => handleDelete(s.id, s.student_name)}
                              style={{
                                width: 32, height: 32, borderRadius: 8,
                                background: 'rgba(248,113,113,0.12)', border: '1px solid rgba(248,113,113,0.25)',
                                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                color: '#ef4444',
                              }}
                              title={language === 'en' ? 'Delete student' : language === 'fr' ? 'Supprimer l\'étudiant' : 'حذف الطالب'}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination Bar */}
      {filteredStudents.length > PAGE_SIZE && (
        <div className="no-print" style={{
          display: 'flex', justifyContent: 'center', gap: 8,
          marginTop: '1.5rem', alignItems: 'center',
        }}>
          <button
            onClick={() => setPage(Math.max(0, page - 1))}
            disabled={page === 0}
            style={{
              padding: '0.5rem 1.25rem', background: 'var(--white)',
              border: '1px solid var(--border)', borderRadius: 8,
              color: page === 0 ? 'var(--border)' : 'var(--navy)',
              cursor: page === 0 ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
            }}
          >
            {language === 'en' ? 'Previous' : language === 'fr' ? 'Précédent' : 'السابق'}
          </button>
          <span style={{ color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
            {language === 'en'
              ? `Page ${page + 1} of ${Math.ceil(filteredStudents.length / PAGE_SIZE)} (${filteredStudents.length} total students)`
              : language === 'fr'
              ? `Page ${page + 1} sur ${Math.ceil(filteredStudents.length / PAGE_SIZE)} (${filteredStudents.length} étudiants au total)`
              : `الصفحة ${page + 1} من ${Math.ceil(filteredStudents.length / PAGE_SIZE)} (إجمالي ${filteredStudents.length} طالب)`}
          </span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={(page + 1) * PAGE_SIZE >= filteredStudents.length}
            style={{
              padding: '0.5rem 1.25rem', background: 'var(--white)',
              border: '1px solid var(--border)', borderRadius: 8,
              color: (page + 1) * PAGE_SIZE >= filteredStudents.length ? 'var(--border)' : 'var(--navy)',
              cursor: (page + 1) * PAGE_SIZE >= filteredStudents.length ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
            }}
          >
            {language === 'en' ? 'Next' : language === 'fr' ? 'Suivant' : 'التالي'}
          </button>
        </div>
      )}

      {/* QUICK WHATSAPP MODAL */}
      {waModalStudent && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(10,25,47,0.6)',
          backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999, padding: '1rem',
        }}>
          <div style={{
            background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 520,
            padding: '1.75rem', border: '1px solid var(--border)', boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(34,197,94,0.1)', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <MessageCircle size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--navy)', fontWeight: 800 }}>
                    {language === 'en' ? 'Quick WhatsApp Message' : language === 'fr' ? 'Message WhatsApp Rapide' : 'مراسلة واتساب سريعة'}
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                    {language === 'en' ? 'Student: ' : language === 'fr' ? 'Étudiant : ' : 'الطالب: '}{waModalStudent.student_name} ({waModalStudent.phone})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setWaModalStudent(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Template Buttons */}
            <div style={{ marginBottom: '1rem' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 6 }}>
                {language === 'en' ? 'Choose message template:' : language === 'fr' ? 'Choisir un modèle de message :' : 'اختر نموذج الرسالة الجاهزة:'}
              </span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => { setWaTemplate('reminder'); setWaCustomText(''); }}
                  style={{
                    padding: '6px 12px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
                    background: waTemplate === 'reminder' ? 'var(--navy)' : 'var(--cream)',
                    color: waTemplate === 'reminder' ? '#fff' : 'var(--navy)',
                    border: '1px solid var(--border)',
                  }}
                >
                  {language === 'en' ? '💳 Payment Due Reminder' : language === 'fr' ? '💳 Rappel de paiement' : '💳 تذكير بدفعة مستحقة'}
                </button>
                <button
                  type="button"
                  onClick={() => { setWaTemplate('attendance'); setWaCustomText(''); }}
                  style={{
                    padding: '6px 12px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
                    background: waTemplate === 'attendance' ? 'var(--navy)' : 'var(--cream)',
                    color: waTemplate === 'attendance' ? '#fff' : 'var(--navy)',
                    border: '1px solid var(--border)',
                  }}
                >
                  {language === 'en' ? '⚠️ Attendance Warning' : language === 'fr' ? '⚠️ Avertissement d\'assiduité' : '⚠️ إنذار غياب والتزام'}
                </button>
                <button
                  type="button"
                  onClick={() => { setWaTemplate('general'); setWaCustomText(''); }}
                  style={{
                    padding: '6px 12px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
                    background: waTemplate === 'general' ? 'var(--navy)' : 'var(--cream)',
                    color: waTemplate === 'general' ? '#fff' : 'var(--navy)',
                    border: '1px solid var(--border)',
                  }}
                >
                  {language === 'en' ? '💬 Welcome & Inquiries' : language === 'fr' ? '💬 Message de bienvenue' : '💬 رسالة ترحيب وتواصل'}
                </button>
              </div>
            </div>

            {/* Message preview / edit */}
            <div style={{ marginBottom: '1.25rem' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 6 }}>
                {language === 'en' ? 'Message content (you can edit):' : language === 'fr' ? 'Contenu du message (modifiable) :' : 'نص الرسالة (يمكنك التعديل عليه):'}
              </span>
              <textarea
                rows={4}
                value={waCustomText || getWhatsAppMessage(waModalStudent)}
                onChange={e => setWaCustomText(e.target.value)}
                style={{
                  width: '100%', boxSizing: 'border-box', padding: '0.75rem',
                  borderRadius: 10, border: '1px solid var(--border)', background: 'var(--cream)',
                  fontSize: '0.85rem', color: 'var(--ink)', fontFamily: 'inherit', outline: 'none',
                }}
              />
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                onClick={() => setWaModalStudent(null)}
                style={{ padding: '0.6rem 1.2rem', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem' }}
              >
                {language === 'en' ? 'Cancel' : language === 'fr' ? 'Annuler' : 'إلغاء'}
              </button>
              <button
                type="button"
                onClick={() => handleSendWhatsApp(waModalStudent)}
                style={{
                  padding: '0.6rem 1.4rem', borderRadius: 8, border: 'none',
                  background: '#22c55e', color: '#fff', fontWeight: 700, fontSize: '0.88rem',
                  cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 6,
                }}
              >
                <MessageCircle size={16} /> {language === 'en' ? 'Open in WhatsApp & Send' : language === 'fr' ? 'Ouvrir WhatsApp et envoyer' : 'فتح في واتساب وإرسال'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK ENROLL IN GROUP MODAL */}
      {enrollModalStudent && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(10,25,47,0.6)',
          backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999, padding: '1rem',
        }}>
          <div style={{
            background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 540,
            padding: '1.75rem', border: '1px solid var(--border)', boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(196,149,42,0.15)', color: 'var(--gold-dark)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <BookOpen size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--navy)', fontWeight: 800 }}>
                    {language === 'en' ? 'Quick Course & Group Enrollment' : language === 'fr' ? 'Inscription Rapide au Cours et Groupe' : 'تسجيل سريع في كورس ومجموعة'}
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                    {language === 'en' ? 'Student: ' : language === 'fr' ? 'Étudiant : ' : 'الطالب: '}{enrollModalStudent.student_name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEnrollModalStudent(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Select Group */}
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 6 }}>
                {language === 'en' ? 'Select Open Group:' : language === 'fr' ? 'Sélectionner un groupe ouvert :' : 'اختر المجموعة المفتوحة:'}
              </label>
              <select
                value={selectedGroup}
                onChange={e => {
                  const gId = e.target.value;
                  setSelectedGroup(gId);
                  const grp = openGroups.find(g => g.id === gId);
                  if (grp) {
                    const pInfo = resolveStudentPrice(grp, grp?.courses, enrollModalStudent.date_of_birth, language || 'ar');
                    setEnrollAmountPaid(pInfo.applicablePrice.toString());
                  }
                }}
                style={{
                  width: '100%', padding: '0.7rem', borderRadius: 8,
                  border: '1px solid var(--border)', background: 'var(--cream)',
                  fontSize: '0.88rem', fontFamily: 'inherit', outline: 'none',
                }}
              >
                <option value="">
                  {language === 'en' ? '-- Click to select course and group --' : language === 'fr' ? '-- Cliquer pour choisir un cours et groupe --' : '-- اضغط لاختيار كورس ومجموعة --'}
                </option>
                {openGroups.map(g => {
                  const grpCourseTitle = language === 'en'
                    ? (g.courses?.title_en || (g.courses?.teaching_language && LANG_LABELS[g.courses.teaching_language]?.[language]) || g.courses?.title_ar || 'Course')
                    : language === 'fr'
                    ? (g.courses?.title_fr || (g.courses?.teaching_language && LANG_LABELS[g.courses.teaching_language]?.[language]) || g.courses?.title_en || g.courses?.title_ar || 'Cours')
                    : (g.courses?.title_ar || g.courses?.title_en || 'الكورس');
                  const startsLabel = language === 'en' ? 'Starts: ' : language === 'fr' ? 'Débute : ' : 'تبدأ: ';
                  const startsVal = g.start_date || (language === 'en' ? 'Soon' : language === 'fr' ? 'Bientôt' : 'قريباً');
                  return (
                    <option key={g.id} value={g.id}>
                      {grpCourseTitle} — {g.group_name} ({parseFloat(g.price || 0).toLocaleString()} {currencyLabel}) - {startsLabel}{startsVal}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Selected Group Dynamic Price Tier Banner */}
            {selectedGroup && (() => {
              const selGrp = openGroups.find(g => g.id === selectedGroup);
              if (!selGrp) return null;
              const grpPricing = parseGroupPricing(selGrp, selGrp?.courses);
              const pInfo = resolveStudentPrice(selGrp, selGrp?.courses, enrollModalStudent.date_of_birth, language || 'ar');
              const hasDob = Boolean(enrollModalStudent.date_of_birth && pInfo.age !== null);

              return (
                <div style={{
                  background: grpPricing.pricingMode === 'age_tiered'
                    ? (hasDob ? (pInfo.isChild ? 'rgba(59,130,246,0.08)' : 'rgba(16,185,129,0.08)') : 'rgba(245,158,11,0.08)')
                    : 'rgba(196,149,42,0.08)',
                  border: `1px solid ${grpPricing.pricingMode === 'age_tiered' ? (hasDob ? (pInfo.isChild ? 'rgba(59,130,246,0.3)' : 'rgba(16,185,129,0.3)') : 'rgba(245,158,11,0.3)') : 'rgba(196,149,42,0.3)'}`,
                  borderRadius: 10,
                  padding: '0.65rem 0.85rem',
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: '1.25rem' }}>{pInfo.isChild ? '🧒' : (hasDob ? '🧑' : '💵')}</span>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.82rem', color: 'var(--navy)' }}>
                        {pInfo.badgeText}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                        {hasDob
                          ? (language === 'en'
                              ? `Age: ${pInfo.age} yrs (calculated from birth date in record)`
                              : language === 'fr'
                              ? `Âge : ${pInfo.age} ans (calculé d'après la date de naissance)`
                              : `العمر: ${pInfo.age} سنة (محسوب بناء على تاريخ الميلاد بالسجل)`)
                          : (language === 'en'
                              ? `No birth date recorded for student (standard price applied)`
                              : language === 'fr'
                              ? `Date de naissance non renseignée (tarif standard appliqué)`
                              : `لم يتم تسجيل تاريخ ميلاد الطالب بالسجل (تم اعتماد السعر الافتراضي)`)}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: isRtl ? 'left' : 'right', flexShrink: 0 }}>
                    <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)', display: 'block' }}>
                      {language === 'en' ? 'Amount Due' : language === 'fr' ? 'Montant Dû' : 'المبلغ المستحق'}
                    </span>
                    <strong style={{ fontSize: '1rem', color: 'var(--navy)' }}>
                      {pInfo.applicablePrice.toLocaleString()} {currencyLabel}
                    </strong>
                  </div>
                </div>
              );
            })()}

            {/* Payment Choice */}
            {selectedGroup && (
              <>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 6 }}>
                    {language === 'en' ? 'Payment Status upon Enrollment:' : language === 'fr' ? 'Statut de paiement à l\'inscription :' : 'حالة الدفع عند التسجيل:'}
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                    {[
                      {
                        key: 'paid',
                        label: language === 'en' ? 'Paid in Full (Cash)' : language === 'fr' ? 'Payé comptant (espèces)' : 'مدفوع نقداً بالكامل'
                      },
                      {
                        key: 'unpaid',
                        label: language === 'en' ? 'Deferred to Later Date' : language === 'fr' ? 'Différé à plus tard' : 'مؤجل في تاريخ لاحق'
                      },
                      {
                        key: 'partial',
                        label: language === 'en' ? 'Partial Upfront Payment' : language === 'fr' ? 'Acompte partiel' : 'دفع جزئي مقدماً'
                      },
                    ].map(st => (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => {
                          setEnrollPayStatus(st.key);
                          const grp = openGroups.find(g => g.id === selectedGroup);
                          const pInfo = resolveStudentPrice(grp, grp?.courses, enrollModalStudent.date_of_birth, language || 'ar');
                          if (st.key === 'paid') setEnrollAmountPaid(pInfo.applicablePrice.toString());
                          else if (st.key === 'unpaid') setEnrollAmountPaid('0');
                          else if (st.key === 'partial') setEnrollAmountPaid((Math.round(pInfo.applicablePrice / 2)).toString());
                        }}
                        style={{
                          padding: '0.55rem', borderRadius: 8, fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                          background: enrollPayStatus === st.key ? 'var(--navy)' : 'var(--cream)',
                          color: enrollPayStatus === st.key ? '#fff' : 'var(--navy)',
                          border: enrollPayStatus === st.key ? '1px solid var(--navy)' : '1px solid var(--border)',
                        }}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                {enrollPayStatus === 'partial' && (
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 6 }}>
                      {language === 'en' ? `Upfront Amount Paid (${currencyLabel}):` : language === 'fr' ? `Montant payé d'avance (${currencyLabel}) :` : 'المبلغ المدفوع مقدماً (د.ج):'}
                    </label>
                    <input
                      type="number"
                      value={enrollAmountPaid}
                      onChange={e => setEnrollAmountPaid(e.target.value)}
                      placeholder={language === 'en' ? 'Enter amount paid...' : language === 'fr' ? 'Entrez le montant payé...' : 'أدخل المبلغ المسدد...'}
                      style={{
                        width: '100%', boxSizing: 'border-box', padding: '0.65rem',
                        borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)',
                        fontSize: '0.88rem', fontFamily: 'inherit', outline: 'none',
                      }}
                    />
                  </div>
                )}

                {(enrollPayStatus === 'unpaid' || enrollPayStatus === 'partial') && (
                  <div style={{ marginBottom: '1.25rem' }}>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 6 }}>
                      {language === 'en' ? 'Balance Due Date (Payment Reminder):' : language === 'fr' ? 'Date d\'échéance du solde (Rappel) :' : 'تاريخ استحقاق المتبقي (منبه الدفع):'}
                    </label>
                    <input
                      type="date"
                      value={enrollDueDate}
                      onChange={e => setEnrollDueDate(e.target.value)}
                      style={{
                        width: '100%', boxSizing: 'border-box', padding: '0.65rem',
                        borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)',
                        fontSize: '0.88rem', fontFamily: 'inherit', outline: 'none',
                      }}
                    />
                  </div>
                )}
              </>
            )}

            {/* Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: '1.5rem' }}>
              <button
                type="button"
                onClick={() => setEnrollModalStudent(null)}
                style={{ padding: '0.6rem 1.2rem', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem' }}
              >
                {language === 'en' ? 'Cancel' : language === 'fr' ? 'Annuler' : 'إلغاء'}
              </button>
              <button
                type="button"
                disabled={!selectedGroup || enrolling}
                onClick={handleQuickEnroll}
                style={{
                  padding: '0.65rem 1.4rem', borderRadius: 8, border: 'none',
                  background: !selectedGroup || enrolling ? 'var(--border)' : 'linear-gradient(135deg, #c4952a, #d4a835)',
                  color: '#001326', fontWeight: 800, fontSize: '0.88rem',
                  cursor: !selectedGroup || enrolling ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                  display: 'flex', alignItems: 'center', gap: 6,
                }}
              >
                {enrolling
                  ? (language === 'en' ? 'Enrolling...' : language === 'fr' ? 'Inscription en cours...' : 'جاري التسجيل...')
                  : (language === 'en' ? 'Confirm Quick Enrollment' : language === 'fr' ? 'Confirmer l\'inscription rapide' : 'تأكيد التسجيل السريع')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
