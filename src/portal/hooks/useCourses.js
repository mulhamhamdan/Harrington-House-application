/**
 * useCourses.js — Controller Layer
 * Manages state and operations for the Courses list and profile pages.
 */
import { useState, useEffect, useCallback } from 'react';
import {
  fetchAllCourses,
  fetchCourseCategories,
  fetchCourseById,
  fetchCourseGroupById,
  createCourse,
  updateCourse,
  createCourseGroup,
  updateCourseGroup,
} from '../repositories/courseRepository';

export function useCourses() {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [coursesData, catsData] = await Promise.all([
        fetchAllCourses(),
        fetchCourseCategories(),
      ]);
      const orderMap = { school_support: 1, languages: 2, it: 3, other: 4 };
      const sortedCats = catsData.sort((a, b) => (orderMap[a.slug] || 99) - (orderMap[b.slug] || 99));
      setCourses(coursesData);
      setCategories(sortedCats);
    } catch (err) {
      setError(err.message || 'Failed to load courses');
      console.error('useCourses loadData error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function addCourse(payload) {
    const result = await createCourse(payload);
    await loadData();
    return result;
  }

  async function editCourse(id, updates) {
    const result = await updateCourse(id, updates);
    setCourses(prev => prev.map(c => (c.id === id ? { ...c, ...result } : c)));
    return result;
  }

  return {
    courses,
    categories,
    loading,
    error,
    reload: loadData,
    addCourse,
    editCourse,
  };
}

export function useCourseProfile(courseId) {
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCourseById(courseId);
      setCourse(data);
    } catch (err) {
      setError(err.message || 'Failed to load course');
      console.error('useCourseProfile loadData error:', err);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function saveGroup(payload) {
    const result = payload.id
      ? await updateCourseGroup(payload.id, payload)
      : await createCourseGroup(payload);
    await loadData();
    return result;
  }

  return {
    course,
    loading,
    error,
    reload: loadData,
    saveGroup,
  };
}

export function useCourseGroupDetail(groupId) {
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCourseGroupById(groupId);
      setGroup(data);
    } catch (err) {
      setError(err.message || 'Failed to load group');
      console.error('useCourseGroupDetail loadData error:', err);
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function saveGroupUpdates(updates) {
    setSaving(true);
    try {
      const result = await updateCourseGroup(groupId, updates);
      setGroup(prev => ({ ...prev, ...result }));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    } finally {
      setSaving(false);
    }
  }

  return {
    group,
    loading,
    saving,
    error,
    reload: loadData,
    saveGroupUpdates,
  };
}

