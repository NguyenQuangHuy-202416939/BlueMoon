import { useState } from 'react';
import { formatDate, formatVnd } from '../../utils/format';
import { useToast } from '../ui/ToastProvider';

export interface DebtorContactTarget {
  maHGD: string;
  tenHo: string;
  soCanHo: string;
  tenChuHo: string | null;
  soDienThoaiChuHo: string | null;
  emailChuHo?: string | null;
  tongNo: number;
  cacKyNo?: string;
  cacKhoanNo?: string;
  hanNopCuNhat?: string | null;
}

function normalizePhoneForZalo(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '');
  if (digits.startsWith('+84')) {
    return `0${digits.slice(3)}`;
  }
  return digits.replace(/\D/g, '');
}

function buildDefaultReminder(target: DebtorContactTarget): string {
  const recipient = target.tenChuHo ? `Ông/Bà ${target.tenChuHo}` : target.tenHo;
  const periodsText = target.cacKyNo ? ` (các kỳ: ${target.cacKyNo})` : '';
  const feesText = target.cacKhoanNo ? `\nChi tiết các khoản: ${target.cacKhoanNo}.` : '';
  const dueText = target.hanNopCuNhat
    ? ` Hạn nộp cũ nhất: ${formatDate(target.hanNopCuNhat)}.`
    : '';
  return (
    `Kính gửi ${recipient} (Phòng ${target.soCanHo} - Chung cư BlueMoon),\n` +
    `Ban Quản trị xin trân trọng thông báo hộ gia đình hiện còn khoản phí chung cư chưa thanh toán là ${formatVnd(target.tongNo)}${periodsText}.${dueText}${feesText}\n` +
    `Kính mong Quý cư dân sắp xếp thanh toán tại văn phòng BQT hoặc chuyển khoản theo thông báo thu phí. Xin trân trọng cảm ơn!`
  );
}

export function DebtorContactModal({
  target,
  onClose,
}: {
  target: DebtorContactTarget;
  onClose: () => void;
}) {
  const toast = useToast();
  const [message, setMessage] = useState(() => buildDefaultReminder(target));

  const phone = target.soDienThoaiChuHo?.trim() || null;
  const email = target.emailChuHo?.trim() || null;
  const zaloPhone = phone ? normalizePhoneForZalo(phone) : null;
  const emailSubject = `Thông báo nhắc phí chung cư BlueMoon - Phòng ${target.soCanHo}`;

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Đã sao chép ${label}`);
    } catch {
      toast.error('Trình duyệt không cho phép sao chép tự động');
    }
  }

  return (
    <div className="animate-fade-in fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4] shrink-0">
          <div>
            <h3 className="text-base font-bold text-[#092E2F]">
              Liên hệ nhắc nợ · Phòng {target.soCanHo}
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              {target.tenHo} ({target.maHGD}) · Chủ hộ: {target.tenChuHo ?? 'Chưa có thông tin'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="h-8 w-8 rounded-lg text-[#57534E] hover:bg-[#E6DFD3] hover:text-[#092E2F] flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Debt & Contact Summary */}
          <div className="rounded-xl border border-[#F1C4CC] bg-[#FBECEF]/70 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#57534E]">Tổng công nợ hiện tại</div>
              <div className="font-mono text-xl font-bold text-[#BE314F]">
                {formatVnd(target.tongNo)}
              </div>
              {target.cacKyNo && (
                <div className="text-xs text-[#57534E] mt-0.5">
                  Các kỳ còn nợ: <span className="font-mono font-semibold">{target.cacKyNo}</span>
                </div>
              )}
              {target.cacKhoanNo && (
                <div className="text-[11px] text-[#44403C] mt-1 max-w-sm">
                  Khoản nợ: <span className="font-medium">{target.cacKhoanNo}</span>
                </div>
              )}
            </div>
            <div className="text-right text-xs space-y-1">
              <div>
                <span className="text-[#78716C]">SĐT: </span>
                <span className="font-mono font-semibold text-[#1C1917]">{phone ?? 'Chưa có'}</span>
              </div>
              <div>
                <span className="text-[#78716C]">Email: </span>
                <span className="font-mono text-[#1C1917]">{email ?? 'Chưa có'}</span>
              </div>
            </div>
          </div>

          {/* Direct Contact Methods */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#0B3B3C]">
              Phương thức liên lạc nhanh
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {phone ? (
                <a
                  href={`tel:${phone}`}
                  className="flex items-center justify-between rounded-xl border border-[#B3DEC9] bg-[#E6F4EE] hover:bg-[#D5ECDF] px-4 py-2.5 text-sm font-semibold text-[#0B5A48] transition-colors"
                >
                  <span>Gọi điện thoại</span>
                  <span className="font-mono text-xs">{phone}</span>
                </a>
              ) : (
                <div className="rounded-xl border border-[#E2DACB] bg-[#F4EFE6] px-4 py-2.5 text-xs text-[#78716C]">
                  Chưa có số điện thoại để gọi
                </div>
              )}

              {zaloPhone ? (
                <a
                  href={`https://zalo.me/${zaloPhone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-[#C5D3EB] bg-[#EBF0F8] hover:bg-[#DCE5F4] px-4 py-2.5 text-sm font-semibold text-[#1E3A6D] transition-colors"
                >
                  <span>Nhắn tin Zalo</span>
                  <span className="font-mono text-xs">zalo.me ↗</span>
                </a>
              ) : (
                <div className="rounded-xl border border-[#E2DACB] bg-[#F4EFE6] px-4 py-2.5 text-xs text-[#78716C]">
                  Chưa có SĐT để mở Zalo
                </div>
              )}

              {phone ? (
                <a
                  href={`sms:${phone}?body=${encodeURIComponent(message)}`}
                  className="flex items-center justify-between rounded-xl border border-[#F2D69E] bg-[#FDF4E3] hover:bg-[#F9E7C4] px-4 py-2.5 text-sm font-semibold text-[#8F6820] transition-colors"
                >
                  <span>Gửi tin nhắn SMS</span>
                  <span className="text-xs">Kèm nội dung ↗</span>
                </a>
              ) : (
                <div className="rounded-xl border border-[#E2DACB] bg-[#F4EFE6] px-4 py-2.5 text-xs text-[#78716C]">
                  Chưa có SĐT để gửi SMS
                </div>
              )}

              {email ? (
                <a
                  href={`mailto:${email}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(message)}`}
                  className="flex items-center justify-between rounded-xl border border-[#C8DAD4] bg-[#EDF2F0] hover:bg-[#DCE8E4] px-4 py-2.5 text-sm font-semibold text-[#092E2F] transition-colors"
                >
                  <span>Gửi Email nhắc nợ</span>
                  <span className="text-xs truncate max-w-[130px]">{email}</span>
                </a>
              ) : (
                <div className="rounded-xl border border-[#E2DACB] bg-[#F4EFE6] px-4 py-2.5 text-xs text-[#78716C]">
                  Chưa có email chủ hộ
                </div>
              )}
            </div>

            {(phone || email) && (
              <div className="flex flex-wrap gap-2 pt-1">
                {phone && (
                  <button
                    type="button"
                    onClick={() => void copyText(phone, 'số điện thoại')}
                    className="rounded-lg border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-3 py-1.5 text-xs font-medium text-[#44403C] cursor-pointer"
                  >
                    Sao chép SĐT
                  </button>
                )}
                {email && (
                  <button
                    type="button"
                    onClick={() => void copyText(email, 'địa chỉ email')}
                    className="rounded-lg border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-3 py-1.5 text-xs font-medium text-[#44403C] cursor-pointer"
                  >
                    Sao chép Email
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Editable Reminder Message */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#0B3B3C]">
                Mẫu tin nhắn / Email nhắc nợ
              </label>
              <button
                type="button"
                onClick={() => setMessage(buildDefaultReminder(target))}
                className="text-xs font-medium text-[#0B5A48] hover:underline cursor-pointer"
              >
                Khôi phục mẫu mặc định
              </button>
            </div>
            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
            />
          </div>

          <div className="pt-1 flex flex-wrap justify-end gap-2.5">
            <button
              type="button"
              onClick={() => void copyText(message, 'nội dung nhắc nợ')}
              className="rounded-xl border border-[#C9A25B] bg-[#FDF4E3] hover:bg-[#C9A25B] px-4 py-2 text-sm font-semibold text-[#092E2F] cursor-pointer transition-colors"
            >
              Sao chép nội dung nhắc nợ
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[#0B3B3C] hover:bg-[#124E4F] px-5 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
