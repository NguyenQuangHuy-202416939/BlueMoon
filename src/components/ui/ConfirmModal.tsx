interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  variant = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  const confirmBtnClass =
    variant === 'danger'
      ? 'bg-[#BE314F] hover:bg-[#A32641] focus:ring-[#BE314F]'
      : variant === 'warning'
        ? 'bg-[#C9A25B] text-[#092E2F] hover:bg-[#B28B44] focus:ring-[#C9A25B]'
        : 'bg-[#0B3B3C] hover:bg-[#124E4F] focus:ring-[#0B3B3C]';

  const iconBgClass =
    variant === 'danger'
      ? 'bg-[#FBECEF] text-[#BE314F] border border-[#F1C4CC]'
      : variant === 'warning'
        ? 'bg-[#FDF4E3] text-[#8F6820] border border-[#F2D69E]'
        : 'bg-[#E6F4EE] text-[#0B5A48] border border-[#B3DEC9]';

  const confirmTextColor = variant === 'warning' ? 'text-[#092E2F]' : 'text-white';

  return (
    <div className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-stone-950/55 backdrop-blur-[2px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in w-full max-w-md rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] p-6 space-y-5"
      >
        <div className="flex items-start gap-4">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconBgClass}`}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
              />
            </svg>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-[#1C1917]">{title}</h3>
            <p className="text-sm text-[#57534E] leading-relaxed">{description}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-xl border border-[#D8CFC0] bg-white px-4 py-2 text-sm font-medium text-[#44403C] hover:bg-[#F2EDE4] disabled:opacity-50 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`rounded-xl px-4 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-60 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] ${confirmTextColor} ${confirmBtnClass}`}
          >
            {loading ? 'Đang xử lý...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
