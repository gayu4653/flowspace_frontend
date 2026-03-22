import apiClient from './axiosInstance';
import type { DashboardStats, VelocityWeek, ActivityDay, ApiCard } from './types';

export const dashboardApi = {
  getStats: async (params?: Record<string, string>): Promise<DashboardStats> => {
    const { data } = await apiClient.get<{ success: boolean; data: DashboardStats }>('/api/dashboard/stats', { params });
    return data.data;
  },
  getVelocity: async (params?: Record<string, string>): Promise<VelocityWeek[]> => {
    const { data } = await apiClient.get<{ success: boolean; data: VelocityWeek[] }>('/api/dashboard/velocity', { params });
    return data.data ?? [];
  },
  getActivity: async (params?: Record<string, string>): Promise<ActivityDay[]> => {
    const { data } = await apiClient.get<{ success: boolean; data: ActivityDay[] }>('/api/dashboard/activity', { params });
    return data.data ?? [];
  },
  getBookmarks: async (params?: Record<string, string>): Promise<ApiCard[]> => {
    const { data } = await apiClient.get<{ success: boolean; data: ApiCard[] }>('/api/dashboard/bookmarks', { params });
    return data.data ?? [];
  },
};
