/**
 * userRepository.js — Data Layer
 * All database queries related to user_profiles and user management.
 */
import { portalClient } from '../../lib/portalClient';

/** Fetch all user profiles ordered by created_at desc */
export async function fetchAllUserProfiles() {
  const { data, error } = await portalClient.database
    .from('user_profiles')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

/** Fetch all teachers for the user management dropdown */
export async function fetchTeachersForUserMgmt() {
  const { data, error } = await portalClient.database
    .from('academy_teachers')
    .select('id, full_name, specialization, phone, email')
    .order('full_name', { ascending: true });
  if (error) throw error;
  return data || [];
}

/** Check if a user profile with this email already exists */
export async function findUserProfileByEmail(email) {
  const { data, error } = await portalClient.database
    .from('user_profiles')
    .select('id, full_name, email')
    .ilike('email', email)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

/** Get auth user UUID by email via RPC */
export async function getAuthUserIdByEmail(email) {
  const { data, error } = await portalClient.database
    .rpc('get_auth_user_id', { p_email: email });
  if (error) throw error;
  return data || null;
}

/** Create an auth user (or return existing UUID) via admin RPC */
export async function adminCreateAuthUser({ email, password, name }) {
  const { data, error } = await portalClient.database
    .rpc('admin_create_auth_user', {
      p_email: email,
      p_password: password,
      p_name: name || '',
    });
  if (error) throw error;
  if (data?.success === false) {
    throw new Error(data.error || 'Failed to create auth user');
  }
  return data;
}

/** Create a new user profile */
export async function createUserProfile(payload) {
  const { error } = await portalClient.database
    .from('user_profiles')
    .insert([payload]);
  if (error) throw error;
}

/** Update an existing user profile by ID */
export async function updateUserProfile(id, updates) {
  const { error } = await portalClient.database
    .from('user_profiles')
    .update(updates)
    .eq('id', id);
  if (error) throw error;
}

/** Update a user profile by email (upsert path) */
export async function updateUserProfileById(id, updates) {
  const { error } = await portalClient.database
    .from('user_profiles')
    .update(updates)
    .eq('id', id);
  if (error) throw error;
}

/** Toggle a user's is_active status */
export async function toggleUserActive(id, isActive) {
  const { error } = await portalClient.database
    .from('user_profiles')
    .update({ is_active: isActive })
    .eq('id', id);
  if (error) throw error;
}

/** Reset user password via RPC */
export async function adminSetUserPassword(email, newPassword) {
  const { data, error } = await portalClient.database
    .rpc('admin_set_user_password', { p_email: email, p_new_password: newPassword });
  if (error) throw error;
  return data;
}

/** Update the current user's own profile (name, phone) */
export async function updateOwnProfile(id, updates) {
  const { error } = await portalClient.database
    .from('user_profiles')
    .update(updates)
    .eq('id', id);
  if (error) throw error;
}

/** Verify a teacher certificate by certificate number */
export async function verifyTeacherCertificate(certNumber) {
  const { data, error } = await portalClient.database
    .from('teacher_certificates')
    .select('*, academy_teachers(full_name, phone, email)')
    .eq('certificate_number', certNumber.trim())
    .single();
  if (error) throw error;
  return data;
}

