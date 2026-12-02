import { Check, Info, Shield, X } from 'lucide-react';

interface SafetyModalProps {
  open: boolean;
  onClose: () => void;
}

export function SafetyModal({ open, onClose }: SafetyModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[28px] liquid-glass-dark p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#30D158]" />
            Safety &amp; Community Rules
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-zinc-300 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="space-y-3 text-sm text-zinc-200">
          <li className="flex items-start gap-2.5">
            <Check className="w-4 h-4 text-[#30D158] mt-0.5 shrink-0" />
            <span>Strictly 18+ only. Respect every person you match with.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <Check className="w-4 h-4 text-[#30D158] mt-0.5 shrink-0" />
            <span>Never share personal info, phone numbers, or financial details.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <Check className="w-4 h-4 text-[#30D158] mt-0.5 shrink-0" />
            <span>Use the Blur Shield or Report button anytime you feel uncomfortable.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#0A84FF] mt-0.5 shrink-0" />
            <span>No account required—sessions stay anonymous by default.</span>
          </li>
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-full bg-[#30D158] hover:bg-[#3be065] text-sm font-semibold text-[#0b0d12] transition-colors"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
