import React from 'react';
import {
  LANGUAGE_COURSE_TYPES,
  LANGUAGE_SKILLS,
  SCHOOL_TRACKS,
  SCHOOL_GOALS,
  IT_EQUIPMENT_OPTIONS,
} from '../../services/courseExtraService';

const FieldLabel = ({ children }) => (
  <label style={{
    display: 'block', fontSize: '0.75rem', fontWeight: 700,
    color: 'var(--ink-muted)', marginBottom: 4,
  }}>
    {children}
  </label>
);

/**
 * Shared category-specific course details editor (`courses.extra_fields`).
 * Used by both CreateCourse (Step 2) and CourseProfile (Edit Course Modal).
 */
export default function CourseCategoryFieldsEditor({
  categorySlug = '',
  extra = {},
  onChangeExtra,
  lang = 'ar',
  inputStyle = {},
}) {
  const lbl = (ar, en, fr) => (lang === 'en' ? en : lang === 'fr' ? fr : ar);
  const optLabel = (item) => item[lang] || item.ar;

  const guardianCheckbox = (
    <div style={{ marginTop: 6 }}>
      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.84rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
        <input
          type="checkbox"
          checked={!!extra.guardian_required}
          onChange={e => onChangeExtra('guardian_required', e.target.checked)}
          style={{ width: 16, height: 16, accentColor: 'var(--navy)', cursor: 'pointer' }}
        />
        {lbl('معلومات ولي الأمر إلزامية عند التسجيل', 'Guardian info mandatory at registration', "Informations du tuteur obligatoires à l'inscription")}
      </label>
    </div>
  );

  if (!categorySlug) {
    return (
      <div style={{ textAlign: 'center', padding: '1.5rem 1rem', color: 'var(--ink-light)', fontSize: '0.88rem' }}>
        {lbl('يرجى اختيار التصنيف الرئيسي في الخطوة الأولى لتخصيص الحقول.', 'Please select a main category in Step 1 to configure category details.', "Veuillez sélectionner une catégorie à l'étape 1 pour configurer les détails.")}
      </div>
    );
  }

  if (categorySlug === 'languages') {
    const selectedSkills = Array.isArray(extra.skill_focus) ? extra.skill_focus : [];
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div>
          <FieldLabel>{lbl('نوع البرنامج', 'Program Type', 'Type de programme')}</FieldLabel>
          <select
            style={inputStyle}
            value={extra.course_type || ''}
            onChange={e => onChangeExtra('course_type', e.target.value)}
          >
            <option value="">{lbl('اختر نوع البرنامج...', 'Select program type...', 'Sélectionner le type...')}</option>
            {LANGUAGE_COURSE_TYPES.map(t => (
              <option key={t.value} value={t.value}>{optLabel(t)}</option>
            ))}
          </select>
        </div>

        <div>
          <FieldLabel>{lbl('المهارات المُركَّزة', 'Skill Focus', 'Compétences ciblées')}</FieldLabel>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            {LANGUAGE_SKILLS.map(skill => {
              const active = selectedSkills.includes(skill.value);
              return (
                <button
                  key={skill.value}
                  type="button"
                  onClick={() => onChangeExtra(
                    'skill_focus',
                    active ? selectedSkills.filter(s => s !== skill.value) : [...selectedSkills, skill.value]
                  )}
                  style={{
                    padding: '5px 14px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 700,
                    cursor: 'pointer', fontFamily: 'inherit', border: '1px solid',
                    background: active ? 'var(--navy)' : 'var(--cream)',
                    color: active ? '#fff' : 'var(--ink-muted)',
                    borderColor: active ? 'var(--navy)' : 'var(--border)',
                  }}
                >
                  {optLabel(skill)}
                </button>
              );
            })}
          </div>
        </div>

        {guardianCheckbox}
      </div>
    );
  }

  if (categorySlug === 'school_support') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 220px' }}>
            <FieldLabel>{lbl('هدف الدعم', 'Support Goal', 'Objectif du cours')}</FieldLabel>
            <select
              style={inputStyle}
              value={extra.goal || ''}
              onChange={e => onChangeExtra('goal', e.target.value)}
            >
              <option value="">{lbl('اختر الهدف...', 'Select goal...', "Sélectionner l'objectif...")}</option>
              {SCHOOL_GOALS.map(g => (
                <option key={g.value} value={g.value}>{optLabel(g)}</option>
              ))}
            </select>
          </div>

          <div style={{ flex: '1 1 220px' }}>
            <FieldLabel>{lbl('الشعبة (اختياري لطور الثانوي)', 'Specialization Track (Optional for High School)', 'Filière (Optionnel pour Lycée)')}</FieldLabel>
            <select
              style={inputStyle}
              value={extra.track || ''}
              onChange={e => onChangeExtra('track', e.target.value)}
            >
              <option value="">{lbl('عام / جميع الشعب...', 'General / All tracks...', 'Général / Toutes filières...')}</option>
              {SCHOOL_TRACKS.map(tr => (
                <option key={tr.value} value={tr.value}>{optLabel(tr)}</option>
              ))}
            </select>
          </div>
        </div>

        {guardianCheckbox}
      </div>
    );
  }

  if (categorySlug === 'it') {
    const equipVal = extra.equipment_required || '';
    const isPresetEquip = !equipVal || IT_EQUIPMENT_OPTIONS.some(o => o.value === equipVal);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 220px' }}>
            <FieldLabel>{lbl('الأداة / التقنية الأساسية', 'Primary Tool / Technology', 'Outil / Technologie')}</FieldLabel>
            <input
              style={inputStyle}
              value={extra.primary_tool || ''}
              onChange={e => onChangeExtra('primary_tool', e.target.value)}
              placeholder="Python, React, Excel, Photoshop..."
            />
          </div>

          <div style={{ flex: '1 1 220px' }}>
            <FieldLabel>{lbl('متطلبات التجهيز', 'Equipment Required', 'Matériel requis')}</FieldLabel>
            {isPresetEquip ? (
              <select
                style={inputStyle}
                value={equipVal}
                onChange={e => onChangeExtra('equipment_required', e.target.value)}
              >
                <option value="">{lbl('اختر متطلبات الجهاز...', 'Select equipment...', 'Sélectionner...')}</option>
                {IT_EQUIPMENT_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{optLabel(opt)}</option>
                ))}
              </select>
            ) : (
              <input
                style={inputStyle}
                value={equipVal}
                onChange={e => onChangeExtra('equipment_required', e.target.value)}
              />
            )}
          </div>
        </div>

        {guardianCheckbox}
      </div>
    );
  }

  // 'other' or any custom category
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
      <div>
        <FieldLabel>{lbl('متطلبات خاصة أو ملاحظات', 'Special Requirements / Notes', 'Exigences ou remarques')}</FieldLabel>
        <textarea
          style={{ ...inputStyle, minHeight: 85, resize: 'vertical' }}
          value={extra.special_requirements || ''}
          onChange={e => onChangeExtra('special_requirements', e.target.value)}
          placeholder={lbl('أي ملاحظات أو متطلبات خاصة بهذا الكورس...', 'Any special requirements or notes...', 'Remarques ou exigences particulières...')}
        />
      </div>
      {guardianCheckbox}
    </div>
  );
}
