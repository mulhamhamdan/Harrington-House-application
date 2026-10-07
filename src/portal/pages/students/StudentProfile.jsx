import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import {
  ArrowRight, Edit2, Save, X, User, Phone, Mail, Globe,
  Calendar, Award, ClipboardList, FileText, CheckCircle, Clock,
  Loader2, Trash2, AlertTriangle
} from 'lucide-react';

const LANG_MAP = { english: 'الإنجليزية', french: 'الفرنسية', german: 'الألمانية', spanish: 'الإسبانية' };
const LANG_COLORS = { english: '#3b82f6', french: '#8b5cf6', german: '#f59e0b', spanish: '#ec4899' };
const STATUS_CONFIG = {
  active: { label: 'نشط', color: '#4ade80', bg: 'rgba(74,222,128,0.12)' },
  inactive: { label: 'غير نشط', color: '#f87171', bg: 'rgba(248,113,113,0.12)' },
  graduated: { label: 'متخرج', color: '#60a5fa', bg: 'rgba(96,165,250,0.12)' },
  suspended: { label: 'موقوف', color: '#fbbf24', bg: 'rgba(251,191,36,0.12)' },
};

function InfoRow({ icon: Icon, label, value, ltr = false }) {
  if (!value) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0.65rem 0', borderBottom: '1px solid var(--border)' }}>
      <Icon size={16} color="var(--ink-muted)" style={{ flexShrink: 0 }} />
      <span style={{ color: 'var(--ink-muted)', fontSize: '0.82rem', minWidth: 120, textAlign: 'right', fontFamily: 'var(--font-ui)' }}>{label}</span>
      <span style={{ color: 'var(--ink)', fontSize: '0.9rem', fontWeight: 600, direction: ltr ? 'ltr' : 'rtl' }}>{value}</span>
    </div>
  );
}

export default function StudentProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin, isReceptionist } = useAuth();

  const [student, setStudent] = useState(null);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('profile'); // profile | exams | payments

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [sRes, eRes] = await Promise.all([
        portalClient.database.from('academy_students').select('*').eq('id', id).single(),
        portalClient.database.from('placement_exams').select('*').eq('student_phone', '').order('created_at', { ascending: false }),
      ]);
      if (!sRes.error && sRes.data) {
        setStudent(sRes.data);
        setEditForm(sRes.data);
        // Load exams by phone match
        const phone = sRes.data.phone;
        const { data: examData } = await portalClient.database
          .from('placement_exams')
          .select('*')
          .eq('student_phone', phone)
          .order('created_at', { ascending: false });
        setExams(examData || []);
      }
      setLoading(false);
    }
    load();
  }, [id]);

  async function handleSave() {
    setSaving(true);
    const { error } = await portalClient.database
      .from('academy_students')
      .update({
        student_name: editForm.student_name,
        phone: editForm.phone,
        email: editForm.email,
        date_of_birth: editForm.date_of_birth || null,
        nationality: editForm.nationality || null,
        address: editForm.address || null,
        guardian_name: editForm.guardian_name || null,
        guardian_phone: editForm.guardian_phone || null,
        target_language: editForm.target_language,
        level: editForm.level,
        status: editForm.status,
        notes: editForm.notes || null,
      })
      .eq('id', id);
    setSaving(false);
    if (!error) {
      setStudent({ ...student, ...editForm });
      setEditing(false);
    }
  }

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh', color: 'rgba(255,255,255,0.4)' }}><Loader2 size={32} style={{ animation: 'spin 1s linear infinite' }} /><style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style></div>;
  }

  if (!student) {
    return <div style={{ padding: '3rem', textAlign: 'center', color: '#f87171', direction: 'rtl' }}><AlertTriangle size={40} style={{ marginBottom: 12 }} /><p>الطالب غير موجود</p></div>;
  }

  const st = STATUS_CONFIG[student.status] || STATUS_CONFIG.active;
  const langColor = LANG_COLORS[student.target_language] || '#c4952a';

  const INPUT_S = {
    width: '100%', boxSizing: 'border-box', padding: '0.6rem 0.9rem',
    background: 'var(--cream)', border: '1px solid var(--border)',
    borderRadius: 8, color: 'var(--ink)', fontSize: '0.875rem', outline: 'none',
    fontFamily: 'inherit', direction: 'rtl', transition: 'border-color 0.2s',
  };

  return (
    <div style={{ padding: '2rem', direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>
      {/* Back + Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '1.75rem' }}>
        <button onClick={() => navigate('/portal/students')} style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--navy)' }}>
          <ArrowRight size={16} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>{student.student_name}</h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.85rem' }}>ملف الطالب الشامل</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '1.5rem', alignItems: 'flex-start' }}>
        {/* LEFT PANEL: Avatar + Quick Info */}
        <div>
          {/* Avatar card */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '2rem 1.5rem', textAlign: 'center', marginBottom: '1rem', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{
              width: 80, height: 80, borderRadius: '50%', margin: '0 auto 1rem',
              background: `linear-gradient(135deg, ${langColor}10, ${langColor}25)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '2.5rem', fontWeight: 800, color: langColor, fontFamily: 'var(--font-display)',
              border: `3px solid ${langColor}50`,
            }}>
              {student.student_name?.[0]?.toUpperCase() || '?'}
            </div>
            <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.1rem', fontWeight: 700, color: 'var(--navy)' }}>{student.student_name}</h2>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginBottom: '1rem' }}>
              <span style={{ background: `${langColor}10`, border: `1px solid ${langColor}30`, color: langColor, padding: '3px 12px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 600 }}>
                {LANG_MAP[student.target_language] || student.target_language}
              </span>
              <span style={{ background: 'var(--cream)', border: '1px solid var(--border)', color: 'var(--gold)', padding: '3px 12px', borderRadius: 100, fontWeight: 700, fontSize: '0.8rem' }}>
                {student.level}
              </span>
              <span style={{ background: st.bg, color: st.color, padding: '3px 12px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 600 }}>
                {st.label}
              </span>
            </div>

            {(isAdmin || isReceptionist) && !editing && (
              <button
                id="edit-student-btn"
                onClick={() => setEditing(true)}
                style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 auto', padding: '0.55rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--gold)', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem', fontFamily: 'inherit' }}
              >
                <Edit2 size={14} /> تعديل البيانات
              </button>
            )}
          </div>

          {/* Registration info */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem 1.5rem', boxShadow: 'var(--shadow-sm)' }}>
            <h4 style={{ margin: '0 0 1rem', color: 'var(--navy)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-ui)' }}>
              تواريخ السجل
            </h4>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink)' }}>
              <div style={{ padding: '0.4rem 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--ink-muted)' }}>تاريخ التسجيل: </span>
                {student.registration_date
                  ? new Date(student.registration_date).toLocaleString('ar-DZ', { dateStyle: 'medium', timeStyle: 'short' })
                  : '—'}
              </div>
              <div style={{ padding: '0.4rem 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--ink-muted)' }}>تاريخ الالتحاق: </span>
                {student.enrollment_date
                  ? new Date(student.enrollment_date).toLocaleDateString('ar-DZ', { dateStyle: 'medium' })
                  : '—'}
              </div>
              <div style={{ padding: '0.4rem 0' }}>
                <span style={{ color: 'var(--ink-muted)' }}>آخر تحديث: </span>
                {student.created_at
                  ? new Date(student.created_at).toLocaleDateString('ar-DZ', { dateStyle: 'medium' })
                  : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Tabs */}
        <div>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: 6, marginBottom: '1.25rem', background: 'var(--white)', borderRadius: 10, padding: 6, border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
            {[
              { id: 'profile', label: 'البيانات الشخصية', icon: User },
              { id: 'exams', label: `اختبارات القبول (${exams.length})`, icon: ClipboardList },
              { id: 'notes', label: 'الملاحظات', icon: FileText },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                  padding: '0.6rem 0.5rem', borderRadius: 8,
                  background: activeTab === tab.id ? 'var(--cream)' : 'transparent',
                  border: `1px solid ${activeTab === tab.id ? 'var(--border)' : 'transparent'}`,
                  color: activeTab === tab.id ? 'var(--navy)' : 'var(--ink-light)',
                  cursor: 'pointer', fontWeight: activeTab === tab.id ? 700 : 500,
                  fontSize: '0.83rem', fontFamily: 'inherit', transition: 'all 0.2s',
                }}
              >
                <tab.icon size={15} />
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB: Profile */}
          {activeTab === 'profile' && (
            <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
              {editing ? (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 1.5rem' }}>
                    {[
                      { key: 'student_name', label: 'الاسم الكامل', type: 'text' },
                      { key: 'phone', label: 'الهاتف', type: 'tel' },
                      { key: 'email', label: 'البريد الإلكتروني', type: 'email' },
                      { key: 'date_of_birth', label: 'تاريخ الميلاد', type: 'date' },
                      { key: 'nationality', label: 'الجنسية', type: 'text' },
                      { key: 'address', label: 'العنوان', type: 'text' },
                      { key: 'guardian_name', label: 'اسم جهة الاتصال للطوارئ', type: 'text' },
                      { key: 'guardian_phone', label: 'رقم هاتف الطوارئ', type: 'tel' },
                    ].map(f => (
                      <div key={f.key} style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.75rem', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-ui)', fontWeight: 600 }}>{f.label}</label>
                        <input type={f.type} value={editForm[f.key] || ''} onChange={e => setEditForm(p => ({ ...p, [f.key]: e.target.value }))} style={INPUT_S} />
                      </div>
                    ))}
                    {[
                      { key: 'target_language', label: 'اللغة', options: [['english','الإنجليزية'],['french','الفرنسية'],['german','الألمانية'],['spanish','الإسبانية']] },
                      { key: 'level', label: 'المستوى', options: [['A1','A1'],['A2','A2'],['B1','B1'],['B2','B2'],['C1','C1'],['C2','C2']] },
                      { key: 'status', label: 'الحالة', options: [['active','نشط'],['inactive','غير نشط'],['graduated','متخرج'],['suspended','موقوف']] },
                    ].map(f => (
                      <div key={f.key} style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.75rem', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-ui)', fontWeight: 600 }}>{f.label}</label>
                        <select value={editForm[f.key] || ''} onChange={e => setEditForm(p => ({ ...p, [f.key]: e.target.value }))} style={{ ...INPUT_S, cursor: 'pointer', colorScheme: 'light' }}>
                          {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                        </select>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
                    <button onClick={handleSave} disabled={saving} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '0.65rem 1.5rem', background: 'var(--gold)', border: 'none', borderRadius: 9, color: 'var(--white)', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', fontSize: '0.875rem' }}>
                      {saving ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={16} />}
                      {saving ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                    </button>
                    <button onClick={() => { setEditing(false); setEditForm(student); }} style={{ padding: '0.65rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit' }}>
                      <X size={14} /> إلغاء
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <InfoRow icon={Phone} label="رقم الهاتف" value={student.phone} ltr />
                  <InfoRow icon={Mail} label="البريد الإلكتروني" value={student.email} ltr />
                  <InfoRow icon={Calendar} label="تاريخ الميلاد" value={student.date_of_birth ? new Date(student.date_of_birth).toLocaleDateString('ar-DZ', { dateStyle: 'long' }) : null} />
                  <InfoRow icon={Globe} label="الجنسية" value={student.nationality} />
                  <InfoRow icon={User} label="العنوان" value={student.address} />
                  <InfoRow icon={User} label="اسم جهة الاتصال للطوارئ" value={student.guardian_name} />
                  <InfoRow icon={Phone} label="رقم هاتف الطوارئ" value={student.guardian_phone} ltr />
                </div>
              )}
            </div>
          )}

          {/* TAB: Placement Exams */}
          {activeTab === 'exams' && (
            <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
              {exams.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--ink-light)' }}>
                  <ClipboardList size={36} style={{ marginBottom: 12, opacity: 0.3 }} />
                  <p>لا توجد اختبارات قبول مسجلة لهذا الطالب</p>
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--cream)' }}>
                      {['اللغة', 'المستوى النهائي', 'النتيجة', 'رمز الشهادة', 'الحالة', 'تاريخ الاختبار'].map(h => (
                        <th key={h} style={{ padding: '0.85rem 1rem', textAlign: 'right', color: 'var(--ink-muted)', fontWeight: 600, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap', fontFamily: 'var(--font-ui)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {exams.map((exam, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.9rem 1rem' }}>
                          <span style={{ background: `${LANG_COLORS[exam.subject_language] || 'var(--gold)'}10`, border: `1px solid ${LANG_COLORS[exam.subject_language] || 'var(--gold)'}30`, color: LANG_COLORS[exam.subject_language] || 'var(--gold)', padding: '3px 10px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 600 }}>
                            {LANG_MAP[exam.subject_language] || exam.subject_language}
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
                        <td style={{ padding: '0.9rem 1rem', fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--gold)' }}>
                          {exam.certificate_code || '—'}
                        </td>
                        <td style={{ padding: '0.9rem 1rem' }}>
                          {exam.is_completed
                            ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#16a34a', fontSize: '0.8rem' }}><CheckCircle size={13} /> مكتمل</span>
                            : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#d97706', fontSize: '0.8rem' }}><Clock size={13} /> جارٍ</span>
                          }
                        </td>
                        <td style={{ padding: '0.9rem 1rem', color: 'var(--ink-light)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                          {new Date(exam.created_at).toLocaleString('ar-DZ', { dateStyle: 'medium', timeStyle: 'short' })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* TAB: Notes */}
          {activeTab === 'notes' && (
            <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
              {editing ? (
                <textarea
                  rows={8}
                  value={editForm.notes || ''}
                  onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))}
                  style={{ width: '100%', boxSizing: 'border-box', padding: '0.75rem 1rem', background: 'var(--cream)', border: '1px solid var(--gold)', borderRadius: 8, color: 'var(--ink)', fontSize: '0.9rem', outline: 'none', lineHeight: 1.7, resize: 'vertical', fontFamily: 'inherit' }}
                  placeholder="ملاحظات حول الطالب..."
                />
              ) : (
                <p style={{ color: student.notes ? 'var(--ink)' : 'var(--ink-light)', lineHeight: 1.7, margin: 0, fontStyle: student.notes ? 'normal' : 'italic' }}>
                  {student.notes || 'لا توجد ملاحظات مضافة'}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
