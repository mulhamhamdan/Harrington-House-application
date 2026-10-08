import React, { useEffect, useState } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ChevronLeft, Check, BookMarked } from 'lucide-react';

// ── Shared field style ────────────────────────────────────────────
const IS = {
  width: '100%', boxSizing: 'border-box',
  padding: '0.65rem 0.9rem', borderRadius: 8,
  border: '1px solid var(--border)', background: 'var(--cream)',
  fontSize: '0.875rem', fontFamily: "'Cairo','Segoe UI',sans-serif",
  outline: 'none', color: 'var(--ink)',
};
const Label = ({ children, required }) => (
  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-muted)', display: 'block', marginBottom: 4 }}>
    {children}{required && <span style={{ color: '#ef4444', marginRight: 3 }}>*</span>}
  </label>
);
const Field = ({ children, half }) => (
  <div style={{ flex: half ? '0 0 calc(50% - 8px)' : '1 1 100%', minWidth: 0 }}>{children}</div>
);
const Row = ({ children }) => (
  <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>{children}</div>
);
const Section = ({ title, children }) => (
  <div style={{ marginBottom: '1.5rem' }}>
    <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.9rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>
      {title}
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>{children}</div>
  </div>
);

const DAYS = [
  { key: 'sunday', label: 'الأحد' }, { key: 'monday', label: 'الاثنين' },
  { key: 'tuesday', label: 'الثلاثاء' }, { key: 'wednesday', label: 'الأربعاء' },
  { key: 'thursday', label: 'الخميس' }, { key: 'friday', label: 'الجمعة' },
  { key: 'saturday', label: 'السبت' },
];

const STEPS = ['المعلومات الأساسية', 'طريقة التدريس', 'السعة والسعر', 'حقول خاصة بالنوع'];

// ── Main Component ────────────────────────────────────────────────
export default function CreateCourse() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);

  // ── Form state ─────────────────────────────────────────────────
  const [form, setForm] = useState({
    // Step 1 – Basic Info
    title_ar: '', title_en: '', title_fr: '',
    description_short: '', description_long: '',
    category_id: '', subject_id: '',
    target_audience: 'adults', min_age: '', max_age: '',
    level: '', status: 'draft',
    // Step 2 – Teaching
    teaching_mode: 'in_person', class_format: 'group',
    teaching_language: 'arabic',
    certificate_granted: false, book_included: false, book_title: '',
    objectives: '', prerequisites: '', placement_test_required: false,
    // Step 2b – Group info
    group_name: '', teacher_id: '',
    start_date: '', end_date: '',
    days_of_week: [],
    session_time: '', session_duration_hours: 1.5,
    total_sessions: '', location: '',
    // Step 3 – Capacity & Price
    min_students: 3, max_students: 15,
    enrollment_deadline: '',
    price: '', currency: 'DZD',
    installment_available: false, registration_fee: '',
    discount_info: '',
    // Extra fields (step 4) stored as JSON
    extra: {},
  });

  // load reference data
  useEffect(() => {
    async function load() {
      const [{ data: cats }, { data: tchrs }] = await Promise.all([
        portalClient.database.from('course_categories').select('*').order('name_ar'),
        portalClient.database.from('academy_teachers').select('id,full_name,specialization').eq('status','active').order('full_name'),
      ]);
      setCategories(cats || []);
      setTeachers(tchrs || []);
    }
    load();
  }, []);

  // when category changes, load subjects
  useEffect(() => {
    if (!form.category_id) { setSubjects([]); return; }
    portalClient.database.from('course_subjects').select('*').eq('category_id', form.category_id).order('name_ar')
      .then(({ data }) => setSubjects(data || []));
  }, [form.category_id]);

  const setF = (k, v) => setForm(prev => ({ ...prev, [k]: v }));
  const setExtra = (k, v) => setForm(prev => ({ ...prev, extra: { ...prev.extra, [k]: v } }));
  const toggleDay = (day) => setF('days_of_week', form.days_of_week.includes(day)
    ? form.days_of_week.filter(d => d !== day)
    : [...form.days_of_week, day]
  );

  const selectedCategory = categories.find(c => c.id === form.category_id);

  // ── Submit ──────────────────────────────────────────────────────
  async function handleSubmit() {
    if (!form.title_ar || !form.category_id) { alert('يرجى إدخال عنوان الكورس والتصنيف على الأقل'); return; }
    setSaving(true);
    try {
      // 1. Insert course
      const coursePayload = {
        title_ar: form.title_ar, title_en: form.title_en, title_fr: form.title_fr,
        description_short: form.description_short, description_long: form.description_long,
        category_id: form.category_id, subject_id: form.subject_id || null,
        target_audience: form.target_audience,
        min_age: form.min_age ? parseInt(form.min_age) : null,
        max_age: form.max_age ? parseInt(form.max_age) : null,
        level: form.level, status: form.status,
        teaching_mode: form.teaching_mode, class_format: form.class_format,
        teaching_language: form.teaching_language,
        certificate_granted: form.certificate_granted,
        book_included: form.book_included, book_title: form.book_title,
        objectives: form.objectives, prerequisites: form.prerequisites,
        placement_test_required: form.placement_test_required,
        extra_fields: form.extra,
        created_by: profile?.full_name || 'موظف',
      };
      const { data: course, error: cErr } = await portalClient.database
        .from('courses').insert([coursePayload]).select().single();
      if (cErr) throw cErr;

      // 2. Insert initial group if teacher & dates provided
      if (form.teacher_id && form.start_date) {
        const groupPayload = {
          course_id: course.id,
          teacher_id: form.teacher_id,
          group_name: form.group_name || `مجموعة ${new Date(form.start_date).toLocaleDateString('ar-DZ')}`,
          start_date: form.start_date || null,
          end_date: form.end_date || null,
          days_of_week: form.days_of_week,
          session_time: form.session_time || null,
          session_duration_hours: parseFloat(form.session_duration_hours) || 1.5,
          total_sessions: parseInt(form.total_sessions) || 0,
          location: form.location,
          min_students: parseInt(form.min_students) || 3,
          max_students: parseInt(form.max_students) || 15,
          enrollment_deadline: form.enrollment_deadline || null,
          price: parseFloat(form.price) || 0,
          currency: form.currency,
          installment_available: form.installment_available,
          registration_fee: parseFloat(form.registration_fee) || 0,
          discount_info: form.discount_info,
          status: 'open',
        };
        await portalClient.database.from('course_groups').insert([groupPayload]);
      }

      navigate(`/portal/courses/${course.id}`);
    } catch (err) {
      alert(err.message || 'خطأ أثناء الحفظ');
    } finally {
      setSaving(false);
    }
  }

  // ── Render ──────────────────────────────────────────────────────
  return (
    <div style={{ padding: '2rem', direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)', maxWidth: 860, margin: '0 auto' }}>

      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <button onClick={() => navigate('/portal/courses')}
          style={{ background: 'none', border: 'none', color: 'var(--gold)', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.85rem', padding: 0, marginBottom: 10 }}>
          <ChevronLeft size={16} /> العودة إلى الكورسات
        </button>
        <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
          إنشاء كورس جديد
        </h1>
      </div>

      {/* Step Progress */}
      <div style={{ display: 'flex', gap: 0, marginBottom: '2rem', background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
        {STEPS.map((s, i) => (
          <div
            key={i}
            onClick={() => i < step ? setStep(i) : null}
            style={{
              flex: 1, padding: '0.85rem 0.5rem', textAlign: 'center', fontSize: '0.8rem', fontWeight: 700,
              background: i === step ? 'var(--navy)' : i < step ? 'rgba(196,149,42,0.08)' : 'var(--white)',
              color: i === step ? '#fff' : i < step ? 'var(--gold)' : 'var(--ink-light)',
              cursor: i < step ? 'pointer' : 'default',
              borderLeft: i > 0 ? '1px solid var(--border)' : 'none',
              transition: 'all 0.2s',
            }}
          >
            <span style={{ display: 'block', fontSize: '0.65rem', marginBottom: 2, opacity: 0.7 }}>الخطوة {i + 1}</span>
            {i < step ? <Check size={14} style={{ color: 'var(--gold)' }} /> : s}
          </div>
        ))}
      </div>

      {/* Card */}
      <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 16, padding: '2rem', boxShadow: 'var(--shadow-sm)' }}>

        {/* ── STEP 0: Basic Info ─── */}
        {step === 0 && (
          <>
            <Section title="العنوان">
              <Field>
                <Label required>عنوان الكورس بالعربية</Label>
                <input style={IS} value={form.title_ar} onChange={e => setF('title_ar', e.target.value)} placeholder="مثال: الإنجليزية العامة – المستوى الأول" />
              </Field>
              <Row>
                <Field half>
                  <Label>العنوان بالإنجليزية</Label>
                  <input style={{ ...IS, direction: 'ltr' }} value={form.title_en} onChange={e => setF('title_en', e.target.value)} placeholder="General English – Level 1" />
                </Field>
                <Field half>
                  <Label>العنوان بالفرنسية</Label>
                  <input style={{ ...IS, direction: 'ltr' }} value={form.title_fr} onChange={e => setF('title_fr', e.target.value)} placeholder="Anglais Général – Niveau 1" />
                </Field>
              </Row>
            </Section>

            <Section title="الوصف">
              <Field>
                <Label>وصف مختصر (يظهر في الكتالوج)</Label>
                <input style={IS} value={form.description_short} onChange={e => setF('description_short', e.target.value)} placeholder="وصف موجز لا يتجاوز سطرين..." />
              </Field>
              <Field>
                <Label>وصف مفصّل</Label>
                <textarea style={{ ...IS, minHeight: 90, resize: 'vertical' }} value={form.description_long} onChange={e => setF('description_long', e.target.value)} placeholder="تفاصيل الكورس، ما الذي سيتعلمه الطالب..." />
              </Field>
            </Section>

            <Section title="التصنيف والفئة">
              <Row>
                <Field half>
                  <Label required>التصنيف الرئيسي</Label>
                  <select style={IS} value={form.category_id} onChange={e => { setF('category_id', e.target.value); setF('subject_id', ''); }}>
                    <option value="">اختر التصنيف...</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name_ar}</option>)}
                  </select>
                </Field>
                <Field half>
                  <Label>المادة / اللغة</Label>
                  <select style={IS} value={form.subject_id} onChange={e => setF('subject_id', e.target.value)} disabled={!subjects.length}>
                    <option value="">اختر المادة...</option>
                    {subjects.map(s => <option key={s.id} value={s.id}>{s.name_ar}</option>)}
                  </select>
                </Field>
              </Row>
              <Row>
                <Field half>
                  <Label required>الفئة المستهدفة</Label>
                  <select style={IS} value={form.target_audience} onChange={e => setF('target_audience', e.target.value)}>
                    <option value="children">أطفال</option>
                    <option value="teens">مراهقون</option>
                    <option value="adults">بالغون</option>
                    <option value="corporate">شركات</option>
                  </select>
                </Field>
                <Field half>
                  <Label>المستوى</Label>
                  <input style={IS} value={form.level} onChange={e => setF('level', e.target.value)} placeholder="A1، B2، السنة الثالثة متوسط..." />
                </Field>
              </Row>
              <Row>
                <Field half>
                  <Label>العمر الأدنى</Label>
                  <input style={IS} type="number" min={3} value={form.min_age} onChange={e => setF('min_age', e.target.value)} placeholder="مثال: 7" />
                </Field>
                <Field half>
                  <Label>العمر الأقصى</Label>
                  <input style={IS} type="number" min={3} value={form.max_age} onChange={e => setF('max_age', e.target.value)} placeholder="مثال: 18" />
                </Field>
              </Row>
              <Field half>
                <Label>حالة الكورس</Label>
                <select style={IS} value={form.status} onChange={e => setF('status', e.target.value)}>
                  <option value="draft">مسودة</option>
                  <option value="open">مفتوح للتسجيل</option>
                  <option value="closed">مغلق</option>
                </select>
              </Field>
            </Section>
          </>
        )}

        {/* ── STEP 1: Teaching & Schedule ─── */}
        {step === 1 && (
          <>
            <Section title="طريقة التدريس">
              <Row>
                <Field half>
                  <Label>النمط</Label>
                  <select style={IS} value={form.teaching_mode} onChange={e => setF('teaching_mode', e.target.value)}>
                    <option value="in_person">حضوري</option>
                    <option value="online">أونلاين</option>
                    <option value="blended">مدمج</option>
                  </select>
                </Field>
                <Field half>
                  <Label>شكل الدراسة</Label>
                  <select style={IS} value={form.class_format} onChange={e => setF('class_format', e.target.value)}>
                    <option value="group">جماعي</option>
                    <option value="individual">فردي</option>
                    <option value="intensive">مكثف</option>
                  </select>
                </Field>
              </Row>
              <Row>
                <Field half>
                  <Label>لغة التدريس</Label>
                  <select style={IS} value={form.teaching_language} onChange={e => setF('teaching_language', e.target.value)}>
                    <option value="arabic">العربية</option>
                    <option value="french">الفرنسية</option>
                    <option value="english">الإنجليزية</option>
                    <option value="mixed">مختلطة</option>
                  </select>
                </Field>
                <Field half style={{ paddingTop: 20 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 22 }}>
                    {[
                      ['certificate_granted', 'تُمنح شهادة إتمام'],
                      ['book_included', 'الكتاب مشمول في السعر'],
                      ['placement_test_required', 'اختبار تحديد مستوى مطلوب'],
                    ].map(([key, lbl]) => (
                      <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                        <input type="checkbox" checked={form[key]} onChange={e => setF(key, e.target.checked)}
                          style={{ width: 16, height: 16, accentColor: 'var(--navy)', cursor: 'pointer' }} />
                        {lbl}
                      </label>
                    ))}
                  </div>
                </Field>
              </Row>
              {form.book_included && (
                <Field>
                  <Label>اسم الكتاب المعتمد</Label>
                  <input style={IS} value={form.book_title} onChange={e => setF('book_title', e.target.value)} placeholder="مثال: English File Intermediate" />
                </Field>
              )}
            </Section>

            <Section title="المعلم والمجموعة الأولى (اختياري — يمكن إضافة مجموعات لاحقاً)">
              <Row>
                <Field half>
                  <Label>المعلم</Label>
                  <select style={IS} value={form.teacher_id} onChange={e => setF('teacher_id', e.target.value)}>
                    <option value="">اختر المعلم...</option>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                  </select>
                </Field>
                <Field half>
                  <Label>اسم المجموعة</Label>
                  <input style={IS} value={form.group_name} onChange={e => setF('group_name', e.target.value)} placeholder="مثال: مجموعة الأحد مساءً" />
                </Field>
              </Row>
              <Row>
                <Field half>
                  <Label>تاريخ البداية</Label>
                  <input style={{ ...IS, direction: 'ltr' }} type="date" value={form.start_date} onChange={e => setF('start_date', e.target.value)} />
                </Field>
                <Field half>
                  <Label>تاريخ النهاية</Label>
                  <input style={{ ...IS, direction: 'ltr' }} type="date" value={form.end_date} onChange={e => setF('end_date', e.target.value)} />
                </Field>
              </Row>
              <Field>
                <Label>أيام الأسبوع</Label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                  {DAYS.map(d => (
                    <button
                      key={d.key} type="button"
                      onClick={() => toggleDay(d.key)}
                      style={{
                        padding: '5px 14px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: '1px solid',
                        background: form.days_of_week.includes(d.key) ? 'var(--navy)' : 'var(--cream)',
                        color: form.days_of_week.includes(d.key) ? '#fff' : 'var(--ink-muted)',
                        borderColor: form.days_of_week.includes(d.key) ? 'var(--navy)' : 'var(--border)',
                      }}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </Field>
              <Row>
                <Field half>
                  <Label>توقيت الحصة</Label>
                  <input style={{ ...IS, direction: 'ltr' }} type="time" value={form.session_time} onChange={e => setF('session_time', e.target.value)} />
                </Field>
                <Field half>
                  <Label>مدة الحصة (بالساعات)</Label>
                  <input style={IS} type="number" step="0.5" min="0.5" value={form.session_duration_hours} onChange={e => setF('session_duration_hours', e.target.value)} />
                </Field>
              </Row>
              <Row>
                <Field half>
                  <Label>عدد الحصص الإجمالي</Label>
                  <input style={IS} type="number" min={1} value={form.total_sessions} onChange={e => setF('total_sessions', e.target.value)} placeholder="مثال: 24 حصة" />
                </Field>
                <Field half>
                  <Label>{form.teaching_mode === 'online' ? 'رابط الحصة' : 'القاعة / المكان'}</Label>
                  <input style={{ ...IS, direction: form.teaching_mode === 'online' ? 'ltr' : 'rtl' }} value={form.location} onChange={e => setF('location', e.target.value)} placeholder={form.teaching_mode === 'online' ? 'https://meet.google.com/...' : 'القاعة رقم 3'} />
                </Field>
              </Row>
            </Section>

            <Section title="المحتوى والمتطلبات">
              <Field>
                <Label>أهداف الكورس</Label>
                <textarea style={{ ...IS, minHeight: 72, resize: 'vertical' }} value={form.objectives} onChange={e => setF('objectives', e.target.value)} placeholder="ما الذي سيتمكن الطالب من فعله بعد إتمام الكورس..." />
              </Field>
              <Field>
                <Label>المتطلبات المسبقة</Label>
                <input style={IS} value={form.prerequisites} onChange={e => setF('prerequisites', e.target.value)} placeholder="لا يوجد / إتمام مستوى A1 / اجتياز اختبار تحديد المستوى..." />
              </Field>
            </Section>
          </>
        )}

        {/* ── STEP 2: Capacity & Price ─── */}
        {step === 2 && (
          <>
            <Section title="السعة والتسجيل">
              <Row>
                <Field half>
                  <Label>الحد الأدنى للطلاب</Label>
                  <input style={IS} type="number" min={1} value={form.min_students} onChange={e => setF('min_students', e.target.value)} />
                </Field>
                <Field half>
                  <Label>الحد الأقصى للطلاب</Label>
                  <input style={IS} type="number" min={1} value={form.max_students} onChange={e => setF('max_students', e.target.value)} />
                </Field>
              </Row>
              <Field half>
                <Label>آخر موعد للتسجيل</Label>
                <input style={{ ...IS, direction: 'ltr' }} type="date" value={form.enrollment_deadline} onChange={e => setF('enrollment_deadline', e.target.value)} />
              </Field>
            </Section>

            <Section title="التسعير">
              <Row>
                <Field half>
                  <Label>سعر الكورس</Label>
                  <input style={IS} type="number" min={0} value={form.price} onChange={e => setF('price', e.target.value)} placeholder="مثال: 15000" />
                </Field>
                <Field half>
                  <Label>العملة</Label>
                  <select style={IS} value={form.currency} onChange={e => setF('currency', e.target.value)}>
                    <option value="DZD">دج — دينار جزائري</option>
                    <option value="EUR">يورو</option>
                    <option value="USD">دولار</option>
                  </select>
                </Field>
              </Row>
              <Row>
                <Field half>
                  <Label>رسوم التسجيل</Label>
                  <input style={IS} type="number" min={0} value={form.registration_fee} onChange={e => setF('registration_fee', e.target.value)} placeholder="مثال: 1000" />
                </Field>
                <Field half style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 4 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.88rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                    <input type="checkbox" checked={form.installment_available} onChange={e => setF('installment_available', e.target.checked)}
                      style={{ width: 16, height: 16, accentColor: 'var(--navy)', cursor: 'pointer' }} />
                    متاح الدفع بالتقسيط
                  </label>
                </Field>
              </Row>
              <Field>
                <Label>معلومات الخصم (اختياري)</Label>
                <input style={IS} value={form.discount_info} onChange={e => setF('discount_info', e.target.value)} placeholder="مثال: خصم 10% عند التسجيل المبكر قبل 15 أكتوبر" />
              </Field>
            </Section>
          </>
        )}

        {/* ── STEP 3: Type-specific fields ─── */}
        {step === 3 && (
          <>
            {(!selectedCategory || selectedCategory.slug === 'languages') && (
              <Section title="بيانات خاصة بكورسات اللغات">
                <Row>
                  <Field half>
                    <Label>مستوى CEFR</Label>
                    <select style={IS} value={form.extra.cefr_level || ''} onChange={e => setExtra('cefr_level', e.target.value)}>
                      <option value="">اختر المستوى...</option>
                      {['A1','A2','B1','B2','C1','C2'].map(l => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </Field>
                  <Field half>
                    <Label>نوع الكورس</Label>
                    <select style={IS} value={form.extra.course_type || ''} onChange={e => setExtra('course_type', e.target.value)}>
                      <option value="">اختر النوع...</option>
                      <option value="general">عام (General)</option>
                      <option value="business">أعمال (Business)</option>
                      <option value="ielts">IELTS</option>
                      <option value="toefl">TOEFL</option>
                      <option value="delf">DELF</option>
                      <option value="dele">DELE</option>
                      <option value="goethe">Goethe</option>
                    </select>
                  </Field>
                </Row>
                <Field>
                  <Label>المهارة المُركَّزة</Label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                    {[['speaking', 'المحادثة'], ['writing', 'الكتابة'], ['reading', 'القراءة'], ['listening', 'الاستماع'], ['grammar', 'القواعد'], ['all', 'شاملة']].map(([v, lbl]) => {
                      const skills = form.extra.skill_focus || [];
                      const active = skills.includes(v);
                      return (
                        <button key={v} type="button"
                          onClick={() => setExtra('skill_focus', active ? skills.filter(s => s !== v) : [...skills, v])}
                          style={{
                            padding: '5px 14px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 700,
                            cursor: 'pointer', fontFamily: 'inherit', border: '1px solid',
                            background: active ? 'var(--navy)' : 'var(--cream)',
                            color: active ? '#fff' : 'var(--ink-muted)',
                            borderColor: active ? 'var(--navy)' : 'var(--border)',
                          }}>
                          {lbl}
                        </button>
                      );
                    })}
                  </div>
                </Field>
              </Section>
            )}

            {selectedCategory?.slug === 'school_support' && (
              <Section title="بيانات خاصة بالدعم المدرسي">
                <Row>
                  <Field half>
                    <Label>المرحلة الدراسية</Label>
                    <select style={IS} value={form.extra.stage || ''} onChange={e => setExtra('stage', e.target.value)}>
                      <option value="">اختر المرحلة...</option>
                      <option value="primary">ابتدائي</option>
                      <option value="middle">متوسط</option>
                      <option value="high">ثانوي</option>
                    </select>
                  </Field>
                  <Field half>
                    <Label>السنة الدراسية</Label>
                    <input style={IS} value={form.extra.grade || ''} onChange={e => setExtra('grade', e.target.value)} placeholder="مثال: السنة الثالثة متوسط" />
                  </Field>
                </Row>
                {form.extra.stage === 'high' && (
                  <Field half>
                    <Label>الشعبة</Label>
                    <select style={IS} value={form.extra.track || ''} onChange={e => setExtra('track', e.target.value)}>
                      <option value="">اختر الشعبة...</option>
                      <option value="sciences">علوم تجريبية</option>
                      <option value="math">رياضيات</option>
                      <option value="tech">تقني رياضي</option>
                      <option value="literary">آداب وفلسفة</option>
                      <option value="management">تسيير واقتصاد</option>
                    </select>
                  </Field>
                )}
                <Row>
                  <Field half>
                    <Label>المنهج</Label>
                    <select style={IS} value={form.extra.curriculum || ''} onChange={e => setExtra('curriculum', e.target.value)}>
                      <option value="">اختر المنهج...</option>
                      <option value="algerian">المنهج الجزائري</option>
                      <option value="french">المنهج الفرنسي</option>
                      <option value="other">منهج آخر</option>
                    </select>
                  </Field>
                  <Field half>
                    <Label>الهدف من الكورس</Label>
                    <select style={IS} value={form.extra.goal || ''} onChange={e => setExtra('goal', e.target.value)}>
                      <option value="">اختر الهدف...</option>
                      <option value="weekly">متابعة أسبوعية</option>
                      <option value="revision">مراجعة وتلخيص</option>
                      <option value="exam_bem">تحضير امتحان BEM</option>
                      <option value="exam_bac">تحضير امتحان البكالوريا</option>
                      <option value="exam_other">تحضير امتحان آخر</option>
                    </select>
                  </Field>
                </Row>
                <Field>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.88rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                    <input type="checkbox" checked={!!form.extra.guardian_required} onChange={e => setExtra('guardian_required', e.target.checked)}
                      style={{ width: 16, height: 16, accentColor: 'var(--navy)', cursor: 'pointer' }} />
                    معلومات ولي الأمر إلزامية عند التسجيل
                  </label>
                </Field>
              </Section>
            )}
          </>
        )}

        {/* Navigation buttons */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border)' }}>
          <button
            onClick={() => step > 0 ? setStep(step - 1) : navigate('/portal/courses')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.7rem 1.5rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>
            <ChevronLeft size={16} /> {step === 0 ? 'إلغاء' : 'السابق'}
          </button>
          {step < 3 ? (
            <button
              onClick={() => {
                if (step === 0 && !form.title_ar) { alert('يرجى إدخال عنوان الكورس بالعربية'); return; }
                if (step === 0 && !form.category_id) { alert('يرجى اختيار التصنيف الرئيسي'); return; }
                setStep(step + 1);
              }}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.7rem 1.75rem', background: 'var(--navy)', border: 'none', borderRadius: 9, color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700 }}>
              التالي <ChevronRight size={16} />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={saving}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.7rem 1.75rem', background: 'var(--gold)', border: 'none', borderRadius: 9, color: '#fff', cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', fontWeight: 700, opacity: saving ? 0.7 : 1 }}>
              <Check size={16} /> {saving ? 'جاري الحفظ...' : 'حفظ الكورس'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
