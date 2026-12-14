import axiosClient from '../api/axiosClient';
import type { ChangePasswordRequest, MeResponse } from '../types/account';

export const meService = {
  async getMe(): Promise<MeResponse> {
    const { data } = await axiosClient.get<MeResponse>('/api/me');
    return data;
  },

  async changePassword(payload: ChangePasswordRequest): Promise<void> {
    await axiosClient.put<void>('/api/me/password', payload);
  },
};
