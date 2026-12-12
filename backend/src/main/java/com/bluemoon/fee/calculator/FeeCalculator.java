package com.bluemoon.fee.calculator;

import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.resident.dto.HoDangOResponse;

import java.math.BigDecimal;
import java.util.List;

public interface FeeCalculator {
    /** Giá trị cột CachTinh mà calculator này xử lý */
    String cachTinh();

    FeeLine tinh(HoDangOResponse ho, BigDecimal donGia);

    /**
     * Mặc định gọi {@link #tinh(HoDangOResponse, BigDecimal)} để trả về 1 dòng.
     * Calculator sinh nhiều dòng (vd THEO_PHUONG_TIEN: mỗi xe đang gửi 1 dòng) override phương thức này.
     */
    default List<FeeLine> tinhNhieu(HoDangOResponse ho, LoaiKhoanThu loai, BigDecimal donGia, DotThu dot) {
        FeeLine single = tinh(ho, donGia);
        return single == null ? List.of() : List.of(single);
    }

    record FeeLine(
            BigDecimal soLuong,
            BigDecimal donGia,
            BigDecimal thanhTien,
            String maPhuongTien,
            String moTaBoSung,
            String moTaTuyChinh
    ) {
        public FeeLine(BigDecimal soLuong, BigDecimal donGia, BigDecimal thanhTien) {
            this(soLuong, donGia, thanhTien, null, null, null);
        }

        public FeeLine(BigDecimal soLuong, BigDecimal donGia, BigDecimal thanhTien,
                       String maPhuongTien, String moTaBoSung) {
            this(soLuong, donGia, thanhTien, maPhuongTien, moTaBoSung, null);
        }
    }
}
