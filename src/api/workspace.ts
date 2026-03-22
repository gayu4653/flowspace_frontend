import apiClient from './axiosInstance';
import type { ApiWorkspace, ApiMember, InviteMemberPayload } from './types';

interface WsResponse     { success: boolean; data: ApiWorkspace }
interface WsListResponse { success: boolean; data: ApiWorkspace[] }
interface MembersResponse { success: boolean; data: ApiMember[] }

export const workspaceApi = {
  // Returns the user's primary workspace (auto-creates one if none exists)
  get: async (): Promise<ApiWorkspace> => {
    const { data } = await apiClient.get<WsResponse>('/api/workspace');
    return data.data;
  },

  // Returns ALL workspaces the user owns or is a member of
  getAll: async (): Promise<ApiWorkspace[]> => {
    const { data } = await apiClient.get<WsListResponse>('/api/workspace/all');
    return data.data ?? [];
  },

  // Explicitly create a NEW workspace (never called on app init)
  create: async (payload: { name: string; visibility?: string }): Promise<ApiWorkspace> => {
    const { data } = await apiClient.post<WsResponse>('/api/workspace', payload);
    return data.data;
  },

  // Update an existing workspace — pass _id to target a specific one
  update: async (payload: { _id?: string; name?: string; visibility?: string; logo?: string }): Promise<ApiWorkspace> => {
    const { data } = await apiClient.put<WsResponse>('/api/workspace', payload);
    return data.data;
  },

  getMembers: async (workspaceId?: string): Promise<ApiMember[]> => {
    const params = workspaceId ? { workspace_id: workspaceId } : {};
    const { data } = await apiClient.get<MembersResponse>('/api/workspace/members', { params });
    return data.data ?? [];
  },

  invite: async (payload: InviteMemberPayload & { workspace_id?: string }): Promise<{ message: string; defaultPassword?: string; data?: any }> => {
    const { data } = await apiClient.post('/api/workspace/invite', payload);
    return data;
  },

  updateMemberRole: async (userId: string, role: 'admin' | 'member', workspaceId?: string): Promise<ApiWorkspace> => {
    const { data } = await apiClient.put<WsResponse>(`/api/workspace/members/${userId}`, { role, workspace_id: workspaceId });
    return data.data;
  },

  removeMember: async (userId: string, workspaceId?: string): Promise<void> => {
    const params = workspaceId ? { workspace_id: workspaceId } : {};
    await apiClient.delete(`/api/workspace/members/${userId}`, { params });
  },
};
