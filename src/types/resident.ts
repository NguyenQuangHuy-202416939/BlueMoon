export type TrangThaiCanHo = 'DANG_O' | 'TRONG' | 'CHO_THUE' | 'NGUNG_SU_DUNG';

export type LoaiBienDong = 'CHUYEN_DEN' | 'CHUYEN_DI' | 'DOI_CHU_HO';

export type LoaiKhaiBao = 'TAM_TRU' | 'TAM_VANG';

export type TrangThaiKhaiBao = 'HIEU_LUC' | 'HET_HAN' | 'DA_HUY';

export interface CanHoResponse {
  maCanHo: string;
  soCanHo: string;
  tang: number;
  dienTich: number;
  loaiCanHo: string | null;
  trangThai: TrangThaiCanHo;
  maHGD: string | null;
  tenChuHo: string | null;
  soDienThoaiChuHo: string | null;
  soNhanKhau: number;
}

export interface CanHoDetailResponse {
  maCanHo: string;
  soCanHo: string;
  tang: number;
  dienTich: number;
  loaiCanHo: string | null;
  trangThai: TrangThaiCanHo;
  maHGD: string | null;
  tenHo: string | null;
  thanhVien: NhanKhauResponse[];
}

export interface CanHoRequest {
  maCanHo: string;
  soCanHo: string;
  tang: number;
  dienTich: number;
  loaiCanHo: string;
  trangThai?: TrangThaiCanHo;
}

export interface CanHoStatusRequest {
  trangThai: TrangThaiCanHo;
}

export interface CanHoSearchParams {
  keyword?: string;
  tang?: number;
  loaiCanHo?: string;
  trangThai?: TrangThaiCanHo | '';
}

export interface NhanKhauResponse {
  maCuDan: string;
  hoTen: string;
  ngaySinh: string;
  gioiTinh: string;
  soCCCD: string | null;
  soDienThoai: string | null;
  email: string | null;
  maCanHo: string | null;
  soCanHo: string | null;
  maHGD: string | null;
  quanHeVoiChuHo: string | null;
  laChuHo: boolean;
  ngayThamGia: string | null;
}

export interface NhanKhauRequest {
  hoTen: string;
  ngaySinh: string;
  gioiTinh: string;
  soCCCD?: string;
  soDienThoai?: string;
  email?: string;
  maCanHo?: string;
  quanHeVoiChuHo?: string;
  laChuHo?: boolean;
  ngayThamGia?: string;
  diaChiTruoc?: string;
  lyDoChuyenDen?: string;
}

export interface NhanKhauSearchParams {
  keyword?: string;
  maCanHo?: string;
  dangCuTru?: boolean;
}

export interface BienDongRequest {
  maCuDan: string;
  loaiBienDong: LoaiBienDong;
  ngayBienDong: string;
  maCanHo?: string;
  quanHeVoiChuHo?: string;
  diaChiTruoc?: string;
  diaChiSau?: string;
  noiDung: string;
}

export interface BienDongResponse {
  maBienDong: number;
  maCuDan: string;
  hoTenCuDan: string;
  loaiBienDong: LoaiBienDong;
  ngayBienDong: string;
  diaChiTruoc: string | null;
  diaChiSau: string | null;
  noiDung: string;
  nguoiGhiNhan: string;
}

export interface TamTruTamVangRequest {
  maCuDan?: string;
  hoTen?: string;
  ngaySinh?: string;
  gioiTinh?: string;
  soCCCD?: string;
  soDienThoai?: string;
  loaiKhaiBao: LoaiKhaiBao;
  ngayBatDau: string;
  ngayKetThuc: string;
  diaChiLienQuan: string;
  lyDo: string;
  maCanHo?: string;
}

export interface TamTruTamVangResponse {
  maKhaiBao: number;
  maCuDan: string;
  hoTen: string;
  soCCCD: string | null;
  soDienThoai: string | null;
  loaiKhaiBao: LoaiKhaiBao;
  ngayBatDau: string;
  ngayKetThuc: string;
  diaChiLienQuan: string | null;
  lyDo: string | null;
  trangThai: TrangThaiKhaiBao;
}

export interface TamTruTamVangStatusRequest {
  trangThai: TrangThaiKhaiBao;
}

export interface TamTruTamVangSearchParams {
  loaiKhaiBao?: LoaiKhaiBao | '';
  trangThai?: TrangThaiKhaiBao | '';
  keyword?: string;
}

export interface TamTruTamVangEndDateRequest {
  ngayKetThuc: string;
}
