// ── Group Pricing & Student Age Calculation Engine ──────────────────────
// Supports standard pricing and dynamic age-tiered pricing (e.g. < 14 vs >= 14)

export const STUDENT_MIN_AGE = 6;
export const STUDENT_MAX_AGE = 70;

/**
 * Returns { minDate, maxDate } (YYYY-MM-DD) for a valid student age between 6 and 70 years.
 */
export function getStudentDobBounds(referenceDate = new Date()) {
  const maxD = new Date(referenceDate.getFullYear() - STUDENT_MIN_AGE, referenceDate.getMonth(), referenceDate.getDate());
  const minD = new Date(referenceDate.getFullYear() - (STUDENT_MAX_AGE + 1), referenceDate.getMonth(), referenceDate.getDate() + 1);
  const fmt = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  return { minDate: fmt(minD), maxDate: fmt(maxD) };
}

/**
 * Validates a student's date of birth: must be a valid 4-digit year and age between 6 and 70.
 */
export function validateStudentDob(dateOfBirth, lang = 'ar', { required = true } = {}) {
  const raw = typeof dateOfBirth === 'string' ? dateOfBirth.trim() : '';
  if (!raw) {
    if (!required) return { valid: true, age: null, error: null };
    return {
      valid: false,
      age: null,
      error: lang === 'en'
        ? 'Please enter the student date of birth.'
        : lang === 'fr'
          ? 'Veuillez saisir la date de naissance de l’étudiant.'
          : 'يرجى إدخال تاريخ ميلاد الطالب.',
    };
  }

  const dob = new Date(raw);
  if (isNaN(dob.getTime()) || dob.getFullYear() < 1900) {
    return {
      valid: false,
      age: null,
      error: lang === 'en'
        ? 'Invalid date of birth. Please enter a full 4-digit year (e.g. 2012).'
        : lang === 'fr'
          ? 'Date de naissance invalide. Veuillez saisir l’année complète sur 4 chiffres (ex. 2012).'
          : 'تاريخ الميلاد غير صحيح، يرجى كتابة السنة كاملة بأربعة أرقام (مثال: 2012).',
    };
  }

  const age = calculateStudentAge(raw);
  if (age === null || age < STUDENT_MIN_AGE || age > STUDENT_MAX_AGE) {
    return {
      valid: false,
      age,
      error: lang === 'en'
        ? `Student age must be between ${STUDENT_MIN_AGE} and ${STUDENT_MAX_AGE} years.`
        : lang === 'fr'
          ? `L’âge de l’étudiant doit être compris entre ${STUDENT_MIN_AGE} et ${STUDENT_MAX_AGE} ans.`
          : `عمر الطالب غير مقبول: يجب أن يكون العمر بين ${STUDENT_MIN_AGE} و${STUDENT_MAX_AGE} سنة.`,
    };
  }

  return { valid: true, age, error: null };
}

/**
 * Calculates a student's age in completed years from their date of birth.
 * Returns null if invalid or missing.
 */
export function calculateStudentAge(dateOfBirth) {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  if (isNaN(dob.getTime()) || dob.getFullYear() < 1920) return null;

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const mDiff = today.getMonth() - dob.getMonth();
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

/**
 * Parses pricing configuration from a group and its parent course.
 * Reads from dedicated fields or discount_info/notes/extra_fields JSON.
 */
export function parseGroupPricing(group, course = null) {
  let pricingMode = 'standard';
  let adultPrice = parseFloat(group?.price) || parseFloat(course?.price) || 0;
  let childPrice = adultPrice;
  let ageThreshold = 14;

  // 1. Try to extract metadata from group.discount_info or group.notes
  const metaSource = group?.discount_info || group?.notes;
  let groupMeta = null;
  if (typeof metaSource === 'string' && metaSource.trim().startsWith('{')) {
    try {
      groupMeta = JSON.parse(metaSource);
    } catch {
      groupMeta = null;
    }
  }

  // 2. Check course extra_fields if group metadata isn't present
  const courseExtra = course?.extra_fields || group?.courses?.extra_fields || {};
  const coursePricing = courseExtra.pricing_config || courseExtra;

  if (groupMeta && (groupMeta.pricing_mode || groupMeta.child_price !== undefined)) {
    pricingMode = groupMeta.pricing_mode || 'age_tiered';
    adultPrice = parseFloat(groupMeta.adult_price ?? group?.price ?? adultPrice) || adultPrice;
    childPrice = parseFloat(groupMeta.child_price ?? adultPrice) || adultPrice;
    ageThreshold = parseInt(groupMeta.age_threshold, 10) || 14;
  } else if (coursePricing && (coursePricing.pricing_mode === 'age_tiered' || coursePricing.child_price !== undefined)) {
    pricingMode = coursePricing.pricing_mode || 'age_tiered';
    adultPrice = parseFloat(coursePricing.adult_price ?? group?.price ?? adultPrice) || adultPrice;
    childPrice = parseFloat(coursePricing.child_price ?? adultPrice) || adultPrice;
    ageThreshold = parseInt(coursePricing.age_threshold, 10) || 14;
  }

  return {
    pricingMode,
    isAgeTiered: pricingMode === 'age_tiered',
    adultPrice,
    childPrice,
    ageThreshold,
    currency: group?.currency || course?.currency || 'DZD',
  };
}

/**
 * Encodes pricing configuration for storing into group.discount_info or notes.
 */
export function serializeGroupPricing(config) {
  return JSON.stringify({
    pricing_mode: config.isAgeTiered ? 'age_tiered' : 'standard',
    adult_price: parseFloat(config.adultPrice) || 0,
    child_price: parseFloat(config.childPrice) || 0,
    age_threshold: parseInt(config.ageThreshold, 10) || 14,
  });
}

/**
 * Resolves the applicable price, tier, and label for a student in a group.
 */
export function resolveStudentPrice(group, course, dateOfBirth, lang = 'ar') {
  const pricing = parseGroupPricing(group, course);
  const age = calculateStudentAge(dateOfBirth);

  if (!pricing.isAgeTiered) {
    return {
      pricing,
      age,
      tier: 'standard',
      isChild: false,
      applicablePrice: pricing.adultPrice,
      badgeText: lang === 'en'
        ? `Standard Price: ${pricing.adultPrice.toLocaleString()} ${pricing.currency}`
        : lang === 'fr'
          ? `Tarif Standard: ${pricing.adultPrice.toLocaleString()} ${pricing.currency}`
          : `السعر الموحد للمجموعة: ${pricing.adultPrice.toLocaleString()} ${pricing.currency}`,
      tierLabel: lang === 'en' ? 'Standard' : lang === 'fr' ? 'Standard' : 'سعر موحد',
    };
  }

  // Age-tiered pricing is active
  if (age === null) {
    return {
      pricing,
      age: null,
      tier: 'unknown',
      isChild: false,
      applicablePrice: pricing.adultPrice,
      badgeText: lang === 'en'
        ? `⚠️ Please enter Date of Birth to determine age tier (Cutoff: ${pricing.ageThreshold} yrs)`
        : lang === 'fr'
          ? `⚠️ Veuillez saisir la date de naissance (Seuil: ${pricing.ageThreshold} ans)`
          : `⚠️ يرجى إدخال تاريخ الميلاد لتحديد الفئة العمرية (الحد الفاصل: ${pricing.ageThreshold} سنة)`,
      tierLabel: lang === 'en' ? 'Pending Age' : lang === 'fr' ? 'Âge en attente' : 'بانتظار تحديد العمر',
    };
  }

  const isChild = age < pricing.ageThreshold;
  const applicablePrice = isChild ? pricing.childPrice : pricing.adultPrice;

  let badgeText = '';
  let tierLabel = '';

  if (isChild) {
    tierLabel = lang === 'en'
      ? `Kids / Juniors (< ${pricing.ageThreshold} yrs)`
      : lang === 'fr'
        ? `Enfants / Juniors (< ${pricing.ageThreshold} ans)`
        : `فئة الصغار (< ${pricing.ageThreshold} سنة)`;

    badgeText = lang === 'en'
      ? `👦 Child Tier (Age: ${age} yrs < ${pricing.ageThreshold}) • Applied: ${applicablePrice.toLocaleString()} ${pricing.currency}`
      : lang === 'fr'
        ? `👦 Tarif Enfant (Âge: ${age} ans < ${pricing.ageThreshold}) • Appliqué: ${applicablePrice.toLocaleString()} ${pricing.currency}`
        : `👦 فئة الصغار (العمر: ${age} سنة • أقل من ${pricing.ageThreshold}) • السعر المعتمد: ${applicablePrice.toLocaleString()} ${pricing.currency}`;
  } else {
    tierLabel = lang === 'en'
      ? `Adults / Teens (≥ ${pricing.ageThreshold} yrs)`
      : lang === 'fr'
        ? `Adultes / Ados (≥ ${pricing.ageThreshold} ans)`
        : `فئة الكبار (≥ ${pricing.ageThreshold} سنة)`;

    badgeText = lang === 'en'
      ? `🧑 Adult Tier (Age: ${age} yrs ≥ ${pricing.ageThreshold}) • Applied: ${applicablePrice.toLocaleString()} ${pricing.currency}`
      : lang === 'fr'
        ? `🧑 Tarif Adulte (Âge: ${age} ans ≥ ${pricing.ageThreshold}) • Appliqué: ${applicablePrice.toLocaleString()} ${pricing.currency}`
        : `🧑 فئة الكبار (العمر: ${age} سنة • ${pricing.ageThreshold} سنة فما فوق) • السعر المعتمد: ${applicablePrice.toLocaleString()} ${pricing.currency}`;
  }

  return {
    pricing,
    age,
    tier: isChild ? 'child' : 'adult',
    isChild,
    applicablePrice,
    badgeText,
    tierLabel,
  };
}
