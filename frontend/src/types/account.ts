export type VaiTro = 'ADMIN' | 'TRUONG_BQT' | 'KE_TOAN' | 'QUAN_LY_DAN_CU';

export type TrangThaiTaiKhoan = 'HOAT_DONG' | 'BI_KHOA';

export interface LoginRequest {
  tenDangNhap: string;
  matKhau: string;
}

export interface LoginResponse {
  token: string;
  tokenType: string;
  hoTen: string;
  vaiTro: VaiTro;
  batBuocDoiMatKhau: boolean;
}

export interface MeResponse {
  maTV: string;
  tenDangNhap: string;
  hoTen: string;
  email: string | null;
  soDienThoai: string | null;
  vaiTro: VaiTro;
  batBuocDoiMatKhau: boolean;
}

export interface ChangePasswordRequest {
  matKhauCu: string;
  matKhauMoi: string;
}

export interface AccountResponse {
  maTV: string;
  tenDangNhap: string;
  hoTen: string;
  email: string | null;
  soDienThoai: string | null;
  vaiTro: VaiTro;
  trangThai: TrangThaiTaiKhoan;
  batBuocDoiMatKhau: boolean;
  ngayTao: string;
}

export interface CreateAccountRequest {
  tenDangNhap: string;
  hoTen: string;
  email?: string;
  soDienThoai?: string;
  vaiTro: VaiTro;
}

export interface AccountCreatedResponse {
  account: AccountResponse;
  matKhauTamThoi: string;
}

export interface LockRequest {
  khoa: boolean;
}

export interface PasswordResetResponse {
  matKhauTamThoi: string;
}
