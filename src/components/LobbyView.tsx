import type { RefObject } from 'react';
import {
  Camera,
  Globe,
  MessageSquare,
  Mic,
  MicOff,
  Plus,
  SwitchCamera,
  Video,
  VideoOff,
  X
} from 'lucide-react';
import { COUNTRIES, TRENDING_INTERESTS } from '../constants/chat';
import type { ChatMode } from '../types/chat';
import type { CameraFacing } from '../hooks/useMediaStream';

interface LobbyViewProps {
  chatMode: ChatMode;
  onChatModeChange: (mode: ChatMode) => void;
  interests: string[];
  interestInput: string;
  onInterestInputChange: (val: string) => void;
  onAddInterest: (raw: string) => void;
  onRemoveInterest: (tag: string) => void;
  selectedCountry: string;
  onCountryChange: (code: string) => void;
  ageConfirmed: boolean;
  onAgeConfirmedChange: (checked: boolean) => void;
  onOpenSafety: () => void;
  onStartMatch: () => void;
  cameraActive: boolean;
  cameraError: string | null;
  micEnabled: boolean;
  camEnabled: boolean;
  mirrorVideo: boolean;
  facingMode: CameraFacing;
  switchingCamera: boolean;
  lobbyVideoRef: RefObject<HTMLVideoElement | null>;
  onEnableCamera: () => void;
  onSwitchCamera: () => void;
  onStopCamera: () => void;
  onToggleMic: () => void;
  onToggleCam: () => void;
}

export function LobbyView({
  chatMode,
  onChatModeChange,
  interests,
  interestInput,
  onInterestInputChange,
  onAddInterest,
  onRemoveInterest,
  selectedCountry,
  onCountryChange,
  ageConfirmed,
  onAgeConfirmedChange,
  onOpenSafety,
  onStartMatch,
  cameraActive,
  cameraError,
  micEnabled,
  camEnabled,
  mirrorVideo,
  facingMode,
  switchingCamera,
  lobbyVideoRef,
  onEnableCamera,
  onSwitchCamera,
  onStopCamera,
  onToggleMic,
  onToggleCam
}: LobbyViewProps) {
  return (
    <div className="max-w-6xl w-full mx-auto px-3 sm:px-6 py-3 sm:py-12 flex-1 flex flex-col justify-center">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-center">
        {/* Left Column: Hero & Matchmaking Card */}
        <div className="lg:col-span-7 space-y-3 sm:space-y-6 order-2 lg:order-1">
          <div className="space-y-1.5 sm:space-y-3 text-center sm:text-left">
            <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full liquid-pill text-xs font-medium text-zinc-200">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0A84FF]" />
              <span>Instant 1-on-1 Video &amp; Text</span>
            </div>
            <h1 className="text-2xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.08]">
              Meet someone new,{' '}
              <span className="text-zinc-400">instantly.</span>
            </h1>
            <p className="hidden sm:block text-zinc-400 text-sm sm:text-base max-w-xl leading-relaxed">
              Match face-to-face or over text with people who share your interests. Clean, private,
              and built for effortless conversations.
            </p>
          </div>

          {/* Matchmaking Liquid Glass Card */}
          <div className="rounded-[24px] sm:rounded-[28px] liquid-glass p-4 sm:p-6 space-y-3.5 sm:space-y-5">
            {/* iOS Segmented Pill Toggle */}
            <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-full bg-black/35 border border-white/[0.1]">
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full text-xs sm:text-sm font-medium text-zinc-500 cursor-not-allowed opacity-75"
              >
                <Video className="w-4 h-4 shrink-0" />
                <span>Video</span>
                <span className="px-1.5 py-0.5 rounded-full bg-white/[0.08] border border-white/[0.1] text-[10px] font-semibold text-zinc-300">
                  Coming Soon
                </span>
              </button>
              <button
                type="button"
                onClick={() => onChatModeChange('text')}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-sm font-medium transition-all ${
                  chatMode === 'text'
                    ? 'bg-white text-[#0b0d12] shadow-md'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                <span>Text Only</span>
              </button>
            </div>

            {/* Interests Tag Input (Desktop / Tablet only so mobile stays compact) */}
            <div className="hidden sm:block space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="interest-input"
                  className="text-xs font-medium tracking-wide text-zinc-400"
                >
                  Shared Interests (Optional)
                </label>
                <span className="text-xs text-zinc-500">{interests.length}/8</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-2xl bg-black/30 border border-white/[0.1] focus-within:border-[#0A84FF]/70 transition-colors">
                {interests.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white/[0.12] text-white border border-white/[0.16]"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => onRemoveInterest(tag)}
                      aria-label={`Remove ${tag}`}
                      className="text-zinc-300 hover:text-white transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <input
                  id="interest-input"
                  type="text"
                  value={interestInput}
                  onChange={(e) => onInterestInputChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      onAddInterest(interestInput);
                    }
                  }}
                  placeholder={
                    interests.length === 0 ? 'Add topics like coding, music...' : 'Add topic...'
                  }
                  className="flex-1 min-w-[120px] bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none px-1 py-1"
                />
                {interestInput.trim() && (
                  <button
                    type="button"
                    onClick={() => onAddInterest(interestInput)}
                    className="p-1.5 rounded-full bg-[#0A84FF] hover:bg-[#1a8eff] text-white transition-colors"
                    aria-label="Add interest"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Trending chips */}
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {TRENDING_INTERESTS.filter(
                  (t) => !interests.some((i) => i.toLowerCase() === t.toLowerCase())
                )
                  .slice(0, 6)
                  .map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => onAddInterest(topic)}
                      className="px-3 py-1 rounded-full text-xs text-zinc-300 bg-white/[0.05] hover:bg-white/[0.12] hover:text-white border border-white/[0.1] transition-colors"
                    >
                      + {topic}
                    </button>
                  ))}
              </div>
            </div>

            {/* Region Filter & Consent */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="space-y-1.5">
                <label
                  htmlFor="country-select"
                  className="text-xs font-medium tracking-wide text-zinc-400 flex items-center gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5 text-[#0A84FF]" />
                  Region
                </label>
                <select
                  id="country-select"
                  value={selectedCountry}
                  onChange={(e) => onCountryChange(e.target.value)}
                  className="w-full rounded-2xl bg-black/35 border border-white/[0.12] px-3.5 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-[#0A84FF]/70"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code} className="bg-zinc-900 text-zinc-100">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 sm:pt-5">
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={ageConfirmed}
                    onChange={(e) => onAgeConfirmedChange(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-white/25 bg-black/40 accent-[#0A84FF]"
                  />
                  <span className="text-xs text-zinc-400 leading-snug">
                    I confirm I am <strong className="text-zinc-200">18+</strong> and agree to the{' '}
                    <button
                      type="button"
                      onClick={onOpenSafety}
                      className="text-[#0A84FF] hover:underline"
                    >
                      Community Rules
                    </button>
                    .
                  </span>
                </label>
              </div>
            </div>

            {/* Primary Apple-style CTA */}
            <button
              type="button"
              onClick={onStartMatch}
              className="w-full py-3.5 px-6 rounded-full font-semibold text-sm sm:text-base text-white bg-[#0A84FF] hover:bg-[#1a8eff] active:scale-[0.99] transition-all shadow-[0_12px_32px_rgba(10,132,255,0.35)] flex items-center justify-center gap-2.5"
            >
              {chatMode === 'video' ? (
                <>
                  <Video className="w-5 h-5" />
                  <span>Start Video Chat</span>
                </>
              ) : (
                <>
                  <MessageSquare className="w-5 h-5" />
                  <span>Start Text Chat</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Live Camera Check (hidden on mobile when Text Only is selected) */}
        <div
          className={`lg:col-span-5 space-y-4 order-1 lg:order-2 ${
            chatMode === 'text' ? 'hidden lg:block' : ''
          }`}
        >
          <div className="rounded-[24px] sm:rounded-[28px] liquid-glass overflow-hidden">
            <div className="relative min-h-[230px] sm:min-h-0 sm:aspect-[4/3] bg-zinc-950/80 flex items-center justify-center overflow-hidden">
              {cameraActive && camEnabled ? (
                <video
                  ref={lobbyVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${
                    mirrorVideo && facingMode === 'user' ? 'scale-x-[-1]' : ''
                  }`}
                />
              ) : (
                <div className="text-center px-5 pt-10 pb-16 sm:py-0 space-y-2.5 sm:space-y-3">
                  <div className="w-11 h-11 sm:w-16 sm:h-16 mx-auto rounded-2xl liquid-pill flex items-center justify-center">
                    <Camera className="w-5 h-5 sm:w-7 sm:h-7 text-zinc-200" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs sm:text-sm font-medium text-zinc-100">
                      {cameraActive ? 'Camera paused' : 'Check your camera & mic'}
                    </p>
                    <p className="text-[11px] sm:text-xs text-zinc-400 max-w-xs mx-auto">
                      {cameraError ||
                        'Preview how you look before jumping into a live video match.'}
                    </p>
                  </div>
                  {!cameraActive && (
                    <button
                      type="button"
                      onClick={onEnableCamera}
                      className="inline-flex items-center gap-2 px-4 py-1.5 sm:py-2 rounded-full liquid-pill hover:bg-white/[0.16] text-xs font-medium text-white transition-colors"
                    >
                      <Video className="w-3.5 h-3.5 text-[#0A84FF]" />
                      Enable Camera Preview
                    </button>
                  )}
                </div>
              )}

              {/* Top floating status pill */}
              <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1 rounded-full liquid-glass-dark text-[11px] text-zinc-200">
                <span
                  className={`w-2 h-2 rounded-full ${
                    cameraActive ? 'bg-[#30D158]' : 'bg-zinc-500'
                  }`}
                />
                <span>{cameraActive ? 'Camera Live' : 'Standby'}</span>
              </div>

              {/* Floating pre-call pill controls */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-2.5 py-1.5 rounded-full liquid-glass-dark">
                <button
                  type="button"
                  onClick={onToggleMic}
                  aria-label={micEnabled ? 'Mute mic' : 'Unmute mic'}
                  className={`p-2.5 rounded-full transition-colors ${
                    micEnabled
                      ? 'bg-white/[0.1] text-white hover:bg-white/[0.18]'
                      : 'bg-[#FF453A] text-white'
                  }`}
                >
                  {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={cameraActive ? onToggleCam : onEnableCamera}
                  aria-label={camEnabled ? 'Turn off camera' : 'Turn on camera'}
                  className={`p-2.5 rounded-full transition-colors ${
                    camEnabled && cameraActive
                      ? 'bg-white/[0.1] text-white hover:bg-white/[0.18]'
                      : 'bg-white/[0.06] text-zinc-300 hover:bg-white/[0.14]'
                  }`}
                >
                  {camEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                </button>
                {cameraActive && (
                  <>
                    <button
                      type="button"
                      onClick={onSwitchCamera}
                      disabled={switchingCamera}
                      aria-label="Switch front or back camera"
                      title={
                        facingMode === 'user' ? 'Switch to Back Camera' : 'Switch to Front Camera'
                      }
                      className={`p-2.5 rounded-full transition-colors disabled:opacity-50 ${
                        facingMode === 'environment'
                          ? 'bg-[#0A84FF]/30 text-[#64D2FF] border border-[#0A84FF]/50'
                          : 'bg-white/[0.1] text-white hover:bg-white/[0.18]'
                      }`}
                    >
                      <SwitchCamera className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onStopCamera}
                      className="px-3 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-xs font-medium text-zinc-200 transition-colors"
                    >
                      Stop
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Clean Feature Strip (Desktop / Tablet) */}
            <div className="hidden sm:grid p-4 grid-cols-3 gap-2 border-t border-white/[0.1] bg-black/20 text-center">
              <div className="hidden sm:block space-y-0.5">
                <p className="text-xs font-semibold text-white">Esc to Skip</p>
                <p className="text-[11px] text-zinc-400">Fast rematch</p>
              </div>
              <div className="space-y-0.5 sm:border-x border-white/[0.1]">
                <p className="text-xs font-semibold text-white">Blur Shield</p>
                <p className="text-[11px] text-zinc-400">1-tap privacy</p>
              </div>
              <div className="space-y-0.5 border-l sm:border-l-0 border-white/[0.1]">
                <p className="text-xs font-semibold text-white">HD WebRTC</p>
                <p className="text-[11px] text-zinc-400">Low latency</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
