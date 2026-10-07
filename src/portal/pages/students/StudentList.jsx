import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { Search, Plus, User, Phone, Mail, Globe, Filter, Eye, Trash2, CheckCircle, XCircle, Clock } from 'lucide-react';

const LANG_COLORS = {
  english: '#3b82f6',
  french: '#8b5cf6',
  german: '#f59e0b',
  spanish: '#ec4899',
};

const LANG_LABELS = {
  english: 'الإنجليزية',
  french: 'الفرنسية',
  german: 'الألمانية',
  spanish: 'الإسبانية',
};

const STATUS_CONFIG = {
  active: { label: 'نشط', color: '#4ade80', bg: 'rgba(74,222,128,0.12)' },
  inactive: { label: 'غير نشط', color: '#f87171', bg: 'rgba(248,113,113,0.12)' },
  graduated: { label: 'متخرج', color: '#60a5fa', bg: 'rgba(96,165,250,0.12)' },
  suspended: { label: 'موقوف', color: '#fbbf24', bg: 'rgba(251,191,36,0.12)' },
};

export default function StudentList() {
  const { isAdmin, isReceptionist } = useAuth();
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
    if (!window.confirm(`هل أنت متأكد من حذف الطالب "${name}"؟`)) return;
    await portalClient.database.from('academy_students').delete().eq('id', id);
    loadStudents();
  }

  return (
    <div style={{ padding: '2rem', direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>إدارة الطلاب</h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            {total.toLocaleString('ar-DZ')} طالب مسجل في النظام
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
            تسجيل طالب جديد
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
          <Search size={15} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-light)' }} />
          <input
            id="student-search"
            type="text"
            placeholder="البحث بالاسم أو الهاتف أو البريد..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%', boxSizing: 'border-box',
              padding: '0.65rem 2.5rem 0.65rem 1rem',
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
          <option value="">كل اللغات</option>
          <option value="english">الإنجليزية</option>
          <option value="french">الفرنسية</option>
          <option value="german">الألمانية</option>
          <option value="spanish">الإسبانية</option>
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
          <option value="">كل الحالات</option>
          <option value="active">نشط</option>
          <option value="inactive">غير نشط</option>
          <option value="graduated">متخرج</option>
          <option value="suspended">موقوف</option>
        </select>
      </div>

      {/* Table */}
      <div style={{
        background: 'var(--white)', border: '1px solid var(--border)',
        borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)'
      }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>جاري التحميل...</div>
        ) : students.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>
            <User size={40} style={{ marginBottom: 12, opacity: 0.3 }} />
            <p>لا يوجد طلاب مطابقون للبحث</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--cream)' }}>
                  {['الاسم', 'الهاتف', 'البريد الإلكتروني', 'اللغة المستهدفة', 'المستوى', 'الحالة', 'تاريخ التسجيل', 'إجراءات'].map(h => (
                    <th key={h} style={{ padding: '0.9rem 1rem', textAlign: 'right', color: 'var(--ink-muted)', fontWeight: 600, whiteSpace: 'nowrap', fontSize: '0.8rem', letterSpacing: '0.03em', fontFamily: 'var(--font-ui)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {students.map(s => {
                  const st = STATUS_CONFIG[s.status] || STATUS_CONFIG.active;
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
                      <td style={{ padding: '0.9rem 1rem', color: 'var(--ink-muted)', direction: 'ltr', textAlign: 'right' }}>{s.phone}</td>
                      <td style={{ padding: '0.9rem 1rem', color: 'var(--ink-light)', direction: 'ltr', textAlign: 'right', fontSize: '0.8rem' }}>{s.email || '—'}</td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span style={{ background: `${langColor}10`, border: `1px solid ${langColor}30`, color: langColor, padding: '3px 10px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 600 }}>
                          {LANG_LABELS[s.target_language] || s.target_language || '—'}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span style={{ background: 'var(--cream)', border: '1px solid var(--border)', color: 'var(--gold)', padding: '3px 10px', borderRadius: 100, fontWeight: 700, fontSize: '0.8rem' }}>
                          {s.level || '—'}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span style={{ background: st.bg, color: st.color, padding: '3px 10px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 600 }}>
                          {st.label}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', color: 'var(--ink-light)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        {s.registration_date
                          ? new Date(s.registration_date).toLocaleDateString('ar-DZ', { day: '2-digit', month: 'short', year: 'numeric' })
                          : '—'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            onClick={() => navigate(`/portal/students/${s.id}`)}
                            style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(96,165,250,0.12)', border: '1px solid rgba(96,165,250,0.25)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#60a5fa' }}
                            title="عرض الملف"
                          >
                            <Eye size={14} />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => handleDelete(s.id, s.student_name)}
                              style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(248,113,113,0.12)', border: '1px solid rgba(248,113,113,0.25)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f87171' }}
                              title="حذف الطالب"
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
            السابق
          </button>
          <span style={{ color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
            الصفحة {page + 1} من {Math.ceil(total / PAGE_SIZE)}
          </span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={(page + 1) * PAGE_SIZE >= total}
            style={{ padding: '0.5rem 1.25rem', background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, color: (page + 1) * PAGE_SIZE >= total ? 'var(--border)' : 'var(--navy)', cursor: (page + 1) * PAGE_SIZE >= total ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}
          >
            التالي
          </button>
        </div>
      )}
    </div>
  );
}
