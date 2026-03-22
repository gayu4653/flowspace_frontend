import apiClient from './axiosInstance';
import type { ApiInboxMessage } from './types';

interface InboxListResponse { success: boolean; data: ApiInboxMessage[] }
interface CountResponse     { success: boolean; count: number }

export const inboxApi = {
  getAll: async (params?: { workspace_id?: string; type?: string; unread?: boolean; after?: string }): Promise<ApiInboxMessage[]> => {
    const { data } = await apiClient.get<InboxListResponse>('/api/inbox', { params });
    return data.data ?? [];
  },

  getCount: async (params?: { workspace_id?: string }): Promise<number> => {
    const { data } = await apiClient.get<CountResponse>('/api/inbox/count', { params });
    return data.count ?? 0;
  },

  getById: async (id: string): Promise<ApiInboxMessage> => {
    const { data } = await apiClient.get(`/api/inbox/${id}`);
    return data.data;
  },

  markRead: async (id: string): Promise<void> => {
    await apiClient.put(`/api/inbox/${id}/read`);
  },

  markAllRead: async (params?: { workspace_id?: string }): Promise<void> => {
    await apiClient.put('/api/inbox/read-all', {}, { params });
  },

  archive: async (id: string): Promise<void> => {
    await apiClient.put(`/api/inbox/${id}/archive`);
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/inbox/${id}`);
  },

  reply: async (payload: { recipient_id: string; type?: string; project?: string; snippet?: string; ref_card_id?: string; workspace_id?: string }): Promise<void> => {
    await apiClient.post('/api/inbox/reply', payload);
  },
};
