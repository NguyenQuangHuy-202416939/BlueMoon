import axiosClient from '../api/axiosClient';
import type {
  TamTruTamVangRequest,
  TamTruTamVangResponse,
  TamTruTamVangSearchParams,
  TamTruTamVangStatusRequest,
} from '../types/resident';

export const temporaryResidenceService = {
  async search(params?: TamTruTamVangSearchParams): Promise<TamTruTamVangResponse[]> {
    const query: Record<string, string> = {};
    if (params?.loaiKhaiBao) query.loaiKhaiBao = params.loaiKhaiBao;
    if (params?.trangThai) query.trangThai = params.trangThai;
    if (params?.keyword?.trim()) query.keyword = params.keyword.trim();

    const { data } = await axiosClient.get<TamTruTamVangResponse[]>('/api/temporary-residences', {
      params: query,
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
};
