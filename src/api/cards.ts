import apiClient from './axiosInstance';
import type { ApiCard, CreateCardPayload, UpdateCardPayload } from './types';

interface CardListResponse { success: boolean; data: ApiCard[] }
interface CardResponse     { success: boolean; data: ApiCard }
interface ActivityRes      { success: boolean; data: ApiCardActivity[] }

export interface ApiCardActivity {
  _id:      string;
  card_id:  string;
  user_id:  {
    _id:           string;
    name:          string;
    profile_photo?: string | null;
    emailid?:      string;
  };
  action:   string;
  message:  string;
  meta?: {
    from?:             string;
    to?:               string;
    value?:            string;
    target_user_id?:   string;
    target_user_name?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export const cardsApi = {
  getAll: async (params?: { board_id?: string; status?: string; workspace_id?: string }): Promise<ApiCard[]> => {
    const { data } = await apiClient.get<CardListResponse>('/api/cards', { params });
    return data.data ?? [];
  },

  getById: async (id: string): Promise<ApiCard> => {
    const { data } = await apiClient.get<CardResponse>(`/api/cards/${id}`);
    return data.data;
  },

  // All active cards assigned to the logged-in user in this workspace
  getMyWork: async (workspaceId?: string): Promise<ApiCard[]> => {
    const params = workspaceId ? { workspace_id: workspaceId } : {};
    const { data } = await apiClient.get<CardListResponse>('/api/cards/mywork', { params });
    return data.data ?? [];
  },

  // Full activity log for a card, newest first, user populated
  getActivity: async (cardId: string): Promise<ApiCardActivity[]> => {
    const { data } = await apiClient.get<ActivityRes>(`/api/cards/${cardId}/activity`);
    return data.data ?? [];
  },

  create: async (payload: CreateCardPayload): Promise<ApiCard> => {
    const { data } = await apiClient.post<CardResponse>('/api/cards', payload);
    return data.data;
  },

  update: async (id: string, payload: UpdateCardPayload): Promise<ApiCard> => {
    const { data } = await apiClient.put<CardResponse>(`/api/cards/${id}`, payload);
    return data.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/cards/${id}`);
  },

  archive: async (id: string): Promise<ApiCard> => {
    const { data } = await apiClient.put<CardResponse>(`/api/cards/${id}/archive`);
    return data.data;
  },

  toggleBookmark: async (id: string): Promise<{ bookmarked: boolean }> => {
    const { data } = await apiClient.put<{ success: boolean; data: { bookmarked: boolean } }>(`/api/cards/${id}/bookmark`);
    return data.data;
  },

  addComment: async (id: string, text: string): Promise<any> => {
    const { data } = await apiClient.post(`/api/cards/${id}/comments`, { text });
    return data.data;
  },

  deleteComment: async (cardId: string, commentId: string): Promise<void> => {
    await apiClient.delete(`/api/cards/${cardId}/comments/${commentId}`);
  },

  reorder: async (order: { id: string; position: number; board_id?: string }[]): Promise<void> => {
    await apiClient.put('/api/cards/reorder', { order });
  },

  addAttachment: async (cardId: string, file: File, name?: string): Promise<any> => {
    const form = new FormData();
    form.append('file', file);
    if (name) form.append('name', name);
    const { data } = await apiClient.post(`/api/cards/${cardId}/attachments`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },

  removeAttachment: async (cardId: string, attachmentId: string): Promise<void> => {
    await apiClient.delete(`/api/cards/${cardId}/attachments/${attachmentId}`);
  },
};
