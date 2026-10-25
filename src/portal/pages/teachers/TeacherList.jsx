import React, { useEffect, useState } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import EmptyState from '../../components/EmptyState';
import { Users, Search, Plus, Phone, Mail, Award, DollarSign, Download, ChevronRight, Edit2, Trash2, ShieldCheck, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  TEACHER_SPECIALIZATION_GROUPS,
  getSpecializationLabel,
  getSpecializationColor,
} from '../../constants/teacherSpecializations';
import TeacherContractModal from '../../components/teachers/TeacherContractModal';

export default function TeacherList() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { language, isRtl } = useLanguage();
  const isAdmin = profile?.role === 'admin';

  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterLang, setFilterLang] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [contractTeacher, setContractTeacher] = useState(null);

  async function loadTeachers() {
    setLoading(true);
    try {
      let query = portalClient.database
        .from('academy_teachers')
        .select('*')
        .order('created_at', { ascending: false });

      if (filterStatus) query = query.eq('status', filterStatus);

      const { data, error } = await query;
      if (!error) {
        let rows = data || [];
        if (filterLang) {
          rows = rows.filter(t => t.specialization?.toLowerCase() === filterLang.toLowerCase());
        }
        if (search.trim()) {
          const s = search.toLowerCase();
          rows = rows.filter(t =>
            t.full_name?.toLowerCase().includes(s) ||
            t.phone?.includes(s) ||
            t.email?.toLowerCase().includes(s)
          );
        }
        setTeachers(rows);
      }
    } catch (e) {
      console.warn('Load teachers error:', e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTeachers();
  }, [filterLang, filterStatus, search]);

  function exportCSV() {
    const headers = [
      language === 'en' ? 'Full Name' : language === 'fr' ? 'Nom Complet' : 'الاسم الكامل',
      language === 'en' ? 'Phone' : language === 'fr' ? 'Téléphone' : 'الهاتف',
      language === 'en' ? 'Email' : language === 'fr' ? 'Email' : 'البريد الإلكتروني',
      language === 'en' ? 'Specialization' : language === 'fr' ? 'Spécialité' : 'التخصص',
      language === 'en' ? 'Hourly Rate' : language === 'fr' ? 'Taux Horaire' : 'الأجر بالساعة',
      language === 'en' ? 'Status' : language === 'fr' ? 'Statut' : 'الحالة',
    ];
    const rows = teachers.map(t => [
      t.full_name,
      t.phone || '',
      t.email || '',
      getSpecializationLabel(t.specialization, language),
      isAdmin ? (t.hourly_rate || 0) : '***',
      t.status === 'active' ? (language === 'en' ? 'Active' : language === 'fr' ? 'Actif' : 'نشط') : (language === 'en' ? 'Inactive' : language === 'fr' ? 'Inactif' : 'غير نشط')
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `teachers-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={{ padding: '2rem', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {language === 'en' ? 'Faculty & Teachers' : language === 'fr' ? 'Gestion des Enseignants' : 'إدارة الهيئة التدريسية'}
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            {language === 'en'
              ? `Directory of accredited teachers (${teachers.length} teachers)`
              : language === 'fr'
              ? `Annuaire des enseignants agréés (${teachers.length} enseignants)`
              : `سجل المحاضرين والمعلمين المعتمدين بالمعهد (${teachers.length} معلم)`}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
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
            <Download size={16} /> {language === 'en' ? 'Export CSV' : language === 'fr' ? 'Exporter CSV' : 'تصدير CSV'}
          </button>
          {isAdmin && (
            <button
              onClick={() => navigate('/portal/teachers/add')}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: 'var(--gold)', border: 'none',
                borderRadius: 10, color: 'var(--white)', fontWeight: 700,
                fontSize: '0.875rem', padding: '0.65rem 1.25rem',
                cursor: 'pointer', fontFamily: 'inherit', boxShadow: 'var(--shadow-sm)'
              }}
            >
              <Plus size={16} /> {language === 'en' ? 'Add New Teacher' : language === 'fr' ? 'Ajouter un enseignant' : 'إضافة معلم جديد'}
            </button>
          )}
        </div>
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
              language === 'en' ? 'Search teacher name, phone, email...' :
              language === 'fr' ? 'Rechercher par nom, téléphone, email...' :
              'البحث باسم المعلم، الهاتف، البريد...'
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
          />
        </div>

        <select
          value={filterLang}
          onChange={e => setFilterLang(e.target.value)}
          style={{ padding: '0.65rem 1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, color: filterLang ? 'var(--navy)' : 'var(--ink-light)', fontSize: '0.875rem', cursor: 'pointer', outline: 'none', fontFamily: 'inherit' }}
        >
          <option value="">{language === 'en' ? 'All Specializations' : language === 'fr' ? 'Toutes les spécialités' : 'كل التخصصات'}</option>
          {TEACHER_SPECIALIZATION_GROUPS.map(group => (
            <optgroup key={group.id} label={group.label[language] || group.label.ar}>
              {group.options.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label[language] || opt.label.ar}
                </option>
              ))}
            </optgroup>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          style={{ padding: '0.65rem 1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, color: filterStatus ? 'var(--navy)' : 'var(--ink-light)', fontSize: '0.875rem', cursor: 'pointer', outline: 'none', fontFamily: 'inherit' }}
        >
          <option value="">{language === 'en' ? 'All Statuses' : language === 'fr' ? 'Tous les statuts' : 'كل الحالات'}</option>
          <option value="active">{language === 'en' ? 'Active' : language === 'fr' ? 'Actif' : 'نشط'}</option>
          <option value="inactive">{language === 'en' ? 'Inactive' : language === 'fr' ? 'Inactif' : 'غير نشط'}</option>
        </select>
      </div>

      {/* Teachers Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>
          {language === 'en' ? 'Loading teachers...' : language === 'fr' ? 'Chargement...' : 'جاري التحميل...'}
        </div>
      ) : teachers.length === 0 ? (
        <EmptyState
          title={language === 'en' ? 'No teachers found' : language === 'fr' ? 'Aucun enseignant trouvé' : 'لم يتم العثور على أي معلمين'}
          description={search ? (language === 'en' ? `No teachers match "${search}". Try another name or phone number.` : language === 'fr' ? `Aucun enseignant ne correspond à "${search}".` : `لا توجد نتائج مطابقة لـ "${search}". جرب اسماً أو رقماً آخر.`) : (language === 'en' ? 'Add the first instructor to manage their schedule and courses.' : language === 'fr' ? 'Ajoutez le premier enseignant pour gérer son planning.' : 'أضف أول معلم في الأكاديمية لربطه بالكورسات والجداول.')}
          icon={Users}
          actionLabel={isAdmin ? (language === 'en' ? 'Add New Teacher' : language === 'fr' ? 'Ajouter un enseignant' : 'إضافة معلم جديد') : null}
          onAction={isAdmin ? () => navigate('/portal/teachers/add') : null}
        />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.25rem' }}>
          {teachers.map(t => {
            const langColor = getSpecializationColor(t.specialization);
            const specLabel = getSpecializationLabel(t.specialization, language);
            return (
              <div
                key={t.id}
                onClick={() => navigate(`/portal/teachers/${t.id}`)}
                style={{
                  background: 'var(--white)', border: '1px solid var(--border)',
                  borderRadius: 14, padding: '1.25rem', boxShadow: 'var(--shadow-sm)',
                  cursor: 'pointer', transition: 'transform 0.15s, box-shadow 0.15s',
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{
                        width: 44, height: 44, borderRadius: '50%',
                        background: `${langColor}15`, border: `2px solid ${langColor}30`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: langColor, fontWeight: 800, fontSize: '1.1rem'
                      }}>
                        {t.full_name?.[0]?.toUpperCase() || '?'}
                      </div>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
                          {t.full_name}
                        </h3>
                        <span style={{
                          display: 'inline-block', marginTop: 4,
                          background: `${langColor}10`, border: `1px solid ${langColor}30`,
                          color: langColor, padding: '2px 8px', borderRadius: 100,
                          fontSize: '0.72rem', fontWeight: 700
                        }}>
                          {language === 'en' ? `${specLabel} Teacher` : language === 'fr' ? `Enseignant de ${specLabel}` : `مدرس ${specLabel}`}
                        </span>
                      </div>
                    </div>

                    <span style={{
                      padding: '2px 8px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700,
                      background: t.status === 'active' ? 'rgba(22,163,74,0.1)' : 'rgba(100,116,139,0.1)',
                      color: t.status === 'active' ? '#16a34a' : '#64748b',
                      border: `1px solid ${t.status === 'active' ? 'rgba(22,163,74,0.2)' : 'rgba(100,116,139,0.2)'}`
                    }}>
                      {t.status === 'active'
                        ? (language === 'en' ? 'Active' : language === 'fr' ? 'Actif' : 'نشط')
                        : (language === 'en' ? 'Inactive' : language === 'fr' ? 'Inactif' : 'متوقف')}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem', color: 'var(--ink-muted)', marginBottom: '1.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Phone size={13} style={{ color: 'var(--gold)' }} />
                      <span style={{ textAlign: isRtl ? 'right' : 'left' }}>{t.phone || '—'}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Mail size={13} style={{ color: 'var(--gold)' }} />
                      <span style={{ textAlign: isRtl ? 'right' : 'left' }}>{t.email || '—'}</span>
                    </div>
                  </div>

                  {/* Document Badges */}
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: '0.85rem' }}>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      fontSize: '0.7rem', fontWeight: 600, padding: '2px 7px', borderRadius: 6,
                      background: t.id_card_url ? 'rgba(22,163,74,0.08)' : 'rgba(239,68,68,0.08)',
                      color: t.id_card_url ? '#16a34a' : '#ef4444',
                      border: `1px solid ${t.id_card_url ? 'rgba(22,163,74,0.2)' : 'rgba(239,68,68,0.2)'}`
                    }}>
                      🪪 {language === 'en' ? 'ID Card' : language === 'fr' ? 'CNI' : 'الهوية'}: {t.id_card_url ? (language === 'en' ? 'Uploaded' : 'مرفقة') : (language === 'en' ? 'Missing' : 'ناقصة')}
                    </span>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      fontSize: '0.7rem', fontWeight: 600, padding: '2px 7px', borderRadius: 6,
                      background: t.certificate_url ? 'rgba(59,130,246,0.08)' : 'rgba(239,68,68,0.08)',
                      color: t.certificate_url ? '#2563eb' : '#ef4444',
                      border: `1px solid ${t.certificate_url ? 'rgba(59,130,246,0.2)' : 'rgba(239,68,68,0.2)'}`
                    }}>
                      🎓 {language === 'en' ? 'Degree' : language === 'fr' ? 'Diplôme' : 'الشهادة'}: {t.certificate_url ? (language === 'en' ? 'Uploaded' : 'مرفقة') : (language === 'en' ? 'Missing' : 'ناقصة')}
                    </span>
                  </div>
                </div>

                <div style={{
                  borderTop: '1px solid var(--border)', paddingTop: '0.75rem',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  fontSize: '0.82rem', gap: 8, flexWrap: 'wrap'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--navy)', fontWeight: 700 }}>
                    {isAdmin ? (
                      <>
                        <DollarSign size={14} style={{ color: 'var(--gold)' }} />
                        <span>
                          {t.hourly_rate
                            ? `${t.hourly_rate} ${language === 'en' ? 'DZD / hr' : language === 'fr' ? 'DZD / h' : 'د.ج / ساعة'}`
                            : (language === 'en' ? 'Monthly Salary' : language === 'fr' ? 'Salaire Mensuel' : 'راتب شهري')}
                        </span>
                      </>
                    ) : (
                      <span style={{ color: 'var(--ink-muted)', fontSize: '0.78rem' }}>
                        {language === 'en' ? 'Accredited Faculty' : 'أستاذ معتمد'}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setContractTeacher(t);
                      }}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 4,
                        padding: '4px 9px', borderRadius: 6,
                        background: 'rgba(0,19,38,0.06)', border: '1px solid var(--border)',
                        color: 'var(--navy)', fontSize: '0.74rem', fontWeight: 700,
                        cursor: 'pointer', fontFamily: 'inherit'
                      }}
                      title={language === 'en' ? 'Issue / Print Employment Contract' : 'إصدار وطباعة عقد العمل'}
                    >
                      <ShieldCheck size={13} color="var(--gold)" />
                      {language === 'en' ? 'Contract' : language === 'fr' ? 'Contrat' : 'عقد عمل'}
                    </button>

                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--gold)', fontWeight: 700, fontSize: '0.8rem' }}>
                      {language === 'en' ? 'View' : language === 'fr' ? 'Voir' : 'الملف'}
                      <ChevronRight size={14} style={{ transform: isRtl ? 'rotate(180deg)' : 'none' }} />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── TEACHER CONTRACT MODAL ── */}
      {contractTeacher && (
        <TeacherContractModal
          teacher={contractTeacher}
          onClose={() => setContractTeacher(null)}
          onContractSaved={() => {
            loadTeachers();
          }}
        />
      )}
    </div>
  );
}

