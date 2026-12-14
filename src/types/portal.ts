import type { DebtLineResponse, NoticeSummaryResponse, OpenCampaignResponse } from './fee';

export interface PortalApartmentInfo {
  maCanHo: string | null;
  soCanHo: string | null;
  tang: number | null;
  dienTich: number | null;
  loaiCanHo: string | null;
  trangThai: string | null;
}

export interface PortalHouseholdInfo {
  maHGD: string;
  tenHo: string;
  ngayLapHo: string | null;
  ngayRoiDi: string | null;
  hanMucNo: number | null;
  trangThai: string | null;
  ghiChu: string | null;
  tenChuHo: string | null;
  soDienThoaiChuHo: string | null;
  emailChuHo: string | null;
}

export interface PortalOverviewResponse {
  canHo: PortalApartmentInfo;
  hoGiaDinh: PortalHouseholdInfo;
  soThanhVien: number;
  soPhuongTienDangGui: number;
  tongNoHienTai: number;
  soKhoanConNo: number;
  soThongBaoChuaDu: number;
  tongDaThanhToan: number;
  tongDongGop: number;
  hanNopGanNhat: string | null;
  quyDangMo: OpenCampaignResponse[];
}

export interface PortalMemberItem {
  maCuDan: string;
  hoTen: string;
  ngaySinh: string;
  gioiTinh: string;
  soCCCD: string | null;
  soDienThoai: string | null;
  email: string | null;
  quanHeVoiChuHo: string | null;
  laChuHo: boolean;
  ngayThamGia: string | null;
}

export interface PortalVehicleItem {
  maPhuongTien: string;
  bienSoXe: string;
  loaiXe: 'XE_MAY' | 'O_TO' | string;
  ngayDangKy: string | null;
  ngayBatDauGui: string | null;
  ngayKetThucGui: string | null;
  trangThai: 'DANG_GUI' | 'NGUNG_GUI' | string;
}

export interface PortalTemporaryResidenceItem {
  maKhaiBao: number;
  maCuDan: string;
  hoTen: string;
  loaiKhaiBao: 'TAM_TRU' | 'TAM_VANG';
  ngayBatDau: string;
  ngayKetThuc: string;
  diaChiLienQuan: string | null;
  lyDo: string | null;
  trangThai: 'HIEU_LUC' | 'HET_HAN' | 'DA_HUY';
}

export interface PortalHouseholdResponse {
  canHo: PortalApartmentInfo;
  hoGiaDinh: PortalHouseholdInfo;
  thanhVien: PortalMemberItem[];
  phuongTien: PortalVehicleItem[];
  tamTruTamVang: PortalTemporaryResidenceItem[];
}

export interface PortalBillsResponse {
  tongNoHienTai: number;
  cacKhoanConNo: DebtLineResponse[];
  quyDangMo: OpenCampaignResponse[];
  thongBaoPhi: NoticeSummaryResponse[];
}

export interface PortalPaymentItem {
  maTT: string;
  dotThu: string;
  chiTietDotThu: string | null;
  ngayNop: string;
  soTien: number;
  hinhThucTT: string;
  ghiChu: string | null;
  noConLaiSauThu: number | null;
  tenNguoiXacNhan: string;
  soDongPhi: number;
  tongPhi: number;
  tongDongGop: number;
}

export interface PortalDonationItem {
  maDG: number;
  maDT: string;
  tenDotThu: string;
  kyThu: string | null;
  soTien: number;
  maTT: string;
  ngayNop: string | null;
  hinhThucTT: string | null;
}

export interface PortalPaymentsResponse {
  thanhToan: PortalPaymentItem[];
  dongGop: PortalDonationItem[];
}
