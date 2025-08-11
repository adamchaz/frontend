import React from 'react';
import {
  createBrowserRouter,
  RouterProvider,
  Navigate,
  Outlet,
} from 'react-router-dom';
import { useAppSelector } from '../hooks/reduxHooks';
import { selectIsAuthenticated, selectCurrentUser } from '../store/slices/authSlice';
import LoginPage from '../pages/LoginPage';
// import ProtectedRoute from '../components/auth/ProtectedRoute'; // Will be used in future tasks

// Temporary placeholder components - will be replaced in later tasks

// Layout component (will be implemented in Task 3)
import AppLayout from '../components/common/Layout/AppLayout';

// Legacy ProtectedRoute wrapper for existing route configuration
// This will be replaced in future tasks with the new ProtectedRoute component
const LegacyProtectedRoute: React.FC<{
  requiredRoles?: string[];
  children?: React.ReactNode;
}> = ({ requiredRoles = [], children }) => {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const currentUser = useAppSelector(selectCurrentUser);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Convert legacy role names to new role names
  const convertLegacyRoles = (roles: string[]) => {
    const roleMap: Record<string, string> = {
      'admin': 'system_admin',
      'manager': 'portfolio_manager',
      'analyst': 'financial_analyst',
      'viewer': 'viewer',
    };
    return roles.map(role => roleMap[role] || role);
  };

  // Check role-based access if roles are specified
  if (requiredRoles.length > 0 && currentUser) {
    const convertedRoles = convertLegacyRoles(requiredRoles);
    const userRoles = currentUser.roles?.map(r => r.name) || [];
    const hasRequiredRole = convertedRoles.some(role => userRoles.includes(role));
    
    if (!hasRequiredRole) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  return children ? <>{children}</> : <Outlet />;
};

// Public Route Component (redirects authenticated users)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

// Role-based route configurations
const getRoleBasedDefaultRoute = (role: string): string => {
  switch (role) {
    case 'admin':
      return '/monitoring';
    case 'manager':
      return '/portfolios';
    case 'analyst':
      return '/assets';
    case 'viewer':
      return '/reports';
    default:
      return '/dashboard';
  }
};

// Temporary placeholder components
const PlaceholderPage: React.FC<{ title: string }> = ({ title }) => (
  <div style={{ padding: '20px', textAlign: 'center' }}>
    <h1>{title}</h1>
    <p>This page will be implemented in upcoming tasks.</p>
  </div>
);

const UnauthorizedPage = () => (
  <PlaceholderPage title="Access Denied" />
);

// Router configuration
const router = createBrowserRouter([
  {
    path: '/login',
    element: (
      <PublicRoute>
        <LoginPage />
      </PublicRoute>
    ),
  },
  {
    path: '/unauthorized',
    element: <UnauthorizedPage />,
  },
  {
    path: '/',
    element: (
      <LegacyProtectedRoute>
        <AppLayout>
          <Outlet />
        </AppLayout>
      </LegacyProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: 'dashboard',
        element: <PlaceholderPage title="Dashboard" />,
      },
      {
        path: 'portfolios',
        element: (
          <LegacyProtectedRoute requiredRoles={['admin', 'manager', 'analyst']}>
            <PlaceholderPage title="Portfolios" />
          </LegacyProtectedRoute>
        ),
      },
      {
        path: 'portfolios/:id',
        element: (
          <LegacyProtectedRoute requiredRoles={['admin', 'manager', 'analyst']}>
            <PlaceholderPage title="Portfolio Detail" />
          </LegacyProtectedRoute>
        ),
      },
      {
        path: 'assets',
        element: (
          <LegacyProtectedRoute requiredRoles={['admin', 'manager', 'analyst']}>
            <PlaceholderPage title="Assets" />
          </LegacyProtectedRoute>
        ),
      },
      {
        path: 'calculations',
        element: (
          <LegacyProtectedRoute requiredRoles={['admin', 'manager', 'analyst']}>
            <PlaceholderPage title="Calculations" />
          </LegacyProtectedRoute>
        ),
      },
      {
        path: 'risk-analytics',
        element: (
          <LegacyProtectedRoute requiredRoles={['admin', 'manager', 'analyst']}>
            <PlaceholderPage title="Risk Analytics" />
          </LegacyProtectedRoute>
        ),
      },
      {
        path: 'reports',
        element: <PlaceholderPage title="Reports" />,
      },
      {
        path: 'monitoring',
        element: (
          <LegacyProtectedRoute requiredRoles={['admin']}>
            <PlaceholderPage title="System Monitoring" />
          </LegacyProtectedRoute>
        ),
      },
      {
        path: 'settings',
        element: <PlaceholderPage title="Settings" />,
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/dashboard" replace />,
  },
]);

const AppRouter: React.FC = () => {
  return <RouterProvider router={router} />;
};

export default AppRouter;
export { getRoleBasedDefaultRoute };