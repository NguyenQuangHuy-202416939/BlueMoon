-- V8: Bật lại phí gửi xe (#21), tách 3 loại thu hộ điện/nước/internet (#22),
--     và thêm bảng ThuHoHangThang lưu số tiền thu hộ từng hộ theo tháng (#23, #25).

-- 1. #21: Bật lại LKT_XEMAY và LKT_OTO (V6 đang để NGUNG)
UPDATE LoaiKhoanThu
SET TrangThai = 'HOAT_DONG'
WHERE MaLKT IN ('LKT_XEMAY', 'LKT_OTO');

-- 2. #22: Tách 3 loại thu hộ riêng (điện, nước, internet) thay cho LKT_DIENNUOC gộp.
--    Là khoản thu hộ bắt buộc hàng tháng, không có đơn giá cố định (DonGia = 0).
INSERT INTO LoaiKhoanThu (MaLKT, TenLKT, LoaiThu, CachTinh, DonGia, ChuKyThu, MoTa, TrangThai, ThuTuGachNo)
VALUES
  ('LKT_DIEN',     'Tiền điện thu hộ',     'BAT_BUOC', 'THU_HO', 0.00, 'HANG_THANG',
   'Thu hộ tiền điện hàng tháng theo thông báo công ty điện lực', 'HOAT_DONG', 5),
  ('LKT_NUOC',     'Tiền nước thu hộ',     'BAT_BUOC', 'THU_HO', 0.00, 'HANG_THANG',
   'Thu hộ tiền nước hàng tháng theo thông báo công ty cấp nước', 'HOAT_DONG', 6),
  ('LKT_INTERNET', 'Tiền internet thu hộ', 'BAT_BUOC', 'THU_HO', 0.00, 'HANG_THANG',
   'Thu hộ cước internet hàng tháng theo thông báo nhà mạng', 'HOAT_DONG', 7);

-- 3. #23 & #25: Bảng lưu số tiền thu hộ từng hộ theo tháng (nhập tay hoặc import Excel/CSV)
CREATE TABLE ThuHoHangThang (
  MaThuHo     BIGINT AUTO_INCREMENT PRIMARY KEY,
  MaDT        VARCHAR(20)   NOT NULL,
  MaHGD       VARCHAR(20)   NOT NULL,
  MaLKT       VARCHAR(20)   NOT NULL,
  SoTien      DECIMAL(14,2) NOT NULL,
  GhiChu      TEXT          NULL,
  MaNguoiNhap VARCHAR(20)   NOT NULL,
  NgayCapNhat DATETIME      NOT NULL,
  CONSTRAINT UQ_ThuHo_DotHoLoai UNIQUE (MaDT, MaHGD, MaLKT),
  CONSTRAINT CK_ThuHo_SoTien    CHECK (SoTien >= 0),
  CONSTRAINT FK_ThuHo_DT        FOREIGN KEY (MaDT)        REFERENCES DotThu(MaDT) ON DELETE CASCADE,
  CONSTRAINT FK_ThuHo_HGD       FOREIGN KEY (MaHGD)       REFERENCES HoGiaDinh(MaHGD),
  CONSTRAINT FK_ThuHo_LKT       FOREIGN KEY (MaLKT)       REFERENCES LoaiKhoanThu(MaLKT),
  CONSTRAINT FK_ThuHo_BQT       FOREIGN KEY (MaNguoiNhap) REFERENCES ThanhVienBQT(MaTV)
);

CREATE INDEX IX_ThuHo_Dot ON ThuHoHangThang (MaDT);
