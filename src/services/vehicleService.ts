import axiosClient from '../api/axiosClient';
import type {
  HoDangOOption,
  PhuongTienCreateRequest,
  PhuongTienResponse,
  PhuongTienSearchParams,
  PhuongTienStopRequest,
  PhuongTienUpdateRequest,
} from '../types/vehicle';
import { downloadExcelExport } from './excelExport';

const BASE_PATH = '/api/residents/vehicles';

function buildSearchQuery(params?: PhuongTienSearchParams): Record<string, string> {
  const query: Record<string, string> = {};
  if (params?.keyword?.trim()) query.keyword = params.keyword.trim();
  if (params?.maHGD?.trim()) query.maHGD = params.maHGD.trim();
  if (params?.loaiXe) query.loaiXe = params.loaiXe;
  if (params?.trangThai) query.trangThai = params.trangThai;
  return query;
}

export const vehicleService = {
  async search(params?: PhuongTienSearchParams): Promise<PhuongTienResponse[]> {
    const { data } = await axiosClient.get<PhuongTienResponse[]>(BASE_PATH, {
      params: buildSearchQuery(params),
    });
    return data;
  },

  async listActiveHouseholds(): Promise<HoDangOOption[]> {
    const { data } = await axiosClient.get<HoDangOOption[]>(`${BASE_PATH}/households`);
    return data;
  },

  async create(payload: PhuongTienCreateRequest): Promise<PhuongTienResponse> {
    const { data } = await axiosClient.post<PhuongTienResponse>(BASE_PATH, payload);
    return data;
  },

  async update(
    maPhuongTien: string,
    payload: PhuongTienUpdateRequest,
  ): Promise<PhuongTienResponse> {
    const { data } = await axiosClient.put<PhuongTienResponse>(
      `${BASE_PATH}/${encodeURIComponent(maPhuongTien)}`,
      payload,
    );
    return data;
  },

  async stop(maPhuongTien: string, payload?: PhuongTienStopRequest): Promise<PhuongTienResponse> {
    const { data } = await axiosClient.patch<PhuongTienResponse>(
      `${BASE_PATH}/${encodeURIComponent(maPhuongTien)}/stop`,
      payload ?? {},
    );
    return data;
  },

  async exportExcel(params?: PhuongTienSearchParams): Promise<void> {
    const today = new Date().toISOString().slice(0, 10);
    await downloadExcelExport(
      `${BASE_PATH}/export`,
      buildSearchQuery(params),
      `danh-sach-phuong-tien-${today}.xlsx`,
    );
  },
};
