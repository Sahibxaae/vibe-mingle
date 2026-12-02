import { CheckCircle2 } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full liquid-glass-dark text-xs sm:text-sm text-white flex items-center gap-2">
      <CheckCircle2 className="w-4 h-4 text-[#0A84FF] shrink-0" />
      <span>{message}</span>
    </div>
  );
}
