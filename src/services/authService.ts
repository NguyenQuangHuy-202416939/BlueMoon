import axiosClient, { TOKEN_STORAGE_KEY } from '../api/axiosClient';
import type { LoginRequest, LoginResponse } from '../types/account';

export const authService = {
  async login(payload: LoginRequest): Promise<LoginResponse> {
    const { data } = await axiosClient.post<LoginResponse>('/api/auth/login', payload);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    return data;
  },

  logout(): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  },

  getToken(): string | null {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  },
};
