import {
  EyeOff,
  FlipHorizontal2,
  Keyboard,
  Settings,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import type { AppSettings } from '../../types/chat';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  onToggleSetting: (key: keyof AppSettings) => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  settings,
  onToggleSetting,
  onClose
}: SettingsModalProps) {
  if (!open) return null;

  const items = [
    {
      key: 'instantSkip' as const,
      label: 'Instant Skip (1-click / 1-Esc)',
      desc: 'Skip immediately without double-confirming.',
      icon: Keyboard
    },
    {
      key: 'autoBlurNewMatch' as const,
      label: 'Auto-Blur New Matches',
      desc: 'Keep incoming video blurred until you tap Reveal.',
      icon: EyeOff
    },
    {
      key: 'soundEnabled' as const,
      label: 'Match & Message Chimes',
      desc: 'Play subtle audio cues on match and messages.',
      icon: settings.soundEnabled ? Volume2 : VolumeX
    },
    {
      key: 'mirrorVideo' as const,
      label: 'Mirror Self-View Camera',
      desc: 'Flip your front camera preview horizontally.',
      icon: FlipHorizontal2
    }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[28px] liquid-glass-dark p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#0A84FF]" />
            Preferences
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-zinc-300 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {items.map((item) => {
            const Icon = item.icon;
            const active = settings[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onToggleSetting(item.key)}
                className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-left transition-colors"
              >
                <div className="flex items-start gap-3">
                  <Icon className="w-4 h-4 text-[#0A84FF] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-white">{item.label}</p>
                    <p className="text-xs text-zinc-400">{item.desc}</p>
                  </div>
                </div>
                <div
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                    active ? 'bg-[#30D158]' : 'bg-white/[0.18]'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      active ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-full bg-white/[0.12] hover:bg-white/[0.2] text-sm font-semibold text-white transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
}
