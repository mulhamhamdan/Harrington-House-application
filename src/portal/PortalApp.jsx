import React from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import RequireAuth from './components/RequireAuth';
import PortalErrorBoundary from './components/PortalErrorBoundary';
import Sidebar from './layout/Sidebar';
import Topbar from './layout/Topbar';

// Pages
import Login from './pages/Login';
import VerifyTeacherCertificate from './pages/teachers/VerifyTeacherCertificate';
import DashboardOverview from './pages/DashboardOverview';
import StudentList from './pages/students/StudentList';
import AddStudent from './pages/students/AddStudent';
import StudentProfile from './pages/students/StudentProfile';
import PlacementHistory from './pages/placement/PlacementHistory';
import TeacherList from './pages/teachers/TeacherList';
import AddTeacher from './pages/teachers/AddTeacher';
import TeacherProfile from './pages/teachers/TeacherProfile';
import TeacherEvaluationsManager from './pages/teachers/TeacherEvaluationsManager';
import FinanceOverview from './pages/finance/FinanceOverview';
import ScheduleManager from './pages/scheduling/ScheduleManager';
import VirtualRooms from './pages/virtual-rooms/VirtualRooms';
import CourseList from './pages/courses/CourseList';
import CreateCourse from './pages/courses/CreateCourse';
import CourseProfile from './pages/courses/CourseProfile';
import CourseGroupDetail from './pages/courses/CourseGroupDetail';
import AttendanceManager from './pages/attendance/AttendanceManager';
import UserManagement from './pages/settings/UserManagement';
import AccountSettings from './pages/settings/AccountSettings';
import ComingSoon from './pages/ComingSoon';

import { LanguageProvider, useLanguage } from '../context/LanguageContext';
import { ToastProvider } from '../context/ToastContext';
import GlobalSearchModal from './components/GlobalSearchModal';

/** Main dashboard shell — sidebar + topbar + page content */
function DashboardShell() {
  const { isRtl } = useLanguage();
  const { isStudent } = useAuth();
  const [searchOpen, setSearchOpen] = React.useState(false);

  React.useEffect(() => {
    function handleKeyDown(e) {
      if (!isStudent && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(prev => !prev);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isStudent]);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--cream)', color: 'var(--ink)', fontFamily: 'var(--font-body)', direction: 'ltr' }}>
      {!isStudent && <Sidebar />}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, position: 'relative', zIndex: 105 }}>
        <Topbar onOpenSearch={() => setSearchOpen(true)} />
        <main style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left' }}>
          <Outlet />
        </main>
      </div>
      {!isStudent && <GlobalSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />}
    </div>
  );
}

export default function PortalApp() {
  return (
    <PortalErrorBoundary>
      <LanguageProvider>
        <ToastProvider>
          <AuthProvider>
            <Routes>
          {/* Public: Login */}
          <Route path="login" element={<Login />} />
          <Route path="verify/teacher/:certNumber" element={<VerifyTeacherCertificate />} />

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

            {/* Attendance & Session Check-in */}
            <Route path="attendance" element={
              <RequireAuth roles={['admin', 'teacher', 'receptionist']}>
                <AttendanceManager />
              </RequireAuth>
            } />

            {/* Stage 3: Core ERP Modules */}
            <Route path="teachers" element={
              <RequireAuth roles={['admin', 'academic_director']}>
                <TeacherList />
              </RequireAuth>
            } />
            <Route path="teachers/add" element={
              <RequireAuth roles={['admin', 'academic_director', 'receptionist']}>
                <AddTeacher />
              </RequireAuth>
            } />
            <Route path="teachers/:id" element={
              <RequireAuth roles={['admin', 'academic_director', 'teacher', 'receptionist']}>
                <TeacherProfile />
              </RequireAuth>
            } />

            <Route path="finance" element={
              <RequireAuth roles={['admin', 'accountant']}>
                <FinanceOverview />
              </RequireAuth>
            } />

            <Route path="scheduling" element={
              <RequireAuth roles={['admin', 'academic_director', 'teacher', 'receptionist']}>
                <ScheduleManager />
              </RequireAuth>
            } />

            {/* Student Academic Evaluations Management */}
            <Route path="evaluations" element={
              <RequireAuth roles={['admin', 'academic_director', 'teacher']}>
                <TeacherEvaluationsManager />
              </RequireAuth>
            } />

            <Route path="virtual-rooms" element={
              <RequireAuth roles={['admin', 'academic_director', 'teacher', 'student', 'receptionist']}>
                <VirtualRooms />
              </RequireAuth>
            } />

            {/* Staff & User Management */}
            <Route path="users" element={
              <RequireAuth roles={['admin']}>
                <UserManagement />
              </RequireAuth>
            } />

            {/* Account Settings — all authenticated users */}
            <Route path="account" element={<AccountSettings />} />

            {/* Course Management */}
            <Route path="courses" element={<CourseList />} />
            <Route path="courses/create" element={
              <RequireAuth roles={['admin', 'receptionist']}>
                <CreateCourse />
              </RequireAuth>
            } />
            <Route path="courses/:id" element={<CourseProfile />} />
            <Route path="courses/:id/groups/:gid" element={<CourseGroupDetail />} />

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="dashboard" replace />} />
          </Route>
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </LanguageProvider>
    </PortalErrorBoundary>
  );
}
