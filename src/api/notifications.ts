import apiClient from './axiosInstance';
import type { ApiNotification, NotificationPreferences } from './types';

interface NotifListResponse { success: boolean; data: ApiNotification[]; count?: number }
interface CountResponse     { success: boolean; count: number }
interface PrefsResponse     { success: boolean; data: NotificationPreferences }

export const notificationsApi = {
  getAll: async (params?: { workspace_id?: string; type?: string; unread?: boolean; after?: string }): Promise<ApiNotification[]> => {
    const { data } = await apiClient.get<NotifListResponse>('/api/notifications', { params });
    return data.data ?? [];
  },

  getCount: async (params?: { workspace_id?: string }): Promise<number> => {
    const { data } = await apiClient.get<CountResponse>('/api/notifications/count', { params });
    return data.count ?? 0;
  },

  markRead: async (id: string): Promise<void> => {
    await apiClient.put(`/api/notifications/${id}/read`);
  },

  markAllRead: async (params?: { workspace_id?: string }): Promise<void> => {
    await apiClient.put('/api/notifications/read-all', {}, { params });
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/notifications/${id}`);
  },

  getPreferences: async (): Promise<NotificationPreferences> => {
    const { data } = await apiClient.get<PrefsResponse>('/api/notifications/preferences');
    return data.data;
  },

  updatePreferences: async (prefs: Partial<NotificationPreferences>): Promise<NotificationPreferences> => {
    const { data } = await apiClient.put<PrefsResponse>('/api/notifications/preferences', prefs);
    return data.data;
  },
};
