import React, { useEffect, useState, useMemo } from 'react';
import { portalClient } from '../../../lib/portalClient';
import {
  DAYS_KEY_MAP, ALL_DAYS, normalizeDay, calculateEndTime,
  detectScheduleConflicts, formatTimeRange
} from '../../utils/scheduleConflictEngine';
import {
  Calendar, Clock, AlertTriangle, CheckCircle2,
  Trash2, Copy, Info, MapPin, User, ChevronDown, ChevronUp
} from 'lucide-react';

const DURATION_OPTIONS = [
  { value: 0.75, label: { ar: '45 دقيقة', en: '45 mins', fr: '45 minutes' } },
  { value: 1.0,  label: { ar: 'ساعة واحدة (1:00)', en: '1 hour (1:00)', fr: '1 heure (1:00)' } },
  { value: 1.25, label: { ar: 'ساعة و15 دقيقة (1:15)', en: '1h 15m (1:15)', fr: '1h 15m (1:15)' } },
  { value: 1.5,  label: { ar: 'ساعة ونصف (1:30)', en: '1.5 hours (1:30)', fr: '1 heure et demie (1:30)' } },
  { value: 1.75, label: { ar: 'ساعة و45 دقيقة (1:45)', en: '1h 45m (1:45)', fr: '1h 45m (1:45)' } },
  { value: 2.0,  label: { ar: 'ساعتان (2:00)', en: '2 hours (2:00)', fr: '2 heures (2:00)' } },
  { value: 2.5,  label: { ar: 'ساعتان ونصف (2:30)', en: '2.5 hours (2:30)', fr: '2 heures et demie (2:30)' } },
  { value: 3.0,  label: { ar: '3 ساعات (3:00)', en: '3 hours (3:00)', fr: '3 heures (3:00)' } },
];

export default function ScheduleSlotsEditor({
  slots = [],
  onChange,
  teacherId = '',
  teacherName = '',
  location = '',
  startDate = '',
  endDate = '',
  excludeGroupId = null,
  onConflictChange = null,
  isRtl = true,
  lang = 'ar',
  defaultDuration = 1.5,
}) {
  const [existingGroups, setExistingGroups] = useState([]);
  const [existingSchedules, setExistingSchedules] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [showBookedPreview, setShowBookedPreview] = useState(false);

  // Load backend schedule data for conflict validation
  useEffect(() => {
    let isMounted = true;
    async function fetchConflictData() {
      setDataLoading(true);
      try {
        const [grpRes, schRes, clsRes, tchRes] = await Promise.all([
          portalClient.database
            .from('course_groups')
            .select('id, group_name, teacher_id, location, days_of_week, session_time, session_duration_hours, schedule_slots, start_date, end_date, status, courses(title_ar, title_en), academy_teachers(full_name)')
            .neq('status', 'cancelled'),
          portalClient.database
            .from('academy_schedules')
            .select('id, course_name, teacher_id, classroom_id, day_of_week, time_start, time_end, status, academy_teachers(full_name), academy_classrooms(room_name)')
            .neq('status', 'cancelled'),
          portalClient.database
            .from('academy_classrooms')
            .select('*'),
          portalClient.database
            .from('academy_teachers')
            .select('id, full_name'),
        ]);

        if (isMounted) {
          setExistingGroups(grpRes.data || []);
          setExistingSchedules(schRes.data || []);
          setClassrooms(clsRes.data || []);
          setTeachers(tchRes.data || []);
        }
      } catch (err) {
        console.warn('Error fetching conflict detection data:', err);
      } finally {
        if (isMounted) setDataLoading(false);
      }
    }

    fetchConflictData();
    return () => { isMounted = false; };
  }, []);

  // Compute live conflicts and booked slots
  const conflictResult = useMemo(() => {
    return detectScheduleConflicts({
      slots,
      teacherId,
      teacherName,
      location,
      startDate,
      endDate,
      excludeGroupId,
      existingGroups,
      existingSchedules,
      classrooms,
      teachers,
    });
  }, [
    slots, teacherId, teacherName, location, startDate, endDate,
    excludeGroupId, existingGroups, existingSchedules, classrooms, teachers
  ]);

  // Inform parent about conflict status
  useEffect(() => {
    if (onConflictChange) {
      onConflictChange(conflictResult.hasConflict, conflictResult.conflicts);
    }
  }, [conflictResult.hasConflict, conflictResult.conflicts, onConflictChange]);

  // Handle day toggle
  const handleToggleDay = (dayKey) => {
    const existingIndex = slots.findIndex(s => normalizeDay(s.day) === dayKey);
    if (existingIndex >= 0) {
      // Remove day
      const next = slots.filter((_, idx) => idx !== existingIndex);
      onChange(next);
    } else {
      // Add day with smart default time
      const prevSlot = slots[slots.length - 1];
      const startTime = prevSlot?.start_time || '15:00';
      const duration = prevSlot?.duration_hours || defaultDuration || 1.5;
      const endTime = calculateEndTime(startTime, duration);

      const newSlot = {
        day: dayKey,
        day_ar: DAYS_KEY_MAP[dayKey]?.ar || dayKey,
        start_time: startTime,
        duration_hours: duration,
        end_time: endTime,
      };
      onChange([...slots, newSlot]);
    }
  };

  // Update a single slot
  const handleUpdateSlot = (index, field, value) => {
    const next = [...slots];
    const current = { ...next[index] };

    if (field === 'start_time') {
      current.start_time = value;
      current.end_time = calculateEndTime(value, current.duration_hours || defaultDuration);
    } else if (field === 'duration_hours') {
      const numDur = parseFloat(value) || 1.5;
      current.duration_hours = numDur;
      current.end_time = calculateEndTime(current.start_time || '15:00', numDur);
    } else if (field === 'end_time') {
      current.end_time = value;
    }

    next[index] = current;
    onChange(next);
  };

  // Copy one slot's time & duration to all selected days
  const handleApplyToAll = (sourceIndex) => {
    const source = slots[sourceIndex];
    if (!source) return;

    const next = slots.map(s => ({
      ...s,
      start_time: source.start_time,
      duration_hours: source.duration_hours,
      end_time: source.end_time,
    }));
    onChange(next);
  };

  // Remove slot by index
  const handleRemoveSlot = (index) => {
    const next = slots.filter((_, idx) => idx !== index);
    onChange(next);
  };

  // Helper to check if a specific slot has a conflict
  const getSlotConflicts = (index) => {
    return conflictResult.conflicts.filter(c => c.slotIndex === index);
  };

  // Selected day keys set
  const selectedDayKeys = useMemo(() => {
    return new Set(slots.map(s => normalizeDay(s.day)));
  }, [slots]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
      {/* ── Day Selection Buttons ── */}
      <div>
        <label style={{
          display: 'block', fontSize: '0.78rem', fontWeight: 700,
          color: 'var(--ink-muted)', marginBottom: 6
        }}>
          {lang === 'en'
            ? 'Days of the week (select days to customize session timing):'
            : lang === 'fr'
              ? 'Jours de la semaine (sélectionnez les jours pour personnaliser les horaires) :'
              : 'أيام الأسبوع (اختر الأيام لتخصيص توقيت كل حصة):'}
        </label>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {ALL_DAYS.map(dayKey => {
            const isSelected = selectedDayKeys.has(dayKey);
            const dayObj = DAYS_KEY_MAP[dayKey];
            const dayLabel = dayObj?.[lang] || dayObj?.ar;

            return (
              <button
                key={dayKey}
                type="button"
                onClick={() => handleToggleDay(dayKey)}
                style={{
                  padding: '6px 14px',
                  borderRadius: 100,
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  border: '1px solid',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.18s ease',
                  background: isSelected ? 'var(--navy)' : 'var(--cream)',
                  color: isSelected ? '#fff' : 'var(--ink-muted)',
                  borderColor: isSelected ? 'var(--navy)' : 'var(--border)',
                  boxShadow: isSelected ? '0 2px 6px rgba(0,25,50,0.18)' : 'none',
                }}
              >
                <span>{dayLabel}</span>
                {isSelected && <span style={{ fontSize: '0.75rem', opacity: 0.85 }}>✓</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Per-day Schedule Cards ── */}
      {slots.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)' }}>
              {lang === 'en'
                ? `Session timing per day (${slots.length} ${slots.length === 1 ? 'day' : 'days'} selected):`
                : lang === 'fr'
                  ? `Horaires des séances par jour (${slots.length} ${slots.length === 1 ? 'jour' : 'jours'} sélectionnés) :`
                  : `توقيت الحصص لكل يوم (${slots.length} أيام مختارة):`}
            </span>
            {slots.length > 1 && (
              <span style={{ fontSize: '0.72rem', color: 'var(--ink-light)' }}>
                {lang === 'en'
                  ? '💡 You can set a different time for each day or click "Apply to All"'
                  : lang === 'fr'
                    ? '💡 Vous pouvez définir un horaire différent pour chaque jour ou cliquer sur "Appliquer à tous"'
                    : '💡 يمكنك وضع وقت مختلف لكل يوم أو الضغط على "تطبيق على الكل"'}
              </span>
            )}
          </div>

          {slots.map((slot, index) => {
            const dayKey = normalizeDay(slot.day);
            const dayObj = DAYS_KEY_MAP[dayKey];
            const dayLabel = dayObj?.[lang] || dayObj?.ar || slot.day;
            const slotConflicts = getSlotConflicts(index);
            const hasSlotConflict = slotConflicts.length > 0;

            return (
              <div
                key={`${slot.day}-${index}`}
                style={{
                  background: hasSlotConflict ? 'rgba(239,68,68,0.03)' : 'var(--white)',
                  border: `1px solid ${hasSlotConflict ? '#ef4444' : 'var(--border)'}`,
                  borderRight: `4px solid ${hasSlotConflict ? '#ef4444' : 'var(--gold)'}`,
                  borderRadius: 12,
                  padding: '0.9rem 1.1rem',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                  transition: 'border-color 0.2s',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  {/* Day Badge */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 5,
                      background: 'var(--cream)', border: '1px solid var(--border)',
                      padding: '4px 10px', borderRadius: 8, fontWeight: 800,
                      fontSize: '0.85rem', color: 'var(--navy)'
                    }}>
                      <Calendar size={14} color="var(--gold)" />
                      {dayLabel}
                    </div>

                    {/* Status Badge */}
                    {hasSlotConflict ? (
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: 4,
                        padding: '2px 8px', borderRadius: 100, fontSize: '0.72rem',
                        fontWeight: 700, background: 'rgba(239,68,68,0.12)', color: '#dc2626',
                        border: '1px solid rgba(239,68,68,0.25)'
                      }}>
                        <AlertTriangle size={12} /> {lang === 'en' ? 'Time Conflict' : lang === 'fr' ? 'Conflit d’horaire' : 'تعارض في الوقت'}
                      </span>
                    ) : (
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: 4,
                        padding: '2px 8px', borderRadius: 100, fontSize: '0.72rem',
                        fontWeight: 700, background: 'rgba(22,163,74,0.1)', color: '#16a34a'
                      }}>
                        <CheckCircle2 size={12} /> {lang === 'en' ? 'Time Available' : lang === 'fr' ? 'Créneau disponible' : 'الوقت متاح'}
                      </span>
                    )}
                  </div>

                  {/* Quick Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {slots.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleApplyToAll(index)}
                        title={lang === 'en' ? 'Apply this schedule to all selected days' : lang === 'fr' ? 'Appliquer cet horaire à tous les jours sélectionnés' : 'تطبيق هذا التوقيت على جميع الأيام المحددة'}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          background: 'none', border: '1px dashed var(--border)',
                          borderRadius: 6, padding: '3px 8px', fontSize: '0.72rem',
                          color: 'var(--navy)', cursor: 'pointer', fontFamily: 'inherit',
                          fontWeight: 600
                        }}
                      >
                        <Copy size={11} color="var(--gold)" /> {lang === 'en' ? 'Apply to All' : lang === 'fr' ? 'Appliquer à tous' : 'تطبيق على الكل'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(index)}
                      title={lang === 'en' ? 'Remove this day' : lang === 'fr' ? 'Supprimer ce jour' : 'إزالة هذا اليوم'}
                      style={{
                        background: 'none', border: 'none',
                        color: 'var(--ink-light)', cursor: 'pointer',
                        padding: 4, display: 'flex', alignItems: 'center'
                      }}
                      onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
                      onMouseLeave={e => e.currentTarget.style.color = 'var(--ink-light)'}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Time & Duration Controls */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                  gap: '0.65rem',
                  alignItems: 'center'
                }}>
                  {/* Start Time */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--ink-muted)', marginBottom: 3, fontWeight: 600 }}>
                      {lang === 'en' ? 'Start Time' : lang === 'fr' ? 'Heure de début' : 'وقت البدء'}
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="time"
                        value={slot.start_time || '15:00'}
                        onChange={e => handleUpdateSlot(index, 'start_time', e.target.value)}
                        style={{
                          width: '100%', boxSizing: 'border-box',
                          padding: '0.45rem 0.65rem', borderRadius: 8,
                          border: `1px solid ${hasSlotConflict ? '#ef4444' : 'var(--border)'}`,
                          background: 'var(--cream)', color: 'var(--ink)',
                          fontSize: '0.85rem', direction: 'ltr', outline: 'none'
                        }}
                      />
                    </div>
                  </div>

                  {/* Duration */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--ink-muted)', marginBottom: 3, fontWeight: 600 }}>
                      {lang === 'en' ? 'Duration' : lang === 'fr' ? 'Durée' : 'مدة الحصة'}
                    </label>
                    <select
                      value={slot.duration_hours || defaultDuration || 1.5}
                      onChange={e => handleUpdateSlot(index, 'duration_hours', e.target.value)}
                      style={{
                        width: '100%', boxSizing: 'border-box',
                        padding: '0.45rem 0.65rem', borderRadius: 8,
                        border: '1px solid var(--border)', background: 'var(--cream)',
                        color: 'var(--ink)', fontSize: '0.82rem', outline: 'none', cursor: 'pointer'
                      }}
                    >
                      {DURATION_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>
                          {typeof opt.label === 'object' ? (opt.label[lang] || opt.label.ar) : opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Calculated End Time & Range */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--ink-muted)', marginBottom: 3, fontWeight: 600 }}>
                      {lang === 'en' ? 'Calculated Range' : lang === 'fr' ? 'Plage horaire calculée' : 'الفترة الزمنية المحسوبة'}
                    </label>
                    <div style={{
                      padding: '0.45rem 0.65rem', borderRadius: 8,
                      background: 'rgba(0,19,38,0.04)', border: '1px solid var(--border)',
                      fontSize: '0.82rem', fontWeight: 700, color: 'var(--navy)',
                      display: 'flex', alignItems: 'center', gap: 6, direction: 'ltr'
                    }}>
                      <Clock size={13} color="var(--gold)" />
                      <span>{formatTimeRange(slot.start_time, slot.end_time || calculateEndTime(slot.start_time, slot.duration_hours))}</span>
                    </div>
                  </div>
                </div>

                {/* Specific Slot Conflict Details */}
                {hasSlotConflict && (
                  <div style={{
                    background: 'rgba(239,68,68,0.08)',
                    border: '1px solid rgba(239,68,68,0.25)',
                    borderRadius: 8, padding: '0.5rem 0.75rem',
                    fontSize: '0.75rem', color: '#b91c1c',
                    display: 'flex', flexDirection: 'column', gap: 3
                  }}>
                    {slotConflicts.map((c, cIdx) => (
                      <div key={cIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                        <AlertTriangle size={13} style={{ flexShrink: 0, marginTop: 1 }} />
                        <span><strong>{c.title}:</strong> {c.detail}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Overall Conflicts Warning Banner ── */}
      {conflictResult.hasConflict && (
        <div style={{
          background: 'rgba(239,68,68,0.08)',
          border: '1px solid #ef4444',
          borderRadius: 12,
          padding: '1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: 6
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626', fontWeight: 800, fontSize: '0.9rem' }}>
            <AlertTriangle size={18} />
            <span>تنبيه: تم رصد تعارض في المواعيد المحددة!</span>
          </div>
          <p style={{ margin: 0, fontSize: '0.8rem', color: '#b91c1c', lineHeight: 1.5 }}>
            يرجى تعديل توقيت الحصص المتعارضة أو تغيير القاعة/المعلم لتجنب الحجز المزدوج:
          </p>
          <ul style={{ margin: '4px 0 0', paddingRight: '1.25rem', fontSize: '0.78rem', color: '#991b1b', lineHeight: 1.6 }}>
            {conflictResult.conflicts.map((c, i) => (
              <li key={i}>
                <strong>يوم {c.day_ar} ({c.timeRange}):</strong> {c.detail}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ── Booked Slots Preview Drawer / Collapsible ── */}
      {(teacherId || location) && (
        <div style={{
          background: 'var(--cream)',
          border: '1px solid var(--border)',
          borderRadius: 10,
          overflow: 'hidden'
        }}>
          <button
            type="button"
            onClick={() => setShowBookedPreview(!showBookedPreview)}
            style={{
              width: '100%', padding: '0.65rem 1rem',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              background: 'none', border: 'none', cursor: 'pointer',
              fontFamily: 'inherit', fontSize: '0.78rem', fontWeight: 700,
              color: 'var(--navy)'
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Info size={14} color="var(--gold)" />
              استعراض الحصص والأوقات المحجوزة مسبقاً (
              {teacherName || 'المعلم المختار'} / {location || 'القاعة'})
            </span>
            {showBookedPreview ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>

          {showBookedPreview && (
            <div style={{
              padding: '0.75rem 1rem', borderTop: '1px solid var(--border)',
              background: 'var(--white)', fontSize: '0.78rem'
            }}>
              {Object.keys(conflictResult.bookedSlotsByDay).length === 0 ||
               Object.values(conflictResult.bookedSlotsByDay).every(arr => arr.length === 0) ? (
                <div style={{ color: 'var(--ink-light)', textAlign: 'center', padding: '0.5rem 0' }}>
                  لا توجد أي حجوزات سابقة مسجلة لهذا المعلم أو هذه القاعة في الأيام المتاحة.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.65rem' }}>
                  {ALL_DAYS.map(dayKey => {
                    const dayBookings = conflictResult.bookedSlotsByDay[dayKey] || [];
                    if (dayBookings.length === 0) return null;
                    const dayObj = DAYS_KEY_MAP[dayKey];

                    return (
                      <div
                        key={dayKey}
                        style={{
                          background: 'var(--cream)',
                          borderRadius: 8,
                          padding: '0.6rem',
                          border: '1px solid var(--border)'
                        }}
                      >
                        <strong style={{ color: 'var(--navy)', display: 'block', marginBottom: 4 }}>
                          {dayObj?.ar || dayKey}:
                        </strong>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {dayBookings.map((b, bIdx) => (
                            <div
                              key={bIdx}
                              style={{
                                fontSize: '0.72rem', background: '#fff',
                                padding: '3px 6px', borderRadius: 6,
                                border: '1px solid var(--border)',
                                display: 'flex', flexDirection: 'column', gap: 1
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: 'var(--navy)' }}>
                                <span>{b.courseTitle}</span>
                                <span style={{ direction: 'ltr', color: 'var(--gold)' }}>{b.start_time} - {b.end_time}</span>
                              </div>
                              <div style={{ color: 'var(--ink-muted)', fontSize: '0.68rem', display: 'flex', gap: 6 }}>
                                {b.teacherName && <span>👨‍🏫 {b.teacherName}</span>}
                                {b.location && <span>🏢 {b.location}</span>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
