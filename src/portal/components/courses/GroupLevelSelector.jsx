import React, { useMemo, useState } from 'react';
import { getLevelOptionsForCategory } from '../../services/courseLevelService';

/**
 * Reusable level picker for courses and cohorts (groups).
 * Adapts preset options by course category and supports custom level entry.
 */
export default function GroupLevelSelector({
  value = '',
  onChange,
  categorySlug = '',
  lang = 'ar',
  inputStyle = {},
  placeholder = '',
  allowEmpty = true,
}) {
  const options = useMemo(
    () => getLevelOptionsForCategory(categorySlug, lang),
    [categorySlug, lang]
  );

  const isPresetValue = !value || options.some(o => o.value === value);
  const [customMode, setCustomMode] = useState(!isPresetValue);

  const defaultPlaceholder = (() => {
    if (categorySlug === 'school_support' || categorySlug === 'tutoring' || categorySlug === 'school') {
      return lang === 'en' ? 'Select school grade (e.g. 4AM, 3AS)...'
        : lang === 'fr' ? 'Choisir la classe / niveau (ex. 4AM, 3AS)...'
          : 'اختر السنة الدراسية (مثال: 4 متوسط، 3 ثانوي)...';
    }
    if (categorySlug === 'it') {
      return lang === 'en' ? 'Select technical level (e.g. Beginner)...'
        : lang === 'fr' ? 'Choisir le niveau technique (ex. Débutant)...'
          : 'اختر المستوى التقني (مثال: مبتدئ، متوسط)...';
    }
    return lang === 'en' ? 'Select cohort level (e.g. A1.1)...'
      : lang === 'fr' ? 'Choisir le niveau du groupe (ex. A1.1)...'
        : 'اختر مستوى الفوج (مثال: A1.1)...';
  })();

  const labels = {
    selectPlaceholder: placeholder || defaultPlaceholder,
    customOpt: lang === 'en' ? '✏️ Custom level...'
      : lang === 'fr' ? '✏️ Niveau personnalisé...'
        : '✏️ كتابة مستوى مخصص...',
    customPlaceholder: lang === 'en' ? 'e.g. A1.1, BEM, Level 1...'
      : lang === 'fr' ? 'ex. A1.1, BEM, Niveau 1...'
        : 'مثال: A1.1، مبتدئ، BEM...',
    backToList: lang === 'en' ? 'List' : lang === 'fr' ? 'Liste' : 'القائمة',
  };

  if (customMode || (!isPresetValue && value)) {
    return (
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <input
          type="text"
          value={value || ''}
          onChange={e => onChange(e.target.value)}
          placeholder={labels.customPlaceholder}
          style={{ ...inputStyle, flex: 1 }}
        />
        <button
          type="button"
          onClick={() => {
            setCustomMode(false);
            if (!options.some(o => o.value === value)) {
              onChange('');
            }
          }}
          style={{
            padding: '0.55rem 0.75rem',
            borderRadius: 8,
            border: '1px solid var(--border)',
            background: 'var(--cream)',
            color: 'var(--navy)',
            fontSize: '0.78rem',
            fontWeight: 700,
            cursor: 'pointer',
            fontFamily: 'inherit',
            whiteSpace: 'nowrap',
          }}
        >
          {labels.backToList}
        </button>
      </div>
    );
  }

  const hasGroups = options.some(o => Boolean(o.group));
  const groupedOptions = useMemo(() => {
    if (!hasGroups) return [];
    const map = new Map();
    options.forEach(opt => {
      const grp = opt.group || '';
      if (!map.has(grp)) map.set(grp, []);
      map.get(grp).push(opt);
    });
    return Array.from(map.entries());
  }, [options, hasGroups]);

  return (
    <select
      style={inputStyle}
      value={value || ''}
      onChange={e => {
        const nextVal = e.target.value;
        if (nextVal === '__custom__') {
          setCustomMode(true);
          onChange('');
        } else {
          onChange(nextVal);
        }
      }}
    >
      {allowEmpty && <option value="">{labels.selectPlaceholder}</option>}
      {hasGroups ? (
        groupedOptions.map(([grpName, items]) => (
          <optgroup key={grpName} label={grpName}>
            {items.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </optgroup>
        ))
      ) : (
        options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))
      )}
      <option value="__custom__">{labels.customOpt}</option>
    </select>
  );
}
