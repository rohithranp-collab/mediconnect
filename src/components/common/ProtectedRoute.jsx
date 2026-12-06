import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

export default function ProtectedRoute({ children, allowedRoles = null }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner label="Verifying your clinical session..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (Array.isArray(allowedRoles) && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen bg-[#F6F9FC] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-white border border-rose-200 shadow-lg p-8 text-center space-y-4">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <div className="space-y-1.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-600">
              403 • Access Restricted
            </span>
            <h1 className="text-xl font-extrabold text-navy-900">
              Administrator Role Required
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Your current account role (<strong className="capitalize">{user.role}</strong>) does not have permission to access the MediConnect Admin Console. Only authorized clinical administrators can review doctor verifications or view audit logs.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold px-5 py-2.5 text-xs transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
