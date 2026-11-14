/**
 * useTeacherReviews.js — Controller Layer
 * Manages reactive state and operations for teacher reviews.
 */
import { useState, useEffect, useCallback } from 'react';
import {
  getTeacherReviewsWithSummary,
  getStudentExistingReview,
  submitOrUpdateTeacherReview
} from '../services/reviewService';

export function useTeacherReviews({ teacherId, viewerRole } = {}) {
  const [reviews, setReviews] = useState([]);
  const [metrics, setMetrics] = useState({
    count: 0,
    overallAverage: 0,
    clarityAverage: 0,
    punctualityAverage: 0,
    engagementAverage: 0,
    materialsAverage: 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadReviews = useCallback(async () => {
    if (!teacherId) {
      setReviews([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await getTeacherReviewsWithSummary(teacherId, viewerRole);
      setReviews(data.reviews);
      setMetrics(data.metrics);
    } catch (err) {
      console.error('useTeacherReviews error:', err);
      setError(err.message || 'فشل تحميل تقييمات الأستاذ');
    } finally {
      setLoading(false);
    }
  }, [teacherId, viewerRole]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  async function submitReview(payload) {
    const result = await submitOrUpdateTeacherReview(payload);
    await loadReviews();
    return result;
  }

  async function fetchMyReview(studentId, groupId) {
    return await getStudentExistingReview(studentId, teacherId, groupId);
  }

  return {
    reviews,
    metrics,
    loading,
    error,
    reload: loadReviews,
    submitReview,
    fetchMyReview
  };
}

