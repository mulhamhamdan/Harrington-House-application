import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

/**
 * RequireAuth — wraps any portal route.
 * - While session is loading → shows spinner
 * - If no user → redirects to /portal/login
 * - If roles array is provided → also checks role
 */
export default function RequireAuth({ children, roles }) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        minHeight: '100vh', background: '#001326', gap: 16,
        color: 'rgba(255,255,255,0.5)', fontFamily: "'Inter','Segoe UI',sans-serif",
        fontSize: '0.9rem',
      }}>
        <Loader2 size={28} style={{ animation: 'spin 1s linear infinite', color: '#c4952a' }} />
        <span>جاري التحقق من الجلسة...</span>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/portal/login" state={{ from: location }} replace />;
  }

  if (roles && profile && !roles.includes(profile.role)) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        minHeight: '60vh', color: '#f87171', gap: 12, direction: 'rtl',
        fontFamily: "'Inter','Segoe UI',sans-serif",
      }}>
        <p style={{ fontSize: '1.1rem', fontWeight: 700 }}>⛔ غير مصرح بالوصول</p>
        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.875rem' }}>ليس لديك صلاحية للوصول إلى هذه الصفحة</p>
      </div>
    );
  }

  return children;
}
