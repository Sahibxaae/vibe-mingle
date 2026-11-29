import type { RefObject } from 'react';
import {
  Camera,
  Globe,
  MessageSquare,
  Mic,
  MicOff,
  Plus,
  Video,
  VideoOff,
  X,
  Zap
} from 'lucide-react';
import { COUNTRIES, TRENDING_INTERESTS } from '../constants/chat';
import type { ChatMode } from '../types/chat';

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
  lobbyVideoRef: RefObject<HTMLVideoElement | null>;
  onEnableCamera: () => void;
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
  lobbyVideoRef,
  onEnableCamera,
  onStopCamera,
  onToggleMic,
  onToggleCam
}: LobbyViewProps) {
  return (
    <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 flex-1 flex flex-col justify-center">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Column: Hero & Matchmaking Card */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.05] border border-white/[0.08] text-xs font-medium text-cyan-300">
              <Zap className="w-3.5 h-3.5" />
              <span>Zero sign-up • Instant 1-on-1 Video &amp; Text</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1]">
              Meet someone new,{' '}
              <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">
                instantly.
              </span>
            </h1>
            <p className="text-zinc-400 text-sm sm:text-base max-w-xl leading-relaxed">
              Match face-to-face or over text with people who share your exact interests. Clean,
              moderated, and built for effortless conversations.
            </p>
          </div>

          {/* Matchmaking Glass Card */}
          <div className="rounded-3xl bg-zinc-900/65 backdrop-blur-2xl border border-white/[0.09] p-5 sm:p-6 shadow-2xl shadow-black/40 space-y-5">
            {/* Mode Selector */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-black/40 border border-white/[0.06]">
              <button
                type="button"
                onClick={() => onChatModeChange('video')}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-medium transition-all ${
                  chatMode === 'video'
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/25'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Video className="w-4 h-4" />
                <span>Video + Text</span>
              </button>
              <button
                type="button"
                onClick={() => onChatModeChange('text')}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-medium transition-all ${
                  chatMode === 'text'
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/25'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                <span>Text Only</span>
              </button>
            </div>

            {/* Interests Tag Input */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="interest-input"
                  className="text-xs font-semibold uppercase tracking-wider text-zinc-400"
                >
                  Shared Interests (Optional)
                </label>
                <span className="text-xs text-zinc-500">{interests.length}/8</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-2xl bg-black/40 border border-white/[0.08] focus-within:border-violet-500/60 transition-colors">
                {interests.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-violet-500/20 text-violet-200 border border-violet-500/30"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => onRemoveInterest(tag)}
                      aria-label={`Remove ${tag}`}
                      className="hover:text-white transition-colors"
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
                    className="p-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors"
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
                      className="px-2.5 py-1 rounded-full text-xs text-zinc-400 bg-white/[0.03] hover:bg-white/[0.08] hover:text-zinc-200 border border-white/[0.06] transition-colors"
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
                  className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5 text-cyan-400" />
                  Region Filter
                </label>
                <select
                  id="country-select"
                  value={selectedCountry}
                  onChange={(e) => onCountryChange(e.target.value)}
                  className="w-full rounded-xl bg-black/50 border border-white/[0.1] px-3.5 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-violet-500/60"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code} className="bg-zinc-900 text-zinc-100">
                      {c.flag} {c.name}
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
                    className="mt-0.5 w-4 h-4 rounded border-white/20 bg-black/50 text-violet-600 focus:ring-violet-500"
                  />
                  <span className="text-xs text-zinc-400 leading-snug">
                    I confirm I am <strong className="text-zinc-200">18+</strong> and agree to the{' '}
                    <button
                      type="button"
                      onClick={onOpenSafety}
                      className="text-violet-400 hover:underline"
                    >
                      Community Rules
                    </button>
                    .
                  </span>
                </label>
              </div>
            </div>

            {/* Start CTA */}
            <button
              type="button"
              onClick={onStartMatch}
              className="w-full py-3.5 px-6 rounded-2xl font-semibold text-sm sm:text-base text-white bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:brightness-110 active:scale-[0.99] transition-all shadow-xl shadow-violet-600/25 flex items-center justify-center gap-2.5"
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

        {/* Right Column: Live Camera Check & Feature Highlights */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl bg-zinc-900/65 backdrop-blur-2xl border border-white/[0.09] overflow-hidden shadow-2xl shadow-black/40">
            <div className="relative aspect-[4/3] bg-gradient-to-br from-zinc-900 via-zinc-950 to-indigo-950/60 flex items-center justify-center overflow-hidden">
              {cameraActive && camEnabled ? (
                <video
                  ref={lobbyVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${mirrorVideo ? 'scale-x-[-1]' : ''}`}
                />
              ) : (
                <div className="text-center px-6 space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-white/[0.05] border border-white/[0.1] flex items-center justify-center">
                    <Camera className="w-7 h-7 text-violet-400" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-zinc-200">
                      {cameraActive ? 'Camera paused' : 'Check your camera & mic'}
                    </p>
                    <p className="text-xs text-zinc-400 max-w-xs mx-auto">
                      {cameraError ||
                        'Preview how you look before jumping into a live video match.'}
                    </p>
                  </div>
                  {!cameraActive && (
                    <button
                      type="button"
                      onClick={onEnableCamera}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-xs font-medium text-white transition-colors"
                    >
                      <Video className="w-3.5 h-3.5 text-cyan-400" />
                      Enable Camera Preview
                    </button>
                  )}
                </div>
              )}

              {/* Top status pill */}
              <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/10 text-[11px] text-zinc-200">
                <span
                  className={`w-2 h-2 rounded-full ${
                    cameraActive ? 'bg-emerald-400' : 'bg-zinc-500'
                  }`}
                />
                <span>{cameraActive ? 'Local Feed Live' : 'Camera Standby'}</span>
              </div>

              {/* Quick pre-call controls */}
              <div className="absolute bottom-3 inset-x-3 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onToggleMic}
                  aria-label={micEnabled ? 'Mute mic' : 'Unmute mic'}
                  className={`p-2.5 rounded-xl backdrop-blur-md border transition-colors ${
                    micEnabled
                      ? 'bg-black/55 border-white/15 text-white hover:bg-black/75'
                      : 'bg-rose-500/80 border-rose-400/40 text-white'
                  }`}
                >
                  {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={cameraActive ? onToggleCam : onEnableCamera}
                  aria-label={camEnabled ? 'Turn off camera' : 'Turn on camera'}
                  className={`p-2.5 rounded-xl backdrop-blur-md border transition-colors ${
                    camEnabled && cameraActive
                      ? 'bg-black/55 border-white/15 text-white hover:bg-black/75'
                      : 'bg-white/10 border-white/15 text-zinc-200 hover:bg-white/20'
                  }`}
                >
                  {camEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                </button>
                {cameraActive && (
                  <button
                    type="button"
                    onClick={onStopCamera}
                    className="px-3 py-2 rounded-xl bg-black/55 hover:bg-black/75 border border-white/15 text-xs text-zinc-300 backdrop-blur-md transition-colors"
                  >
                    Stop
                  </button>
                )}
              </div>
            </div>

            {/* Quick Feature Strip */}
            <div className="p-4 grid grid-cols-3 gap-2 border-t border-white/[0.07] bg-black/25 text-center">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-white">Esc to Skip</p>
                <p className="text-[11px] text-zinc-500">Fast rematch</p>
              </div>
              <div className="space-y-0.5 border-x border-white/[0.07]">
                <p className="text-xs font-semibold text-white">Blur Shield</p>
                <p className="text-[11px] text-zinc-500">1-tap privacy</p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-white">HD WebRTC</p>
                <p className="text-[11px] text-zinc-500">Low latency</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
