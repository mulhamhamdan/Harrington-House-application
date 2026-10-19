import React, { useEffect, useState } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useLanguage } from '../../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import EmptyState from '../../components/EmptyState';
import {
  ClipboardList, CheckCircle, Clock, Search, Eye, Download, Filter,
  UserPlus, X, Award, Phone, Calendar, User, FileText, BookOpen,
  ArrowRight, ArrowLeft, Check, Sparkles, CreditCard, ChevronRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const LANG_MAP = {
  english: { ar: 'الإنجليزية', en: 'English', fr: 'Anglais' },
  french:  { ar: 'الفرنسية',  en: 'French',  fr: 'Français' },
  german:  { ar: 'الألمانية',  en: 'German',  fr: 'Allemand' },
  spanish: { ar: 'الإسبانية',  en: 'Spanish', fr: 'Espagnol' },
};
const LANG_COLORS = { english: '#3b82f6', french: '#8b5cf6', german: '#f59e0b', spanish: '#ec4899' };

export default function PlacementHistory() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { language, isRtl } = useLanguage();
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
      let query = portalClient.database
        .from('placement_exams')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

      if (filterLang) query = query.eq('subject_language', filterLang);
      if (filterLevel) query = query.eq('final_level', filterLevel);

      const [examsRes, groupsRes] = await Promise.all([
        query,
        portalClient.database
          .from('course_groups')
          .select('*, courses(id, title_ar, title_en, teaching_language, level, extra_fields)')
          .eq('status', 'open')
          .order('start_date')
      ]);

      if (!examsRes.error) {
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
      }
      setOpenGroups(groupsRes.data || []);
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
      language === 'en' ? 'Name' : language === 'fr' ? 'Nom' : 'الاسم',
      language === 'en' ? 'Phone' : language === 'fr' ? 'Téléphone' : 'الهاتف',
      language === 'en' ? 'Language' : language === 'fr' ? 'Langue' : 'اللغة',
      language === 'en' ? 'Level' : language === 'fr' ? 'Niveau' : 'المستوى',
      language === 'en' ? 'Score' : language === 'fr' ? 'Score' : 'النتيجة',
      language === 'en' ? 'Cert Code' : language === 'fr' ? 'Code Cert' : 'رمز الشهادة',
      language === 'en' ? 'Date' : language === 'fr' ? 'Date' : 'تاريخ الاختبار',
    ];
    const rows = exams.map(e => [
      e.student_name, e.student_phone,
      LANG_MAP[e.subject_language]?.[language] || e.subject_language,
      e.final_level || e.current_level,
      `${e.score || 0}/${e.total_questions || 50}`,
      e.certificate_code || '',
      new Date(e.created_at).toLocaleString(language === 'ar' ? 'ar-DZ' : language === 'fr' ? 'fr-FR' : 'en-US'),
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
      const { data: existingStudent } = await portalClient.database
        .from('academy_students')
        .select('id')
        .eq('phone', selectedExam.student_phone)
        .maybeSingle();

      if (existingStudent?.id) {
        studentId = existingStudent.id;
      } else {
        const { data: newStudent, error: createErr } = await portalClient.database
          .from('academy_students')
          .insert([{
            student_name: selectedExam.student_name,
            phone: selectedExam.student_phone,
            target_language: selectedExam.subject_language || 'english',
            level: selectedExam.final_level || 'A2',
            status: 'active',
            notes: `تم التسجيل مباشرة بناءً على نتيجة اختبار القبول (رمز الشهادة: ${selectedExam.certificate_code || '—'}، النتيجة: ${selectedExam.score || 0}/${selectedExam.total_questions || 50})`,
          }])
          .select('id')
          .single();

        if (createErr) throw createErr;
        studentId = newStudent?.id;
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
        enrolled_by: profile?.full_name || 'موظف الاستقبال',
        notes: `مسجل بناءً على نتيجة اختبار القبول (${selectedExam.final_level || '—'})`,
      };

      const { error: enrollErr } = await portalClient.database.from('course_enrollments').insert([payload]);
      if (enrollErr) throw enrollErr;

      // 3. Record payment if paid
      if (paid > 0) {
        try {
          await portalClient.database.from('academy_payments').insert([{
            receipt_number: receiptNo,
            student_id: studentId,
            student_name: selectedExam.student_name,
            student_phone: selectedExam.student_phone,
            course_name: `${enrollTargetGroup.courses?.title_ar || 'الكورس'} - ${enrollTargetGroup.group_name || ''}`,
            total_fee: groupPrice,
            amount_paid: paid,
            remaining_balance: remaining,
            payment_method: 'cash',
            notes: `تسجيل فوري بناء على اختبار القبول (${selectedExam.certificate_code || ''})`,
            received_by: profile?.full_name || 'موظف الاستقبال',
          }]);
        } catch (payErr) {
          console.warn('Payment record warning:', payErr);
        }
      }

      // 4. Update group enrolled count
      await portalClient.database
        .from('course_groups')
        .update({ enrolled_count: (enrollTargetGroup.enrolled_count || 0) + 1 })
        .eq('id', enrollTargetGroup.id);

      setEnrollSuccessMessage({
        groupId: enrollTargetGroup.id,
        courseId: enrollTargetGroup.courses?.id,
        groupName: enrollTargetGroup.group_name,
        courseTitle: enrollTargetGroup.courses?.title_ar,
        studentId: studentId,
      });
      setEnrollTargetGroup(null);
      load();
    } catch (err) {
      alert(err.message || 'حدث خطأ أثناء تسجيل الطالب في المجموعة');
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
      const langMatch = c?.teaching_language === examLang || c?.teaching_language === 'mixed';
      const cLevel = c?.level || c?.extra_fields?.cefr_level;
      const levelMatch = cLevel === examLevel || g.group_name?.includes(examLevel);
      return langMatch && levelMatch;
    });
  }, [selectedExam, openGroups]);

  const otherLangGroups = React.useMemo(() => {
    if (!selectedExam) return [];
    const examLang = selectedExam.subject_language;
    const matchingIds = new Set(matchingGroups.map(g => g.id));
    return openGroups.filter(g => {
      if (matchingIds.has(g.id)) return false;
      const c = g.courses;
      return c?.teaching_language === examLang || c?.teaching_language === 'mixed';
    });
  }, [selectedExam, openGroups, matchingGroups]);

  const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

  return (
    <div style={{ padding: '2rem', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {language === 'en' ? 'Placement Exam History' : language === 'fr' ? 'Historique des Tests de Niveau' : 'سجل اختبارات القبول'}
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            {language === 'en'
              ? `${total.toLocaleString('en-US')} exams recorded — match students with suitable level courses directly`
              : `${total.toLocaleString('ar-DZ')} اختبار مسجل — توجيه وتسجيل مباشر للطلاب في الكورسات المناسبة لمستواهم`}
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
          {language === 'en' ? 'Export CSV' : language === 'fr' ? 'Exporter CSV' : 'تصدير CSV'}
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
            placeholder={language === 'en' ? 'Search by name, phone, certificate...' : 'البحث بالاسم، الهاتف، أو رمز الشهادة...'}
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
          <option value="">{language === 'en' ? 'All Languages' : 'كل اللغات'}</option>
          <option value="english">{LANG_MAP.english[language] || 'الإنجليزية'}</option>
          <option value="french">{LANG_MAP.french[language] || 'الفرنسية'}</option>
          <option value="german">{LANG_MAP.german[language] || 'الألمانية'}</option>
          <option value="spanish">{LANG_MAP.spanish[language] || 'الإسبانية'}</option>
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
          <option value="">{language === 'en' ? 'All Levels' : 'كل المستويات'}</option>
          {CEFR_LEVELS.map(lvl => (
            <option key={lvl} value={lvl}>{lvl}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>
            {language === 'en' ? 'Loading placement exams...' : 'جاري التحميل...'}
          </div>
        ) : exams.length === 0 ? (
          <EmptyState
            title={language === 'en' ? 'No placement exams found' : 'لم يتم العثور على أي اختبارات'}
            description={search ? 'لا توجد نتائج مطابقة لبحثك.' : 'ستظهر هنا نتائج اختبارات تحديد المستوى المكتملة تلقائياً.'}
            icon={ClipboardList}
          />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--cream)' }}>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>اسم الطالب</th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>الهاتف</th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>اللغة</th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>المستوى المقيم</th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>النتيجة</th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>رمز الشهادة</th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>الحالة</th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>تاريخ الاختبار</th>
                  <th style={{ padding: '0.9rem 1rem', textAlign: 'center', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.8rem' }}>التوجيه والتسجيل</th>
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
                        {exam.is_completed
                          ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#16a34a', fontSize: '0.8rem', fontWeight: 600 }}><CheckCircle size={13} /> مكتمل</span>
                          : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#d97706', fontSize: '0.8rem', fontWeight: 600 }}><Clock size={13} /> جارٍ</span>
                        }
                      </td>
                      <td style={{ padding: '0.9rem 1rem', color: 'var(--ink-light)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                        {new Date(exam.created_at).toLocaleDateString('ar-DZ', { day: '2-digit', month: 'short', year: 'numeric' })}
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
                          توجيه للكورس المناسب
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
            السابق
          </button>
          <span style={{ color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
            الصفحة {page + 1} من {Math.ceil(total / PAGE_SIZE)}
          </span>
          <button onClick={() => setPage(page + 1)} disabled={(page + 1) * PAGE_SIZE >= total} style={{ padding: '0.5rem 1.25rem', background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, color: (page + 1) * PAGE_SIZE >= total ? 'var(--border)' : 'var(--navy)', cursor: (page + 1) * PAGE_SIZE >= total ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
            التالي
          </button>
        </div>
      )}

      {/* DETAILED EXAM & COURSE MATCHING MODAL */}
      {selectedExam && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0, 19, 38, 0.55)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem',
          direction: isRtl ? 'rtl' : 'ltr', fontFamily: "'Cairo','Segoe UI',sans-serif", textAlign: isRtl ? 'right' : 'left'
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
                    رمز الشهادة: <strong style={{ color: 'var(--gold-dark)', fontFamily: 'monospace' }}>{selectedExam.certificate_code || 'بدون رمز'}</strong>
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
                  <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>الهاتف</span>
                  <strong style={{ fontSize: '0.88rem', color: 'var(--navy)', direction: 'ltr', display: 'inline-block', marginTop: 2 }}>
                    {selectedExam.student_phone || '—'}
                  </strong>
                </div>

                <div style={{ background: 'var(--cream)', padding: '0.75rem', borderRadius: 10, border: '1px solid var(--border)', textAlign: 'center' }}>
                  <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>اللغة المختبرة</span>
                  <strong style={{ fontSize: '0.88rem', color: LANG_COLORS[selectedExam.subject_language] || 'var(--gold)', display: 'inline-block', marginTop: 2 }}>
                    {LANG_MAP[selectedExam.subject_language]?.ar || selectedExam.subject_language}
                  </strong>
                </div>

                <div style={{ background: 'rgba(10,25,47,0.05)', padding: '0.75rem', borderRadius: 10, border: '1px solid rgba(196,149,42,0.3)', textAlign: 'center' }}>
                  <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>المستوى المقيم</span>
                  <span style={{
                    display: 'inline-block', background: 'var(--navy)', color: 'var(--gold)',
                    padding: '2px 10px', borderRadius: 100, fontWeight: 800, fontSize: '0.85rem', marginTop: 2
                  }}>
                    {selectedExam.final_level || selectedExam.current_level || 'A2'}
                  </span>
                </div>

                <div style={{ background: 'var(--cream)', padding: '0.75rem', borderRadius: 10, border: '1px solid var(--border)', textAlign: 'center' }}>
                  <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 600 }}>النتيجة المباشرة</span>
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
                      تم تسجيل الطالب بنجاح في {enrollSuccessMessage.courseTitle} — {enrollSuccessMessage.groupName}!
                    </strong>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                    تم ربط الطالب بملف الأكاديمية وإدراجه ضمن قائمة الحضور والغياب الرسمية للمجموعة.
                  </p>
                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <button
                      onClick={() => navigate(`/portal/courses/${enrollSuccessMessage.courseId}/groups/${enrollSuccessMessage.groupId}`)}
                      style={{
                        padding: '6px 14px', borderRadius: 8, background: '#16a34a',
                        color: '#fff', border: 'none', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit'
                      }}
                    >
                      فتح صفحة المجموعة ومتابعة الحضور ←
                    </button>
                    <button
                      onClick={() => navigate(`/portal/students/${enrollSuccessMessage.studentId}`)}
                      style={{
                        padding: '6px 14px', borderRadius: 8, background: 'var(--white)',
                        color: 'var(--navy)', border: '1px solid var(--border)', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit'
                      }}
                    >
                      عرض الملف الشامل للطالب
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
                        المجموعات المفتوحة المقترحة لهذا المستوى ({selectedExam.final_level || 'A2'}):
                      </h4>
                    </div>
                    <span style={{ fontSize: '0.75rem', background: 'rgba(196,149,42,0.12)', color: 'var(--gold-dark)', padding: '2px 8px', borderRadius: 100, fontWeight: 700 }}>
                      {matchingGroups.length} مجموعة مطابقة تماماً
                    </span>
                  </div>

                  {/* Matching Groups List */}
                  {matchingGroups.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: '1.25rem' }}>
                      {matchingGroups.map(g => (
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
                                {g.courses?.title_ar || 'الكورس'} — {g.group_name}
                              </strong>
                              <span style={{ fontSize: '0.7rem', fontWeight: 800, background: '#16a34a', color: '#fff', padding: '1px 7px', borderRadius: 100 }}>
                                مستوى مطابق ({selectedExam.final_level}) ⭐
                              </span>
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 4, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                              <span>📅 تبدأ: {g.start_date || 'قريباً'}</span>
                              <span>💰 الرسوم: {parseFloat(g.price || 0).toLocaleString()} د.ج</span>
                              <span>👥 المسجلون: {g.enrolled_count || 0}/{g.max_students || 15}</span>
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
                            {enrollTargetGroup?.id === g.id ? 'المجموعة المحددة' : 'تسجيل الطالب هنا ⚡'}
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{
                      background: 'rgba(217,119,6,0.06)', border: '1px dashed rgba(217,119,6,0.3)',
                      borderRadius: 12, padding: '1.25rem', textAlign: 'center', marginBottom: '1.25rem'
                    }}>
                      <Clock size={24} style={{ color: '#d97706', marginBottom: 6 }} />
                      <p style={{ margin: 0, fontWeight: 700, color: 'var(--navy)', fontSize: '0.9rem' }}>
                        لا توجد مجموعة مفتوحة حالياً للمستوى ({selectedExam.final_level || 'A2'}) بالضبط
                      </p>
                      <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                        يمكنك اختيار إحدى المجموعات المتاحة لنفس اللغة أدناه، أو تسجيل الطالب في قاعدة البيانات لفتح مجموعة جديدة له.
                      </p>
                    </div>
                  )}

                  {/* Other Groups in same Language */}
                  {otherLangGroups.length > 0 && (
                    <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 8 }}>
                        مجموعات أخرى متاحة لنفس اللغة ({LANG_MAP[selectedExam.subject_language]?.ar}):
                      </span>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {otherLangGroups.map(g => (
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
                                {g.courses?.title_ar} — {g.group_name}
                              </strong>
                              <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginRight: 8 }}>
                                (مستوى {g.courses?.level || 'عام'} - {parseFloat(g.price || 0).toLocaleString()} د.ج)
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
                              اختيار هذه المجموعة
                            </button>
                          </div>
                        ))}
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
                          تأكيد شروط الدفع وقيد الطالب في "{enrollTargetGroup.group_name}"
                        </strong>
                        <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--gold-dark)' }}>
                          إجمالي الرسوم: {parseFloat(enrollTargetGroup.price || 0).toLocaleString()} د.ج
                        </span>
                      </div>

                      {/* Payment Options */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12 }}>
                        {[
                          { key: 'paid', label: 'مدفوع نقداً بالكامل' },
                          { key: 'unpaid', label: 'مؤجل في تاريخ لاحق' },
                          { key: 'partial', label: 'دفع جزئي مقدماً' },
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
                          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>المبلغ المسدد الآن (د.ج):</label>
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
                          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>تاريخ استحقاق المتبقي (لتفعيل منبه الدفع):</label>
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
                          إلغاء التحديد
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
                          {enrolling ? 'جاري القيد والتسجيل...' : 'تأكيد التسجيل الفوري في الكورس ⚡'}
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
                تعبئة استمارة التسجيل اليدوية المطولة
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
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
