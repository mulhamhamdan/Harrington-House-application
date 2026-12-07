/**
 * useStudents.js — Controller Layer
 * Manages state and orchestrates data fetching + operations for the Students list page.
 */
import { useState, useEffect, useCallback } from 'react';
import {
  fetchAllStudents,
  createEnrollment,
  checkDuplicateEnrollment,
  recordPaymentReceipt,
  updateGroupEnrolledCount,
  deleteStudent,
} from '../repositories/studentRepository';
import { fetchOpenGroups } from '../repositories/courseRepository';

export function useStudents() {
  const [students, setStudents] = useState([]);
  const [openGroups, setOpenGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [studentsData, groupsData] = await Promise.all([
        fetchAllStudents(),
        fetchOpenGroups(),
      ]);
      setStudents(studentsData);
      setOpenGroups(groupsData);
    } catch (err) {
      setError(err.message || 'Failed to load students');
      console.error('useStudents loadData error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  /**
   * Enroll a student into a group.
   * @param {string} studentId
   * @param {string} groupId
   * @param {object} enrollPayload  — full enrollment fields (payment_status, amount_paid, etc.)
   * @param {object|null} paymentPayload — if non-null, also inserts into academy_payments
   * @param {number} newGroupCount  — updated enrolled_count for the group
   */
  async function quickEnroll(studentId, groupId, enrollPayload, paymentPayload, newGroupCount) {
    const duplicate = await checkDuplicateEnrollment(studentId, groupId);
    if (duplicate) {
      const dupErr = new Error('هذا الطالب مسجل مسبقاً في هذه المجموعة.');
      dupErr.code = 'DUPLICATE_ENROLLMENT';
      throw dupErr;
    }

    await createEnrollment({ student_id: studentId, group_id: groupId, ...enrollPayload });

    if (paymentPayload) {
      try { await recordPaymentReceipt(paymentPayload); } catch (e) { console.warn('Payment receipt error:', e); }
    }

    if (newGroupCount !== undefined) {
      await updateGroupEnrolledCount(groupId, newGroupCount);
    }

    await loadData(); // refresh list
  }

  /** Remove a student permanently */
  async function removeStudent(studentId) {
    await deleteStudent(studentId);
    setStudents(prev => prev.filter(s => s.id !== studentId));
  }

  return {
    students,
    openGroups,
    loading,
    error,
    reload: loadData,
    quickEnroll,
    removeStudent,
  };
}

