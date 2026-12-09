package com.bluemoon.fee.service;

import com.bluemoon.fee.entity.LoaiKhoanThu;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;

@Service
public class PriceService {
    /** Hôm nay trả đơn giá mặc định. Sau này thêm bảng giá theo loại căn thì chỉ sửa hàm này. */
    public BigDecimal getDonGia(LoaiKhoanThu loai, String loaiCanHo) {
        return loai.getDonGia();
    }
}