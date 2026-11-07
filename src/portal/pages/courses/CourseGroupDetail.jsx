import React, { useEffect, useState } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ChevronLeft, Plus, Users, Calendar, DollarSign, Check, X, Search, 
  UserCheck, Edit2, Receipt, Printer, Bell, AlertTriangle, Clock, 
  AlertCircle, CheckCircle2, Phone, CreditCard, Filter,
  ClipboardCheck, Award, FileText, CheckCircle, XCircle, AlertOctagon,
  Sparkles, Save, ShieldAlert, CheckSquare, RefreshCw,
  Upload, Image, Eye, Trash2, Mail, MapPin, Download,
  RotateCcw, ArrowRightLeft, Lock, ShieldCheck
} from 'lucide-react';
import ScheduleSlotsEditor from '../../components/scheduling/ScheduleSlotsEditor';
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

const DAYS_AR = { sunday:'الأحد', monday:'الاثنين', tuesday:'الثلاثاء', wednesday:'الأربعاء', thursday:'الخميس', friday:'الجمعة', saturday:'السبت' };
const DAYS_ALL = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const ENROLL_STATUS = { pending:'بانتظار التأكيد', confirmed:'مؤكد', refunded:'مسترد بالكامل', cancelled:'مسترد بالكامل' };
const ENROLL_COLORS = { pending:'#f59e0b', confirmed:'#16a34a', refunded:'#8b5cf6', cancelled:'#8b5cf6' };
const PAY_STATUS = { unpaid:'لم يُدفع بعد', partial:'دفع جزئي', paid:'مدفوع بالكامل', refunded:'مسترد بالكامل' };

function getDateAfter(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function getPaymentAlarm(enrollment) {
  if (!enrollment) return null;
  if (enrollment.status === 'refunded' || enrollment.status === 'cancelled' || enrollment.payment_status === 'refunded') return null;
  if (enrollment.payment_status === 'paid') return null;
  if (!enrollment.payment_due_date) {
    return {
      type: 'undated',
      text: 'دفعة مؤجلة بدون موعد استحقاق محدد',
      shortText: 'غير محدد التاريخ',
      badge: 'مؤجل (غير محدد)',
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

  if (diffDays < 0) {
    return {
      type: 'overdue',
      text: `متأخر عن الدفع منذ ${Math.abs(diffDays)} يوم! (تاريخ الموعد: ${enrollment.payment_due_date})`,
      shortText: `متأخر ${Math.abs(diffDays)} يوم`,
      badge: `متأخر ${Math.abs(diffDays)} يوم 🔔`,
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
      text: `موعد الدفع المستحق اليوم (${enrollment.payment_due_date})!`,
      shortText: 'مستحق اليوم!',
      badge: 'مستحق اليوم! 🔔',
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
      text: `يستحق الدفع قريباً خلال ${diffDays} أيام (${enrollment.payment_due_date})`,
      shortText: `خلال ${diffDays} يوم`,
      badge: `خلال ${diffDays} يوم`,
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
      text: `تاريخ استحقاق الدفع: ${enrollment.payment_due_date}`,
      shortText: `مؤجل لـ ${enrollment.payment_due_date}`,
      badge: `مؤجل لـ ${enrollment.payment_due_date}`,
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
  const { profile } = useAuth();
  const canManage = ['admin', 'receptionist'].includes(profile?.role);

  const [group, setGroup] = useState(null);
  const [course, setCourse] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals & Receipts
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showEditGroup, setShowEditGroup] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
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
  const [refundReason, setRefundReason] = useState('تأخر انطلاق الفوج لعدم اكتمال النصاب الأدنى للطلاب');
  const [processingRefund, setProcessingRefund] = useState(false);
  const [selectedRefundReceipt, setSelectedRefundReceipt] = useState(null);

  const [saving, setSaving] = useState(false);
  const [savingGroupEdit, setSavingGroupEdit] = useState(false);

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
      const [{ data: g }, { data: c }, { data: t }, { data: cls }] = await Promise.all([
        portalClient.database.from('course_groups')
          .select('*, academy_teachers(full_name), courses(title_ar, extra_fields, course_categories(slug))')
          .eq('id', gid).single(),
        portalClient.database.from('courses').select('title_ar, extra_fields, course_categories(slug)').eq('id', courseId).single(),
        portalClient.database.from('academy_teachers').select('id, full_name').eq('status','active').order('full_name'),
        portalClient.database.from('academy_classrooms').select('*').order('room_name'),
      ]);
      setGroup(g);
      setCourse(c);
      setTeachers(t || []);
      setClassrooms(cls || []);

      // check if guardian is required
      const extra = (g?.courses?.extra_fields || c?.extra_fields || {});
      setGuardianRequired(!!extra.guardian_required);

      const { data: enr } = await portalClient.database
        .from('course_enrollments').select('*').eq('group_id', gid).order('created_at', { ascending: false });
      setEnrollments(enr || []);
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
      const [{ data: attRecords }, { data: histRecords }] = await Promise.all([
        portalClient.database
          .from('student_attendance')
          .select('*')
          .eq('group_id', gid)
          .eq('attendance_date', dateStr),
        portalClient.database
          .from('student_attendance')
          .select('attendance_date, session_number, status, late_minutes')
          .eq('group_id', gid)
          .order('attendance_date', { ascending: false })
      ]);

      const currentAtt = attRecords || [];
      const newMap = {};
      enrollments.forEach(e => {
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
      const histList = Object.values(historyMap).sort((a,b) => new Date(b.date) - new Date(a.date));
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
  }, [activeTab, sessionDate, gid, enrollments.length]);

  function handleMarkAllAttendance(status = 'present') {
    setAttendanceMap(prev => {
      const next = { ...prev };
      enrollments.forEach(e => {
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
    if (!gid || enrollments.length === 0) return;
    setSavingAttendance(true);
    setAttendanceSaveNotice(false);
    try {
      await portalClient.database
        .from('student_attendance')
        .delete()
        .eq('group_id', gid)
        .eq('attendance_date', sessionDate);

      const recordsToInsert = enrollments.map(e => ({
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

      const { error: insErr } = await portalClient.database
        .from('student_attendance')
        .insert(recordsToInsert);

      if (insErr) throw insErr;

      // Recompute total absences, late count, and total late minutes for all enrolled students
      for (const e of enrollments) {
        const { data: stAtts } = await portalClient.database
          .from('student_attendance')
          .select('status, late_minutes')
          .eq('enrollment_id', e.id);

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

        await portalClient.database
          .from('course_enrollments')
          .update({
            absence_count: totalAbsences,
            late_count: totalLates,
            total_late_minutes: totalLateMinutes,
            certificate_status: isDisqualified ? 'ineligible_absence' : (e.certificate_status === 'ineligible_absence' ? 'pending' : e.certificate_status)
          })
          .eq('id', e.id);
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

      const { error: updErr } = await portalClient.database
        .from('course_enrollments')
        .update({
          exam_score: scoreNum,
          exam_status: scoreNum >= PASSING_GRADE ? 'passed' : 'failed',
          exam_notes: examFormNotes || '',
          certificate_status: certStatus,
          certificate_number: certNum,
          certificate_date: certDate
        })
        .eq('id', examModalStudent.id);

      if (updErr) throw updErr;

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
      const { error } = await portalClient.database
        .from('course_groups')
        .update(payload)
        .eq('id', gid);
      if (error) throw error;
      setShowEditGroup(false);
      load();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingGroupEdit(false);
    }
  }

  // Student search autocomplete
  async function searchStudents(q) {
    if (!q || q.length < 2) { setStudentSuggestions([]); return; }
    const { data } = await portalClient.database.from('academy_students')
      .select('id, full_name, phone, email, address, guardian_name, guardian_phone, date_of_birth, id_card_url, id_card_key')
      .or(`full_name.ilike.%${q}%,phone.ilike.%${q}%`)
      .limit(6);
    setStudentSuggestions(data || []);
  }

  function pickStudent(s) {
    const dob = s.date_of_birth || '';
    const priceRes = resolveStudentPrice(group, course, dob, 'ar');
    setEForm(prev => {
      const autoAmount = prev.payment_status === 'paid'
        ? priceRes.applicablePrice
        : (prev.payment_status === 'partial' ? Math.round(priceRes.applicablePrice / 2) : 0);
      return {
        ...prev,
        studentId: s.id,
        student_name: s.full_name || '',
        student_phone: s.phone || '',
        email: s.email || '',
        address: s.address || '',
        date_of_birth: dob,
        guardian_name: s.guardian_name || '',
        guardian_phone: s.guardian_phone || '',
        search: s.full_name,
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
      const { error: pErr } = await portalClient.database.from('academy_payments').insert([payRecord]);
      if (pErr) console.warn('Could not insert payment record:', pErr);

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

      const { error: eErr } = await portalClient.database.from('course_enrollments').update(updatePayload).eq('id', quickPayStudent.id);
      if (eErr) throw eErr;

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
        created_at: new Date().toISOString()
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

      const studentPriceInfo = resolveStudentPrice(group, course, eForm.date_of_birth, 'ar');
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
      if (!assignedStudentId && eForm.student_phone) {
        try {
          const { data: existingStudent } = await portalClient.database
            .from('academy_students')
            .select('id, date_of_birth')
            .eq('phone', eForm.student_phone)
            .maybeSingle();
          if (existingStudent?.id) {
            assignedStudentId = existingStudent.id;
          } else {
            const { data: newStudent } = await portalClient.database
              .from('academy_students')
              .insert([{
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
              }])
              .select('id')
              .single();
            if (newStudent?.id) assignedStudentId = newStudent.id;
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
          await portalClient.database
            .from('academy_students')
            .update(updateFields)
            .eq('id', assignedStudentId);
        } catch (uErr) {
          console.warn('Update student error:', uErr);
        }
      }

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
      const { error } = await portalClient.database.from('course_enrollments').insert([payload]);
      if (error) throw error;

      // If payment was made, also record in academy_payments
      if (paidAmount > 0) {
        try {
          await portalClient.database.from('academy_payments').insert([{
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
          }]);
        } catch (payErr) {
          console.warn('academy_payments insert error:', payErr);
        }
      }

      // increment enrolled_count
      await portalClient.database.from('course_groups')
        .update({ enrolled_count: (group?.enrolled_count || 0) + 1 })
        .eq('id', gid);

      setShowEnrollModal(false);
      setEForm({ 
        search:'', studentId:null, student_name:'', student_phone:'', 
        email:'', address:'',
        date_of_birth:'', guardian_name:'', guardian_phone:'', status:'confirmed', 
        payment_status:'unpaid', amount_paid:'', payment_due_date:'', 
        payment_method:'cash', notes:'',
        id_card_url:'', id_card_key:'',
      });
      setIdCardFile(null);
      setIdCardPreview('');

      // If payment was made, open printable receipt immediately!
      if (paidAmount > 0) {
        setSelectedReceipt({
          receipt_number: receiptNo,
          student_name: eForm.student_name,
          student_phone: eForm.student_phone,
          course_name: `${course?.title_ar || 'الكورس'} - ${group?.group_name || ''}`,
          total_fee: studentPrice,
          amount_paid: paidAmount,
          remaining_balance: remainingBalance,
          payment_method: eForm.payment_method || 'cash',
          received_by: profile?.full_name || 'موظف الاستقبال',
          created_at: new Date().toISOString()
        });
      } else {
        // Deferred payment: No receipt required as requested, inform about the scheduled alarm
        alert(`تم تسجيل الطالب بنجاح! \nتم تحديد موعد استحقاق الدفع في: ${dueDate || 'تاريخ لاحق'}.\nتم برمجة منبه تلقائي لمتابعة الدفع.`);
      }

      load();
    } catch (err) { alert(err.message); }
    finally { setSaving(false); }
  }

  async function changeEnrollStatus(enrollId, status) {
    await portalClient.database.from('course_enrollments').update({ status }).eq('id', enrollId);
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
      let query = portalClient.database
        .from('student_attendance')
        .select('attendance_date, session_number, status, late_minutes')
        .eq('group_id', gid);

      if (student.id && student.student_id) {
        query = query.or(`enrollment_id.eq.${student.id},student_id.eq.${student.student_id}`);
      } else if (student.id) {
        query = query.eq('enrollment_id', student.id);
      } else if (student.student_id) {
        query = query.eq('student_id', student.student_id);
      }

      const { data: attData } = await query;

      const attended = (attData || []).filter(a => 
        a.status === 'present' || a.status === 'late' || (parseInt(a.late_minutes, 10) || 0) > 0
      );

      setAttendedSessionsCount(attended.length);
      setAttendedDates(attended.map(a => a.attendance_date));

      const { data: grpData } = await portalClient.database
        .from('course_groups')
        .select('id, group_name, start_date, end_date, price, currency, enrolled_count, max_students, min_students, status, academy_teachers(full_name)')
        .eq('course_id', courseId)
        .neq('id', gid)
        .order('start_date');

      setOtherGroups(grpData || []);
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
      const courseTitle = `${course?.title_ar || 'الكورس'} - ${group?.group_name || ''}`;

      const { error: enrErr } = await portalClient.database
        .from('course_enrollments')
        .update({
          status: 'refunded',
          payment_status: paidAmt > 0 ? 'refunded' : 'unpaid',
          remaining_balance: 0,
          payment_due_date: null,
          notes: `${student.notes || ''} [استرداد مالي كامل: ${paidAmt.toLocaleString()} د.ج بموجب سند إرجاع رقم ${refNumber}. سبب الاسترداد: ${refundReason}]`.trim()
        })
        .eq('id', student.id);

      if (enrErr) throw enrErr;

      await portalClient.database
        .from('course_groups')
        .update({ enrolled_count: Math.max(0, (group?.enrolled_count || 1) - 1) })
        .eq('id', gid);

      if (paidAmt > 0) {
        try {
          await portalClient.database
            .from('academy_expenses')
            .insert([{
              category: 'استرداد رسوم',
              title: `استرداد رسوم دورة: ${courseTitle} - للطالب: ${student.student_name}`,
              amount: paidAmt,
              paid_to: student.student_name,
              payment_method: refundPaymentMethod,
              notes: `سند استرجاع مالي رسمي رقم ${refNumber} بموجب الوصل الأصلي: ${student.receipt_number || 'مسجل بالنظام'}. سبب الاسترداد: ${refundReason}`,
              recorded_by: profile?.full_name || 'موظف الاستقبال'
            }]);
        } catch (expErr) {
          console.warn('Could not insert expense for refund:', expErr);
        }
      }

      const voucherData = {
        refund_number: refNumber,
        original_receipt: student.receipt_number || 'مسجل بالنظام',
        student_name: student.student_name,
        student_phone: student.student_phone,
        course_name: courseTitle,
        total_fee: ((parseFloat(student.amount_paid) || 0) + (parseFloat(student.remaining_balance) || 0)) || group?.price || 0,
        amount_previously_paid: paidAmt,
        refund_amount: paidAmt,
        payment_method: refundPaymentMethod,
        reason: refundReason,
        refunded_by: profile?.full_name || 'موظف الاستقبال',
        created_at: new Date().toISOString()
      };

      setRefundModalStudent(null);
      setSelectedRefundReceipt(voucherData);
      await load();
    } catch (err) {
      alert(err.message || 'حدث خطأ أثناء معالجة الاسترداد');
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

      const { error: enrErr } = await portalClient.database
        .from('course_enrollments')
        .update({
          group_id: targetGroup.id,
          status: 'confirmed',
          remaining_balance: newRem,
          payment_status: newPayStatus,
          notes: `${student.notes || ''} [تم التحويل من فوج "${group?.group_name}" إلى "${targetGroup.group_name}" لعدم اكتمال نصاب الفوج السابق]`.trim()
        })
        .eq('id', student.id);

      if (enrErr) throw enrErr;

      await portalClient.database
        .from('course_groups')
        .update({ enrolled_count: Math.max(0, (group?.enrolled_count || 1) - 1) })
        .eq('id', gid);

      await portalClient.database
        .from('course_groups')
        .update({ enrolled_count: (targetGroup.enrolled_count || 0) + 1 })
        .eq('id', targetGroup.id);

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

  if (loading) return <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--ink-light)', fontFamily: "'Cairo',sans-serif" }}>جاري التحميل...</div>;
  if (!group) return <div style={{ padding: '4rem', textAlign: 'center', color: '#ef4444', fontFamily: "'Cairo',sans-serif" }}>لم يُعثر على المجموعة</div>;

  const pct = group.max_students > 0 ? Math.min(100, Math.round((group.enrolled_count || 0) / group.max_students * 100)) : 0;
  const totalHours = (group.session_duration_hours || 0) * (group.total_sessions || 0);

  return (
    <div style={{ padding: '2rem', direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>

      {/* Back nav */}
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: 16, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
        <button onClick={() => navigate('/portal/courses')} style={{ background: 'none', border: 'none', color: 'var(--gold)', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700, fontSize: '0.82rem', padding: 0 }}>الكورسات</button>
        <ChevronLeft size={13} />
        <button onClick={() => navigate(`/portal/courses/${courseId}`)} style={{ background: 'none', border: 'none', color: 'var(--gold)', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700, fontSize: '0.82rem', padding: 0 }}>
          {group.courses?.title_ar || 'الكورس'}
        </button>
        <ChevronLeft size={13} />
        <span>{group.group_name}</span>
      </div>

      {/* Group Header */}
      <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 16, padding: '1.5rem', marginBottom: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy)' }}>{group.group_name}</h1>
            {group.academy_teachers?.full_name && (
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                المعلم: <strong style={{ color: 'var(--navy)' }}>{group.academy_teachers.full_name}</strong>
              </p>
            )}
          </div>
          {canManage && (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button onClick={handleOpenEditGroup}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.65rem 1.1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, color: 'var(--navy)', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem' }}>
                <Edit2 size={15} color="var(--gold)" /> تعديل المجموعة والمعلم
              </button>
              <button onClick={() => setShowEnrollModal(true)}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.65rem 1.25rem', background: 'var(--gold)', border: 'none', borderRadius: 9, color: '#fff', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem' }}>
                <Plus size={15} /> تسجيل طالب جديد
              </button>
            </div>
          )}
        </div>

        {/* Info grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: '0.75rem', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
          {[
            group.schedule_slots && group.schedule_slots.length > 0 ? {
              label: 'مواعيد الحصص الأسبوعية',
              val: group.schedule_slots.map(s => `${DAYS_AR[s.day] || s.day_ar || s.day} (${s.start_time?.slice(0,5)})`).join(' • ')
            } : {
              label: 'الأيام',
              val: group.days_of_week?.map(d => DAYS_AR[d] || d).join('، ') || '—'
            },
            ...(group.schedule_slots && group.schedule_slots.length > 0 ? [] : [{
              label: 'الوقت',
              val: group.session_time ? group.session_time.slice(0,5) : '—'
            }]),
            { label: 'البداية', val: group.start_date ? new Date(group.start_date).toLocaleDateString('ar-DZ') : '—' },
            { label: 'النهاية', val: group.end_date ? new Date(group.end_date).toLocaleDateString('ar-DZ') : '—' },
            { label: 'المكان', val: group.location || '—' },
            { label: 'مدة الحصة', val: `${group.session_duration_hours} ساعة` },
            { label: 'عدد الحصص', val: group.total_sessions || '—' },
            { label: 'إجمالي الساعات', val: totalHours > 0 ? `${totalHours} ساعة` : '—' },
            { 
              label: 'السعر', 
              val: (() => {
                const grpPricing = parseGroupPricing(group, course);
                if (grpPricing.pricingMode === 'age_tiered') {
                  return `🧒 ${grpPricing.childPrice.toLocaleString()} (< ${grpPricing.ageThreshold}) / 🧑 ${grpPricing.adultPrice.toLocaleString()} (≥ ${grpPricing.ageThreshold}) ${group.currency || 'د.ج'}`;
                }
                return group.price > 0 ? `${parseFloat(group.price).toLocaleString()} ${group.currency || 'د.ج'}` : 'مجاني';
              })()
            },
            { label: 'رسوم التسجيل', val: group.registration_fee > 0 ? `${parseFloat(group.registration_fee).toLocaleString()} ${group.currency}` : '—' },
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
            <span>سعة المجموعة</span>
            <span>{group.enrolled_count || 0} / {group.max_students} مقعد ({pct}%)</span>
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
                      الفوج في انتظار اكتمال النصاب الأدنى ({activeCount} من {minStudents} طلاب كحد أدنى)
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#b45309', marginTop: 2 }}>
                      لم تنطلق الحصص رسمياً بعد. في حال رغبة الطالب بالإلغاء يحق له استرداد الرسوم كاملة (100%) أو التحويل لفوج آخر مكتمل.
                    </div>
                  </div>
                </div>
                <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '4px 12px', borderRadius: 100, background: 'rgba(245,158,11,0.2)', color: '#92400e', border: '1px solid rgba(245,158,11,0.3)' }}>
                  الاسترداد والتحويل متاح
                </span>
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
                  <div style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(22,163,74,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#15803d', flexShrink: 0 }}>
                    <CheckCircle2 size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#166534' }}>
                      الفوج مكتمل النصاب وجاهز للانطلاق ({activeCount} طالب مسجل — الحد الأدنى: {minStudents})
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#15803d', marginTop: 2 }}>
                      تم استيفاء النصاب المطلوب. تنبيه: بمجرد حضور الطالب أول حصة بعد انطلاق الفوج، تصبح الرسوم نهائية وغير قابلة للاسترداد وفق سياسة المعهد.
                    </div>
                  </div>
                </div>
                <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '4px 12px', borderRadius: 100, background: 'rgba(22,163,74,0.18)', color: '#166534', border: '1px solid rgba(22,163,74,0.3)' }}>
                  🟢 مكتمل النصاب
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
          <span>الطلاب والماليات</span>
          <span style={{
            fontSize: '0.72rem', padding: '2px 7px', borderRadius: 100,
            background: activeTab === 'students' ? 'rgba(196,149,42,0.25)' : 'var(--cream)',
            color: activeTab === 'students' ? 'var(--gold)' : 'var(--ink-muted)',
            fontWeight: 700
          }}>
            {enrollments.length}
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
          <span>تحضير الحصص والغياب</span>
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
          <span>الامتحان النهائي والشهادات</span>
        </button>
      </div>

      {/* ── TAB 1: STUDENTS & PAYMENTS ── */}
      {activeTab === 'students' && (
        <>
          {/* ── PAYMENT ALARM SUMMARY BANNER ── */}
          {(() => {
            const overdueList = enrollments.filter(e => getPaymentAlarm(e)?.type === 'overdue');
            const todayList = enrollments.filter(e => getPaymentAlarm(e)?.type === 'today');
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
                      منبه مستحقات الدفع المجدولة ({totalAlerts} طالب بحاجة لمتابعة)
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                      {overdueList.length > 0 && (
                        <span style={{ color: '#ef4444', fontWeight: 700, marginLeft: 8 }}>
                          ⚠️ {overdueList.length} طالب تجاوزوا الموعد المحدد للدفع.
                        </span>
                      )}
                      {todayList.length > 0 && (
                        <span style={{ color: '#d97706', fontWeight: 700 }}>
                          🔔 {todayList.length} طالب يستحق دفعهم اليوم.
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
                    {filterAlarmOnly ? 'عرض كل الطلاب' : 'تصفية الطلاب المتأخرين والمستحقين'}
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Enrollments List */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800, fontSize: '1rem', color: 'var(--navy)' }}>
                قائمة المسجّلين ({enrollments.length})
                {filterAlarmOnly && (
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#ef4444', marginRight: 8 }}>
                    (مصفّى للمتأخرين فقط)
                  </span>
                )}
              </h3>
              {filterAlarmOnly && (
                <button onClick={() => setFilterAlarmOnly(false)} style={{ background: 'none', border: 'none', color: 'var(--gold)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700 }}>
                  إلغاء التصفية
                </button>
              )}
            </div>
            {enrollments.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--ink-light)' }}>
                <Users size={32} style={{ marginBottom: 8, opacity: 0.3 }} />
                <p style={{ margin: 0 }}>لا يوجد طلاب مسجّلون بعد</p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--cream)', borderBottom: '1px solid var(--border)' }}>
                      {['اسم الطالب', 'الهاتف', 'ولي الأمر', 'حالة التسجيل', 'حالة الدفع والمستحقات', 'تاريخ التسجيل', 'إجراءات'].map(h => (
                        <th key={h} style={{ padding: '0.85rem 1rem', textAlign: 'right', color: 'var(--ink-muted)', fontWeight: 600, fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {enrollments
                      .filter(e => !filterAlarmOnly || getPaymentAlarm(e)?.isAlert)
                      .map(e => {
                        const alarm = getPaymentAlarm(e);
                        const paid = parseFloat(e.amount_paid) || 0;
                        const remaining = e.remaining_balance !== null && e.remaining_balance !== undefined
                          ? parseFloat(e.remaining_balance)
                          : (parseFloat(group.price || 0) - paid);

                        return (
                          <tr key={e.id} style={{ borderBottom: '1px solid var(--border)', background: alarm?.isAlert ? alarm.bg : 'transparent' }}>
                            <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'var(--navy)' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                {alarm?.isAlert && (
                                  <span title={alarm.text} style={{ width: 8, height: 8, borderRadius: '50%', background: alarm.color, display: 'inline-block', flexShrink: 0 }} />
                                )}
                                <span>{e.student_name}</span>
                                {e.absence_count > 0 && (
                                  <span style={{ fontSize: '0.68rem', padding: '1px 6px', borderRadius: 4, background: e.absence_count >= 3 ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)', color: e.absence_count >= 3 ? '#ef4444' : '#b45309', fontWeight: 700 }}>
                                    {e.absence_count} غياب
                                  </span>
                                )}
                                {e.late_count > 0 && (
                                  <span style={{ fontSize: '0.68rem', padding: '1px 6px', borderRadius: 4, background: 'rgba(234,88,12,0.1)', color: '#ea580c', fontWeight: 700 }}>
                                    {e.late_count} تأخير ({e.total_late_minutes || 0}د)
                                  </span>
                                )}
                              </div>
                            </td>
                            <td style={{ padding: '0.85rem 1rem', direction: 'ltr', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{e.student_phone || '—'}</td>
                            <td style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                              {e.guardian_name ? <span><strong>{e.guardian_name}</strong><br /><small style={{ direction: 'ltr' }}>{e.guardian_phone}</small></span> : '—'}
                            </td>
                            <td style={{ padding: '0.85rem 1rem' }}>
                              <span style={{ padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: `${ENROLL_COLORS[e.status]}15`, color: ENROLL_COLORS[e.status], border: `1px solid ${ENROLL_COLORS[e.status]}30` }}>
                                {ENROLL_STATUS[e.status] || e.status}
                              </span>
                            </td>
                            <td style={{ padding: '0.85rem 1rem' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span style={{
                                    padding: '2px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 700,
                                    background: e.payment_status === 'paid' ? 'rgba(22,163,74,0.1)' : e.payment_status === 'partial' ? 'rgba(245,158,11,0.1)' : 'rgba(239,68,68,0.08)',
                                    color: e.payment_status === 'paid' ? '#16a34a' : e.payment_status === 'partial' ? '#d97706' : '#ef4444',
                                    border: `1px solid ${e.payment_status === 'paid' ? 'rgba(22,163,74,0.3)' : e.payment_status === 'partial' ? 'rgba(245,158,11,0.3)' : 'rgba(239,68,68,0.2)'}`
                                  }}>
                                    {PAY_STATUS[e.payment_status] || e.payment_status}
                                  </span>
                                  {paid > 0 && (
                                    <span style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: 700 }}>
                                      ({paid.toLocaleString()} د.ج)
                                    </span>
                                  )}
                                </div>

                                {/* Remaining balance if any */}
                                {remaining > 0 && e.payment_status !== 'paid' && (
                                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                                    المتبقي: <strong style={{ color: '#ef4444' }}>{remaining.toLocaleString()} د.ج</strong>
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
                            <td style={{ padding: '0.85rem 1rem', fontSize: '0.78rem', color: 'var(--ink-light)' }}>
                              {e.enrollment_date ? new Date(e.enrollment_date).toLocaleDateString('ar-DZ') : '—'}
                            </td>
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
                                    <Receipt size={12} /> دفع
                                  </button>
                                )}

                                {/* View / Print Receipt Button */}
                                {e.receipt_number && (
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
                                      created_at: e.created_at || new Date().toISOString()
                                    })}
                                    title="عرض وإعادة طباعة الوصل"
                                    style={{
                                      display: 'inline-flex', alignItems: 'center', gap: 4,
                                      padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border)',
                                      background: 'var(--cream)', color: 'var(--navy)',
                                      cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, fontFamily: 'inherit'
                                    }}
                                  >
                                    <Printer size={12} /> الوصل
                                  </button>
                                )}

                                {/* View / Print Refund Receipt Button */}
                                {(e.status === 'refunded' || e.payment_status === 'refunded' || e.notes?.includes('REF-')) && (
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
                                    <Printer size={12} /> سند الإرجاع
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
                                    title="معالجة طلب استرداد الرسوم أو التحويل لفوج آخر"
                                    style={{
                                      display: 'inline-flex', alignItems: 'center', gap: 4,
                                      padding: '4px 9px', borderRadius: 6, border: '1px solid rgba(139,92,246,0.25)',
                                      background: 'rgba(139,92,246,0.08)', color: '#7c3aed',
                                      cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, fontFamily: 'inherit'
                                    }}
                                  >
                                    <RotateCcw size={12} /> استرداد / تحويل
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
                    تحضير حضور الجلسة الدراسية
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                    تسجيل حضور الطلاب قبل بدء الجلسة وتحديث رصيد الغيابات والأهلية تلقائياً
                  </p>
                </div>
              </div>

              {/* Date and Session Controls */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-muted)' }}>تاريخ الحصة:</label>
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
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-muted)' }}>رقم الحصة:</label>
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
                {savingAttendance ? 'جاري الحفظ والتحقق...' : 'حفظ كشف الحضور'}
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
                تم حفظ كشف الحضور بنجاح وتحديث رصيد الغياب وحالة الأهلية للشهادة لجميع طلاب المجموعة.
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
                  {enrollments.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', padding: '2rem', color: 'var(--ink-muted)' }}>
                        لا يوجد طلاب مسجلون في هذه المجموعة
                      </td>
                    </tr>
                  ) : (
                    enrollments.map(e => {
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
                                  <span style={{ fontSize: '0.7rem', color: '#c2410c', fontWeight: 800 }}>دقائق التأخير:</span>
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
                                      {min}د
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
                                  <span style={{ fontSize: '0.68rem', color: '#c2410c' }}>دقيقة</span>
                                </div>
                              )}
                            </div>
                          </td>

                          <td style={{ padding: '0.85rem 1rem' }}>
                            <input
                              type="text"
                              placeholder="ملاحظة أو سبب التأخير/الغياب..."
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
              سجل الحصص السابقة المنعقدة ({attendanceHistory.length})
            </h3>
            {attendanceHistory.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
                لم يتم تسجيل حصص سابقة لهذه المجموعة بعد.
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
                        {new Date(h.date).toLocaleDateString('ar-DZ')}
                      </span>
                      {h.session && (
                        <span style={{ fontSize: '0.72rem', background: 'rgba(0,19,38,0.08)', color: 'var(--navy)', padding: '2px 7px', borderRadius: 4, fontWeight: 700 }}>
                          حصة #{h.session}
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 10, fontSize: '0.75rem', fontWeight: 700, flexWrap: 'wrap' }}>
                      <span style={{ color: '#16a34a' }}>حضور: {h.present}</span>
                      {h.late > 0 && <span style={{ color: '#ea580c' }}>تأخير: {h.late}</span>}
                      <span style={{ color: '#ef4444' }}>غياب: {h.absent}</span>
                      {h.excused > 0 && <span style={{ color: '#d97706' }}>معذور: {h.excused}</span>}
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
                    الامتحان النهائي والشهادات الرسمية
                  </h3>
                </div>
                <p style={{ margin: '0 0 10px', fontSize: '0.85rem', color: 'rgba(255,255,255,0.75)', lineHeight: 1.6, maxWidth: 680 }}>
                  تعتمد أكاديمية هارينغتون هاوس معايير الجودة الأكاديمية الصارمة: النجاح في الامتحان النهائي يتطلب الحصول على <strong>60% فأكثر</strong>.
                </p>
                <div style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  padding: '6px 14px', borderRadius: 8,
                  background: 'rgba(239,68,68,0.18)', border: '1px solid rgba(239,68,68,0.4)',
                  color: '#fca5a5', fontSize: '0.82rem', fontWeight: 800
                }}>
                  <ShieldAlert size={16} color="#ef4444" />
                  <span>اللائحة الإلزامية: الطالب الذي يتجاوز غيابه 3 أيام يُحرم تلقائياً ونهائياً من الشهادة ومن اجتياز الكورس مهما بلغت درجته في الامتحان.</span>
                </div>
              </div>

              {/* Quick summary counts */}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 10, padding: '0.75rem 1.1rem', textAlign: 'center', border: '1px solid rgba(255,255,255,0.1)' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#22c55e' }}>
                    {enrollments.filter(e => calculateCertificateEligibility(e).isEligible).length}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.65)' }}>ناجح ومؤهل</div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 10, padding: '0.75rem 1.1rem', textAlign: 'center', border: '1px solid rgba(255,255,255,0.1)' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ef4444' }}>
                    {enrollments.filter(e => (e.absence_count || 0) >= ABSENCE_LIMIT).length}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.65)' }}>محروم بسبب الغياب (3+)</div>
                </div>
              </div>
            </div>
          </div>

          {/* Examination & Eligibility Table */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800, fontSize: '1rem', color: 'var(--navy)' }}>
                نتائج الامتحان النهائي وتقييم الأهلية للشهادة ({enrollments.length})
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
                  {enrollments.map(e => {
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
                                {parseFloat(e.exam_score) >= PASSING_GRADE ? 'اجتياز (≥60%)' : 'دون علامة النجاح'}
                              </div>
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.8rem', color: 'var(--ink-light)', fontStyle: 'italic' }}>
                              لم تُرصد الدرجة بعد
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
                              {e.exam_score !== null && e.exam_score !== undefined ? 'تعديل الدرجة' : 'رصد درجة الامتحان'}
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
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── ENROLLMENT MODAL ── */}
      {showEnrollModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 500, maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem', boxShadow: 'var(--shadow-md)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)' }}>تسجيل طالب في المجموعة</h3>
              <button onClick={() => setShowEnrollModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleEnroll} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>

              {/* Student search */}
              <div style={{ position: 'relative' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>البحث عن طالب موجود في السجل</label>
                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-light)' }} />
                  <input
                    style={{ ...IS, paddingRight: '2.2rem' }}
                    placeholder="ابحث بالاسم أو الهاتف..."
                    value={eForm.search}
                    onChange={e => { setEForm(p => ({ ...p, search: e.target.value, studentId: null })); searchStudents(e.target.value); }}
                  />
                </div>
                {studentSuggestions.length > 0 && (
                  <div style={{ position: 'absolute', zIndex: 10, top: '100%', right: 0, left: 0, background: '#fff', border: '1px solid var(--border)', borderRadius: 8, boxShadow: 'var(--shadow-md)', overflow: 'hidden' }}>
                    {studentSuggestions.map(s => (
                      <div key={s.id} onClick={() => pickStudent(s)}
                        style={{ padding: '0.65rem 1rem', cursor: 'pointer', borderBottom: '1px solid var(--border)', fontSize: '0.85rem', transition: 'background 0.1s' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--cream)'}
                        onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                        <strong>{s.full_name}</strong> <span style={{ color: 'var(--ink-muted)', fontSize: '0.78rem', direction: 'ltr' }}>{s.phone}</span>
                        {eForm.studentId === s.id && <UserCheck size={14} style={{ float: 'left', color: '#16a34a', marginTop: 2 }} />}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {eForm.studentId && (
                <div style={{ background: 'rgba(22,163,74,0.07)', border: '1px solid rgba(22,163,74,0.2)', borderRadius: 8, padding: '0.5rem 0.85rem', fontSize: '0.82rem', color: '#16a34a', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Check size={14} /> جاري التسجيل بمعلومات الطالب من السجل
                </div>
              )}

              <div style={{ height: 1, background: 'var(--border)', margin: '0.25rem 0' }} />
              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--ink-light)', fontWeight: 600 }}>— أو أدخل بيانات يدوياً —</p>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>اسم الطالب *</label>
                  <input required style={IS} value={eForm.student_name} onChange={e => setEForm(p => ({ ...p, student_name: e.target.value }))} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>رقم الهاتف</label>
                  <input style={{ ...IS, direction: 'ltr' }} value={eForm.student_phone} onChange={e => setEForm(p => ({ ...p, student_phone: e.target.value }))} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>تاريخ الميلاد *</label>
                  <input
                    type="date"
                    required
                    style={{ ...IS, direction: 'ltr' }}
                    value={eForm.date_of_birth}
                    onChange={e => {
                      const newDob = e.target.value;
                      const resolved = resolveStudentPrice(group, course, newDob, 'ar');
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
                const priceInfo = resolveStudentPrice(group, course, eForm.date_of_birth, 'ar');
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
                        <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)', display: 'block' }}>السعر المستحق</span>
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
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>البريد الإلكتروني</label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={13} style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-light)' }} />
                    <input
                      type="email"
                      style={{ ...IS, paddingRight: '2rem', direction: 'ltr' }}
                      placeholder="example@email.com"
                      value={eForm.email}
                      onChange={e => setEForm(p => ({ ...p, email: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>عنوان السكن</label>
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
                  <Image size={14} /> صورة بطاقة الهوية (اختياري)
                </p>
                {idCardPreview ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    {isPdfUrl(idCardPreview) ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '0.5rem 0.85rem' }}>
                        <FileText size={20} color="#ef4444" />
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink)' }}>ملف PDF مرفوع</span>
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
                        <Eye size={12} /> معاينة
                      </button>
                      <button type="button" onClick={() => { setIdCardFile(null); setIdCardPreview(''); setEForm(p => ({ ...p, id_card_url: '', id_card_key: '' })); }}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 6, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit' }}>
                        <Trash2 size={12} /> حذف
                      </button>
                    </div>
                  </div>
                ) : (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '0.5rem', borderRadius: 7, background: 'var(--cream)', border: '1px solid var(--border)', width: 'fit-content' }}>
                    <Upload size={14} color="var(--ink-muted)" />
                    <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>اختر صورة أو ملف PDF</span>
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
                    {guardianRequired ? '⚠️ بيانات ولي الأمر (إلزامي لهذا الكورس)' : 'بيانات ولي الأمر (اختياري)'}
                  </p>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>اسم ولي الأمر</label>
                      <input required={guardianRequired} style={IS} value={eForm.guardian_name} onChange={e => setEForm(p => ({ ...p, guardian_name: e.target.value }))} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>هاتف ولي الأمر</label>
                      <input required={guardianRequired} style={{ ...IS, direction: 'ltr' }} value={eForm.guardian_phone} onChange={e => setEForm(p => ({ ...p, guardian_phone: e.target.value }))} />
                    </div>
                  </div>
                </div>
              )}

              {!guardianRequired && !eForm.guardian_name && (
                <button type="button" onClick={() => setEForm(p => ({ ...p, guardian_name: ' ' }))}
                  style={{ alignSelf: 'flex-start', background: 'none', border: '1px dashed var(--border)', borderRadius: 7, padding: '4px 12px', fontSize: '0.75rem', color: 'var(--ink-muted)', cursor: 'pointer' }}>
                  + إضافة بيانات ولي الأمر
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
                    <option value="confirmed">مؤكد {eForm.payment_status === 'paid' ? '✓ (تلقائي لسداد الرسوم)' : ''}</option>
                    <option value="pending">بانتظار التأكيد</option>
                    <option value="cancelled">ملغى</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>حالة الدفع</label>
                  <select 
                    style={IS} 
                    value={eForm.payment_status} 
                    onChange={e => {
                      const val = e.target.value;
                      const resolved = resolveStudentPrice(group, course, eForm.date_of_birth, 'ar');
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
                    <option value="unpaid">لم يُدفع بعد (دفع مؤجل)</option>
                    <option value="partial">دفع جزئي</option>
                    <option value="paid">مدفوع بالكامل</option>
                  </select>
                </div>
              </div>

              {/* ── EXPANDED PAYMENT & DEFERRED DUE DATE SECTION ── */}
              {(() => {
                const resolved = resolveStudentPrice(group, course, eForm.date_of_birth, 'ar');
                const targetStudentPrice = resolved.applicablePrice;
                return (
                  <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '0.85rem', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <DollarSign size={14} color="var(--gold)" />
                        تفاصيل الرسوم والدفع (سعر المجموعة للطالب: {targetStudentPrice.toLocaleString()} {group?.currency || 'د.ج'})
                      </span>
                    </div>

                    {/* If Paid Full */}
                    {eForm.payment_status === 'paid' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', gap: 10 }}>
                          <div style={{ flex: 1 }}>
                            <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>المبلغ المدفوع (د.ج) *</label>
                            <input
                              type="number"
                              min={0}
                              style={IS}
                              value={eForm.amount_paid}
                              onChange={e => setEForm(p => ({ ...p, amount_paid: e.target.value }))}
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
                        <div style={{ fontSize: '0.75rem', color: '#16a34a', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                          <Receipt size={14} /> سيتم إصدار وصل قبض رسمي فوراً بتأكيد التسجيل مع إمكانية الطباعة مباشرة.
                        </div>
                      </div>
                    )}

                    {/* If Partial Payment */}
                    {eForm.payment_status === 'partial' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', gap: 10 }}>
                          <div style={{ flex: 1 }}>
                            <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>المدفوع حالياً (د.ج) *</label>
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
                          <span style={{ color: 'var(--ink-muted)' }}>المبلغ المتبقي المستحق:</span>
                          <strong style={{ color: '#ef4444' }}>
                            {Math.max(0, (targetStudentPrice - (parseFloat(eForm.amount_paid) || 0))).toLocaleString()} {group?.currency || 'د.ج'}
                          </strong>
                        </div>

                        <div>
                          <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>
                            موعد استحقاق المبلغ المتبقي (برمجة المنبه) *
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
                            تاريخ الدفع المتفق عليه (تاريخ الاستحقاق والمنبه) *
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
                            <strong>الدفعة مؤجلة:</strong> لن يتم إصدار وصل قبض الآن، وسيتم برمجة منبه تلقائي لتنبيه الإدارة ومتابعة الطالب عند حلول الموعد.
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>ملاحظات</label>
                <textarea style={{ ...IS, minHeight: 60, resize: 'vertical' }} value={eForm.notes} onChange={e => setEForm(p => ({ ...p, notes: e.target.value }))} placeholder="أي ملاحظات إضافية..." />
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: '0.5rem' }}>
                <button type="submit" disabled={saving} style={{ flex: 1, padding: '0.75rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', opacity: saving ? 0.7 : 1 }}>
                  {saving ? 'جاري التسجيل...' : 'تأكيد التسجيل'}
                </button>
                <button type="button" onClick={() => setShowEnrollModal(false)} style={{ padding: '0.75rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer' }}>إلغاء</button>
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
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 600, maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem', boxShadow: 'var(--shadow-md)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)', fontSize: '1.1rem' }}>تعديل تفاصيل المجموعة والمعلم</h3>
              <button onClick={() => setShowEditGroup(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveGroupEdit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>اسم المجموعة *</label>
                  <input required style={IS} value={editGroupForm.group_name} onChange={e => setEditGroupForm(p => ({ ...p, group_name: e.target.value }))} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>المعلم المخصص</label>
                  <select style={IS} value={editGroupForm.teacher_id} onChange={e => setEditGroupForm(p => ({ ...p, teacher_id: e.target.value }))}>
                    <option value="">بدون معلم محدد حالياً</option>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>حالة المجموعة</label>
                  <select style={IS} value={editGroupForm.status} onChange={e => setEditGroupForm(p => ({ ...p, status: e.target.value }))}>
                    <option value="open">مفتوحة للتسجيل</option>
                    <option value="full">مكتمِـلة</option>
                    <option value="closed">مغلقة / انتهت</option>
                    <option value="draft">مسودة</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>المكان / القاعة / رابط</label>
                  <input
                    style={IS}
                    value={editGroupForm.location}
                    onChange={e => setEditGroupForm(p => ({ ...p, location: e.target.value }))}
                    placeholder="اختر القاعة أو اكتب اسماً..."
                    list="edit-group-classrooms-list"
                  />
                  <datalist id="edit-group-classrooms-list">
                    {classrooms.map(c => (
                      <option key={c.id} value={c.room_name} label={`${c.room_name} (${c.building_floor || ''} - سعة ${c.capacity})`} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>تاريخ البداية</label>
                  <input type="date" style={{ ...IS, direction: 'ltr' }} value={editGroupForm.start_date} onChange={e => setEditGroupForm(p => ({ ...p, start_date: e.target.value }))} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>تاريخ النهاية</label>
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
                  نظام تسعير المجموعة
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
                    <span>تسعير مرن حسب الفئات العمرية</span>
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
                    <span>سعر موحد لجميع الأعمار</span>
                  </label>
                </div>

                {editGroupForm.pricing_mode === 'age_tiered' ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.1fr 0.9fr', gap: 8 }}>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 3 }}>
                        🧒 سعر الصغار (&lt; {editGroupForm.age_threshold || 14} سنة)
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
                        🧑 سعر الكبار (≥ {editGroupForm.age_threshold || 14} سنة)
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
                        الحد الفاصل (سنة)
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
                      السعر الموحد لجميع الطلاب (د.ج) *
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
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>الحد الأقصى للطلاب</label>
                <input type="number" min={1} style={IS} value={editGroupForm.max_students} onChange={e => setEditGroupForm(p => ({ ...p, max_students: e.target.value }))} />
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
                <button type="submit" disabled={savingGroupEdit} style={{ flex: 1, padding: '0.75rem', background: 'var(--navy)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: savingGroupEdit ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
                  {savingGroupEdit ? 'جاري الحفظ...' : 'تحديث تفاصيل المجموعة'}
                </button>
                <button type="button" onClick={() => setShowEditGroup(false)} style={{ padding: '0.75rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer' }}>إلغاء</button>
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
            <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'rgba(22,163,74,0.1)', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Receipt size={18} />
                  </div>
                  <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)', fontSize: '1.1rem' }}>تسجيل دفعة وسند قبض</h3>
                </div>
                <button onClick={() => setQuickPayStudent(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
              </div>

              {/* Student & Balance Info */}
              <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '0.85rem 1rem', marginBottom: '1rem', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>الطالب:</span>
                  <strong style={{ color: 'var(--navy)', fontSize: '0.9rem' }}>{quickPayStudent.student_name}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>المجموعة:</span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{group?.group_name} ({qpTotalFee.toLocaleString()} {group?.currency || 'د.ج'})</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed var(--border)', paddingTop: 6, marginTop: 4 }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>المدفوع سابقاً:</span>
                  <span style={{ color: '#16a34a', fontWeight: 700 }}>{qpPaid.toLocaleString()} {group?.currency || 'د.ج'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>المبلغ المتبقي حالياً:</span>
                  <strong style={{ color: '#ef4444', fontSize: '0.95rem' }}>
                    {qpRem.toLocaleString()} {group?.currency || 'د.ج'}
                  </strong>
                </div>
              </div>

              <form onSubmit={handleQuickPaySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)' }}>المبلغ المدفوع الآن (د.ج) *</label>
                    {parseFloat(quickPayForm.amount_paid || 0) >= qpRem && (
                      <span style={{ fontSize: '0.7rem', color: '#16a34a', fontWeight: 700, background: 'rgba(22,163,74,0.1)', padding: '2px 8px', borderRadius: 4 }}>
                        ✓ سداد كامل — تأكيد فوري للتسجيل وإلغاء المنبه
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
                      ✓ سيتم ترقية حالة التسجيل من (بانتظار التأكيد) إلى (مؤكد) تلقائياً.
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
                      تاريخ استحقاق المبلغ المتبقي الجديد (تحديث المنبه)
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
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>ملاحظات الدفعة</label>
                <input style={IS} placeholder="ملاحظة اختيارية..." value={quickPayForm.notes} onChange={e => setQuickPayForm(p => ({ ...p, notes: e.target.value }))} />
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
                  {savingQuickPay ? 'جاري التسجيل...' : 'تأكيد الدفع وطباعة الوصل'}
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
        <div className="no-print-bg" style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,19,38,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div className="printable-receipt-container" style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 540, padding: '2rem', boxShadow: 'var(--shadow-md)', border: '2px solid var(--navy)', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>
            
            {/* Header */}
            <div style={{ textAlign: 'center', borderBottom: '2px solid var(--gold)', paddingBottom: '1.25rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 4 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--navy)', color: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '1.1rem' }}>H</div>
                <h2 style={{ margin: 0, color: 'var(--navy)', fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800 }}>معهد هارينغتون هاوس للغات</h2>
              </div>
              <p style={{ margin: '0', color: 'var(--gold)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.1em' }}>HARRINGTON HOUSE LANGUAGE INSTITUTE</p>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', background: 'var(--cream)', padding: '0.5rem 1rem', borderRadius: 8, fontSize: '0.82rem' }}>
                <span style={{ fontWeight: 800, color: 'var(--navy)' }}>وصل قبض رسمي: <span style={{ color: 'var(--gold)', fontFamily: 'monospace' }}>{selectedReceipt.receipt_number}</span></span>
                <span style={{ color: 'var(--ink-muted)' }}>التاريخ: {new Date(selectedReceipt.created_at || Date.now()).toLocaleDateString('ar-DZ')}</span>
              </div>
            </div>

            {/* Receipt Content Body */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.88rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: 6 }}>
                <span style={{ color: 'var(--ink-muted)' }}>استلمنا من السيد(ة):</span>
                <strong style={{ color: 'var(--navy)', fontSize: '0.95rem' }}>{selectedReceipt.student_name}</strong>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: 6 }}>
                <span style={{ color: 'var(--ink-muted)' }}>رقم الهاتف:</span>
                <strong style={{ direction: 'ltr' }}>{selectedReceipt.student_phone || '—'}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: 6 }}>
                <span style={{ color: 'var(--ink-muted)' }}>مقابل الدورة / المجموعة:</span>
                <strong>{selectedReceipt.course_name}</strong>
              </div>

              <div style={{ background: 'var(--cream)', padding: '0.85rem', borderRadius: 10, border: '1px solid var(--border)', marginTop: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: 'var(--ink-muted)' }}>المبلغ الإجمالي للدورة:</span>
                  <span style={{ fontWeight: 700 }}>{parseFloat(selectedReceipt.total_fee || selectedReceipt.amount_paid).toLocaleString()} د.ج</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: 'var(--ink-muted)' }}>المبلغ المدفوع حالياً:</span>
                  <strong style={{ color: '#16a34a', fontSize: '1.05rem' }}>{parseFloat(selectedReceipt.amount_paid).toLocaleString()} د.ج</strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 6 }}>
                  <span style={{ color: 'var(--ink-muted)' }}>المبلغ المتبقي:</span>
                  <strong style={{ color: parseFloat(selectedReceipt.remaining_balance) > 0 ? '#ef4444' : '#16a34a' }}>
                    {parseFloat(selectedReceipt.remaining_balance) > 0 ? `${parseFloat(selectedReceipt.remaining_balance).toLocaleString()} د.ج` : 'خالص (0 د.ج)'}
                  </strong>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                <span>طريقة الدفع: <strong>{selectedReceipt.payment_method === 'cash' ? 'نقداً' : selectedReceipt.payment_method === 'bank_transfer' ? 'تحويل بنكي / CCP' : selectedReceipt.payment_method || 'نقداً'}</strong></span>
                <span>المستلم: <strong>{selectedReceipt.received_by || 'إدارة المعهد'}</strong></span>
              </div>
            </div>

            {/* Official Stamps and Signatures (Printed document ONLY - Hidden on screen interface) */}
            <div className="print-only" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1.25rem', marginTop: '1rem', textAlign: 'center', fontSize: '0.78rem' }}>
              <div>
                <span style={{ display: 'block', color: 'var(--ink-muted)', fontWeight: 700, marginBottom: '2.5rem' }}>توقيع المستلم</span>
                <span style={{ borderTop: '1px dotted var(--ink-light)', paddingTop: 4, width: '80%', margin: '0 auto', display: 'block' }}>{selectedReceipt.received_by || 'إدارة المعهد'}</span>
              </div>

              <div>
                <span style={{ display: 'block', color: 'var(--ink-muted)', fontWeight: 700, marginBottom: '0.5rem' }}>ختم المعهد الرسمي</span>
                <div style={{ width: 70, height: 70, border: '2px dashed var(--gold)', borderRadius: '50%', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gold)', fontWeight: 800, fontSize: '0.65rem', transform: 'rotate(-10deg)' }}>
                  HARRINGTON<br />SEAL
                </div>
              </div>
            </div>

            {/* Print Action Buttons (Hidden when printing) */}
            <div className="no-print" style={{ display: 'flex', gap: 10, justifyContent: 'center', borderTop: '1px solid var(--border)', paddingTop: '1.25rem', marginTop: '1.5rem' }}>
              <button
                type="button"
                onClick={() => window.print()}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0.7rem 1.75rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem' }}
              >
                <Printer size={16} /> طباعة الوصل الرسمية
              </button>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                style={{ padding: '0.7rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem' }}
              >
                إغلاق
              </button>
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
                رصد درجة الامتحان النهائي
              </h3>
              <button onClick={() => setExamModalStudent(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleSaveExamScore} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ background: 'var(--cream)', padding: '0.75rem 1rem', borderRadius: 8 }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>الطالب:</div>
                <div style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '0.95rem' }}>{examModalStudent.student_name}</div>
                <div style={{ fontSize: '0.78rem', marginTop: 4, fontWeight: 700, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ color: (examModalStudent.absence_count || 0) >= ABSENCE_LIMIT ? '#ef4444' : 'var(--ink-muted)' }}>
                    رصيد الغياب: {examModalStudent.absence_count || 0} أيام
                  </span>
                  {(examModalStudent.late_count || 0) > 0 && (
                    <span style={{ color: '#ea580c' }}>
                      التأخير: {examModalStudent.late_count || 0} مرات ({examModalStudent.total_late_minutes || 0} دقيقة)
                    </span>
                  )}
                </div>
              </div>

              {(examModalStudent.absence_count || 0) >= ABSENCE_LIMIT && (
                <div style={{
                  background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
                  borderRadius: 8, padding: '0.75rem', color: '#b91c1c', fontSize: '0.8rem', lineHeight: 1.5, fontWeight: 700
                }}>
                  ⚠️ تنبيه أكاديمي: هذا الطالب تجاوز الحد الأقصى للغياب (3 أيام). تسجيل الدرجة سيكون للأرشيف فقط، ولن يحصل على شهادة الكورس بناءً على لائحة المعهد.
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                  الدرجة في الامتحان (من 100) *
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
                  علامة النجاح هي 60% فما فوق.
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                  ملاحظات تقييم المعلم (اختياري)
                </label>
                <textarea
                  rows={2}
                  placeholder="ملاحظات حول أداء الطالب في الامتحان..."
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
                  {savingExam ? 'جاري الاعتماد...' : 'حفظ واعتماد النتيجة'}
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
          direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif"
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
                    معالجة طلب استرداد الرسوم أو التحويل
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                    التحقق التلقائي من الأهلية بناءً على سجل الحضور وانطلاق الفوج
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
                  <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>اسم الطالب:</span>
                  <div style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '1rem' }}>{refundModalStudent.student_name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2, direction: 'ltr', textAlign: 'right' }}>
                    {refundModalStudent.student_phone || 'بدون هاتف'}
                  </div>
                </div>
                <div style={{ textAlign: 'left' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>الوصل المسجل:</span>
                  <div style={{ fontWeight: 700, color: 'var(--gold-dark)', fontSize: '0.85rem' }}>
                    {refundModalStudent.receipt_number || 'مسجل بالنظام'}
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px dashed var(--border)' }}>
                <div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>المبلغ الإجمالي:</span>
                  <div style={{ fontWeight: 700, color: 'var(--navy)', fontSize: '0.85rem' }}>
                    {(((parseFloat(refundModalStudent.amount_paid) || 0) + (parseFloat(refundModalStudent.remaining_balance) || 0)) || group?.price || 0).toLocaleString()} د.ج
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>المدفوع حالياً:</span>
                  <div style={{ fontWeight: 800, color: '#16a34a', fontSize: '0.85rem' }}>
                    {(parseFloat(refundModalStudent.amount_paid) || 0).toLocaleString()} د.ج
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>المتبقي:</span>
                  <div style={{ fontWeight: 700, color: (parseFloat(refundModalStudent.remaining_balance) || 0) > 0 ? '#ef4444' : 'var(--ink-muted)', fontSize: '0.85rem' }}>
                    {(parseFloat(refundModalStudent.remaining_balance) || 0).toLocaleString()} د.ج
                  </div>
                </div>
              </div>
            </div>

            {/* Attendance & Eligibility Check Status */}
            {checkingAttendance ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
                <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 8px', color: 'var(--gold)' }} />
                جاري فحص سجل الحضور والتحقق من أهلية الاسترداد...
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
                    <span>سياسة المعهد الصارمة: الاسترداد المالي مقفل نهائياً</span>
                  </div>
                  <p style={{ margin: '4px 0 8px', fontSize: '0.82rem' }}>
                    الطالب حضر بالفعل <strong>({attendedSessionsCount} حصة)</strong> بعد انطلاق الفوج (تواريخ الحضور: {attendedDates.slice(0, 3).join('، ')}{attendedDates.length > 3 ? '...' : ''}).
                  </p>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#b91c1c' }}>
                    وفقاً للائحة المعتمدة لمعهد هارينغتون هاوس للغات: <strong>لا يحق استرداد أي رسوم مالية بمجرد حضور الطالب لحصة دراسية واحدة أو أكثر</strong> بعد انطلاق الكورس.
                  </p>
                </div>

                <div style={{ marginTop: '1rem', background: 'var(--cream)', borderRadius: 10, padding: '1rem', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--navy)', marginBottom: 6 }}>
                    الحلول البديلة المتاحة للإدارة:
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', margin: '0 0 10px', lineHeight: 1.5 }}>
                    يمكنك بدلاً من إلغاء التسجيل تحويل الطالب إلى موعد أو فوج آخر مكتمل لضمان عدم ضياع مستحقاته ورصيده المدفوع:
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
                    <ArrowRightLeft size={16} /> تحويل الطالب إلى فوج آخر بديل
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
                    <span>مؤهل للاسترداد المالي أو التحويل الفوري</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#15803d', lineHeight: 1.5 }}>
                    الطالب لم يحضر أي حصة، والفوج لم ينطلق بعد لعدم اكتمال النصاب الأدنى ({group?.enrolled_count || 0} من {group?.min_students || 3} طلاب). يحق للطالب استرداد كامل المبلغ المدفوع (100%) أو التحويل لفوج آخر مكتمل.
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
                    <DollarSign size={15} /> استرداد مالي كامل (100%)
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
                    <ArrowRightLeft size={15} /> تحويل إلى فوج مكتمل / جاهز
                  </button>
                </div>
              </div>
            )}

            {/* TAB CONTENT 1: FULL REFUND (Only if not attended) */}
            {attendedSessionsCount === 0 && refundTab === 'refund' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div style={{ background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: 10, padding: '0.85rem 1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', fontWeight: 600 }}>المبلغ المسترجع للطالب نقداً:</span>
                    <strong style={{ fontSize: '1.25rem', color: '#7c3aed', fontWeight: 900 }}>
                      {(parseFloat(refundModalStudent.amount_paid) || 0).toLocaleString()} د.ج
                    </strong>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#6d28d9', marginTop: 4 }}>
                    ✓ استرداد كامل بنسبة 100% بدون أي خصومات لتأخر انطلاق الفوج عن موعده.
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                    طريقة دفع الاسترداد من الصندوق:
                  </label>
                  <select
                    value={refundPaymentMethod}
                    onChange={e => setRefundPaymentMethod(e.target.value)}
                    style={IS}
                  >
                    <option value="cash">نقداً من صندوق الاستقبال (Cash)</option>
                    <option value="bank_transfer">تحويل بنكي / CCP</option>
                    <option value="baridimob">بريدي موب (BaridiMob)</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
                    سبب الاسترداد الرسمي (يُطبع بالسند):
                  </label>
                  <select
                    value={refundReason}
                    onChange={e => setRefundReason(e.target.value)}
                    style={IS}
                  >
                    <option value="تأخر انطلاق الفوج لعدم اكتمال النصاب الأدنى للطلاب">تأخر انطلاق الفوج لعدم اكتمال النصاب الأدنى للطلاب</option>
                    <option value="ظروف شخصية طارئة للطالب قبل بدء الكورس">ظروف شخصية طارئة للطالب قبل بدء الكورس</option>
                    <option value="تعارض في أوقات دوام الطالب قبل الانطلاق">تعارض في أوقات دوام الطالب قبل الانطلاق</option>
                    <option value="أخرى (إلغاء بناءً على طلب الطالب قبل الانطلاق)">أخرى (إلغاء بناءً على طلب الطالب قبل الانطلاق)</option>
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
                    {processingRefund ? 'جاري المعالجة وإصدار السند...' : 'تأكيد الاسترداد وطباعة سند الإرجاع'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRefundModalStudent(null)}
                    style={{ padding: '0.8rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}

            {/* TAB CONTENT 2: GROUP TRANSFER */}
            {refundTab === 'transfer' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                  اختر أحد الأفواج المتاحة لنفس الكورس لنقل تسجيل الطالب ورصيده المدفوع:
                </div>

                {otherGroups.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '1.5rem', background: 'var(--cream)', borderRadius: 10, color: 'var(--ink-light)', fontSize: '0.82rem' }}>
                    لا توجد أفواج أخرى متاحة حالياً لنفس هذا الكورس.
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
                              {ogQuorum ? '🟢 مكتمل النصاب' : '⏳ بانتظار النصاب'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: 12, marginTop: 4, fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                            <span>المعلم: {og.academy_teachers?.full_name || 'غير محدد'}</span>
                            <span>السعة: {ogEnrolled} / {ogMax}</span>
                            <span>البدء: {og.start_date ? new Date(og.start_date).toLocaleDateString('ar-DZ') : '—'}</span>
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
                    {processingRefund ? 'جاري نقل الطالب...' : 'تأكيد التحويل إلى الفوج المختار'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRefundModalStudent(null)}
                    style={{ padding: '0.8rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    إلغاء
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
          background: 'rgba(0,19,38,0.6)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem',
          direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif"
        }}>
          <div className="printable-receipt-container printable-refund-container" style={{
            background: '#ffffff', borderRadius: 16, width: '100%', maxWidth: 540,
            padding: '2rem', boxShadow: 'var(--shadow-md)', border: '2px solid var(--navy)',
            fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)'
          }}>
            {/* Header */}
            <div style={{ textAlign: 'center', borderBottom: '2px solid var(--gold)', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--gold)', letterSpacing: 1.5, textTransform: 'uppercase' }}>
                HARRINGTON HOUSE LANGUAGE INSTITUTE
              </div>
              <h2 style={{ margin: '4px 0 0', color: 'var(--navy)', fontSize: '1.25rem', fontWeight: 800 }}>
                معهد هارينغتون هاوس للغات
              </h2>
              <div style={{ display: 'inline-block', marginTop: 8, padding: '4px 14px', borderRadius: 100, background: 'rgba(139,92,246,0.1)', color: '#7c3aed', fontWeight: 800, fontSize: '0.85rem', border: '1px solid rgba(139,92,246,0.25)' }}>
                سند إرجاع مالي رسمي: {selectedRefundReceipt.refund_number}
              </div>
            </div>

            {/* Receipt Info */}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--ink-muted)', marginBottom: '1rem' }}>
              <span>التاريخ: <strong>{new Date(selectedRefundReceipt.created_at).toLocaleDateString('ar-DZ')}</strong></span>
              <span>الوصل الأصلي: <strong>{selectedRefundReceipt.original_receipt}</strong></span>
            </div>

            {/* Details Box */}
            <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '1rem', marginBottom: '1rem', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>أرجعنا للسيد(ة):</span>
                <strong style={{ color: 'var(--navy)' }}>{selectedRefundReceipt.student_name}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>رقم الهاتف:</span>
                <span style={{ direction: 'ltr', fontWeight: 600 }}>{selectedRefundReceipt.student_phone || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>مقابل دورة / فوج:</span>
                <strong style={{ color: 'var(--navy)' }}>{selectedRefundReceipt.course_name}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed var(--border)', paddingTop: 6 }}>
                <span style={{ color: 'var(--ink-muted)' }}>المبلغ المدفوع سابقاً:</span>
                <span>{selectedRefundReceipt.amount_previously_paid.toLocaleString()} د.ج</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(139,92,246,0.1)', padding: '6px 10px', borderRadius: 6 }}>
                <span style={{ color: '#6d28d9', fontWeight: 700 }}>المبلغ المسترجع للطالب:</span>
                <strong style={{ color: '#7c3aed', fontSize: '1.15rem' }}>
                  {selectedRefundReceipt.refund_amount.toLocaleString()} د.ج (كامل المبلغ)
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                <span>طريقة الإرجاع: <strong>{selectedRefundReceipt.payment_method === 'cash' ? 'نقداً' : selectedRefundReceipt.payment_method}</strong></span>
                <span>الموظف: <strong>{selectedRefundReceipt.refunded_by}</strong></span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                سبب الاسترداد: <strong>{selectedRefundReceipt.reason}</strong>
              </div>
            </div>

            {/* Official Stamps & Signatures */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1.25rem', marginTop: '1rem', textAlign: 'center', fontSize: '0.78rem' }}>
              <div>
                <span style={{ display: 'block', color: 'var(--ink-muted)', fontWeight: 700, marginBottom: '2.5rem' }}>
                  إقرار الطالب باستلام المبلغ
                </span>
                <span style={{ borderTop: '1px dotted var(--ink-light)', paddingTop: 4, width: '80%', margin: '0 auto', display: 'block' }}>
                  {selectedRefundReceipt.student_name}
                </span>
              </div>

              <div>
                <span style={{ display: 'block', color: 'var(--ink-muted)', fontWeight: 700, marginBottom: '0.5rem' }}>
                  ختم المعهد الرسمي
                </span>
                <div style={{ width: 70, height: 70, border: '2px dashed var(--gold)', borderRadius: '50%', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gold)', fontWeight: 800, fontSize: '0.65rem', transform: 'rotate(-10deg)' }}>
                  HARRINGTON<br />SEAL
                </div>
              </div>
            </div>

            {/* Buttons (Hidden when printing) */}
            <div className="no-print" style={{ display: 'flex', gap: 10, justifyContent: 'center', borderTop: '1px solid var(--border)', paddingTop: '1.25rem', marginTop: '1.5rem' }}>
              <button
                type="button"
                onClick={() => window.print()}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0.7rem 1.75rem', background: '#7c3aed', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem' }}
              >
                <Printer size={16} /> طباعة سند الإرجاع الرسمي
              </button>
              <button
                type="button"
                onClick={() => setSelectedRefundReceipt(null)}
                style={{ padding: '0.7rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem' }}
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
