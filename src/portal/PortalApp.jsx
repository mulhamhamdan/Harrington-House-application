import React from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import RequireAuth from './components/RequireAuth';
import Sidebar from './layout/Sidebar';
import Topbar from './layout/Topbar';

// Pages
import Login from './pages/Login';
import DashboardOverview from './pages/DashboardOverview';
import StudentList from './pages/students/StudentList';
import AddStudent from './pages/students/AddStudent';
import StudentProfile from './pages/students/StudentProfile';
import PlacementHistory from './pages/placement/PlacementHistory';
import ComingSoon from './pages/ComingSoon';

/** Main dashboard shell — sidebar + topbar + page content */
function DashboardShell() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--cream)', color: 'var(--ink)', fontFamily: 'var(--font-body)' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflowX: 'hidden' }}>
        <Topbar />
        <main style={{ flex: 1, overflowY: 'auto' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default function PortalApp() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public: Login */}
        <Route path="login" element={<Login />} />

        {/* Protected: Dashboard shell wraps all authenticated pages */}
        <Route
          element={
            <RequireAuth>
              <DashboardShell />
            </RequireAuth>
          }
        >
          {/* Default redirect */}
          <Route index element={<Navigate to="dashboard" replace />} />

          {/* Dashboard */}
          <Route path="dashboard" element={<DashboardOverview />} />

          {/* Students */}
          <Route path="students" element={<StudentList />} />
          <Route path="students/add" element={
            <RequireAuth roles={['admin', 'receptionist']}>
              <AddStudent />
            </RequireAuth>
          } />
          <Route path="students/:id" element={<StudentProfile />} />

          {/* Placement Exams */}
          <Route path="placement" element={<PlacementHistory />} />

          {/* ---- STAGE 3+ Modules (placeholders) ---- */}
          <Route path="teachers" element={
            <RequireAuth roles={['admin']}>
              <ComingSoon title="إدارة المعلمين" module="Teachers" />
            </RequireAuth>
          } />
          <Route path="finance" element={
            <RequireAuth roles={['admin', 'receptionist']}>
              <ComingSoon title="إدارة الماليات" module="Finance" />
            </RequireAuth>
          } />
          <Route path="scheduling" element={
            <RequireAuth roles={['admin', 'teacher']}>
              <ComingSoon title="الجدول والحصص" module="Scheduling" />
            </RequireAuth>
          } />
          <Route path="virtual-rooms" element={
            <ComingSoon title="الغرف الافتراضية" module="Virtual Rooms" />
          } />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
