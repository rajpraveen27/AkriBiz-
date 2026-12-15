import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminAuditLogsPage } from './pages/admin/AdminAuditLogsPage';
import { AdminIntegrationPage } from './pages/admin/AdminIntegrationPage';
import { AdminRolesPage } from './pages/admin/AdminRolesPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { EmployeeAttendancePage } from './pages/employee/EmployeeAttendancePage';
import { EmployeeHomePage } from './pages/employee/EmployeeHomePage';
import { EmployeeInboxPage } from './pages/employee/EmployeeInboxPage';
import { EmployeeLeavePage } from './pages/employee/EmployeeLeavePage';
import { EmployeeOnboardingPage } from './pages/employee/EmployeeOnboardingPage';
import { EmployeePayslipsPage } from './pages/employee/EmployeePayslipsPage';
import { EmployeePerformancePage } from './pages/employee/EmployeePerformancePage';
import { EmployeeProfilePage } from './pages/employee/EmployeeProfilePage';
import { HrAnnouncementsPage } from './pages/hr/HrAnnouncementsPage';
import { HrApprovalsPage } from './pages/hr/HrApprovalsPage';
import { HrAttendancePage } from './pages/hr/HrAttendancePage';
import { HrDashboardPage } from './pages/hr/HrDashboardPage';
import { HrEmployeesPage } from './pages/hr/HrEmployeesPage';
import { HrPerformancePage } from './pages/hr/HrPerformancePage';
import { HrReportsPage } from './pages/hr/HrReportsPage';
import { HrSettingsPage } from './pages/hr/HrSettingsPage';
import { Role } from './types/hr';

const RootRedirect: React.FC = () => {
  const { currentUser } = useAuth();
  if (!currentUser) return <Navigate to="/login" replace />;
  return <Navigate to={currentUser.role === 'hr' ? '/hr/dashboard' : currentUser.role === 'admin' ? '/admin/users' : '/employee/home'} replace />;
};

const ROLE_ROUTES: [string, Role, React.ReactNode][] = [
  ['/employee/home', 'employee', <EmployeeHomePage />],
  ['/employee/leave', 'employee', <EmployeeLeavePage />],
  ['/employee/inbox', 'employee', <EmployeeInboxPage />],
  ['/employee/attendance', 'employee', <EmployeeAttendancePage />],
  ['/employee/payslips', 'employee', <EmployeePayslipsPage />],
  ['/employee/profile', 'employee', <EmployeeProfilePage />],
  ['/employee/performance', 'employee', <EmployeePerformancePage />],
  ['/employee/onboarding', 'employee', <EmployeeOnboardingPage />],
  ['/hr/dashboard', 'hr', <HrDashboardPage />],
  ['/hr/approvals', 'hr', <HrApprovalsPage />],
  ['/hr/announcements', 'hr', <HrAnnouncementsPage />],
  ['/hr/attendance', 'hr', <HrAttendancePage />],
  ['/hr/employees', 'hr', <HrEmployeesPage />],
  ['/hr/performance', 'hr', <HrPerformancePage />],
  ['/hr/reports', 'hr', <HrReportsPage />],
  ['/hr/settings', 'hr', <HrSettingsPage />],
  ['/admin/users', 'admin', <AdminUsersPage />],
  ['/admin/roles', 'admin', <AdminRolesPage />],
  ['/admin/audit-logs', 'admin', <AdminAuditLogsPage />],
  ['/admin/integration', 'admin', <AdminIntegrationPage />],
  ['/admin/settings', 'admin', <AdminSettingsPage />],
];

export const App: React.FC = () => (
  <AuthProvider>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        {ROLE_ROUTES.map(([path, role, el]) => (
          <Route key={path} path={path} element={<ProtectedRoute allowedRoles={[role]}><AppShell>{el}</AppShell></ProtectedRoute>} />
        ))}
        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </BrowserRouter>
  </AuthProvider>
);

export default App;
