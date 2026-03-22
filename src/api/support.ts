import apiClient from './axiosInstance';
import type { ApiSupportMessage, CreateSupportPayload } from './types';

interface SupportListResponse { success: boolean; data: ApiSupportMessage[] }
interface SupportResponse { success: boolean; data: ApiSupportMessage; message?: string }

export const supportApi = {
  getAll: async (): Promise<ApiSupportMessage[]> => {
    const { data } = await apiClient.get<SupportListResponse>('/api/support');
    return data.data ?? [];
  },

  create: async (payload: CreateSupportPayload): Promise<ApiSupportMessage> => {
    // backend expects 'emailid' not 'email'
    const body: any = { ...payload };
    if ((payload as any).email && !body.emailid) {
      body.emailid = (payload as any).email;
      delete body.email;
    }
    const { data } = await apiClient.post<SupportResponse>('/api/support', body);
    return data.data;
  },
};
