import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import EmptyState from '../../components/EmptyState';
import { Search, Plus, User, Phone, Mail, Globe, Filter, Eye, Trash2, CheckCircle, XCircle, Clock } from 'lucide-react';

const LANG_COLORS = {
  english: '#3b82f6',
  french: '#8b5cf6',
  german: '#f59e0b',
  spanish: '#ec4899',
};

const LANG_LABELS = {
  english: { ar: 'الإنجليزية', en: 'English', fr: 'Anglais' },
  french:  { ar: 'الفرنسية',  en: 'French',  fr: 'Français' },
  german:  { ar: 'الألمانية',  en: 'German',  fr: 'Allemand' },
  spanish: { ar: 'الإسبانية',  en: 'Spanish', fr: 'Espagnol' },
};

const STATUS_CONFIG = {
  active:    { label: { ar: 'نشط', en: 'Active', fr: 'Actif' }, color: '#4ade80', bg: 'rgba(74,222,128,0.12)' },
  inactive:  { label: { ar: 'غير نشط', en: 'Inactive', fr: 'Inactif' }, color: '#f87171', bg: 'rgba(248,113,113,0.12)' },
  graduated: { label: { ar: 'متخرج', en: 'Graduated', fr: 'Diplômé' }, color: '#60a5fa', bg: 'rgba(96,165,250,0.12)' },
  suspended: { label: { ar: 'موقوف', en: 'Suspended', fr: 'Suspendu' }, color: '#fbbf24', bg: 'rgba(251,191,36,0.12)' },
};

export default function StudentList() {
  const { isAdmin, isReceptionist } = useAuth();
  const { language, isRtl } = useLanguage();
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterLang, setFilterLang] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 20;

  async function loadStudents() {
    setLoading(true);
    try {
      let query = portalClient.database
        .from('academy_students')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

      if (filterLang) query = query.eq('target_language', filterLang);
      if (filterStatus) query = query.eq('status', filterStatus);

      const { data, count, error } = await query;
      if (!error) {
        let rows = data || [];
        if (search.trim()) {
          const s = search.toLowerCase();
          rows = rows.filter(r =>
            r.student_name?.toLowerCase().includes(s) ||
            r.phone?.includes(s) ||
            r.email?.toLowerCase().includes(s)
          );
        }
        setStudents(rows);
        setTotal(count || 0);
      }
    } catch (e) {
      console.warn('Student load error:', e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadStudents(); }, [page, filterLang, filterStatus]);
  useEffect(() => { setPage(0); loadStudents(); }, [search]);

  async function handleDelete(id, name) {
    const confirmMsg = language === 'en'
      ? `Are you sure you want to delete student "${name}"?`
      : language === 'fr'
      ? `Êtes-vous sûr de vouloir supprimer l'étudiant "${name}" ?`
      : `هل أنت متأكد من حذف الطالب "${name}"؟`;
    if (!window.confirm(confirmMsg)) return;
    await portalClient.database.from('academy_students').delete().eq('id', id);
    loadStudents();
  }

  return (
    <div style={{ padding: '2rem', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {language === 'en' ? 'Student Management' : language === 'fr' ? 'Gestion des Étudiants' : 'إدارة الطلاب'}
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            {language === 'en'
              ? `${total.toLocaleString('en-US')} enrolled students in system`
              : language === 'fr'
              ? `${total.toLocaleString('fr-FR')} étudiants inscrits dans le système`
              : `${total.toLocaleString('ar-DZ')} طالب مسجل في النظام`}
          </p>
        </div>
        {(isAdmin || isReceptionist) && (
          <button
            id="add-student-btn"
            onClick={() => navigate('/portal/students/add')}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'linear-gradient(135deg, #c4952a, #d4a835)',
              border: 'none', borderRadius: 10, color: '#001326',
              fontWeight: 700, fontSize: '0.9rem', padding: '0.7rem 1.4rem',
              cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            <Plus size={18} />
            {language === 'en' ? 'Add New Student' : language === 'fr' ? 'Ajouter un étudiant' : 'تسجيل طالب جديد'}
          </button>
        )}
      </div>

      {/* Filters bar */}
      <div style={{
        background: 'var(--white)', border: '1px solid var(--border)',
        borderRadius: 12, padding: '1rem 1.25rem', marginBottom: '1.5rem',
        display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center',
        boxShadow: 'var(--shadow-sm)'
      }}>
        {/* Search */}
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
            id="student-search"
            type="text"
            placeholder={
              language === 'en' ? 'Search student name, phone, or email...' :
              language === 'fr' ? 'Rechercher par nom, téléphone ou email...' :
              'البحث بالاسم أو الهاتف أو البريد...'
            }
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

        {/* Language filter */}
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
          <option value="">{language === 'en' ? 'All Languages' : language === 'fr' ? 'Toutes les langues' : 'كل اللغات'}</option>
          <option value="english">{LANG_LABELS.english[language]}</option>
          <option value="french">{LANG_LABELS.french[language]}</option>
          <option value="german">{LANG_LABELS.german[language]}</option>
          <option value="spanish">{LANG_LABELS.spanish[language]}</option>
        </select>

        {/* Status filter */}
        <select
          value={filterStatus}
          onChange={e => { setFilterStatus(e.target.value); setPage(0); }}
          style={{
            padding: '0.65rem 1rem', background: 'var(--cream)',
            border: '1px solid var(--border)', borderRadius: 8,
            color: filterStatus ? 'var(--navy)' : 'var(--ink-light)',
            fontSize: '0.875rem', cursor: 'pointer', outline: 'none', fontFamily: 'inherit',
          }}
        >
          <option value="">{language === 'en' ? 'All Statuses' : language === 'fr' ? 'Tous les statuts' : 'كل الحالات'}</option>
          <option value="active">{STATUS_CONFIG.active.label[language]}</option>
          <option value="inactive">{STATUS_CONFIG.inactive.label[language]}</option>
          <option value="graduated">{STATUS_CONFIG.graduated.label[language]}</option>
          <option value="suspended">{STATUS_CONFIG.suspended.label[language]}</option>
        </select>
      </div>

      {/* Table */}
      <div style={{
        background: 'var(--white)', border: '1px solid var(--border)',
        borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)'
      }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>
            {language === 'en' ? 'Loading students...' : language === 'fr' ? 'Chargement...' : 'جاري التحميل...'}
          </div>
        ) : students.length === 0 ? (
          <EmptyState
            title={language === 'en' ? 'No students found' : language === 'fr' ? 'Aucun étudiant trouvé' : 'لم يتم العثور على أي طالب'}
            description={search ? (language === 'en' ? `No results match "${search}". Try another keyword or clear filters.` : language === 'fr' ? `Aucun résultat pour "${search}". Essayez un autre terme.` : `لا توجد نتائج مطابقة لـ "${search}". جرب كلمة أخرى أو أفرغ الفلاتر.`) : (language === 'en' ? 'There are no registered students yet in the academy.' : language === 'fr' ? "Aucun étudiant enregistré pour le moment." : 'لا يوجد طلاب مسجلون حالياً في الأكاديمية.')}
            icon={User}
            actionLabel={language === 'en' ? 'Register New Student' : language === 'fr' ? 'Inscrire un étudiant' : 'تسجيل طالب جديد'}
            onAction={() => navigate('/portal/students/add')}
          />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--cream)' }}>
                  {[
                    language === 'en' ? 'Name' : language === 'fr' ? 'Nom' : 'الاسم',
                    language === 'en' ? 'Phone' : language === 'fr' ? 'Téléphone' : 'الهاتف',
                    language === 'en' ? 'Email' : language === 'fr' ? 'Email' : 'البريد الإلكتروني',
                    language === 'en' ? 'Target Language' : language === 'fr' ? 'Langue Visée' : 'اللغة المستهدفة',
                    language === 'en' ? 'Level' : language === 'fr' ? 'Niveau' : 'المستوى',
                    language === 'en' ? 'Status' : language === 'fr' ? 'Statut' : 'الحالة',
                    language === 'en' ? 'Registration Date' : language === 'fr' ? 'Date d\'inscription' : 'تاريخ التسجيل',
                    language === 'en' ? 'Actions' : language === 'fr' ? 'Actions' : 'إجراءات',
                  ].map(h => (
                    <th key={h} style={{ padding: '0.9rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 600, whiteSpace: 'nowrap', fontSize: '0.8rem', letterSpacing: '0.03em', fontFamily: 'var(--font-ui)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {students.map(s => {
                  const st = STATUS_CONFIG[s.status] || STATUS_CONFIG.active;
                  const stLabel = st.label[language] || st.label.ar;
                  const langColor = LANG_COLORS[s.target_language] || 'var(--gold)';
                  return (
                    <tr
                      key={s.id}
                      style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s', cursor: 'pointer' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--cream)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      onClick={() => navigate(`/portal/students/${s.id}`)}
                    >
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
                            background: `${langColor}15`, border: `1.5px solid ${langColor}30`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: langColor, fontWeight: 700, fontSize: '0.85rem',
                          }}>
                            {s.student_name?.[0]?.toUpperCase() || '?'}
                          </div>
                          <span style={{ fontWeight: 600, color: 'var(--navy)' }}>{s.student_name}</span>
                        </div>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', color: 'var(--ink-muted)', textAlign: isRtl ? 'right' : 'left' }}>{s.phone}</td>
                      <td style={{ padding: '0.9rem 1rem', color: 'var(--ink-light)', textAlign: isRtl ? 'right' : 'left', fontSize: '0.8rem' }}>{s.email || '—'}</td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span style={{ background: `${langColor}10`, border: `1px solid ${langColor}30`, color: langColor, padding: '3px 10px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 600 }}>
                          {LANG_LABELS[s.target_language]?.[language] || s.target_language || '—'}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span style={{ background: 'var(--cream)', border: '1px solid var(--border)', color: 'var(--gold)', padding: '3px 10px', borderRadius: 100, fontWeight: 700, fontSize: '0.8rem' }}>
                          {s.level || '—'}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span style={{ background: st.bg, color: st.color, padding: '3px 10px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 600 }}>
                          {stLabel}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', color: 'var(--ink-light)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        {s.registration_date
                          ? new Date(s.registration_date).toLocaleDateString(language === 'ar' ? 'ar-DZ' : language === 'fr' ? 'fr-FR' : 'en-US', { day: '2-digit', month: 'short', year: 'numeric' })
                          : '—'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            onClick={() => navigate(`/portal/students/${s.id}`)}
                            style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(96,165,250,0.12)', border: '1px solid rgba(96,165,250,0.25)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#60a5fa' }}
                            title={language === 'en' ? 'View Profile' : language === 'fr' ? 'Voir profil' : 'عرض الملف'}
                          >
                            <Eye size={14} />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => handleDelete(s.id, s.student_name)}
                              style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(248,113,113,0.12)', border: '1px solid rgba(248,113,113,0.25)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f87171' }}
                              title={language === 'en' ? 'Delete Student' : language === 'fr' ? 'Supprimer l\'étudiant' : 'حذف الطالب'}
                            >
                              <Trash2 size={14} />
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

      {/* Pagination */}
      {total > PAGE_SIZE && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: '1.5rem', alignItems: 'center' }}>
          <button
            onClick={() => setPage(Math.max(0, page - 1))}
            disabled={page === 0}
            style={{ padding: '0.5rem 1.25rem', background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, color: page === 0 ? 'var(--border)' : 'var(--navy)', cursor: page === 0 ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}
          >
            {language === 'en' ? 'Previous' : language === 'fr' ? 'Précédent' : 'السابق'}
          </button>
          <span style={{ color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
            {language === 'en'
              ? `Page ${page + 1} of ${Math.ceil(total / PAGE_SIZE)}`
              : language === 'fr'
              ? `Page ${page + 1} sur ${Math.ceil(total / PAGE_SIZE)}`
              : `الصفحة ${page + 1} من ${Math.ceil(total / PAGE_SIZE)}`}
          </span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={(page + 1) * PAGE_SIZE >= total}
            style={{ padding: '0.5rem 1.25rem', background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, color: (page + 1) * PAGE_SIZE >= total ? 'var(--border)' : 'var(--navy)', cursor: (page + 1) * PAGE_SIZE >= total ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}
          >
            {language === 'en' ? 'Next' : language === 'fr' ? 'Suivant' : 'التالي'}
          </button>
        </div>
      )}
    </div>
  );
}

