import React from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Role } from '../../types/hr';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

export const ProtectedRoute: React.FC<{ allowedRoles: Role[]; children: React.ReactNode }> = ({ allowedRoles, children }) => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(currentUser.role)) {
    const home = currentUser.role === 'hr' ? '/hr/dashboard' : currentUser.role === 'admin' ? '/admin/users' : '/employee/home';
    return (
      <div className="flex min-h-screen items-center justify-center bg-cloud p-4">
        <Card padding="lg" className="max-w-md text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#FDECEC] text-danger">
            <ShieldAlert className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
          </div>
          <h1 className="font-heading text-xl font-semibold text-ink">Page restricted</h1>
          <p className="mt-2 sub">Your signed-in role (<strong>{currentUser.role.toUpperCase()}</strong>) does not have permission to view this page.</p>
          <div className="mt-5"><Button variant="primary" fullWidth onClick={() => navigate(home)}>Go to my home screen</Button></div>
        </Card>
      </div>
    );
  }
  return <>{children}</>;
};
