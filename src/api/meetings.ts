import apiClient from './axiosInstance';
import type { ApiMeeting, CreateMeetingPayload } from './types';

interface MeetingListResponse { success: boolean; data: ApiMeeting[] }
interface MeetingResponse     { success: boolean; data: ApiMeeting }
interface SyncResponse        { success: boolean; updated: number }

export const meetingsApi = {
  getAll: async (workspaceId?: string, status?: string): Promise<ApiMeeting[]> => {
    const params: any = {};
    if (status)      params.status       = status;
    if (workspaceId) params.workspace_id = workspaceId;
    const { data } = await apiClient.get<MeetingListResponse>('/api/meetings', { params });
    return data.data ?? [];
  },

  getById: async (id: string): Promise<ApiMeeting> => {
    const { data } = await apiClient.get<MeetingResponse>(`/api/meetings/${id}`);
    return data.data;
  },

  create: async (payload: CreateMeetingPayload): Promise<ApiMeeting> => {
    const { data } = await apiClient.post<MeetingResponse>('/api/meetings', payload);
    return data.data;
  },

  update: async (id: string, payload: Partial<CreateMeetingPayload>): Promise<ApiMeeting> => {
    const { data } = await apiClient.put<MeetingResponse>(`/api/meetings/${id}`, payload);
    return data.data;
  },

  updateStatus: async (id: string, status: 'upcoming' | 'live' | 'done'): Promise<ApiMeeting> => {
    const { data } = await apiClient.put<MeetingResponse>(`/api/meetings/${id}/status`, { status });
    return data.data;
  },

  // Auto-sync: marks any past meetings (date < today) as done
  syncStatuses: async (workspaceId?: string): Promise<number> => {
    const { data } = await apiClient.post<SyncResponse>('/api/meetings/sync', {
      workspace_id: workspaceId ?? null,
    });
    return data.updated ?? 0;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/meetings/${id}`);
  },
};
