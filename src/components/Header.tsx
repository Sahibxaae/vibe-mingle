import { Settings, Shield, Video } from 'lucide-react';

interface HeaderProps {
  cameraActive: boolean;
  socketConnected: boolean;
  onlineCount: number;
  onLogoClick: () => void;
  onOpenSafety: () => void;
  onOpenSettings: () => void;
}

export function Header({
  cameraActive,
  socketConnected,
  onlineCount,
  onLogoClick,
  onOpenSafety,
  onOpenSettings
}: HeaderProps) {
  return (
    <header className="relative z-20 px-3 sm:px-6 pt-3">
      <div className="max-w-7xl mx-auto px-4 sm:px-5 h-14 rounded-full liquid-glass flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onLogoClick}
          className="flex items-center gap-2.5 group focus:outline-none"
        >
          <div className="w-8 h-8 rounded-full bg-white/95 text-[#0b0d12] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
            <Video className="w-4 h-4 fill-current" />
          </div>
          <div className="text-left flex items-center gap-2">
            <span className="font-semibold text-[16px] tracking-tight text-white">
              VibeMingle
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.12] text-xs text-zinc-200">
            <span
              className={`w-2 h-2 rounded-full ${
                socketConnected ? 'bg-[#30D158]' : 'bg-[#FFD60A]'
              }`}
            />
            <span>
              {socketConnected
                ? `${onlineCount} Online`
                : cameraActive
                  ? 'Camera Ready'
                  : 'Preview Mode'}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenSafety}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/[0.12] text-xs sm:text-sm font-medium text-zinc-100 transition-colors"
          >
            <Shield className="w-3.5 h-3.5 text-[#30D158]" />
            <span className="hidden sm:inline">Safety</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open Settings"
            className="p-2 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/[0.12] text-zinc-100 transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
