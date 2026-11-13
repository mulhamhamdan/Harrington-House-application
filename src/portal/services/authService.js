/**
 * authService.js — Business Service Layer
 * Pure functions for auth-related business logic.
 * No React hooks or state here.
 */

/**
 * Resolves a login identifier (email, username code, or student/teacher code)
 * into a proper email address for InsForge authentication.
 *
 * Rules:
 *  - If identifier already contains '@', return as-is.
 *  - TCH- / TEA- prefix → teacher domain
 *  - STU- / numeric → student domain
 *  - Otherwise → staff domain
 */
export function resolveLoginEmail(identifier) {
  const clean = (identifier || '').trim();
  if (!clean) return '';
  if (clean.includes('@')) return clean;

  const code = clean.toUpperCase();

  if (code.startsWith('TCH-') || code.startsWith('TEA-')) {
    return code.toLowerCase() + '@teacher.harrington.dz';
  }

  if (code.startsWith('STU-')) {
    return code.toLowerCase() + '@student.harrington.dz';
  }

  if (/^\d+$/.test(code)) {
    return ('stu-' + code) + '@student.harrington.dz';
  }

  // Default: staff / admin username
  return clean.toLowerCase() + '@harrington.org';
}

/**
 * Checks whether a user profile is active.
 * Returns true if active, false if deactivated.
 */
export function isProfileActive(profile) {
  return profile?.is_active !== false;
}

/**
 * Builds a fallback profile object when user_profiles row hasn't been created yet.
 */
export function buildFallbackProfile(userObj) {
  return {
    full_name: userObj?.profile?.name || userObj?.email?.split('@')[0] || 'المستخدم',
    email: userObj?.email || '',
    role: 'receptionist',
    is_active: true,
  };
}

