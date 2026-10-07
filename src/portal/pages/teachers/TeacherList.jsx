import React, { useEffect, useState } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { Users, Search, Plus, Phone, Mail, Award, DollarSign, Download, ChevronRight, Edit2, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const LANG_MAP = { english: 'الإنجليزية', french: 'الفرنسية', german: 'الألمانية', spanish: 'الإسبانية' };
const LANG_COLORS = { english: '#3b82f6', french: '#8b5cf6', german: '#f59e0b', spanish: '#ec4899' };

export default function TeacherList() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterLang, setFilterLang] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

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
    const headers = ['الاسم الكامل', 'الهاتف', 'البريد الإلكتروني', 'التخصص', 'الأجر بالساعة', 'الحالة'];
    const rows = teachers.map(t => [
      t.full_name,
      t.phone || '',
      t.email || '',
      LANG_MAP[t.specialization] || t.specialization || '',
      t.hourly_rate || 0,
      t.status === 'active' ? 'نشط' : 'غير نشط'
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
    <div style={{ padding: '2rem', direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            إدارة الهيئة التدريسية
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            سجل المحاضرين والمعلمين المعتمدين بالمعهد ({teachers.length} معلم)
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
            <Download size={16} /> تصدير CSV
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
              <Plus size={16} /> إضافة معلم جديد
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
          <Search size={15} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-light)' }} />
          <input
            type="text"
            placeholder="البحث باسم المعلم، الهاتف، البريد..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%', boxSizing: 'border-box',
              padding: '0.65rem 2.5rem 0.65rem 1rem',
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
          <option value="">كل التخصصات</option>
          <option value="english">الإنجليزية</option>
          <option value="french">الفرنسية</option>
          <option value="german">الألمانية</option>
          <option value="spanish">الإسبانية</option>
        </select>

        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          style={{ padding: '0.65rem 1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, color: filterStatus ? 'var(--navy)' : 'var(--ink-light)', fontSize: '0.875rem', cursor: 'pointer', outline: 'none', fontFamily: 'inherit' }}
        >
          <option value="">كل الحالات</option>
          <option value="active">نشط</option>
          <option value="inactive">غير نشط</option>
        </select>
      </div>

      {/* Teachers Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>جاري التحميل...</div>
      ) : teachers.length === 0 ? (
        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>
          <Users size={40} style={{ marginBottom: 12, opacity: 0.3 }} />
          <p>لا يوجد معلمين مطبقين للفلاتر</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.25rem' }}>
          {teachers.map(t => {
            const langColor = LANG_COLORS[t.specialization] || 'var(--gold)';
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
                          مدرس {LANG_MAP[t.specialization] || t.specialization || 'عام'}
                        </span>
                      </div>
                    </div>

                    <span style={{
                      padding: '2px 8px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700,
                      background: t.status === 'active' ? 'rgba(22,163,74,0.1)' : 'rgba(100,116,139,0.1)',
                      color: t.status === 'active' ? '#16a34a' : '#64748b',
                      border: `1px solid ${t.status === 'active' ? 'rgba(22,163,74,0.2)' : 'rgba(100,116,139,0.2)'}`
                    }}>
                      {t.status === 'active' ? 'نشط' : 'متوقف'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem', color: 'var(--ink-muted)', marginBottom: '1.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Phone size={13} style={{ color: 'var(--gold)' }} />
                      <span style={{ direction: 'ltr', textAlign: 'right' }}>{t.phone || '—'}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Mail size={13} style={{ color: 'var(--gold)' }} />
                      <span style={{ direction: 'ltr', textAlign: 'right' }}>{t.email || '—'}</span>
                    </div>
                  </div>
                </div>

                <div style={{
                  borderTop: '1px solid var(--border)', paddingTop: '0.75rem',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  fontSize: '0.82rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--navy)', fontWeight: 700 }}>
                    <DollarSign size={14} style={{ color: 'var(--gold)' }} />
                    <span>{t.hourly_rate ? `${t.hourly_rate} د.ج / ساعة` : 'راتب شهري'}</span>
                  </div>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--gold)', fontWeight: 700, fontSize: '0.8rem' }}>
                    عرض الملف <ChevronRight size={14} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
