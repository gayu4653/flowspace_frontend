import apiClient from './axiosInstance';
import type { RegisterPayload, LoginPayload, AuthResponse } from './types';

const SESSION_KEY = 'fs_auth';

const saveSession = (data: AuthResponse) => {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ user: data.user, token: data.token }));
  } catch {}
};

const clearSession = () => {
  try { sessionStorage.removeItem(SESSION_KEY); } catch {}
};

export const authApi = {
  register: async (payload: RegisterPayload): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>('/api/users/register', payload);
    if (data.success && data.token) saveSession(data);
    return data;
  },

  login: async (payload: LoginPayload): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>('/api/users/login', payload);
    if (data.success && data.token) saveSession(data);
    return data;
  },

  googleLogin: async (profileOrCredential: string): Promise<AuthResponse> => {
    let body: any;
    try {
      const parsed = JSON.parse(profileOrCredential);
      body = (parsed && parsed.email) ? { profile: parsed } : { credential: profileOrCredential };
    } catch {
      body = { credential: profileOrCredential };
    }
    const { data } = await apiClient.post<AuthResponse>('/api/users/google-login', body);
    if (data.success && data.token) saveSession(data);
    return data;
  },

  logout: () => { clearSession(); },

  forgotPassword: async (emailid: string): Promise<{ message: string; otpBypass?: boolean }> => {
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
    if (data.success && data.token) saveSession(data);
    return data;
  },
};
