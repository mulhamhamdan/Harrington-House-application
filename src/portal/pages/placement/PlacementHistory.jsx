import React, { useEffect, useState } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useLanguage } from '../../../context/LanguageContext';
import EmptyState from '../../components/EmptyState';
import { ClipboardList, CheckCircle, Clock, Search, Eye, Download, Filter, UserPlus, X, Award, Phone, Calendar, User, FileText } from 'lucide-react';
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
  const { language, isRtl } = useLanguage();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterLang, setFilterLang] = useState('');
  const [filterLevel, setFilterLevel] = useState('');
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [selectedExam, setSelectedExam] = useState(null);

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

      const { data, count, error } = await query;
      if (!error) {
        let rows = data || [];
        if (search.trim()) {
          const s = search.toLowerCase();
          rows = rows.filter(r =>
            r.student_name?.toLowerCase().includes(s) ||
            r.student_phone?.includes(s) ||
            r.certificate_code?.toLowerCase().includes(s)
          );
        }
        setExams(rows);
        setTotal(count || 0);
      }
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
              ? `${total.toLocaleString('en-US')} exams recorded in database`
              : language === 'fr'
              ? `${total.toLocaleString('fr-FR')} examens enregistrés en base`
              : `${total.toLocaleString('ar-DZ')} اختبار مسجل في قاعدة البيانات`}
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
            placeholder={
              language === 'en' ? 'Search student name, phone, or cert code...' :
              language === 'fr' ? 'Rechercher par nom, téléphone ou code...' :
              'البحث بالاسم أو الهاتف أو رمز الشهادة...'
            }
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
               width: '100%', boxSizing: 'border-box',
               padding: isRtl ? '0.65rem 2.5rem 0.65rem 1rem' : '0.65rem 1rem 0.65rem 2.5rem',
               background: 'var(--cream)', border: '1px solid var(--border)',
               borderRadius: 8, color: 'var(--ink)', fontSize: '0.875rem', outline: 'none',
               fontFamily: 'inherit', transition: 'border-color 0.2s'
            }}
            onFocus={e => e.target.style.borderColor = 'var(--gold)'}
            onBlur={e => e.target.style.borderColor = 'var(--border)'}
          />
        </div>

        <select
          value={filterLang}
          onChange={e => { setFilterLang(e.target.value); setPage(0); }}
          style={{ padding: '0.65rem 1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, color: filterLang ? 'var(--navy)' : 'var(--ink-light)', fontSize: '0.875rem', cursor: 'pointer', outline: 'none', fontFamily: 'inherit' }}
        >
          <option value="">{language === 'en' ? 'All Languages' : language === 'fr' ? 'Toutes les langues' : 'كل اللغات'}</option>
          <option value="english">{LANG_MAP.english[language]}</option>
          <option value="french">{LANG_MAP.french[language]}</option>
          <option value="german">{LANG_MAP.german[language]}</option>
          <option value="spanish">{LANG_MAP.spanish[language]}</option>
        </select>

        <select
          value={filterLevel}
          onChange={e => { setFilterLevel(e.target.value); setPage(0); }}
          style={{ padding: '0.65rem 1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, color: filterLevel ? 'var(--navy)' : 'var(--ink-light)', fontSize: '0.875rem', cursor: 'pointer', outline: 'none', fontFamily: 'inherit' }}
        >
          <option value="">{language === 'en' ? 'All Levels' : language === 'fr' ? 'Tous les niveaux' : 'كل المستويات'}</option>
          {CEFR_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
        </select>
      </div>

      {/* Table */}
      <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>
            {language === 'en' ? 'Loading placement exams...' : language === 'fr' ? 'Chargement des examens...' : 'جاري التحميل...'}
          </div>
        ) : exams.length === 0 ? (
          <EmptyState
            title={language === 'en' ? 'No placement exams found' : language === 'fr' ? 'Aucun examen trouvé' : 'لم يتم العثور على أي اختبارات'}
            description={search ? (language === 'en' ? `No results match "${search}".` : language === 'fr' ? `Aucun résultat pour "${search}".` : `لا توجد نتائج مطابقة لـ "${search}".`) : (language === 'en' ? 'Completed placement assessments will appear here automatically.' : language === 'fr' ? 'Les évaluations terminées apparaîtront ici automatiquement.' : 'ستظهر هنا نتائج اختبارات تحديد المستوى المكتملة تلقائياً.')}
            icon={ClipboardList}
          />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--cream)' }}>
                  {[
                    language === 'en' ? 'Student Name' : language === 'fr' ? 'Nom Étudiant' : 'اسم الطالب',
                    language === 'en' ? 'Phone' : language === 'fr' ? 'Téléphone' : 'الهاتف',
                    language === 'en' ? 'Language' : language === 'fr' ? 'Langue' : 'اللغة',
                    language === 'en' ? 'Final Level' : language === 'fr' ? 'Niveau Final' : 'المستوى النهائي',
                    language === 'en' ? 'Score' : language === 'fr' ? 'Score' : 'النتيجة',
                    language === 'en' ? 'Supervisor' : language === 'fr' ? 'Superviseur' : 'المشرف',
                    language === 'en' ? 'Cert Code' : language === 'fr' ? 'Code Cert' : 'رمز الشهادة',
                    language === 'en' ? 'Status' : language === 'fr' ? 'Statut' : 'الحالة',
                    language === 'en' ? 'Exam Time' : language === 'fr' ? 'Heure d\'Examen' : 'وقت الاختبار',
                    language === 'en' ? 'Actions' : language === 'fr' ? 'Actions' : 'الإجراءات',
                  ].map(h => (
                    <th key={h} style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 600, whiteSpace: 'nowrap', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', fontFamily: 'var(--font-ui)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {exams.map((exam, i) => {
                  const langColor = LANG_COLORS[exam.subject_language] || 'var(--gold)';
                  return (
                    <tr
                      key={i}
                      onClick={() => setSelectedExam(exam)}
                      style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s', cursor: 'pointer' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--cream)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 600, color: 'var(--navy)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <div style={{ width: 30, height: 30, borderRadius: '50%', background: `${langColor}15`, border: `1.5px solid ${langColor}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: langColor, fontWeight: 700, fontSize: '0.8rem', flexShrink: 0 }}>
                            {exam.student_name?.[0]?.toUpperCase() || '?'}
                          </div>
                          {exam.student_name}
                        </div>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', color: 'var(--ink-muted)', textAlign: isRtl ? 'right' : 'left' }}>{exam.student_phone || '—'}</td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span style={{ background: `${langColor}10`, border: `1px solid ${langColor}30`, color: langColor, padding: '3px 10px', borderRadius: 100, fontSize: '0.78rem', fontWeight: 600 }}>
                          {LANG_MAP[exam.subject_language]?.[language] || exam.subject_language}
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
                      <td style={{ padding: '0.9rem 1rem', color: 'var(--ink-muted)', fontSize: '0.82rem' }}>
                        {exam.invigilator_name || '—'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--gold)' }}>
                        {exam.certificate_code || '—'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        {exam.is_completed
                          ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#16a34a', fontSize: '0.8rem' }}><CheckCircle size={13} /> {language === 'en' ? 'Completed' : language === 'fr' ? 'Terminé' : 'مكتمل'}</span>
                          : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#d97706', fontSize: '0.8rem' }}><Clock size={13} /> {language === 'en' ? 'In Progress' : language === 'fr' ? 'En cours' : 'جارٍ'}</span>
                        }
                      </td>
                      <td style={{ padding: '0.9rem 1rem', color: 'var(--ink-light)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                        {new Date(exam.created_at).toLocaleDateString(language === 'ar' ? 'ar-DZ' : language === 'fr' ? 'fr-FR' : 'en-US', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', whiteSpace: 'nowrap' }} onClick={e => e.stopPropagation()}>
                        <button
                          onClick={() => handleRegisterStudent(exam)}
                          title={language === 'en' ? 'Register as student' : language === 'fr' ? 'Inscrire étudiant' : 'تسجيل كطالب في المعهد'}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            padding: '0.45rem 0.85rem', background: 'var(--gold)',
                            border: 'none', borderRadius: 8, color: 'var(--white)',
                            fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer',
                            fontFamily: 'inherit'
                          }}
                        >
                          <UserPlus size={13} />
                          {language === 'en' ? 'Register Student' : language === 'fr' ? 'Inscrire étudiant' : 'تسجيل كطالب'}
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
            {language === 'en' ? 'Previous' : language === 'fr' ? 'Précédent' : 'السابق'}
          </button>
          <span style={{ color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
            {language === 'en'
              ? `Page ${page + 1} of ${Math.ceil(total / PAGE_SIZE)}`
              : language === 'fr'
              ? `Page ${page + 1} sur ${Math.ceil(total / PAGE_SIZE)}`
              : `الصفحة ${page + 1} من ${Math.ceil(total / PAGE_SIZE)}`}
          </span>
          <button onClick={() => setPage(page + 1)} disabled={(page + 1) * PAGE_SIZE >= total} style={{ padding: '0.5rem 1.25rem', background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, color: (page + 1) * PAGE_SIZE >= total ? 'var(--border)' : 'var(--navy)', cursor: (page + 1) * PAGE_SIZE >= total ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
            {language === 'en' ? 'Next' : language === 'fr' ? 'Suivant' : 'التالي'}
          </button>
        </div>
      )}

      {/* EXAM DETAILS MODAL */}
      {selectedExam && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0, 19, 38, 0.45)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem',
          direction: isRtl ? 'rtl' : 'ltr', fontFamily: "'Cairo','Segoe UI',sans-serif", textAlign: isRtl ? 'right' : 'left'
        }}>
          <div style={{
            background: 'var(--white)', border: '1px solid var(--border)',
            borderRadius: 16, width: '100%', maxWidth: 540, boxShadow: 'var(--shadow-md)',
            overflow: 'hidden', animation: 'fadeIn 0.2s ease-out'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '1.25rem 1.5rem', background: 'var(--cream)',
              borderBottom: '1px solid var(--border)', display: 'flex',
              alignItems: 'center', justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 42, height: 42, borderRadius: '50%',
                  background: `${LANG_COLORS[selectedExam.subject_language] || 'var(--gold)'}15`,
                  border: `2px solid ${LANG_COLORS[selectedExam.subject_language] || 'var(--gold)'}40`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: LANG_COLORS[selectedExam.subject_language] || 'var(--gold)',
                  fontWeight: 800, fontSize: '1.1rem'
                }}>
                  {selectedExam.student_name?.[0]?.toUpperCase() || '?'}
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
                    {selectedExam.student_name}
                  </h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--gold)', fontFamily: 'monospace', marginTop: 2 }}>
                    {selectedExam.certificate_code || (language === 'en' ? 'No Cert Code' : language === 'fr' ? 'Sans Code' : 'بدون رمز شهادة')}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSelectedExam(null)}
                style={{
                  background: 'transparent', border: 'none', cursor: 'pointer',
                  color: 'var(--ink-muted)', padding: 6, borderRadius: 8,
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
                <div style={{ background: 'var(--cream)', padding: '0.85rem 1rem', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: 3, fontWeight: 600 }}>
                    {language === 'en' ? 'Phone Number' : language === 'fr' ? 'Téléphone' : 'رقم الهاتف'}
                  </span>
                  <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--navy)', display: 'inline-block' }}>{selectedExam.student_phone || '—'}</span>
                </div>

                <div style={{ background: 'var(--cream)', padding: '0.85rem 1rem', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: 3, fontWeight: 600 }}>
                    {language === 'en' ? 'Selected Language' : language === 'fr' ? 'Langue Sélectionnée' : 'اللغة المحددة'}
                  </span>
                  <span style={{
                    color: LANG_COLORS[selectedExam.subject_language] || 'var(--gold)',
                    fontWeight: 700, fontSize: '0.9rem'
                  }}>
                    {LANG_MAP[selectedExam.subject_language]?.[language] || selectedExam.subject_language}
                  </span>
                </div>

                <div style={{ background: 'var(--cream)', padding: '0.85rem 1rem', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: 3, fontWeight: 600 }}>
                    {language === 'en' ? 'Assessed Level' : language === 'fr' ? 'Niveau Évalué' : 'المستوى المقيم'}
                  </span>
                  <span style={{
                    display: 'inline-block', background: 'var(--gold)', color: 'var(--white)',
                    padding: '2px 10px', borderRadius: 100, fontWeight: 800, fontSize: '0.85rem'
                  }}>
                    {selectedExam.final_level || selectedExam.current_level || '—'}
                  </span>
                </div>

                <div style={{ background: 'var(--cream)', padding: '0.85rem 1rem', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: 3, fontWeight: 600 }}>
                    {language === 'en' ? 'Direct Score' : language === 'fr' ? 'Score Direct' : 'النتيجة المباشرة'}
                  </span>
                  <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'monospace' }}>
                    {selectedExam.score != null ? `${selectedExam.score} / ${selectedExam.total_questions || 50}` : '—'}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', borderTop: '1px solid var(--border)', paddingTop: '1rem', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink)' }}>
                  <span style={{ color: 'var(--ink-muted)' }}>{language === 'en' ? 'Supervisor:' : language === 'fr' ? 'Superviseur:' : 'المشرف على الجلسة:'}</span>
                  <span style={{ fontWeight: 600 }}>{selectedExam.invigilator_name || (language === 'en' ? 'Automatic' : language === 'fr' ? 'Automatique' : 'تلقائي (بدون مشرف)')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink)' }}>
                  <span style={{ color: 'var(--ink-muted)' }}>{language === 'en' ? 'Exam Status:' : language === 'fr' ? 'Statut d\'examen:' : 'حالة الاختبار:'}</span>
                  <span>
                    {selectedExam.is_completed
                      ? <span style={{ color: '#16a34a', fontWeight: 700 }}><CheckCircle size={13} style={{ verticalAlign: 'middle', margin: '0 4px' }} /> {language === 'en' ? 'Completed' : language === 'fr' ? 'Terminé' : 'مكتمل'}</span>
                      : <span style={{ color: '#d97706', fontWeight: 700 }}><Clock size={13} style={{ verticalAlign: 'middle', margin: '0 4px' }} /> {language === 'en' ? 'In Progress' : language === 'fr' ? 'En cours' : 'غير مكتمل'}</span>
                    }
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink)' }}>
                  <span style={{ color: 'var(--ink-muted)' }}>{language === 'en' ? 'Date & Time:' : language === 'fr' ? 'Date et Heure:' : 'تاريخ وتوقيت الاختبار:'}</span>
                  <span style={{ color: 'var(--ink-light)' }}>
                    {new Date(selectedExam.created_at).toLocaleString(language === 'ar' ? 'ar-DZ' : language === 'fr' ? 'fr-FR' : 'en-US', { dateStyle: 'full', timeStyle: 'short' })}
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div style={{
              padding: '1.25rem 1.5rem', background: 'var(--cream)',
              borderTop: '1px solid var(--border)', display: 'flex', gap: 10, justifyContent: 'flex-start'
            }}>
              <button
                onClick={() => {
                  const ex = selectedExam;
                  setSelectedExam(null);
                  handleRegisterStudent(ex);
                }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  background: 'var(--gold)', border: 'none', borderRadius: 10,
                  color: 'var(--white)', fontWeight: 700, fontSize: '0.9rem',
                  padding: '0.75rem 1.75rem', cursor: 'pointer', fontFamily: 'inherit'
                }}
              >
                <UserPlus size={16} />
                {language === 'en' ? 'Register as Student' : language === 'fr' ? 'Inscrire comme étudiant' : 'تسجيل كطالب في المعهد'}
              </button>
              <button
                onClick={() => setSelectedExam(null)}
                style={{
                  padding: '0.75rem 1.25rem', background: 'var(--white)',
                  border: '1px solid var(--border)', borderRadius: 10,
                  color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem'
                }}
              >
                {language === 'en' ? 'Close' : language === 'fr' ? 'Fermer' : 'إغلاق'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

