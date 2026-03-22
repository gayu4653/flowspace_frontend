import apiClient from './axiosInstance';
import type { ApiInboxMessage } from './types';

interface InboxListResponse { success: boolean; data: ApiInboxMessage[] }
interface CountResponse     { success: boolean; count: number }
interface ComposeResponse   { success: boolean; message: string; data?: { thread_id: string } }

export const inboxApi = {
  // Get messages by folder: inbox | sent | starred | archived | trash | unread
  getAll: async (params?: {
    folder?: 'inbox' | 'sent' | 'starred' | 'archived' | 'trash' | 'unread';
    workspace_id?: string;
    type?: string;
    after?: string;
  }): Promise<ApiInboxMessage[]> => {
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

  // Get all messages in a thread (sorted oldest first)
  getThread: async (threadId: string): Promise<ApiInboxMessage[]> => {
    const { data } = await apiClient.get<InboxListResponse>(`/api/inbox/thread/${threadId}`);
    return data.data ?? [];
  },

  // Compose — send by recipient email address
  compose: async (payload: {
    to_email: string;
    subject?: string;
    body: string;
    workspace_id?: string;
  }): Promise<{ thread_id: string }> => {
    const { data } = await apiClient.post<ComposeResponse>('/api/inbox/compose', payload);
    if (!data.success) throw new Error(data.message);
    return data.data ?? { thread_id: '' };
  },

  // Reply within a thread
  reply: async (payload: {
    message_id: string;
    body: string;
    workspace_id?: string;
    // Legacy fields kept for backward compat with system notifications
    recipient_id?: string;
    project?: string;
    snippet?: string;
    ref_card_id?: string;
  }): Promise<void> => {
    if (payload.message_id) {
      await apiClient.post('/api/inbox/reply', {
        message_id:   payload.message_id,
        body:         payload.body ?? payload.snippet,
        workspace_id: payload.workspace_id,
      });
    } else {
      // Legacy path for system notification replies
      await apiClient.post('/api/inbox/reply', payload);
    }
  },

  markRead: async (id: string): Promise<void> => {
    await apiClient.put(`/api/inbox/${id}/read`);
  },

  markAllRead: async (params?: { workspace_id?: string }): Promise<void> => {
    await apiClient.put('/api/inbox/read-all', {}, { params });
  },

  toggleStar: async (id: string): Promise<boolean> => {
    const { data } = await apiClient.put(`/api/inbox/${id}/star`);
    return data.starred ?? false;
  },

  archive: async (id: string): Promise<void> => {
    await apiClient.put(`/api/inbox/${id}/archive`);
  },

  unarchive: async (id: string): Promise<void> => {
    await apiClient.put(`/api/inbox/${id}/unarchive`);
  },

  // Moves to trash first, then permanently deletes if already trashed
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/inbox/${id}`);
  },

  search: async (q: string, workspaceId?: string): Promise<ApiInboxMessage[]> => {
    const { data } = await apiClient.get<InboxListResponse>('/api/inbox/search', {
      params: { q, workspace_id: workspaceId },
    });
    return data.data ?? [];
  },
};
