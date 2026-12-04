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
