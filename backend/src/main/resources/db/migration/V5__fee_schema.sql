-- V5: Chuẩn bị module Khoản thu (fee).
-- 1. LoaiKhoanThu: thêm trạng thái để ngừng dùng thay vì xóa cứng.
-- 2. DotThu: phân biệt đợt thu phí tháng / đợt đóng góp; tách Tháng, Năm thành cột số.
-- 3. ThongBaoThu: mỗi hộ chỉ có 1 thông báo trong 1 đợt (chặn tạo trùng ở tầng DB).

ALTER TABLE LoaiKhoanThu
  ADD COLUMN TrangThai VARCHAR(20) NOT NULL DEFAULT 'HOAT_DONG';

ALTER TABLE DotThu
  ADD COLUMN LoaiDot VARCHAR(20) NOT NULL DEFAULT 'THU_PHI_THANG',
  ADD COLUMN MaLKT   VARCHAR(20) NULL,
  ADD COLUMN Thang   INT NULL,
  ADD COLUMN Nam     INT NULL;

-- Vá dữ liệu cũ: KyThu dạng "MM/YYYY" là đợt phí tháng, còn lại (vd "Đợt 1/2026") là đóng góp
UPDATE DotThu SET LoaiDot = 'DONG_GOP'
 WHERE KyThu NOT REGEXP '^[0-9]{2}/[0-9]{4}$';

UPDATE DotThu
   SET Thang = CAST(SUBSTRING_INDEX(KyThu, '/', 1)  AS UNSIGNED),
       Nam   = CAST(SUBSTRING_INDEX(KyThu, '/', -1) AS UNSIGNED)
 WHERE LoaiDot = 'THU_PHI_THANG';

ALTER TABLE DotThu
  ADD CONSTRAINT FK_DT_LKT FOREIGN KEY (MaLKT) REFERENCES LoaiKhoanThu(MaLKT),
  ADD CONSTRAINT UQ_DotThu_Ky UNIQUE (LoaiDot, Nam, Thang);
-- Đợt DONG_GOP có Nam/Thang = NULL nên không bị UNIQUE chặn (MySQL cho nhiều NULL).

ALTER TABLE ThongBaoThu
  ADD CONSTRAINT UQ_ThongBaoThu_DotHo UNIQUE (MaDT, MaHGD);