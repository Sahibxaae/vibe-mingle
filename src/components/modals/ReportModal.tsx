import { ShieldAlert, X } from 'lucide-react';
import { REPORT_REASONS } from '../../constants/chat';

interface ReportModalProps {
  open: boolean;
  reason: string;
  notes: string;
  onReasonChange: (reason: string) => void;
  onNotesChange: (notes: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export function ReportModal({
  open,
  reason,
  notes,
  onReasonChange,
  onNotesChange,
  onClose,
  onSubmit
}: ReportModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[28px] liquid-glass-dark p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#FF453A]" />
            Report &amp; Skip Match
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-zinc-300 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          {REPORT_REASONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onReasonChange(item)}
              className={`w-full text-left px-3.5 py-2.5 rounded-2xl text-sm border transition-colors ${
                reason === item
                  ? 'bg-[#FF453A]/20 border-[#FF453A]/60 text-white'
                  : 'bg-white/[0.05] border-white/[0.1] text-zinc-300 hover:bg-white/[0.1]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <textarea
          rows={2}
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="Optional details for moderation..."
          className="w-full rounded-2xl bg-black/35 border border-white/[0.14] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF453A]/60"
        />

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-full bg-white/[0.1] hover:bg-white/[0.18] text-sm font-medium text-zinc-200 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSubmit}
            className="flex-1 py-2.5 rounded-full bg-[#FF453A] hover:bg-[#ff5a50] text-sm font-semibold text-white transition-colors"
          >
            Report &amp; Skip
          </button>
        </div>
      </div>
    </div>
  );
}
