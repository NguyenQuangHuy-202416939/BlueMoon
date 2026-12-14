import axiosClient from '../api/axiosClient';
import type {
  CanHoDetailResponse,
  CanHoRequest,
  CanHoResponse,
  CanHoSearchParams,
  CanHoStatusRequest,
} from '../types/resident';

export const apartmentService = {
  async search(params?: CanHoSearchParams): Promise<CanHoResponse[]> {
    const query: Record<string, string | number> = {};
    if (params?.keyword?.trim()) query.keyword = params.keyword.trim();
    if (params?.tang !== undefined && !Number.isNaN(params.tang)) query.tang = params.tang;
    if (params?.loaiCanHo?.trim()) query.loaiCanHo = params.loaiCanHo.trim();
    if (params?.trangThai) query.trangThai = params.trangThai;

    const { data } = await axiosClient.get<CanHoResponse[]>('/api/apartments', { params: query });
    return data;
  },

  async getDetail(maCanHo: string): Promise<CanHoDetailResponse> {
    const { data } = await axiosClient.get<CanHoDetailResponse>(
      `/api/apartments/${encodeURIComponent(maCanHo)}`,
    );
    return data;
  },

  async create(payload: CanHoRequest): Promise<CanHoResponse> {
    const { data } = await axiosClient.post<CanHoResponse>('/api/apartments', payload);
    return data;
  },

  async update(maCanHo: string, payload: CanHoRequest): Promise<CanHoResponse> {
    const { data } = await axiosClient.put<CanHoResponse>(
      `/api/apartments/${encodeURIComponent(maCanHo)}`,
      payload,
    );
    return data;
  },

  async changeStatus(maCanHo: string, payload: CanHoStatusRequest): Promise<CanHoResponse> {
    const { data } = await axiosClient.patch<CanHoResponse>(
      `/api/apartments/${encodeURIComponent(maCanHo)}/status`,
      payload,
    );
    return data;
  },
};
