/**
 * useStudentEvaluations.js — Controller Layer
 * Manages reactive state for the teacher's student evaluation workspace and in-group evaluations.
 */
import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  getTeacherEvaluationWorkspace,
  getGroupEvaluationsMap,
  saveStudentEvaluationPayload,
  getStudentEvaluationsHistory
} from '../services/evaluationService';

export function useStudentEvaluations({ teacherId, groupId } = {}) {
  const [groups, setGroups] = useState([]);
  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    evaluated: 0,
    pending: 0,
    percentage: 0,
    averageRating: 0
  });

  // Group-specific map for CourseGroupDetail.jsx
  const [groupEvalsMap, setGroupEvalsMap] = useState({});

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Filters for the consolidated workspace
  const [selectedGroupId, setSelectedGroupId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'evaluated' | 'pending'
  const [searchQuery, setSearchQuery] = useState('');

  // 1. Load workspace for teacher (all groups & students)
  const loadTeacherWorkspace = useCallback(async () => {
    if (!teacherId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getTeacherEvaluationWorkspace(teacherId);
      setGroups(data.groups || []);
      setStudents(data.students || []);
      setStats(data.stats || { total: 0, evaluated: 0, pending: 0, percentage: 0, averageRating: 0 });
    } catch (err) {
      console.error('useStudentEvaluations loadTeacherWorkspace error:', err);
      setError(err.message || 'فشل تحميل بيانات الطلاب والتقييمات');
    } finally {
      setLoading(false);
    }
  }, [teacherId]);

  // 2. Load group evaluations map (for CourseGroupDetail.jsx)
  const loadGroupEvaluations = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    try {
      const map = await getGroupEvaluationsMap(groupId);
      setGroupEvalsMap(map);
    } catch (err) {
      console.error('useStudentEvaluations loadGroupEvaluations error:', err);
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    if (teacherId) {
      loadTeacherWorkspace();
    }
  }, [teacherId, loadTeacherWorkspace]);

  useEffect(() => {
    if (groupId) {
      loadGroupEvaluations();
    }
  }, [groupId, loadGroupEvaluations]);

  // 3. Computed filtered students list
  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      // Group filter
      if (selectedGroupId !== 'all' && s.groupId !== selectedGroupId) {
        return false;
      }
      // Status filter
      if (statusFilter === 'evaluated' && !s.isEvaluated) {
        return false;
      }
      if (statusFilter === 'pending' && s.isEvaluated) {
        return false;
      }
      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        const matchesName = s.studentName?.toLowerCase().includes(query);
        const matchesCode = s.studentCode?.toLowerCase().includes(query);
        const matchesGroup = s.groupName?.toLowerCase().includes(query);
        if (!matchesName && !matchesCode && !matchesGroup) {
          return false;
        }
      }
      return true;
    });
  }, [students, selectedGroupId, statusFilter, searchQuery]);

  // 4. Save evaluation action
  async function saveEvaluation(payload) {
    setSaving(true);
    try {
      const saved = await saveStudentEvaluationPayload(payload);

      // Optimistically update group evaluations map if in group context
      if (groupId) {
        setGroupEvalsMap(prev => ({
          ...prev,
          [saved.student_id]: saved
        }));
      }

      // Optimistically update students list in workspace
      setStudents(prev => {
        const updated = prev.map(st => {
          if (st.studentId === saved.student_id && st.groupId === saved.group_id) {
            return {
              ...st,
              evaluation: saved,
              isEvaluated: true,
              overallRating: saved.overall_rating
            };
          }
          return st;
        });

        // Recalculate stats
        const evals = updated.map(u => u.evaluation).filter(Boolean);
        const newTotal = updated.length;
        const newEvaluated = evals.length;
        const newPending = Math.max(0, newTotal - newEvaluated);
        const newPct = newTotal > 0 ? Math.round((newEvaluated / newTotal) * 100) : 0;
        const totalRating = evals.reduce((acc, ev) => acc + (Number(ev.overall_rating) || 0), 0);
        const avg = evals.length > 0 ? Number((totalRating / evals.length).toFixed(1)) : 0;

        setStats({
          total: newTotal,
          evaluated: newEvaluated,
          pending: newPending,
          percentage: newPct,
          averageRating: avg
        });

        return updated;
      });

      return saved;
    } catch (err) {
      console.error('saveEvaluation error:', err);
      throw err;
    } finally {
      setSaving(false);
    }
  }

  // 5. Fetch history for a student
  async function fetchStudentHistory(studentId, isStudent = false) {
    return await getStudentEvaluationsHistory(studentId, isStudent);
  }

  return {
    groups,
    students,
    filteredStudents,
    groupEvalsMap,
    stats,
    loading,
    saving,
    error,
    selectedGroupId,
    setSelectedGroupId,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    reloadWorkspace: loadTeacherWorkspace,
    reloadGroupEvaluations: loadGroupEvaluations,
    saveEvaluation,
    fetchStudentHistory
  };
}

