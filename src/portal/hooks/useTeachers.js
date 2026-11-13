/**
 * useTeachers.js — Controller Layer
 * Manages state and operations for the Teachers list and profile pages.
 */
import { useState, useEffect, useCallback } from 'react';
import {
  fetchAllTeachers,
  fetchTeacherById,
  createTeacher,
  updateTeacher,
  deleteTeacher,
  fetchTeacherByEmail,
  fetchTeacherCourseIds,
} from '../repositories/teacherRepository';

export function useTeachers({ status } = {}) {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAllTeachers({ status });
      setTeachers(data);
    } catch (err) {
      setError(err.message || 'Failed to load teachers');
      console.error('useTeachers loadData error:', err);
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function addTeacher(payload) {
    const result = await createTeacher(payload);
    await loadData();
    return result;
  }

  async function editTeacher(id, updates) {
    const result = await updateTeacher(id, updates);
    setTeachers(prev => prev.map(t => (t.id === id ? { ...t, ...result } : t)));
    return result;
  }

  async function removeTeacher(id) {
    await deleteTeacher(id);
    setTeachers(prev => prev.filter(t => t.id !== id));
  }

  return {
    teachers,
    loading,
    error,
    reload: loadData,
    addTeacher,
    editTeacher,
    removeTeacher,
  };
}

export function useTeacherProfile(teacherId) {
  const [teacher, setTeacher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    if (!teacherId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchTeacherById(teacherId);
      setTeacher(data);
    } catch (err) {
      setError(err.message || 'Failed to load teacher profile');
      console.error('useTeacherProfile loadData error:', err);
    } finally {
      setLoading(false);
    }
  }, [teacherId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function saveProfile(updates) {
    setSaving(true);
    try {
      const updated = await updateTeacher(teacherId, updates);
      setTeacher(prev => ({ ...prev, ...updated }));
      return { success: true };
    } catch (err) {
      console.error('saveTeacherProfile error:', err);
      return { success: false, error: err.message };
    } finally {
      setSaving(false);
    }
  }

  return {
    teacher,
    loading,
    saving,
    error,
    reload: loadData,
    saveProfile,
  };
}

/** Resolve the teacher record linked to a user profile (for teacher-role users) */
export async function resolveTeacherFromProfile(profile) {
  if (!profile) return null;
  if (profile.linked_teacher_id) {
    return { id: profile.linked_teacher_id };
  }
  if (profile.email) {
    return fetchTeacherByEmail(profile.email);
  }
  return null;
}

export { fetchTeacherCourseIds };

