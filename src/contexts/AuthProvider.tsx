import { useState, useEffect, useRef, useCallback, type ReactNode } from 'react';
import { AuthContext, type User } from './AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { axiosInstance, setAccessToken, getAccessToken, refreshAccessToken } from '../api/axios';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const hasInitializedRef = useRef(false);

  const fetchUser = async (): Promise<boolean> => {
    try {
      const response = await axiosInstance.get('/api/v1/auth/me');
      const authorities = response.data.authorities;
      const role = authorities && authorities.length > 0 ? authorities[0].authority : '';
      const identityVerified = Boolean(response.data.identityVerified);
      setUser({
        username: response.data.username,
        role,
        identityVerified,
        identityReviewStatus: response.data.identityReviewStatus,
        fullName: response.data.fullName,
        email: response.data.email,
        citizenId: response.data.citizenId,
        authProvider: response.data.authProvider,
      });
      setIsAuthenticated(true);
      return true;
    } catch {
      setUser(null);
      setIsAuthenticated(false);
      return false;
    }
  };

  const initializeAuth = async () => {
    try {
      const token = getAccessToken();
      if (token) {
        await fetchUser(); // Its API request already performs the single refresh retry.
        return;
      }

      // Attempt to refresh token if no token or token expired
      await refreshAccessToken();
      await fetchUser();
    } catch {
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;
    initializeAuth();
  }, []);

  useEffect(() => {
    const onExpired = () => {
      // A guest's initial refresh can finish after public marketplace queries start.
      // Clearing here would abort them without a session change to trigger a refetch.
      if (!isLoading || isAuthenticated) queryClient.clear();
      setUser(null);
      setIsAuthenticated(false);
    };
    window.addEventListener('campushub:session-expired', onExpired);
    return () => window.removeEventListener('campushub:session-expired', onExpired);
  }, [queryClient, isLoading, isAuthenticated]);

  const login = async (data: any) => {
    const response = await axiosInstance.post('/api/v1/auth/login', data);
    queryClient.clear();
    setAccessToken(response.data.accessToken);
    if (!await fetchUser()) throw new Error('Không thể tải thông tin tài khoản');
  };

  const loginWithGoogle = async (idToken: string) => {
    const response = await axiosInstance.post('/api/v1/auth/google', { idToken });
    queryClient.clear();
    setAccessToken(response.data.accessToken);
    if (!await fetchUser()) throw new Error('Không thể tải thông tin tài khoản');
  };

  const register = async (data: any) => {
    await axiosInstance.post('/api/v1/auth/register', data);
  };

  const logout = async () => {
    try {
      await axiosInstance.post('/api/v1/auth/logout');
    } finally {
      setAccessToken(null);
      queryClient.clear();
      setUser(null);
      setIsAuthenticated(false);
    }
  };

  const verifyEmail = useCallback(async (token: string) => {
    await axiosInstance.post('/api/v1/auth/verify-email', { token });
  }, []);

  const forgotPassword = async (email: string) => {
    await axiosInstance.post('/api/v1/auth/forgot-password', { email });
  };

  const resetPassword = async (data: any) => {
    await axiosInstance.post('/api/v1/auth/reset-password', data);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        login,
        loginWithGoogle,
        register,
        logout,
        verifyEmail,
        forgotPassword,
        resetPassword,
        refreshUser: async () => {
          await fetchUser();
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
