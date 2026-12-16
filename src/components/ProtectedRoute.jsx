import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getAdminSession, subscribeAuthState } from '../lib/adminAuth';

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const [access, setAccess] = useState('loading');

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    getAdminSession()
      .then((session) => {
        if (active) setAccess(session ? 'allowed' : 'denied');
        unsubscribe = subscribeAuthState((nextSession) => {
          if (active) setAccess(nextSession ? 'allowed' : 'denied');
        });
      })
      .catch((error) => {
        console.error('Unable to verify the local admin session:', error);
        if (active) setAccess('denied');
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (access === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-sm font-semibold text-slate-300" role="status">
        Verifying admin access…
      </div>
    );
  }

  if (access !== 'allowed') {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
