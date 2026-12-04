import axiosClient from '../api/axiosClient';
import type {
  AccountCreatedResponse,
  AccountResponse,
  CreateAccountRequest,
  LockRequest,
  PasswordResetResponse,
} from '../types/account';

export const adminAccountService = {
  async list(): Promise<AccountResponse[]> {
    const { data } = await axiosClient.get<AccountResponse[]>('/api/admin/accounts');
    return data;
  },

  async create(payload: CreateAccountRequest): Promise<AccountCreatedResponse> {
    const { data } = await axiosClient.post<AccountCreatedResponse>('/api/admin/accounts', payload);
    return data;
  },

  async setLocked(maTV: string, payload: LockRequest): Promise<AccountResponse> {
    const { data } = await axiosClient.patch<AccountResponse>(
      `/api/admin/accounts/${encodeURIComponent(maTV)}/lock`,
      payload,
    );
    return data;
  },

  async resetPassword(maTV: string): Promise<PasswordResetResponse> {
    const { data } = await axiosClient.post<PasswordResetResponse>(
      `/api/admin/accounts/${encodeURIComponent(maTV)}/reset-password`,
    );
    return data;
  },
};
