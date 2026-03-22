import apiClient from './axiosInstance';

interface UploadResponse { success: boolean; url: string; filename: string }

export const fileApi = {
  /** POST /api/file/upload — multipart/form-data */
  upload: async (file: File): Promise<string> => {
    const form = new FormData();
    form.append('file', file);
    const { data } = await apiClient.post<UploadResponse>('/api/file/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.url;
  },
};
