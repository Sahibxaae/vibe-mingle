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
      desc: 'Flip your local preview horizontally.',
      icon: FlipHorizontal2
    }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-zinc-900 border border-white/10 p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-violet-400" />
            Chat Preferences
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/10 text-zinc-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          {items.map((item) => {
            const Icon = item.icon;
            const active = settings[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onToggleSetting(item.key)}
                className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.07] text-left transition-colors"
              >
                <div className="flex items-start gap-3">
                  <Icon className="w-4 h-4 text-violet-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-white">{item.label}</p>
                    <p className="text-xs text-zinc-400">{item.desc}</p>
                  </div>
                </div>
                <div
                  className={`w-10 h-6 rounded-full p-1 transition-colors shrink-0 ${
                    active ? 'bg-violet-600' : 'bg-zinc-700'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                      active ? 'translate-x-4' : 'translate-x-0'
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
          className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium text-white transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
}
