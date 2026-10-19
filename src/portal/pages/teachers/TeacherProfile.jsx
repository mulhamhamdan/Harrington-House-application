import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { ArrowRight, User, Phone, Mail, Award, DollarSign, Calendar, Clock, Edit2, Save, X, Loader2, MapPin } from 'lucide-react';

import { TEACHER_SPECIALIZATION_GROUPS, getSpecializationLabel, getSpecializationColor, TEACHER_SPECIALIZATIONS_MAP } from '../../constants/teacherSpecializations';

export default function TeacherProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { language, isRtl } = useLanguage();
  const isAdmin = profile?.role === 'admin';

  const [teacher, setTeacher] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [customSpec, setCustomSpec] = useState('');

  async function loadData() {
    setLoading(true);
    try {
      const { data: tData, error: tErr } = await portalClient.database
        .from('academy_teachers')
        .select('*')
        .eq('id', id)
        .single();

      if (tErr) throw tErr;
      setTeacher(tData);
      initEditState(tData);

      // Load assigned schedules
      const { data: sData } = await portalClient.database
        .from('academy_schedules')
        .select('*, academy_classrooms(room_name)')
        .eq('teacher_id', id);

      setSchedules(sData || []);
    } catch (e) {
      console.warn('Teacher load error:', e);
    } finally {
      setLoading(false);
    }
  }

  function initEditState(t) {
    if (!t) return;
    const isKnown = t.specialization && TEACHER_SPECIALIZATIONS_MAP[t.specialization];
    setEditForm({
      ...t,
      specializationSelect: isKnown ? t.specialization : (t.specialization ? 'custom_other' : '')
    });
    setCustomSpec(isKnown ? '' : (t.specialization || ''));
  }

  function startEditing() {
    initEditState(teacher);
    setEditing(true);
  }

  useEffect(() => {
    loadData();
  }, [id]);

  async function handleSave() {
    if (!editForm.full_name?.trim()) {
      alert(language === 'en' ? 'Full name is required' : language === 'fr' ? 'Le nom complet est obligatoire' : 'الاسم الكامل مطلوب');
      return;
    }
    if (!editForm.phone?.trim()) {
      alert(language === 'en' ? 'Phone number is required' : language === 'fr' ? 'Le numéro de téléphone est obligatoire' : 'رقم الهاتف مطلوب');
      return;
    }

    setSaving(true);
    try {
      const finalSpec = editForm.specializationSelect === 'custom_other'
        ? (customSpec || '').trim()
        : (editForm.specializationSelect || '');

      const payload = {
        full_name: editForm.full_name.trim(),
        phone: editForm.phone.trim(),
        email: editForm.email?.trim() || null,
        specialization: finalSpec || null,
        hourly_rate: parseFloat(editForm.hourly_rate || 0),
        status: editForm.status || 'active'
      };

      const { error } = await portalClient.database
        .from('academy_teachers')
        .update(payload)
        .eq('id', id);

      if (error) throw error;

      setTeacher({ ...teacher, ...payload });
      setEditing(false);
    } catch (e) {
      alert(e.message || (language === 'en' ? 'Error updating teacher details' : language === 'fr' ? 'Erreur lors de la mise à jour' : 'خطأ أثناء تحديث بيانات المعلم'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)', direction: isRtl ? 'rtl' : 'ltr' }}>
        {language === 'en' ? 'Loading teacher profile...' : language === 'fr' ? 'Chargement du profil...' : 'جاري تحميل ملف المعلم...'}
      </div>
    );
  }

  if (!teacher) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)', direction: isRtl ? 'rtl' : 'ltr' }}>
        <p>{language === 'en' ? 'Teacher not found' : language === 'fr' ? 'Enseignant non trouvé' : 'المعلم غير موجود في القاعدة'}</p>
        <button onClick={() => navigate('/portal/teachers')} style={{ padding: '0.5rem 1rem', background: 'var(--gold)', border: 'none', color: '#fff', borderRadius: 8, cursor: 'pointer' }}>
          {language === 'en' ? 'Back to List' : language === 'fr' ? 'Retour à la liste' : 'العودة للقائمة'}
        </button>
      </div>
    );
  }

  const specColor = getSpecializationColor(teacher.specialization);
  const specLabel = getSpecializationLabel(teacher.specialization, language);

  return (
    <div style={{ padding: '2rem', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '2rem' }}>
        <button
          onClick={() => navigate('/portal/teachers')}
          style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 8, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--navy)', flexShrink: 0 }}
        >
          <ArrowRight size={16} style={{ transform: isRtl ? 'none' : 'rotate(180deg)' }} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {language === 'en' ? `Teacher Profile: ${teacher.full_name}` : language === 'fr' ? `Profil Enseignant: ${teacher.full_name}` : `ملف المعلم: ${teacher.full_name}`}
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.85rem' }}>
            {language === 'en' ? 'Academic details and assigned class schedules' : language === 'fr' ? 'Détails académiques et plannings attribués' : 'المعلومات الأكاديمية وجداول الحصص المنسوبة'}
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem', alignItems: 'start' }}>
        {/* Left Column: Teacher Card */}
        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <div style={{
              width: 70, height: 70, borderRadius: '50%',
              background: `${specColor}15`, border: `3px solid ${specColor}35`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: specColor, fontWeight: 800, fontSize: '1.75rem', margin: '0 auto 1rem'
            }}>
              {teacher.full_name?.[0]?.toUpperCase() || '?'}
            </div>

            <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
              {teacher.full_name}
            </h2>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              <span style={{ background: `${specColor}15`, border: `1px solid ${specColor}40`, color: specColor, padding: '3px 12px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 700 }}>
                {specLabel}
              </span>
              <span style={{ background: teacher.status === 'active' ? 'rgba(22,163,74,0.1)' : 'rgba(100,116,139,0.1)', color: teacher.status === 'active' ? '#16a34a' : '#64748b', padding: '3px 12px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 700 }}>
                {teacher.status === 'active' ? (language === 'en' ? 'Active' : language === 'fr' ? 'Actif' : 'نشط') : (language === 'en' ? 'Inactive' : language === 'fr' ? 'Inactif' : 'متوقف')}
              </span>
            </div>
          </div>

          {isAdmin && !editing && (
            <button
              onClick={startEditing}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', marginBottom: '1.5rem', padding: '0.55rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--gold)', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem', fontFamily: 'inherit' }}
            >
              <Edit2 size={14} /> {language === 'en' ? 'Edit Details' : language === 'fr' ? 'Modifier' : 'تعديل بيانات المعلم'}
            </button>
          )}

          {editing ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)' }}>{language === 'en' ? 'Full Name *' : language === 'fr' ? 'Nom Complet *' : 'الاسم الكامل *'}</label>
                <input type="text" value={editForm.full_name || ''} onChange={e => setEditForm({ ...editForm, full_name: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)' }}>{language === 'en' ? 'Phone *' : language === 'fr' ? 'Téléphone *' : 'الهاتف *'}</label>
                <input type="text" value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box', direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)' }}>{language === 'en' ? 'Email' : language === 'fr' ? 'Email' : 'البريد الإلكتروني'}</label>
                <input type="email" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box', direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)' }}>{language === 'en' ? 'Specialization' : language === 'fr' ? 'Spécialité' : 'مجال التخصص'}</label>
                <select
                  value={editForm.specializationSelect || ''}
                  onChange={e => setEditForm({ ...editForm, specializationSelect: e.target.value })}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box', background: 'var(--white)' }}
                >
                  <option value="">{language === 'en' ? '-- Select Specialization --' : language === 'fr' ? '-- Choisir une spécialité --' : '-- اختر التخصص --'}</option>
                  {TEACHER_SPECIALIZATION_GROUPS.map((grp) => (
                    <optgroup key={grp.id} label={grp.label[language] || grp.label.ar}>
                      {grp.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label[language] || opt.label.ar}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                {editForm.specializationSelect === 'custom_other' && (
                  <input
                    type="text"
                    value={customSpec}
                    onChange={e => setCustomSpec(e.target.value)}
                    placeholder={language === 'en' ? 'Type custom specialization...' : language === 'fr' ? 'Saisir la spécialité...' : 'اكتب التخصص يدوياً هنا...'}
                    style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid var(--gold)', marginTop: 6, boxSizing: 'border-box' }}
                  />
                )}
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)' }}>{language === 'en' ? 'Hourly Rate (DZD)' : language === 'fr' ? 'Taux Horaire (DZD)' : 'الأجر بالساعة (د.ج)'}</label>
                <input type="number" value={editForm.hourly_rate ?? ''} onChange={e => setEditForm({ ...editForm, hourly_rate: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-muted)' }}>{language === 'en' ? 'Status' : language === 'fr' ? 'Statut' : 'الحالة'}</label>
                <select
                  value={editForm.status || 'active'}
                  onChange={e => setEditForm({ ...editForm, status: e.target.value })}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box', background: 'var(--white)' }}
                >
                  <option value="active">{language === 'en' ? 'Active' : language === 'fr' ? 'Actif' : 'نشط'}</option>
                  <option value="inactive">{language === 'en' ? 'Inactive' : language === 'fr' ? 'Inactif' : 'متوقف'}</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button onClick={handleSave} disabled={saving} style={{ flex: 1, padding: '0.5rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  {saving && <Loader2 size={14} className="spin" />}
                  {language === 'en' ? 'Save' : language === 'fr' ? 'Enregistrer' : 'حفظ'}
                </button>
                <button onClick={() => setEditing(false)} style={{ padding: '0.5rem 1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 6, cursor: 'pointer' }}>
                  {language === 'en' ? 'Cancel' : language === 'fr' ? 'Annuler' : 'إلغاء'}
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', borderTop: '1px solid var(--border)', paddingTop: '1rem', fontSize: '0.88rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>{language === 'en' ? 'Phone Number:' : language === 'fr' ? 'Téléphone:' : 'رقم الهاتف:'}</span>
                <span style={{ fontWeight: 700, color: 'var(--navy)', direction: 'ltr' }}>{teacher.phone || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>{language === 'en' ? 'Email:' : language === 'fr' ? 'Email:' : 'البريد الإلكتروني:'}</span>
                <span style={{ fontWeight: 600, color: 'var(--navy)' }}>{teacher.email || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>{language === 'en' ? 'Hourly Rate:' : language === 'fr' ? 'Taux Horaire:' : 'معدل الأجر بالساعة:'}</span>
                <span style={{ fontWeight: 800, color: 'var(--gold)' }}>
                  {teacher.hourly_rate ? `${teacher.hourly_rate} ${language === 'en' ? 'DZD' : language === 'fr' ? 'DZD' : 'د.ج'}` : '—'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Assigned Classes */}
        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
          <h3 style={{ margin: '0 0 1.25rem', color: 'var(--navy)', fontSize: '1.05rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>
            {language === 'en' ? `Assigned Schedules (${schedules.length})` : language === 'fr' ? `Plannings Attribués (${schedules.length})` : `جداول الحصص المنسوبة للمعلم (${schedules.length})`}
          </h3>

          {schedules.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--ink-light)', background: 'var(--cream)', borderRadius: 10, border: '1px solid var(--border)' }}>
              <Calendar size={36} style={{ marginBottom: 8, opacity: 0.3 }} />
              <p style={{ margin: 0 }}>
                {language === 'en' ? 'No schedules currently assigned to this teacher' : language === 'fr' ? 'Aucun cours attribué à cet enseignant actuellement' : 'لا توجد حصص جدولية منسوبة لهذا المعلم حالياً'}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {schedules.map((s, idx) => (
                <div key={idx} style={{ background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 10, padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4 style={{ margin: 0, color: 'var(--navy)', fontSize: '0.95rem', fontWeight: 700 }}>
                      {s.course_name} ({s.level})
                    </h4>
                    <div style={{ display: 'flex', gap: 12, marginTop: 4, fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={12} /> {s.day_of_week}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={12} /> {s.time_start} - {s.time_end}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={12} /> {s.academy_classrooms?.room_name || (language === 'en' ? 'Unassigned Room' : language === 'fr' ? 'Salle non définie' : 'قاعة غير حددة')}</span>
                    </div>
                  </div>

                  <span style={{ background: 'var(--gold)', color: '#fff', padding: '3px 10px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700 }}>
                    {getSpecializationLabel(s.language, language)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

