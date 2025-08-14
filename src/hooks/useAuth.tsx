import { useCallback, useEffect } from 'react';
import { useAppSelector, useAppDispatch } from './reduxHooks';
import { 
  loginAsync, 
  logoutAsync, 
  registerAsync,
  refreshTokenAsync,
  clearError,
  setUser
} from '../store/slices/authSlice';
import { LoginCredentials, RegisterData, UserRoleType } from '../types/auth';
import { authService } from '../services/auth';

export const useAuth = () => {
  const dispatch = useAppDispatch();
  const { user, tokens, isAuthenticated, isLoading, error } = useAppSelector(
    (state) => state.auth
  );

  // Initialize auth service interceptors
  useEffect(() => {
    authService.setupAxiosInterceptors();
  }, []);

  // Auto-refresh token on app load if refresh token exists
  useEffect(() => {
    const initializeAuth = async () => {
      const refreshToken = authService.getRefreshToken();
      if (refreshToken && !isAuthenticated) {
        try {
          await dispatch(refreshTokenAsync()).unwrap();
          // Get current user after token refresh
          const currentUser = await authService.getCurrentUser();
          if (currentUser) {
            dispatch(setUser(currentUser));
          }
        } catch (error) {
          console.error('Token refresh failed:', error);
          // Clear invalid tokens
          authService.clearTokens();
        }
      }
    };

    initializeAuth();
  }, [dispatch, isAuthenticated]);

  const login = useCallback(async (credentials: LoginCredentials) => {
    try {
      const result = await dispatch(loginAsync(credentials)).unwrap();
      return result;
    } catch (error) {
      throw error;
    }
  }, [dispatch]);

  const register = useCallback(async (userData: RegisterData) => {
    try {
      const result = await dispatch(registerAsync(userData)).unwrap();
      return result;
    } catch (error) {
      throw error;
    }
  }, [dispatch]);

  const logout = useCallback(async () => {
    try {
      await dispatch(logoutAsync()).unwrap();
    } catch (error) {
      console.error('Logout error:', error);
      // Even if logout fails on server, clear local tokens
      authService.clearTokens();
    }
  }, [dispatch]);

  const refreshToken = useCallback(async () => {
    try {
      await dispatch(refreshTokenAsync()).unwrap();
    } catch (error) {
      throw error;
    }
  }, [dispatch]);

  const clearAuthError = useCallback(() => {
    dispatch(clearError());
  }, [dispatch]);

  // Permission checking utilities
  const hasRole = useCallback((requiredRole: UserRoleType) => {
    if (!user) return false;
    
    // Handle both frontend (roles array) and backend (single role) formats
    if (user.roles && user.roles.length > 0) {
      const userRoles = user.roles.map(role => role.name as UserRoleType);
      return userRoles.includes(requiredRole);
    }
    
    // Fallback to direct role property
    const userRole = (user as any)?.role as UserRoleType;
    return userRole === requiredRole;
  }, [user]);

  const hasAnyRole = useCallback((requiredRoles: UserRoleType[]) => {
    if (!user) return false;
    
    // Handle both frontend (roles array) and backend (single role) formats
    if (user.roles && user.roles.length > 0) {
      const userRoles = user.roles.map(role => role.name as UserRoleType);
      return requiredRoles.some(role => userRoles.includes(role));
    }
    
    // Fallback to direct role property
    const userRole = (user as any)?.role as UserRoleType;
    return requiredRoles.includes(userRole);
  }, [user]);

  const hasPermission = useCallback((permission: string) => {
    if (!user) return false;
    
    // Handle both frontend (roles array) and backend (single role) formats
    if (user.roles && user.roles.length > 0) {
      const userRoles = user.roles.map(role => role.name);
      return authService.hasPermission(userRoles, permission);
    }
    
    // Fallback to direct role property
    const userRole = (user as any)?.role;
    return authService.hasPermission([userRole], permission);
  }, [user]);

  // Convenience role checks
  const isAdmin = useCallback(() => hasRole('system_admin'), [hasRole]);
  const isManager = useCallback(() => hasRole('portfolio_manager'), [hasRole]);
  const isAnalyst = useCallback(() => hasRole('financial_analyst'), [hasRole]);
  const isViewer = useCallback(() => hasRole('viewer'), [hasRole]);

  // Check if user has elevated privileges (manager or admin)
  const hasElevatedAccess = useCallback(() => 
    hasAnyRole(['portfolio_manager', 'system_admin']), 
    [hasAnyRole]
  );

  // Check if user can write/modify data
  const canWrite = useCallback(() => 
    hasAnyRole(['financial_analyst', 'portfolio_manager', 'system_admin']), 
    [hasAnyRole]
  );

  // Get user's display name
  const getDisplayName = useCallback(() => {
    if (!user) return '';
    // Handle both frontend (firstName/lastName) and backend (full_name) formats
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    if ((user as any).full_name) {
      return (user as any).full_name;
    }
    return user.email || 'User';
  }, [user]);

  // Get user's primary role for display
  const getPrimaryRole = useCallback(() => {
    if (!user || !user.roles || user.roles.length === 0) {
      // Fallback to direct role property if roles array doesn't exist
      return (user as any)?.role || '';
    }
    return user.roles[0].displayName || user.roles[0].name;
  }, [user]);

  // Get user's initials for avatar
  const getUserInitials = useCallback(() => {
    if (!user) return 'U';
    
    // Handle frontend format (firstName/lastName)
    if (user.firstName && user.lastName) {
      return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
    }
    
    // Handle backend format (full_name)
    if ((user as any).full_name) {
      const nameParts = (user as any).full_name.split(' ');
      if (nameParts.length >= 2) {
        return `${nameParts[0].charAt(0)}${nameParts[1].charAt(0)}`.toUpperCase();
      }
      return nameParts[0].charAt(0).toUpperCase();
    }
    
    // Fallback to email or username
    if (user.email) {
      return user.email.charAt(0).toUpperCase();
    }
    
    if ((user as any).username) {
      return (user as any).username.charAt(0).toUpperCase();
    }
    
    return 'U';
  }, [user]);

  return {
    // State
    user,
    tokens,
    isAuthenticated,
    isLoading,
    error,

    // Actions
    login,
    register,
    logout,
    refreshToken,
    clearAuthError,

    // Permission checks
    hasRole,
    hasAnyRole,
    hasPermission,
    isAdmin,
    isManager,
    isAnalyst,
    isViewer,
    hasElevatedAccess,
    canWrite,

    // Utilities
    getDisplayName,
    getPrimaryRole,
    getUserInitials,
  };
};