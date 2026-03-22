import apiClient from './axiosInstance';
import { BASE_URL, API_KEY } from './axiosInstance';
import type { ApiDocument } from './types';

interface DocListResponse { success: boolean; data: ApiDocument[] }
interface DocResponse     { success: boolean; data: ApiDocument }

const SESSION_KEY = 'fs_auth';
const getToken = (): string => {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? '{}')?.token ?? ''; }
  catch { return ''; }
};

export const documentsApi = {
  getAll: async (params?: { type?: string; search?: string; workspace_id?: string }): Promise<ApiDocument[]> => {
    const { data } = await apiClient.get<DocListResponse>('/api/documents', { params });
    return data.data ?? [];
  },

  upload: async (file: File, name?: string, tags?: string[]): Promise<ApiDocument> => {
    const form = new FormData();
    form.append('file', file);
    if (name) form.append('name', name);
    if (tags) form.append('tags', JSON.stringify(tags));
    const { data } = await apiClient.post<DocResponse>('/api/documents', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },

  update: async (id: string, payload: { name?: string; tags?: string[] }): Promise<ApiDocument> => {
    const { data } = await apiClient.put<DocResponse>(`/api/documents/${id}`, payload);
    return data.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/documents/${id}`);
  },

  // Auth-header download using fetch so JWT + API key are sent correctly
  download: async (id: string, filename: string): Promise<void> => {
    const token = getToken();
    const resp  = await fetch(`${BASE_URL}/api/documents/${id}/download`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'x-api-key': API_KEY,
      },
    });
    if (!resp.ok) throw new Error('Download failed');
    const blob = await resp.blob();
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },
};
