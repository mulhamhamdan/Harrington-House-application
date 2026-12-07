/**
 * Normalize and sanitize phone number input values.
 * Converts Arabic-Indic / Eastern Arabic digits to ASCII digits,
 * keeps a single optional leading '+', and strips all other characters.
 */
export function sanitizePhoneInput(value) {
  if (value === null || value === undefined) return '';
  const normalized = String(value)
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));

  const hasLeadingPlus = normalized.startsWith('+');
  const digitsOnly = normalized.replace(/[^0-9]/g, '');
  return hasLeadingPlus ? `+${digitsOnly}` : digitsOnly;
}
