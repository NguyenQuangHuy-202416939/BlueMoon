import axiosClient from '../api/axiosClient';
import type {
  CreateResidentAccountRequest,
  LockRequest,
  PasswordResetResponse,
  ResidentAccountCreatedResponse,
  ResidentAccountResponse,
} from '../types/account';
import type { HoDangOOption } from '../types/vehicle';

export const residentAccountService = {
  async list(): Promise<ResidentAccountResponse[]> {
    const { data } = await axiosClient.get<ResidentAccountResponse[]>('/api/resident-accounts');
    return data;
  },

  async listHouseholdsWithoutAccount(): Promise<HoDangOOption[]> {
    const { data } = await axiosClient.get<HoDangOOption[]>(
      '/api/resident-accounts/households-without-account',
    );
    return data;
  },

  async create(payload: CreateResidentAccountRequest): Promise<ResidentAccountCreatedResponse> {
    const { data } = await axiosClient.post<ResidentAccountCreatedResponse>(
      '/api/resident-accounts',
      payload,
    );
    return data;
  },

  async setLocked(maTKCuDan: string, payload: LockRequest): Promise<ResidentAccountResponse> {
    const { data } = await axiosClient.patch<ResidentAccountResponse>(
      `/api/resident-accounts/${encodeURIComponent(maTKCuDan)}/lock`,
      payload,
    );
    return data;
  },

  async resetPassword(maTKCuDan: string): Promise<PasswordResetResponse> {
    const { data } = await axiosClient.post<PasswordResetResponse>(
      `/api/resident-accounts/${encodeURIComponent(maTKCuDan)}/reset-password`,
    );
    return data;
  },
};
