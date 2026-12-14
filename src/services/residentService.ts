import axiosClient from '../api/axiosClient';
import type {
  BienDongRequest,
  BienDongResponse,
  NhanKhauRequest,
  NhanKhauResponse,
  NhanKhauSearchParams,
} from '../types/resident';
import { downloadExcelExport } from './excelExport';

function buildSearchQuery(params?: NhanKhauSearchParams): Record<string, string | boolean> {
  const query: Record<string, string | boolean> = {};
  if (params?.keyword?.trim()) query.keyword = params.keyword.trim();
  if (params?.maCanHo?.trim()) query.maCanHo = params.maCanHo.trim();
  if (params?.dangCuTru !== undefined) query.dangCuTru = params.dangCuTru;
  return query;
}

export const residentService = {
  async search(params?: NhanKhauSearchParams): Promise<NhanKhauResponse[]> {
    const { data } = await axiosClient.get<NhanKhauResponse[]>('/api/residents', {
      params: buildSearchQuery(params),
    });
    return data;
  },

  async getById(maCuDan: string): Promise<NhanKhauResponse> {
    const { data } = await axiosClient.get<NhanKhauResponse>(
      `/api/residents/${encodeURIComponent(maCuDan)}`,
    );
    return data;
  },

  async create(payload: NhanKhauRequest): Promise<NhanKhauResponse> {
    const { data } = await axiosClient.post<NhanKhauResponse>('/api/residents', payload);
    return data;
  },

  async update(maCuDan: string, payload: NhanKhauRequest): Promise<NhanKhauResponse> {
    const { data } = await axiosClient.put<NhanKhauResponse>(
      `/api/residents/${encodeURIComponent(maCuDan)}`,
      payload,
    );
    return data;
  },

  async recordMovement(payload: BienDongRequest): Promise<BienDongResponse> {
    const { data } = await axiosClient.post<BienDongResponse>('/api/residents/movements', payload);
    return data;
  },

  async getMovements(maCuDan?: string): Promise<BienDongResponse[]> {
    const params = maCuDan?.trim() ? { maCuDan: maCuDan.trim() } : undefined;
    const { data } = await axiosClient.get<BienDongResponse[]>('/api/residents/movements', {
      params,
    });
    return data;
  },

  async exportExcel(params?: NhanKhauSearchParams): Promise<void> {
    const today = new Date().toISOString().slice(0, 10);
    await downloadExcelExport(
      '/api/residents/export',
      buildSearchQuery(params),
      `danh-sach-cu-dan-${today}.xlsx`,
    );
  },
};
