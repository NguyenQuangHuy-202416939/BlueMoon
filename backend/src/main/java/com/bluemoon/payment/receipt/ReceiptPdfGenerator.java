package com.bluemoon.payment.receipt;

import com.bluemoon.payment.dto.ReceiptData;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/** Vẽ phiếu thu PDF (khổ A5), nhúng font Roboto để có tiếng Việt. */
public final class ReceiptPdfGenerator {

    private static final String FONT_REGULAR = "/fonts/Roboto-Regular.ttf";
    private static final String FONT_BOLD = "/fonts/Roboto-Bold.ttf";
    private static final DateTimeFormatter NGAY = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private ReceiptPdfGenerator() {}

    public static byte[] generate(ReceiptData d) {
        try {
            BaseFont regular = loadFont(FONT_REGULAR);
            BaseFont bold = loadFont(FONT_BOLD);
            Font fNormal = new Font(regular, 10);
            Font fBold = new Font(bold, 10);
            Font fTitle = new Font(bold, 16);
            Font fHeader = new Font(bold, 12);
            Font fSmall = new Font(regular, 9);

            ByteArrayOutputStream out = new ByteArrayOutputStream();
            Document doc = new Document(PageSize.A5, 30, 30, 30, 30);
            PdfWriter.getInstance(doc, out);
            doc.open();

            // Tiêu đề
            doc.add(centered("BAN QUẢN TRỊ CHUNG CƯ BLUEMOON", fHeader, 2));
            doc.add(centered("PHIẾU THU", fTitle, 8));
            doc.add(line("Mã phiếu: ", d.maTT(), fBold, fNormal));
            doc.add(line("Ngày thu: ", d.ngayNop() == null ? "" : d.ngayNop().format(NGAY), fBold, fNormal));
            doc.add(line("Hộ: ", nz(d.tenHo()) + " (căn " + nz(d.soCanHo()) + ")", fBold, fNormal));
            doc.add(line("Chủ hộ: ", d.tenChuHo() == null ? "Không có thông tin"
                    : d.tenChuHo() + (d.soDienThoaiChuHo() == null ? "" : " - " + d.soDienThoaiChuHo()), fBold, fNormal));
            doc.add(line("Hình thức: ", hinhThuc(d.hinhThucTT()), fBold, fNormal));
            doc.add(new Paragraph(" ", fSmall));

            // Bảng phí đã thu (#27: hiển thị chi tiết biển số xe & dịch vụ thu hộ)
            if (!d.cacDong().isEmpty()) {
                doc.add(new Paragraph("Các khoản phí đã thu", fBold));
                PdfPTable t = new PdfPTable(new float[] {1.8f, 5.4f, 2.8f});
                t.setWidthPercentage(100);
                t.setSpacingBefore(4);
                t.addCell(cell("Kỳ", fBold, Element.ALIGN_LEFT, Rectangle.BOX));
                t.addCell(cell("Khoản thu / Chi tiết", fBold, Element.ALIGN_LEFT, Rectangle.BOX));
                t.addCell(cell("Số tiền", fBold, Element.ALIGN_RIGHT, Rectangle.BOX));
                for (ReceiptData.Line l : d.cacDong()) {
                    t.addCell(cell(nz(l.kyThu()), fNormal, Element.ALIGN_LEFT, Rectangle.BOX));
                    t.addCell(cell(formatLineLabel(l), fNormal, Element.ALIGN_LEFT, Rectangle.BOX));
                    t.addCell(cell(tien(l.soTien()), fNormal, Element.ALIGN_RIGHT, Rectangle.BOX));
                }
                doc.add(t);
                doc.add(new Paragraph(" ", fSmall));
            }

            // Bảng đóng góp tự nguyện
            if (!d.dongGop().isEmpty()) {
                doc.add(new Paragraph("Đóng góp tự nguyện", fBold));
                PdfPTable t = new PdfPTable(new float[] {7f, 3f});
                t.setWidthPercentage(100);
                t.setSpacingBefore(4);
                t.addCell(cell("Đợt", fBold, Element.ALIGN_LEFT, Rectangle.BOX));
                t.addCell(cell("Số tiền", fBold, Element.ALIGN_RIGHT, Rectangle.BOX));
                for (ReceiptData.Gop g : d.dongGop()) {
                    t.addCell(cell(nz(g.tenDotThu()), fNormal, Element.ALIGN_LEFT, Rectangle.BOX));
                    t.addCell(cell(tien(g.soTien()), fNormal, Element.ALIGN_RIGHT, Rectangle.BOX));
                }
                doc.add(t);
                doc.add(new Paragraph(" ", fSmall));
            }

            // Tổng kết (tách rõ phí BQT và tiền thu hộ nếu phiếu có khoản thu hộ)
            BigDecimal tongThuHo = d.cacDong().stream()
                    .filter(ReceiptData.Line::laThuHo)
                    .map(l -> l.soTien() == null ? BigDecimal.ZERO : l.soTien())
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal tongPhiBqt = (d.tongPhi() == null ? BigDecimal.ZERO : d.tongPhi()).subtract(tongThuHo);

            PdfPTable tong = new PdfPTable(new float[] {7f, 3f});
            tong.setWidthPercentage(100);
            if (tongThuHo.signum() > 0) {
                tong.addCell(cell("Phí quản lý, dịch vụ & gửi xe (BQT)", fNormal, Element.ALIGN_LEFT, Rectangle.NO_BORDER));
                tong.addCell(cell(tien(tongPhiBqt), fNormal, Element.ALIGN_RIGHT, Rectangle.NO_BORDER));
                tong.addCell(cell("Tiền thu hộ dịch vụ (điện, nước, internet)", fNormal, Element.ALIGN_LEFT, Rectangle.NO_BORDER));
                tong.addCell(cell(tien(tongThuHo), fNormal, Element.ALIGN_RIGHT, Rectangle.NO_BORDER));
            } else {
                tong.addCell(cell("Tiền phí", fNormal, Element.ALIGN_LEFT, Rectangle.NO_BORDER));
                tong.addCell(cell(tien(d.tongPhi()), fNormal, Element.ALIGN_RIGHT, Rectangle.NO_BORDER));
            }
            tong.addCell(cell("Tiền đóng góp", fNormal, Element.ALIGN_LEFT, Rectangle.NO_BORDER));
            tong.addCell(cell(tien(d.tongGop()), fNormal, Element.ALIGN_RIGHT, Rectangle.NO_BORDER));
            tong.addCell(cell("TỔNG THỰC NHẬN", fBold, Element.ALIGN_LEFT, Rectangle.TOP));
            tong.addCell(cell(tien(d.soTien()), fBold, Element.ALIGN_RIGHT, Rectangle.TOP));
            tong.addCell(cell("Còn nợ sau lần thu này", fNormal, Element.ALIGN_LEFT, Rectangle.NO_BORDER));
            tong.addCell(cell(d.noConLaiSauThu() == null ? "Không có số liệu" : tien(d.noConLaiSauThu()),
                    fNormal, Element.ALIGN_RIGHT, Rectangle.NO_BORDER));
            doc.add(tong);

            if (d.ghiChu() != null && !d.ghiChu().isBlank()) {
                doc.add(new Paragraph(" ", fSmall));
                doc.add(line("Ghi chú: ", d.ghiChu(), fBold, fNormal));
            }

            // Chữ ký
            doc.add(new Paragraph(" ", fNormal));
            PdfPTable ky = new PdfPTable(2);
            ky.setWidthPercentage(100);
            ky.setSpacingBefore(10);
            ky.addCell(cell("Người nộp tiền\n(Ký, ghi rõ họ tên)", fSmall, Element.ALIGN_CENTER, Rectangle.NO_BORDER));
            ky.addCell(cell("Người thu tiền\n(Ký, ghi rõ họ tên)", fSmall, Element.ALIGN_CENTER, Rectangle.NO_BORDER));
            PdfPCell trong = cell("\n\n", fNormal, Element.ALIGN_CENTER, Rectangle.NO_BORDER);
            ky.addCell(trong);
            ky.addCell(trong);
            ky.addCell(cell("", fNormal, Element.ALIGN_CENTER, Rectangle.NO_BORDER));
            ky.addCell(cell(nz(d.tenNguoiThu()), fBold, Element.ALIGN_CENTER, Rectangle.NO_BORDER));
            doc.add(ky);

            doc.close();
            return out.toByteArray();
        } catch (DocumentException | IOException e) {
            throw new IllegalStateException("Không tạo được phiếu thu PDF", e);
        }
    }

    private static BaseFont loadFont(String path) throws IOException, DocumentException {
        try (InputStream in = ReceiptPdfGenerator.class.getResourceAsStream(path)) {
            if (in == null) {
                throw new IOException("Thiếu file font " + path + " trong src/main/resources/fonts");
            }
            return BaseFont.createFont(path, BaseFont.IDENTITY_H, BaseFont.EMBEDDED, true, in.readAllBytes(), null);
        }
    }

    private static Paragraph centered(String text, Font f, float spaceAfter) {
        Paragraph p = new Paragraph(text, f);
        p.setAlignment(Element.ALIGN_CENTER);
        p.setSpacingAfter(spaceAfter);
        return p;
    }

    private static Paragraph line(String label, String value, Font fLabel, Font fValue) {
        Paragraph p = new Paragraph();
        p.add(new Phrase(label, fLabel));
        p.add(new Phrase(nz(value), fValue));
        return p;
    }

    private static PdfPCell cell(String text, Font f, int align, int border) {
        PdfPCell c = new PdfPCell(new Phrase(text, f));
        c.setHorizontalAlignment(align);
        c.setBorder(border);
        c.setPadding(4);
        return c;
    }

    /** 1.100.000 đ */
    static String tien(BigDecimal v) {
        DecimalFormat df = new DecimalFormat("#,##0", DecimalFormatSymbols.getInstance(Locale.of("vi", "VN")));
        return df.format(v == null ? BigDecimal.ZERO : v) + " đ";
    }

    private static String hinhThuc(String v) {
        if ("TIEN_MAT".equals(v)) return "Tiền mặt";
        if ("CHUYEN_KHOAN".equals(v)) return "Chuyển khoản";
        return nz(v);
    }

    static String formatLineLabel(ReceiptData.Line l) {
        StringBuilder sb = new StringBuilder(nz(l.tenKhoan()));
        if (l.bienSoXe() != null && !l.bienSoXe().isBlank()) {
            sb.append(" - BS: ").append(l.bienSoXe().trim());
            if (l.chiTiet() != null && !l.chiTiet().isBlank()) {
                sb.append(" (").append(l.chiTiet().trim()).append(")");
            }
        } else if (l.laThuHo()) {
            String lower = sb.toString().toLowerCase(Locale.ROOT);
            if (!lower.contains("thu hộ") && !lower.contains("thu ho")) {
                sb.append(" (Thu hộ)");
            }
            if (l.chiTiet() != null && !l.chiTiet().isBlank()
                    && !l.chiTiet().equalsIgnoreCase(nz(l.tenKhoan()))) {
                sb.append(" - ").append(l.chiTiet().trim());
            }
        }
        return sb.toString();
    }

    private static String nz(String s) {
        return s == null ? "" : s;
    }
}