/**
 * useStudentProfile.js — Controller Layer
 * Manages state and operations for a single student's profile page.
 */
import { useState, useEffect, useCallback } from 'react';
import {
  fetchStudentById,
  updateStudent,
  createEnrollment,
  checkDuplicateEnrollment,
  updateEnrollment,
} from '../repositories/studentRepository';
import { fetchOpenGroups } from '../repositories/courseRepository';

export function useStudentProfile(studentId) {
  const [student, setStudent] = useState(null);
  const [openGroups, setOpenGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    setError(null);
    try {
      const [studentData, groupsData] = await Promise.all([
        fetchStudentById(studentId),
        fetchOpenGroups(),
      ]);
      setStudent(studentData);
      setOpenGroups(groupsData);
    } catch (err) {
      setError(err.message || 'Failed to load student profile');
      console.error('useStudentProfile loadData error:', err);
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  /** Save edits to the student profile */
  async function saveProfile(updates) {
    setSaving(true);
    try {
      const updated = await updateStudent(studentId, updates);
      setStudent(prev => ({ ...prev, ...updated }));
      return { success: true };
    } catch (err) {
      console.error('saveProfile error:', err);
      return { success: false, error: err.message };
    } finally {
      setSaving(false);
    }
  }

  /** Enroll student in a new group */
  async function enrollInGroup(groupId, paymentPayload) {
    const duplicate = await checkDuplicateEnrollment(studentId, groupId);
    if (duplicate) {
      const dupErr = new Error('هذا الطالب مسجل مسبقاً في هذه المجموعة.');
      dupErr.code = 'DUPLICATE_ENROLLMENT';
      throw dupErr;
    }

    const result = await createEnrollment({
      student_id: studentId,
      group_id: groupId,
      status: 'active',
      ...paymentPayload,
    });
    await loadData();
    return result;
  }

  /** Update a specific enrollment (exam score, payment, etc.) */
  async function saveEnrollmentUpdate(enrollmentId, updates) {
    const result = await updateEnrollment(enrollmentId, updates);
    await loadData();
    return result;
  }

  return {
    student,
    openGroups,
    loading,
    saving,
    error,
    reload: loadData,
    saveProfile,
    enrollInGroup,
    saveEnrollmentUpdate,
  };
}

