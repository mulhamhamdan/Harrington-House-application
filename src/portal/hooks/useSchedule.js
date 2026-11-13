/**
 * useSchedule.js — Controller Layer
 * Manages state and operations for the Schedule Manager page.
 */
import { useState, useEffect, useCallback } from 'react';
import {
  fetchScheduleEntries,
  fetchScheduledCourseGroups,
  fetchTeachersForSchedule,
  fetchClassroomsForSchedule,
  createScheduleEntry,
  deleteScheduleEntry,
} from '../repositories/scheduleRepository';

export function useSchedule() {
  const [scheduleEntries, setScheduleEntries] = useState([]);
  const [courseGroups, setCourseGroups] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [entriesData, groupsData, teachersData, classroomsData] = await Promise.all([
        fetchScheduleEntries(),
        fetchScheduledCourseGroups(),
        fetchTeachersForSchedule(),
        fetchClassroomsForSchedule(),
      ]);
      setScheduleEntries(entriesData);
      setCourseGroups(groupsData);
      setTeachers(teachersData);
      setClassrooms(classroomsData);
    } catch (err) {
      setError(err.message || 'Failed to load schedule data');
      console.error('useSchedule loadData error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function addScheduleEntry(payload) {
    setSubmitting(true);
    try {
      const result = await createScheduleEntry(payload);
      await loadData();
      return { success: true, data: result };
    } catch (err) {
      return { success: false, error: err.message };
    } finally {
      setSubmitting(false);
    }
  }

  async function removeScheduleEntry(id) {
    try {
      await deleteScheduleEntry(id);
      setScheduleEntries(prev => prev.filter(e => e.id !== id));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  return {
    scheduleEntries,
    courseGroups,
    teachers,
    classrooms,
    loading,
    submitting,
    error,
    reload: loadData,
    addScheduleEntry,
    removeScheduleEntry,
  };
}

