import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import {
  ArrowRight, Edit2, Save, X, User, Phone, Mail, Globe,
  Calendar, Award, ClipboardList, FileText, CheckCircle, Clock,
  Loader2, Trash2, AlertTriangle, BookMarked, Search, ChevronLeft,
  MapPin, Upload, Image, Eye, Download
} from 'lucide-react';
import { resolveStudentPrice, parseGroupPricing } from '../../utils/groupPricingEngine';
import { uploadStudentIdCard, isPdfUrl, fileToBase64 } from '../../utils/studentStorageEngine';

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
  const { isAdmin, isReceptionist, profile } = useAuth();

  const [student, setStudent] = useState(null);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('profile'); // profile | exams | payments

  // ID card upload state
  const [idCardFile, setIdCardFile] = useState(null);
  const [idCardPreview, setIdCardPreview] = useState('');
  const [idCardLightbox, setIdCardLightbox] = useState(false);

  // Course enrollment
  const [showEnrollPicker, setShowEnrollPicker] = useState(false);
  const [openGroups, setOpenGroups] = useState([]);
  const [groupSearch, setGroupSearch] = useState('');
  const [enrolling, setEnrolling] = useState(null); // group id being enrolled
  const [enrollSuccess, setEnrollSuccess] = useState(null);

  async function loadOpenGroups() {
    const { data } = await portalClient.database
      .from('course_groups')
      .select('*, courses(title_ar, title_en, extra_fields, course_categories(slug)), academy_teachers(full_name)')
      .eq('status', 'open')
      .order('start_date');
    setOpenGroups(data || []);
  }

  async function handleEnrollInGroup(group) {
    setEnrolling(group.id);
    try {
      const guardianRequired = !!group.courses?.extra_fields?.guardian_required;
      const priceInfo = resolveStudentPrice(group, group.courses, student?.date_of_birth, 'ar');
      const studentPrice = priceInfo.applicablePrice;
      const tierNote = `[فئة السعر: ${priceInfo.tierLabel} - ${studentPrice.toLocaleString()} ${group.currency || 'د.ج'}]`;

      const payload = {
        group_id: group.id,
        student_id: student.id,
        student_name: student.student_name || student.full_name,
        student_phone: student.phone || '',
        // Auto-fill guardian from emergency contact
        guardian_name: guardianRequired ? (student.guardian_name || '') : '',
        guardian_phone: guardianRequired ? (student.guardian_phone || '') : '',
        status: 'confirmed',
        payment_status: 'unpaid',
        amount_paid: 0,
        remaining_balance: studentPrice,
        notes: tierNote,
        enrolled_by: profile?.full_name || 'موظف',
      };
      const { error } = await portalClient.database.from('course_enrollments').insert([payload]);
      if (error) throw error;
      await portalClient.database
        .from('course_groups')
        .update({ enrolled_count: (group.enrolled_count || 0) + 1 })
        .eq('id', group.id);
      setEnrollSuccess(group.id);
      await loadOpenGroups();
    } catch (err) {
      alert(err.message);
    } finally {
      setEnrolling(null);
    }
  }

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
    try {
      let finalIdCardUrl = editForm.id_card_url || student?.id_card_url || null;
      let finalIdCardKey = editForm.id_card_key || student?.id_card_key || null;
      if (idCardFile) {
        const uploadResult = await uploadStudentIdCard(idCardFile, student.phone || student.id);
        finalIdCardUrl = uploadResult.url;
        finalIdCardKey = uploadResult.key;
      }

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
          id_card_url: finalIdCardUrl,
          id_card_key: finalIdCardKey,
        })
        .eq('id', id);
      if (!error) {
        const updated = { ...student, ...editForm, id_card_url: finalIdCardUrl, id_card_key: finalIdCardKey };
        setStudent(updated);
        setEditForm(updated);
        setIdCardFile(null);
        setIdCardPreview('');
        setEditing(false);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickStatusChange(newStatus) {
    if (!newStatus || newStatus === student?.status) return;
    try {
      const { error } = await portalClient.database
        .from('academy_students')
        .update({ status: newStatus })
        .eq('id', id);
      if (!error) {
        setStudent(prev => ({ ...prev, status: newStatus }));
        setEditForm(prev => ({ ...prev, status: newStatus }));
      }
    } catch (e) {
      console.warn('Status update error:', e);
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
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginBottom: '1.25rem' }}>
              <select
                id="student-status-select"
                value={student.status || 'active'}
                onChange={e => handleQuickStatusChange(e.target.value)}
                style={{
                  background: st.bg, color: st.color, padding: '5px 14px',
                  borderRadius: 100, fontSize: '0.82rem', fontWeight: 700,
                  border: `1.5px solid ${st.color}60`, cursor: 'pointer', outline: 'none',
                  fontFamily: 'inherit'
                }}
                title="انقر لتغيير حالة الطالب مباشرة"
              >
                <option value="active">🟢 نشط</option>
                <option value="inactive">⚪ غير نشط</option>
                <option value="graduated">🎓 متخرج</option>
                <option value="suspended">🔴 موقوف</option>
              </select>
            </div>

            {(isAdmin || isReceptionist) && !editing && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  id="edit-student-btn"
                  onClick={() => setEditing(true)}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '0.55rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--gold)', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem', fontFamily: 'inherit' }}
                >
                  <Edit2 size={14} /> تعديل البيانات
                </button>
                <button
                  id="enroll-in-course-btn"
                  onClick={() => { setShowEnrollPicker(true); loadOpenGroups(); setEnrollSuccess(null); }}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '0.55rem 1.25rem', background: 'var(--navy)', border: 'none', borderRadius: 8, color: '#fff', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', fontFamily: 'inherit' }}
                >
                  <BookMarked size={14} /> تسجيل في كورس
                </button>
              </div>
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
                      { key: 'guardian_name', label: 'ولي الأمر / جهة الاتصال للطوارئ', type: 'text' },
                      { key: 'guardian_phone', label: 'هاتف ولي الأمر / الطوارئ', type: 'tel' },
                    ].map(f => (
                      <div key={f.key} style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.75rem', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-ui)', fontWeight: 600 }}>{f.label}</label>
                        <input type={f.type} value={editForm[f.key] || ''} onChange={e => setEditForm(p => ({ ...p, [f.key]: e.target.value }))} style={INPUT_S} />
                      </div>
                    ))}
                    <div style={{ marginBottom: '1rem' }}>
                      <label style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.75rem', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-ui)', fontWeight: 600 }}>حالة الطالب</label>
                      <select value={editForm.status || 'active'} onChange={e => setEditForm(p => ({ ...p, status: e.target.value }))} style={{ ...INPUT_S, cursor: 'pointer', colorScheme: 'light' }}>
                        <option value="active">نشط</option>
                        <option value="inactive">غير نشط</option>
                        <option value="graduated">متخرج</option>
                        <option value="suspended">موقوف</option>
                      </select>
                    </div>
                  </div>

                  {/* ID Card upload in edit mode */}
                  <div style={{ marginBottom: '1rem', background: 'rgba(196,149,42,0.05)', border: '1px dashed rgba(196,149,42,0.4)', borderRadius: 10, padding: '0.9rem' }}>
                    <p style={{ margin: '0 0 0.6rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Image size={14} /> صورة بطاقة الهوية
                    </p>
                    {(idCardPreview || student.id_card_url) ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        {(() => {
                          const src = idCardPreview || student.id_card_url;
                          return isPdfUrl(src) ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '0.5rem 0.85rem' }}>
                              <FileText size={20} color="#ef4444" />
                              <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>ملف PDF</span>
                            </div>
                          ) : (
                            <img src={src} alt="بطاقة الهوية" style={{ width: 90, height: 60, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)', cursor: 'zoom-in' }} onClick={() => setIdCardLightbox(true)} />
                          );
                        })()}
                        <div style={{ display: 'flex', gap: 6 }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 6, background: 'var(--cream)', border: '1px solid var(--border)', fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit' }}>
                            <Upload size={12} /> تغيير الصورة
                            <input type="file" accept="image/*,.pdf" style={{ display: 'none' }}
                              onChange={async e => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                setIdCardFile(f);
                                if (!isPdfUrl(f.name)) { setIdCardPreview(await fileToBase64(f)); }
                                else setIdCardPreview('pdf:' + f.name);
                              }}
                            />
                          </label>
                          <button type="button" onClick={() => { setIdCardFile(null); setIdCardPreview(''); setEditForm(p => ({ ...p, id_card_url: '', id_card_key: '' })); }}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 6, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit' }}>
                            <Trash2 size={12} /> حذف
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '0.5rem', borderRadius: 7, background: 'var(--cream)', border: '1px solid var(--border)', width: 'fit-content' }}>
                        <Upload size={14} color="var(--ink-muted)" />
                        <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>رفع صورة بطاقة الهوية</span>
                        <input type="file" accept="image/*,.pdf" style={{ display: 'none' }}
                          onChange={async e => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setIdCardFile(f);
                            if (!isPdfUrl(f.name)) { setIdCardPreview(await fileToBase64(f)); }
                            else setIdCardPreview('pdf:' + f.name);
                          }}
                        />
                      </label>
                    )}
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
                  <InfoRow icon={MapPin} label="عنوان السكن" value={student.address} />
                  <InfoRow icon={User} label="ولي الأمر / جهة الاتصال للطوارئ" value={student.guardian_name} />
                  <InfoRow icon={Phone} label="هاتف ولي الأمر / الطوارئ" value={student.guardian_phone} ltr />

                  {/* ── ID Card Preview Card ── */}
                  {student.id_card_url && (
                    <div style={{ marginTop: '1rem', background: 'rgba(196,149,42,0.05)', border: '1px solid rgba(196,149,42,0.25)', borderRadius: 12, padding: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: '0.75rem' }}>
                        <Image size={15} color="var(--gold)" />
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>بطاقة الهوية</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        {isPdfUrl(student.id_card_url) ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '0.6rem 1rem' }}>
                            <FileText size={22} color="#ef4444" />
                            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink)' }}>مستند PDF</span>
                          </div>
                        ) : (
                          <img
                            src={student.id_card_url}
                            alt="بطاقة الهوية"
                            style={{ width: 110, height: 70, objectFit: 'cover', borderRadius: 8, border: '2px solid var(--border)', cursor: 'zoom-in', boxShadow: 'var(--shadow-sm)' }}
                            onClick={() => setIdCardLightbox(true)}
                          />
                        )}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {!isPdfUrl(student.id_card_url) && (
                            <button
                              type="button"
                              onClick={() => setIdCardLightbox(true)}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 7, background: 'var(--cream)', border: '1px solid var(--border)', fontSize: '0.78rem', cursor: 'pointer', fontWeight: 600, fontFamily: 'inherit', color: 'var(--navy)' }}
                            >
                              <Eye size={13} /> معاينة وتكبير
                            </button>
                          )}
                          <a
                            href={student.id_card_url}
                            target="_blank"
                            rel="noreferrer"
                            download
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 7, background: 'rgba(22,163,74,0.07)', border: '1px solid rgba(22,163,74,0.2)', fontSize: '0.78rem', fontWeight: 600, color: '#16a34a', textDecoration: 'none', fontFamily: 'inherit' }}
                          >
                            <Download size={13} /> تحميل / فتح
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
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

      {/* ── COURSE ENROLLMENT PICKER MODAL ── */}
      {showEnrollPicker && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,19,38,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 640, maxHeight: '88vh', display: 'flex', flexDirection: 'column', boxShadow: 'var(--shadow-md)', overflow: 'hidden' }}>
            {/* Modal header */}
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 800, color: 'var(--navy)', fontSize: '1.05rem' }}>تسجيل في كورس</h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>اختر مجموعة من المجموعات المتاحة لتسجيل <strong>{student.student_name}</strong></p>
              </div>
              <button onClick={() => setShowEnrollPicker(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)' }}><X size={20} /></button>
            </div>

            {/* Search */}
            <div style={{ padding: '0.85rem 1.5rem', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-light)' }} />
                <input
                  type="text"
                  placeholder="ابحث بعنوان الكورس أو اسم المجموعة..."
                  value={groupSearch}
                  onChange={e => setGroupSearch(e.target.value)}
                  style={{ width: '100%', boxSizing: 'border-box', padding: '0.6rem 2.3rem 0.6rem 0.9rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', fontSize: '0.875rem', fontFamily: 'inherit', outline: 'none' }}
                />
              </div>
            </div>

            {/* Groups list */}
            <div style={{ overflowY: 'auto', flex: 1, padding: '0.75rem 1.5rem' }}>
              {openGroups.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--ink-light)' }}>
                  <BookMarked size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
                  <p style={{ margin: 0 }}>لا توجد مجموعات مفتوحة حالياً</p>
                </div>
              ) : (
                openGroups
                  .filter(g => {
                    if (!groupSearch.trim()) return true;
                    const q = groupSearch.toLowerCase();
                    return g.group_name?.toLowerCase().includes(q) || g.courses?.title_ar?.toLowerCase().includes(q) || g.courses?.title_en?.toLowerCase().includes(q);
                  })
                  .map(g => {
                    const done = enrollSuccess === g.id;
                    const busy = enrolling === g.id;
                    const pct = g.max_students > 0 ? Math.round((g.enrolled_count || 0) / g.max_students * 100) : 0;
                    const DAYS_AR = { sunday:'الأحد', monday:'الاثنين', tuesday:'الثلاثاء', wednesday:'الأربعاء', thursday:'الخميس', friday:'الجمعة', saturday:'السبت' };
                    return (
                      <div key={g.id} style={{ background: done ? 'rgba(22,163,74,0.05)' : 'var(--cream)', border: `1px solid ${done ? 'rgba(22,163,74,0.3)' : 'var(--border)'}`, borderRadius: 12, padding: '1rem', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '0.95rem', marginBottom: 2 }}>
                            {g.courses?.title_ar || 'كورس'}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                            {g.group_name}
                            {g.academy_teachers?.full_name && <span> · {g.academy_teachers.full_name}</span>}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink-light)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                            {g.days_of_week?.length > 0 && <span>{g.days_of_week.map(d => DAYS_AR[d] || d).join('، ')}{g.session_time ? ` ${g.session_time.slice(0,5)}` : ''}</span>}
                            {g.start_date && <span>البدء: {new Date(g.start_date).toLocaleDateString('ar-DZ')}</span>}
                            {(() => {
                              const pInfo = resolveStudentPrice(g, g.courses, student?.date_of_birth, 'ar');
                              const grpP = parseGroupPricing(g, g.courses);
                              if (grpP.pricingMode === 'age_tiered') {
                                return (
                                  <span style={{ fontWeight: 700, color: 'var(--gold)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <span>{pInfo.badgeText}:</span>
                                    <strong>{pInfo.applicablePrice.toLocaleString()} {g.currency || 'د.ج'}</strong>
                                  </span>
                                );
                              }
                              return g.price > 0 ? <span style={{ fontWeight: 700, color: 'var(--gold)' }}>{parseFloat(g.price).toLocaleString()} {g.currency || 'د.ج'}</span> : null;
                            })()}
                          </div>
                          {/* Capacity bar */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                            <div style={{ flex: 1, height: 5, background: '#e5e7eb', borderRadius: 100, overflow: 'hidden' }}>
                              <div style={{ width: `${pct}%`, height: '100%', background: pct >= 100 ? '#ef4444' : pct >= 80 ? '#f59e0b' : '#16a34a', borderRadius: 100 }} />
                            </div>
                            <span style={{ fontSize: '0.72rem', color: 'var(--ink-light)', whiteSpace: 'nowrap' }}>{g.enrolled_count || 0}/{g.max_students}</span>
                          </div>
                        </div>
                        <button
                          onClick={() => !done && handleEnrollInGroup(g)}
                          disabled={done || busy || pct >= 100}
                          style={{
                            padding: '0.55rem 1.1rem', borderRadius: 8, border: 'none', cursor: done || pct >= 100 ? 'default' : 'pointer',
                            fontFamily: 'inherit', fontWeight: 700, fontSize: '0.82rem', flexShrink: 0,
                            background: done ? 'rgba(22,163,74,0.1)' : pct >= 100 ? '#f1f5f9' : 'var(--gold)',
                            color: done ? '#16a34a' : pct >= 100 ? '#94a3b8' : '#fff',
                            opacity: busy ? 0.7 : 1,
                          }}
                        >
                          {done ? (
                            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><CheckCircle size={14} /> تم التسجيل</span>
                          ) : pct >= 100 ? 'ممتلئة' : busy ? 'جاري...' : 'سجّل هنا'}
                        </button>
                      </div>
                    );
                  })
              )}
            </div>

            <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border)', textAlign: 'left', flexShrink: 0 }}>
              <button onClick={() => setShowEnrollPicker(false)} style={{ padding: '0.6rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem' }}>إغلاق</button>
            </div>
          </div>
        </div>
      )}

      {/* ── ID CARD LIGHTBOX ── */}
      {idCardLightbox && (student.id_card_url || idCardPreview) && (() => {
        const src = idCardPreview && !idCardPreview.startsWith('pdf:') ? idCardPreview : student.id_card_url;
        if (!src || isPdfUrl(src)) return null;
        return (
          <div
            onClick={() => setIdCardLightbox(false)}
            style={{ position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(0,0,0,0.88)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', cursor: 'zoom-out' }}
          >
            <img
              src={src}
              alt="بطاقة الهوية - معاينة كاملة"
              style={{ maxWidth: '92vw', maxHeight: '92vh', objectFit: 'contain', borderRadius: 10, boxShadow: '0 10px 50px rgba(0,0,0,0.7)' }}
              onClick={ev => ev.stopPropagation()}
            />
            <button
              onClick={() => setIdCardLightbox(false)}
              style={{ position: 'absolute', top: 16, right: 16, background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%', width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff' }}
            >
              <X size={20} />
            </button>
            <a
              href={src}
              download
              onClick={ev => ev.stopPropagation()}
              style={{ position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.55rem 1.25rem', background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 9, color: '#fff', fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}
            >
              <Download size={15} /> تحميل الصورة
            </a>
          </div>
        );
      })()}
    </div>
  );
}
