import apiClient from './axiosInstance';
import type { ApiBoard, CreateBoardPayload, UpdateBoardPayload } from './types';

interface BoardListResponse { success: boolean; data: ApiBoard[] }
interface BoardResponse     { success: boolean; data: ApiBoard }

export const boardsApi = {
  getAll: async (workspaceId?: string): Promise<ApiBoard[]> => {
    const params = workspaceId ? { workspace_id: workspaceId } : {};
    const { data } = await apiClient.get<BoardListResponse>('/api/boards', { params });
    return data.data ?? [];
  },
  create: async (payload: CreateBoardPayload & { workspace_id?: string }): Promise<ApiBoard> => {
    const { data } = await apiClient.post<BoardResponse>('/api/boards', payload);
    return data.data;
  },
  update: async (id: string, payload: UpdateBoardPayload): Promise<ApiBoard> => {
    const { data } = await apiClient.put<BoardResponse>(`/api/boards/${id}`, payload);
    return data.data;
  },
  archive: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/boards/${id}`);
  },
};
