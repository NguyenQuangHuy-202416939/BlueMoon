import axios from 'axios';
import type { ApiError } from '../types/api';

export function getErrorMessage(error: unknown, fallback = 'Đã có lỗi xảy ra, vui lòng thử lại'): string {
  if (axios.isAxiosError<ApiError>(error)) {
    const apiMsg = error.response?.data?.message;
    if (apiMsg) return apiMsg;
    if (error.code === 'ERR_NETWORK') {
      return 'Không thể kết nối tới máy chủ Backend (http://localhost:8080)';
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export async function getBlobErrorMessage(
  error: unknown,
  fallback = 'Không thể xuất tệp Excel, vui lòng thử lại',
): Promise<string> {
  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      const text = await error.response.data.text();
      const parsed = JSON.parse(text) as Partial<ApiError>;
      if (parsed.message) return parsed.message;
    } catch {
      // ignore non-JSON blob payload
    }
  }
  return getErrorMessage(error, fallback);
}
