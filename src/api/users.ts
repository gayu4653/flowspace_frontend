import apiClient from './axiosInstance';
import type { ApiUser, AuthResponse } from './types';

interface MeResponse { success: boolean; data: ApiUser }
interface UsersResponse { success: boolean; data: ApiUser[] }

export const usersApi = {
  getMe: async (): Promise<ApiUser> => {
    const { data } = await apiClient.get<MeResponse>('/api/users/me');
    return data.data;
  },

  getAll: async (): Promise<ApiUser[]> => {
    const { data } = await apiClient.get<UsersResponse>('/api/users');
    return data.data ?? [];
  },

  updateMe: async (payload: { name?: string; title?: string; timezone?: string; language?: string; two_factor_enabled?: boolean }): Promise<ApiUser> => {
    const { data } = await apiClient.put<MeResponse>('/api/users/me', payload);
    return data.data;
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<void> => {
    await apiClient.put('/api/users/me/password', { currentPassword, newPassword });
  },

  uploadAvatar: async (file: File): Promise<ApiUser> => {
    const form = new FormData();
    form.append('file', file);
    const { data } = await apiClient.post<MeResponse>('/api/users/me/avatar', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },

  forgotPassword: async (emailid: string): Promise<{ message: string }> => {
    const { data } = await apiClient.post('/api/users/forgot-password', { emailid });
    return data;
  },

  verifyForgotOtp: async (emailid: string, otp: string): Promise<{ tempToken: string }> => {
    const { data } = await apiClient.post('/api/users/verify-forgot-otp', { emailid, otp });
    return data;
  },

  resetPassword: async (tempToken: string, newPassword: string): Promise<void> => {
    await apiClient.post('/api/users/reset-password', { tempToken, newPassword });
  },

  verifyTwoFactor: async (tempToken: string, otp: string): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>('/api/users/verify-2fa', { tempToken, otp });
    return data;
  },

  googleLogin: async (credential: string): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>('/api/users/google-login', { credential });
    return data;
  },
};
