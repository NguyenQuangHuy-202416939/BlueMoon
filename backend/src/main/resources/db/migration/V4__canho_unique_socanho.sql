-- V4: Ràng buộc duy nhất cho số căn hộ và bổ sung chỉ mục tìm kiếm nhân khẩu.
-- 1. Ngăn tạo trùng số căn hộ (SoCanHo) ở tầng DB, khớp với kiểm tra nghiệp vụ ở CanHoService.
-- 2. Bổ sung index trên NhanKhau(HoTen) và NhanKhau(SoDienThoai) để tăng tốc tìm kiếm cư dân.

ALTER TABLE CanHo ADD CONSTRAINT UQ_CanHo_SoCanHo UNIQUE (SoCanHo);
CREATE INDEX IDX_NhanKhau_HoTen ON NhanKhau (HoTen);
CREATE INDEX IDX_NhanKhau_SoDienThoai ON NhanKhau (SoDienThoai);
