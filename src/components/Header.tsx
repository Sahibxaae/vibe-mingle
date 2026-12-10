import { MessageSquare, Settings, Shield } from 'lucide-react';

interface HeaderProps {
  socketConnected: boolean;
  onlineCount: number;
  onLogoClick: () => void;
  onOpenSafety: () => void;
  onOpenSettings: () => void;
}

export function Header({
  socketConnected,
  onlineCount,
  onLogoClick,
  onOpenSafety,
  onOpenSettings
}: HeaderProps) {
  return (
    <header className="w-full max-w-6xl mx-auto px-3 sm:px-5 pt-2.5 pb-2 flex items-center justify-between gap-3 shrink-0">
      <button
        type="button"
        onClick={onLogoClick}
        className="flex items-center gap-2.5 group focus:outline-none"
      >
        <div className="w-9 h-9 rounded-xl bg-[#7C4DFF] flex items-center justify-center shadow-lg shadow-[#7C4DFF]/25 group-hover:scale-105 transition-transform">
          <MessageSquare className="w-5 h-5 text-white fill-white/15" />
        </div>
        <span className="font-bold text-xl sm:text-2xl tracking-tight text-white">
          vibemingle
        </span>
      </button>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.1] text-xs font-medium text-zinc-200">
          <span
            className={`w-2 h-2 rounded-full ${
              socketConnected ? 'bg-[#22C55E]' : 'bg-amber-400'
            }`}
          />
          <span className="tabular-nums">
            {socketConnected ? `${onlineCount} online` : 'preview'}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenSafety}
          aria-label="Safety rules"
          title="Safety & Rules"
          className="p-2 rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.1] text-zinc-300 hover:text-white transition-colors"
        >
          <Shield className="w-4 h-4 text-[#22C55E]" />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Settings"
          title="Preferences"
          className="p-2 rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.1] text-zinc-300 hover:text-white transition-colors"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
