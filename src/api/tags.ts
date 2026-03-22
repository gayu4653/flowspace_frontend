import apiClient from './axiosInstance';
import type { ApiTag, CreateTagPayload } from './types';

interface TagListResponse { success: boolean; data: ApiTag[] }
interface TagResponse     { success: boolean; data: ApiTag }

export const tagsApi = {
  getAll: async (): Promise<ApiTag[]> => {
    const { data } = await apiClient.get<TagListResponse>('/api/tags');
    return data.data ?? [];
  },

  create: async (payload: CreateTagPayload): Promise<ApiTag> => {
    const { data } = await apiClient.post<TagResponse>('/api/tags', payload);
    return data.data;
  },

  update: async (id: string, payload: Partial<CreateTagPayload>): Promise<ApiTag> => {
    const { data } = await apiClient.put<TagResponse>(`/api/tags/${id}`, payload);
    return data.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/tags/${id}`);
  },
};
