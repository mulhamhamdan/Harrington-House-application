import React, { useEffect, useState } from 'react';
import { portalClient } from '../../lib/portalClient';
import { Users, GraduationCap, DollarSign, ClipboardList, TrendingUp, CheckCircle, AlertCircle, Clock } from 'lucide-react';

function StatCard({ icon: Icon, label, value, sub, color = '#c4952a', trend }) {
  return (
    <div style={{
      background: 'var(--white)',
      border: '1px solid var(--border)',
      borderRadius: 14, padding: '1.5rem',
      display: 'flex', flexDirection: 'column', gap: 12,
      transition: 'border-color 0.2s, transform 0.2s, box-shadow 0.2s',
      cursor: 'default',
      boxShadow: 'var(--shadow-sm)',
    }}
    onMouseEnter={e => { e.currentTarget.style.borderColor = color; e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }}
    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', direction: 'rtl' }}>
        <span style={{ color: 'var(--ink-muted)', fontSize: '0.85rem', fontWeight: 600, fontFamily: 'var(--font-ui)', textTransform: 'uppercase' }}>{label}</span>
        <div style={{
          width: 42, height: 42, borderRadius: 10,
          background: `${color}15`, border: `1px solid ${color}25`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={20} color={color} />
        </div>
      </div>
      <div style={{ direction: 'rtl' }}>
        <div style={{ color: 'var(--navy)', fontWeight: 800, fontSize: '2.2rem', lineHeight: 1, fontFamily: 'var(--font-display)' }}>{value}</div>
        {sub && <div style={{ color: 'var(--ink-light)', fontSize: '0.78rem', marginTop: 4 }}>{sub}</div>}
      </div>
      {trend !== undefined && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, direction: 'rtl' }}>
          <TrendingUp size={13} color={trend >= 0 ? '#4ade80' : '#f87171'} />
          <span style={{ color: trend >= 0 ? '#4ade80' : '#f87171', fontSize: '0.75rem' }}>
            {trend >= 0 ? '+' : ''}{trend}% هذا الشهر
          </span>
        </div>
      )}
    </div>
  );
}

export default function DashboardOverview() {
  const [stats, setStats] = useState({ students: 0, teachers: 0, exams: 0, payments: 0 });
  const [recentExams, setRecentExams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [studRes, teachRes, examRes, payRes, recentExamRes] = await Promise.all([
          portalClient.database.from('academy_students').select('id', { count: 'exact', head: true }),
          portalClient.database.from('academy_teachers').select('id', { count: 'exact', head: true }),
          portalClient.database.from('placement_exams').select('id', { count: 'exact', head: true }).eq('is_completed', true),
          portalClient.database.from('academy_payments').select('amount_paid'),
          portalClient.database.from('placement_exams')
            .select('student_name, subject_language, final_level, score, total_questions, created_at, is_completed')
            .order('created_at', { ascending: false })
            .limit(5),
        ]);
        const totalPaid = (payRes.data || []).reduce((s, r) => s + Number(r.amount_paid || 0), 0);
        setStats({
          students: studRes.count || 0,
          teachers: teachRes.count || 0,
          exams: examRes.count || 0,
          payments: totalPaid,
        });
        setRecentExams(recentExamRes.data || []);
      } catch (e) {
        console.warn('Dashboard load error:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const LANG_MAP = { english: 'الإنجليزية', french: 'الفرنسية', german: 'الألمانية', spanish: 'الإسبانية' };

  return (
    <div style={{ padding: '2.5rem 2rem', direction: 'rtl', color: 'var(--ink)' }}>
      {/* Page header */}
      <div style={{ marginBottom: '2.5rem' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 700, margin: 0, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>مرحباً بك في البوابة الإدارية 👋</h1>
        <p style={{ color: 'var(--ink-muted)', marginTop: 8, fontSize: '0.95rem' }}>
          نظرة عامة شاملة على أداء المعهد ونشاطاته
        </p>
      </div>

      {/* Stats grid */}
      {loading ? (
        <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)', padding: '3rem' }}>جاري التحميل...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
          <StatCard icon={Users} label="إجمالي الطلاب" value={stats.students} sub="طالب مسجل" color="#60a5fa" trend={12} />
          <StatCard icon={GraduationCap} label="المعلمون النشطون" value={stats.teachers} sub="عضو هيئة تدريسية" color="#4ade80" />
          <StatCard icon={ClipboardList} label="اختبارات منجزة" value={stats.exams} sub="اختبار قبول مكتمل" color="#c4952a" trend={8} />
          <StatCard icon={DollarSign} label="إجمالي المحصلات" value={`${stats.payments.toLocaleString('ar-DZ')} دج`} sub="المدفوعات المسجلة" color="#a78bfa" />
        </div>
      )}

      {/* Recent placement exams */}
      <div style={{
        background: 'var(--white)', border: '1px solid var(--border)',
        borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)',
      }}>
        <div style={{
          padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <ClipboardList size={18} color="var(--gold)" />
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>آخر اختبارات القبول</h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ background: 'var(--cream)', borderBottom: '1px solid var(--border)' }}>
                {['اسم المتقدم', 'اللغة', 'المستوى النهائي', 'النتيجة', 'الحالة', 'التاريخ'].map(h => (
                  <th key={h} style={{ padding: '0.85rem 1rem', textAlign: 'right', color: 'var(--ink-muted)', fontWeight: 600, whiteSpace: 'nowrap', fontFamily: 'var(--font-ui)', fontSize: '0.75rem' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recentExams.length === 0 ? (
                <tr><td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-light)' }}>لا توجد بيانات بعد</td></tr>
              ) : recentExams.map((exam, i) => (
                <tr key={i} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--cream)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--navy)' }}>{exam.student_name}</td>
                  <td style={{ padding: '0.85rem 1rem', color: 'var(--ink-muted)' }}>{LANG_MAP[exam.subject_language] || exam.subject_language}</td>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <span style={{ background: 'var(--cream)', border: '1px solid var(--border)', color: 'var(--gold)', padding: '2px 10px', borderRadius: 100, fontWeight: 700, fontSize: '0.8rem' }}>
                      {exam.final_level || '—'}
                    </span>
                  </td>
                  <td style={{ padding: '0.85rem 1rem', color: 'var(--ink)', fontFamily: 'monospace', fontWeight: 600 }}>
                    {exam.score != null ? `${exam.score}/${exam.total_questions || '?'}` : '—'}
                  </td>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    {exam.is_completed
                      ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#4ade80', fontSize: '0.8rem' }}><CheckCircle size={13} /> مكتمل</span>
                      : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#fbbf24', fontSize: '0.8rem' }}><Clock size={13} /> جارٍ</span>
                    }
                  </td>
                  <td style={{ padding: '0.85rem 1rem', color: 'var(--ink-light)', fontSize: '0.8rem' }}>
                    {new Date(exam.created_at).toLocaleDateString('ar-DZ', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
