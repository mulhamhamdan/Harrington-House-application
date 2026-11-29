import React, { useState, useEffect } from 'react';

const LABELS = {
  ar: {
    selectRoom: '— اختر القاعة —',
    customOption: '✏️ مكان مخصص / رابط أونلاين...',
    capacity: (cap) => `سعة ${cap}`,
    customPlaceholder: 'اكتب اسم المكان أو رابط الحصة...',
  },
  en: {
    selectRoom: '— Select Classroom —',
    customOption: '✏️ Custom location / Online link...',
    capacity: (cap) => `Cap. ${cap}`,
    customPlaceholder: 'Enter location name or session link...',
  },
  fr: {
    selectRoom: '— Choisir une salle —',
    customOption: '✏️ Lieu personnalisé / Lien en ligne...',
    capacity: (cap) => `Cap. ${cap}`,
    customPlaceholder: 'Saisir le lieu ou le lien de la séance...',
  },
};

/**
 * ClassroomSelector
 * Renders a dropdown (<select>) of active classrooms from the database so users
 * can always see and switch between all rooms (without browser <datalist> filtering
 * hiding other rooms when a value is already selected), plus an inline option for
 * entering a custom location or online meeting link.
 */
export default function ClassroomSelector({
  value = '',
  onChange,
  classrooms = [],
  lang = 'ar',
  isRtl = true,
  inputStyle = {},
  isOnline = false,
  placeholder,
}) {
  const t = LABELS[lang] || LABELS.ar;
  const activeRooms = classrooms.filter(c => !c.status || c.status === 'active');
  const matchedRoom = activeRooms.find(c => c.room_name === value);
  const [customMode, setCustomMode] = useState(false);

  // Reset custom mode automatically if value switches to a known room
  useEffect(() => {
    if (matchedRoom) {
      setCustomMode(false);
    }
  }, [matchedRoom]);

  if (isOnline) {
    return (
      <input
        style={{ ...inputStyle, direction: 'ltr' }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || 'https://meet.google.com/...'}
      />
    );
  }

  const isCustomValue = Boolean(value) && activeRooms.length > 0 && !matchedRoom;
  const showCustomInput = customMode || isCustomValue;
  const selectValue = showCustomInput ? '__custom__' : (matchedRoom ? value : '');

  function handleSelectChange(e) {
    const selected = e.target.value;
    if (selected === '__custom__') {
      setCustomMode(true);
      if (matchedRoom) {
        onChange('');
      }
    } else {
      setCustomMode(false);
      onChange(selected);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <select
        style={{ ...inputStyle, cursor: 'pointer' }}
        value={selectValue}
        onChange={handleSelectChange}
      >
        <option value="">{t.selectRoom}</option>
        {activeRooms.map((c) => {
          const metaParts = [c.building_floor, c.capacity ? t.capacity(c.capacity) : ''].filter(Boolean);
          const label = metaParts.length > 0 ? `${c.room_name} (${metaParts.join(' - ')})` : c.room_name;
          return (
            <option key={c.id} value={c.room_name}>
              {label}
            </option>
          );
        })}
        <option value="__custom__">{t.customOption}</option>
      </select>

      {showCustomInput && (
        <input
          style={{ ...inputStyle, direction: isRtl ? 'rtl' : 'ltr' }}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder || t.customPlaceholder}
          autoFocus={customMode}
        />
      )}
    </div>
  );
}
