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
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-zinc-900 border border-white/10 p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-400" />
            Report &amp; Skip Match
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/10 text-zinc-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          {REPORT_REASONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onReasonChange(item)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm border transition-colors ${
                reason === item
                  ? 'bg-rose-500/15 border-rose-500/50 text-rose-200'
                  : 'bg-white/[0.03] border-white/[0.07] text-zinc-300 hover:bg-white/[0.06]'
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
          className="w-full rounded-xl bg-black/40 border border-white/10 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500/50"
        />

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium text-zinc-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSubmit}
            className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white"
          >
            Report &amp; Skip
          </button>
        </div>
      </div>
    </div>
  );
}
