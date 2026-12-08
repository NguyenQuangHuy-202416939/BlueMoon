import axiosClient from '../api/axiosClient';
import type {
  BienDongRequest,
  BienDongResponse,
  NhanKhauRequest,
  NhanKhauResponse,
  NhanKhauSearchParams,
} from '../types/resident';

export const residentService = {
  async search(params?: NhanKhauSearchParams): Promise<NhanKhauResponse[]> {
    const query: Record<string, string | boolean> = {};
    if (params?.keyword?.trim()) query.keyword = params.keyword.trim();
    if (params?.maCanHo?.trim()) query.maCanHo = params.maCanHo.trim();
    if (params?.dangCuTru !== undefined) query.dangCuTru = params.dangCuTru;

    const { data } = await axiosClient.get<NhanKhauResponse[]>('/api/residents', { params: query });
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
};
