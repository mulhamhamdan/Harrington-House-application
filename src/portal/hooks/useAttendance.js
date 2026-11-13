/**
 * useAttendance.js — Controller Layer
 * Manages state and operations for the Attendance Manager page.
 */
import { useState, useEffect, useCallback } from 'react';
import {
  fetchGroupsForAttendance,
  fetchClassrooms,
  saveAttendanceSession,
} from '../repositories/attendanceRepository';

export function useAttendance({ teacherId } = {}) {
  const [groups, setGroups] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [groupsData, classroomsData] = await Promise.all([
        fetchGroupsForAttendance({ teacherId }),
        fetchClassrooms(),
      ]);
      setGroups(groupsData);
      setClassrooms(classroomsData);
    } catch (err) {
      setError(err.message || 'Failed to load attendance data');
      console.error('useAttendance loadData error:', err);
    } finally {
      setLoading(false);
    }
  }, [teacherId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  /** Save a full attendance session for a group */
  async function submitAttendance(attendanceUpdates) {
    setSaving(true);
    setSaveSuccess(false);
    try {
      await saveAttendanceSession(attendanceUpdates);
      setSaveSuccess(true);
      await loadData(); // refresh enrollment counters
      setTimeout(() => setSaveSuccess(false), 3000);
      return { success: true };
    } catch (err) {
      console.error('submitAttendance error:', err);
      return { success: false, error: err.message };
    } finally {
      setSaving(false);
    }
  }

  return {
    groups,
    classrooms,
    loading,
    saving,
    saveSuccess,
    error,
    reload: loadData,
    submitAttendance,
  };
}

