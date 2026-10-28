import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, User, BookOpen, GraduationCap, FileCheck, X, ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { portalClient } from '../../lib/portalClient';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { getSpecializationLabel } from '../constants/teacherSpecializations';

const TEXT = {
  placeholder: { ar: 'ابحث عن طالب، كورس، معلم، أو نتيجة اختبار الجاهزية... (Esc للإغلاق)', en: 'Search for student, course, teacher, or placement exam... (Esc to close)', fr: 'Rechercher un étudiant, cours, enseignant ou résultat... (Esc pour fermer)' },
  placeholderRecep: { ar: 'ابحث عن طالب، كورس، أو نتيجة اختبار الجاهزية... (Esc للإغلاق)', en: 'Search for student, course, or placement exam... (Esc to close)', fr: 'Rechercher un étudiant, cours ou résultat... (Esc pour fermer)' },
  noResults: { ar: 'لم يتم العثور على نتائج مطابقة لـ', en: 'No matching results found for', fr: 'Aucun résultat trouvé pour' },
  students: { ar: 'الطلاب', en: 'Students', fr: 'Étudiants' },
  courses: { ar: 'الكورسات الأكاديمية', en: 'Courses', fr: 'Cours' },
  teachers: { ar: 'المعلمون', en: 'Teachers', fr: 'Enseignants' },
  placements: { ar: 'اختبارات تحديد المستوى', en: 'Placement Exams', fr: 'Tests de niveau' },
  quickTip: { ar: 'اضغط Ctrl + K للفتح والسحب بسرعة في أي صفحة', en: 'Press Ctrl + K anytime to open quick search', fr: 'Appuyez sur Ctrl + K à tout moment pour ouvrir la recherche' },
};

export default function GlobalSearchModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { language, isRtl } = useLanguage();
  const { profile, role, isReceptionist } = useAuth();
  const effectiveRole = role || profile?.role;
  const isRecep = isReceptionist || effectiveRole === 'receptionist';
  const lang = language || 'ar';
  const t = (k) => TEXT[k]?.[lang] || TEXT[k]?.ar || '';

  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState({
    students: [],
    courses: [],
    teachers: [],
    placements: [],
  });

  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setResults({ students: [], courses: [], teachers: [], placements: [] });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults({ students: [], courses: [], teachers: [], placements: [] });
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      const q = query.trim().toLowerCase();

      try {
        const [stRes, crRes, tcRes, plRes] = await Promise.all([
          portalClient.database.from('academy_students').select('id, full_name, phone, target_language, status').or(`full_name.ilike.%${q}%,phone.ilike.%${q}%,email.ilike.%${q}%`).limit(4),
          portalClient.database.from('academy_courses').select('id, title_ar, title_en, title_fr, status, price').or(`title_ar.ilike.%${q}%,title_en.ilike.%${q}%,title_fr.ilike.%${q}%`).limit(4),
          isRecep
            ? Promise.resolve({ data: [] })
            : portalClient.database.from('academy_teachers').select('id, full_name, phone, specialization, status').or(`full_name.ilike.%${q}%,phone.ilike.%${q}%`).limit(4),
          portalClient.database.from('placement_test_results').select('id, full_name, phone, target_language, recommended_level').or(`full_name.ilike.%${q}%,phone.ilike.%${q}%`).limit(4),
        ]);

        setResults({
          students: stRes.data || [],
          courses: crRes.data || [],
          teachers: tcRes.data || [],
          placements: plRes.data || [],
        });
      } catch (err) {
        console.error('Global search error:', err);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query, isRecep]);

  if (!isOpen) return null;

  const totalHits = results.students.length + results.courses.length + results.teachers.length + results.placements.length;
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  function handleNavigate(path) {
    navigate(path);
    onClose();
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: 'rgba(10, 25, 47, 0.65)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '5vh 1rem 2rem',
        direction: isRtl ? 'rtl' : 'ltr',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 680,
          background: 'var(--white)',
          borderRadius: 16,
          boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)',
          border: '1px solid var(--border)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '85vh',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Search Header Input */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '1.15rem 1.25rem',
            borderBottom: '1px solid var(--border)',
            background: 'var(--cream)',
          }}
        >
          {loading ? (
            <Loader2 size={20} style={{ color: 'var(--gold)', animation: 'spin 1s linear infinite' }} />
          ) : (
            <Search size={20} style={{ color: 'var(--ink-muted)' }} />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={isRecep ? t('placeholderRecep') : t('placeholder')}
            style={{
              flex: 1,
              border: 'none',
              background: 'transparent',
              fontSize: '1rem',
              fontWeight: 600,
              color: 'var(--ink)',
              outline: 'none',
              fontFamily: 'inherit',
            }}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)' }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Search Results Content */}
        <div style={{ padding: '1rem 1.25rem', overflowY: 'auto', flex: 1 }}>
          {!query.trim() && (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--ink-muted)' }}>
              <Search size={40} style={{ color: 'var(--border)', marginBottom: 12 }} />
              <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 600 }}>{t('quickTip')}</p>
            </div>
          )}

          {query.trim() && !loading && totalHits === 0 && (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--ink-muted)' }}>
              <p style={{ margin: 0, fontSize: '0.92rem' }}>
                {t('noResults')} <strong>"{query}"</strong>
              </p>
            </div>
          )}

          {/* Students Category */}
          {results.students.length > 0 && (
            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 800, color: 'var(--gold)', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>
                <GraduationCap size={14} /> {t('students')}
              </div>
              {results.students.map(st => (
                <div
                  key={st.id}
                  onClick={() => handleNavigate(`/portal/students/${st.id}`)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.65rem 0.85rem',
                    borderRadius: 8,
                    cursor: 'pointer',
                    transition: 'background 0.15s',
                    marginBottom: 4,
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--cream)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(12,36,60,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--navy)' }}>
                      <User size={16} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--ink)' }}>{st.full_name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{st.phone} • {st.target_language}</div>
                    </div>
                  </div>
                  <BackArrow size={16} style={{ color: 'var(--ink-muted)' }} />
                </div>
              ))}
            </div>
          )}

          {/* Courses Category */}
          {results.courses.length > 0 && (
            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 800, color: 'var(--gold)', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>
                <BookOpen size={14} /> {t('courses')}
              </div>
              {results.courses.map(cr => {
                const title = cr[`title_${lang}`] || cr.title_ar || cr.title_en;
                return (
                  <div
                    key={cr.id}
                    onClick={() => handleNavigate(`/portal/courses/${cr.id}`)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.65rem 0.85rem',
                      borderRadius: 8,
                      cursor: 'pointer',
                      transition: 'background 0.15s',
                      marginBottom: 4,
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--cream)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(196,149,42,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gold)' }}>
                        <BookOpen size={16} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--ink)' }}>{title}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{cr.price} DZD</div>
                      </div>
                    </div>
                    <BackArrow size={16} style={{ color: 'var(--ink-muted)' }} />
                  </div>
                );
              })}
            </div>
          )}

          {/* Teachers Category */}
          {results.teachers.length > 0 && (
            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 800, color: 'var(--gold)', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>
                <User size={14} /> {t('teachers')}
              </div>
              {results.teachers.map(tc => (
                <div
                  key={tc.id}
                  onClick={() => handleNavigate(`/portal/teachers/${tc.id}`)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.65rem 0.85rem',
                    borderRadius: 8,
                    cursor: 'pointer',
                    transition: 'background 0.15s',
                    marginBottom: 4,
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--cream)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(12,36,60,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--navy)' }}>
                      <User size={16} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--ink)' }}>{tc.full_name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                        {tc.phone ? `${tc.phone} • ` : ''}{getSpecializationLabel(tc.specialization, lang)}
                      </div>
                    </div>
                  </div>
                  <BackArrow size={16} style={{ color: 'var(--ink-muted)' }} />
                </div>
              ))}
            </div>
          )}

          {/* Placement Test Category */}
          {results.placements.length > 0 && (
            <div style={{ marginBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 800, color: 'var(--gold)', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>
                <FileCheck size={14} /> {t('placements')}
              </div>
              {results.placements.map(pl => (
                <div
                  key={pl.id}
                  onClick={() => handleNavigate(`/portal/placement-history`)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.65rem 0.85rem',
                    borderRadius: 8,
                    cursor: 'pointer',
                    transition: 'background 0.15s',
                    marginBottom: 4,
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--cream)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(34,197,94,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#16a34a' }}>
                      <FileCheck size={16} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--ink)' }}>{pl.full_name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{pl.target_language} • Level: {pl.recommended_level}</div>
                    </div>
                  </div>
                  <BackArrow size={16} style={{ color: 'var(--ink-muted)' }} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
