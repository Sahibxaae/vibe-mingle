import { Sparkles } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-zinc-900/95 border border-white/15 text-xs sm:text-sm text-white shadow-2xl backdrop-blur-xl flex items-center gap-2">
      <Sparkles className="w-4 h-4 text-violet-400 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
