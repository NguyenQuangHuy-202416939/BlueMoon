import axiosClient from '../api/axiosClient';
import type {
  TamTruTamVangEndDateRequest,
  TamTruTamVangRequest,
  TamTruTamVangResponse,
  TamTruTamVangSearchParams,
  TamTruTamVangStatusRequest,
} from '../types/resident';
import { downloadExcelExport } from './excelExport';

function buildSearchQuery(params?: TamTruTamVangSearchParams): Record<string, string> {
  const query: Record<string, string> = {};
  if (params?.loaiKhaiBao) query.loaiKhaiBao = params.loaiKhaiBao;
  if (params?.trangThai) query.trangThai = params.trangThai;
  if (params?.keyword?.trim()) query.keyword = params.keyword.trim();
  return query;
}

export const temporaryResidenceService = {
  async search(params?: TamTruTamVangSearchParams): Promise<TamTruTamVangResponse[]> {
    const { data } = await axiosClient.get<TamTruTamVangResponse[]>('/api/temporary-residences', {
      params: buildSearchQuery(params),
    });
    return data;
  },

  async create(payload: TamTruTamVangRequest): Promise<TamTruTamVangResponse> {
    const { data } = await axiosClient.post<TamTruTamVangResponse>(
      '/api/temporary-residences',
      payload,
    );
    return data;
  },

  async updateStatus(
    maKhaiBao: number,
    payload: TamTruTamVangStatusRequest,
  ): Promise<TamTruTamVangResponse> {
    const { data } = await axiosClient.patch<TamTruTamVangResponse>(
      `/api/temporary-residences/${maKhaiBao}/status`,
      payload,
    );
    return data;
  },

  async updateEndDate(
    maKhaiBao: number,
    payload: TamTruTamVangEndDateRequest,
  ): Promise<TamTruTamVangResponse> {
    const { data } = await axiosClient.patch<TamTruTamVangResponse>(
      `/api/temporary-residences/${maKhaiBao}/end-date`,
      payload,
    );
    return data;
  },

  async exportExcel(params?: TamTruTamVangSearchParams): Promise<void> {
    const today = new Date().toISOString().slice(0, 10);
    await downloadExcelExport(
      '/api/temporary-residences/export',
      buildSearchQuery(params),
      `danh-sach-tam-tru-tam-vang-${today}.xlsx`,
    );
  },
};
