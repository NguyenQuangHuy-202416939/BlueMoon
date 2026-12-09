-- V7: Schema cho module thu phí (#12 đến #15)

-- 1. Tiền đóng góp tự nguyện, tách khỏi "phải thu"
CREATE TABLE DongGop (
  MaDG    BIGINT AUTO_INCREMENT PRIMARY KEY,
  MaDT    VARCHAR(20)   NOT NULL,
  MaHGD   VARCHAR(20)   NOT NULL,
  SoTien  DECIMAL(14,2) NOT NULL,
  MaTT    VARCHAR(30)   NOT NULL,
  CONSTRAINT CK_DG_SoTien CHECK (SoTien > 0),
  CONSTRAINT FK_DG_DT  FOREIGN KEY (MaDT)  REFERENCES DotThu(MaDT),
  CONSTRAINT FK_DG_HGD FOREIGN KEY (MaHGD) REFERENCES HoGiaDinh(MaHGD),
  CONSTRAINT FK_DG_TT  FOREIGN KEY (MaTT)  REFERENCES ThanhToan(MaTT)
);
CREATE INDEX IX_DG_DT ON DongGop (MaDT);
CREATE INDEX IX_DG_TT ON DongGop (MaTT);

-- 2. ThanhToan: trạng thái phiếu + ảnh chụp nợ sau lần thu (chỉ để in phiếu, không dùng thống kê)
ALTER TABLE ThanhToan
  ADD COLUMN TrangThai VARCHAR(30) NOT NULL DEFAULT 'HIEU_LUC',
  ADD COLUMN NoConLaiSauThu DECIMAL(14,2) NULL;
CREATE INDEX IX_TT_HGD_Ngay ON ThanhToan (MaHGD, NgayNop);

-- 3. Thứ tự gạch nợ trong cùng kỳ (nhỏ hơn thì trừ trước)
ALTER TABLE LoaiKhoanThu ADD COLUMN ThuTuGachNo INT NULL;
UPDATE LoaiKhoanThu SET ThuTuGachNo = 1 WHERE MaLKT = 'LKT_DV';
UPDATE LoaiKhoanThu SET ThuTuGachNo = 2 WHERE MaLKT = 'LKT_QL';
UPDATE LoaiKhoanThu SET ThuTuGachNo = 3 WHERE MaLKT = 'LKT_XEMAY';
UPDATE LoaiKhoanThu SET ThuTuGachNo = 4 WHERE MaLKT = 'LKT_OTO';
UPDATE LoaiKhoanThu SET ThuTuGachNo = 5 WHERE MaLKT = 'LKT_DIENNUOC';

-- 4. Nạp lại tiền quỹ seed mà V6 đã bỏ (chỉ phiếu có đợt quỹ khớp ngày)
--    TT20261010_01 (10/10) góp 100.000 vào đợt bão lũ (05/10 đến 31/10)
INSERT INTO DongGop (MaDT, MaHGD, SoTien, MaTT)
VALUES ('DT_QUY_BAO25', 'HGD001', 100000.00, 'TT20261010_01');
UPDATE ThanhToan SET SoTien = SoTien + 100000.00 WHERE MaTT = 'TT20261010_01';
