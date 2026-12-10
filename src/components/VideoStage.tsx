import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  Eye,
  EyeOff,
  Flag,
  Flame,
  Hand,
  Heart,
  Laugh,
  LogOut,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Radio,
  SkipForward,
  Sparkles,
  SwitchCamera,
  ThumbsUp,
  Users,
  Video,
  VideoOff
} from 'lucide-react';
import type { ConnectionStatus, CountryOption, FloatingReaction, PartnerSession } from '../types/chat';
import type { CameraFacing } from '../hooks/useMediaStream';

interface VideoStageProps {
  status: ConnectionStatus;
  partner: PartnerSession | null;
  interests: string[];
  currentCountry: CountryOption;
  partnerBlurred: boolean;
  onToggleBlur: () => void;
  onRevealBlur: () => void;
  reactions: FloatingReaction[];
  onTriggerReaction: (key: string) => void;
  cameraActive: boolean;
  camEnabled: boolean;
  micEnabled: boolean;
  mirrorVideo: boolean;
  facingMode: CameraFacing;
  switchingCamera: boolean;
  remoteStream: MediaStream | null;
  pipVideoRef: RefObject<HTMLVideoElement | null>;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onEnableCamera: () => void;
  onSwitchCamera: () => void;
  skipConfirming: boolean;
  onSkip: () => void;
  onLeave: () => void;
  onOpenReport: () => void;
}

const REACTION_ITEMS = [
  { key: 'wave', icon: Hand, label: 'Wave', color: 'text-[#FFD60A]' },
  { key: 'laugh', icon: Laugh, label: 'Laugh', color: 'text-[#FFD60A]' },
  { key: 'fire', icon: Flame, label: 'Fire', color: 'text-[#FF9F0A]' },
  { key: 'heart', icon: Heart, label: 'Heart', color: 'text-[#FF453A]' },
  { key: 'like', icon: ThumbsUp, label: 'Like', color: 'text-[#0A84FF]' }
];

function ReactionIcon({ name, className }: { name: string; className?: string }) {
  const match = REACTION_ITEMS.find((item) => item.key === name);
  const Icon = match ? match.icon : Sparkles;
  const color = match ? match.color : 'text-zinc-200';
  return <Icon className={`${className ?? 'w-5 h-5'} ${color}`} />;
}

export function VideoStage({
  status,
  partner,
  interests,
  currentCountry,
  partnerBlurred,
  onToggleBlur,
  onRevealBlur,
  reactions,
  onTriggerReaction,
  cameraActive,
  camEnabled,
  micEnabled,
  mirrorVideo,
  facingMode,
  switchingCamera,
  remoteStream,
  pipVideoRef,
  onToggleMic,
  onToggleCam,
  onEnableCamera,
  onSwitchCamera,
  skipConfirming,
  onSkip,
  onLeave,
  onOpenReport
}: VideoStageProps) {
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  const hasRemoteVideo = Boolean(remoteStream && remoteStream.getVideoTracks().length > 0);
  const shouldMirrorSelf = mirrorVideo && facingMode === 'user';

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-40 bg-[#040406] flex flex-col'
          : 'flex-[1.1] min-h-0 lg:flex-none lg:col-span-7 flex flex-col'
      }
    >
      <div
        className={`relative flex-1 min-h-0 ${
          isFullscreen
            ? 'h-full rounded-none border-0'
            : 'h-full rounded-2xl border border-white/[0.08]'
        } bg-[#09090D] overflow-hidden flex items-center justify-center`}
      >
        {/* Partner Stage Backdrop */}
        {status === 'lobby' ? (
          <div className="text-center space-y-3 px-6">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#7C4DFF]/15 border border-[#7C4DFF]/30 flex items-center justify-center">
              <Video className="w-7 h-7 text-[#9D7BFF]" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-semibold text-white">Camera &amp; Video Ready</p>
              <p className="text-xs text-zinc-400 max-w-xs mx-auto">
                {cameraActive
                  ? 'Your camera is live. Press Start below to match.'
                  : 'Enable your camera or press Start below to begin.'}
              </p>
            </div>
            {!cameraActive && (
              <button
                type="button"
                onClick={onEnableCamera}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#7C4DFF] hover:bg-[#8B6DFF] text-xs font-semibold text-white transition-colors"
              >
                <Video className="w-3.5 h-3.5" />
                <span>Enable Camera</span>
              </button>
            )}
          </div>
        ) : status === 'searching' ? (
          <div className="text-center space-y-5 px-6">
            <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
              <span className="absolute inset-0 rounded-full bg-[#0A84FF]/20 animate-ping" />
              <span className="absolute inset-3 rounded-full bg-white/10 animate-pulse" />
              <div className="relative w-16 h-16 rounded-full liquid-pill flex items-center justify-center">
                <Radio className="w-7 h-7 text-[#0A84FF] animate-pulse" />
              </div>
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg sm:text-xl font-semibold text-white">
                Searching for a match...
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400">
                {interests.length > 0
                  ? `Looking for people into ${interests.slice(0, 3).join(', ')} in ${currentCountry.name}`
                  : `Scanning ${currentCountry.name} rooms`}
              </p>
            </div>
          </div>
        ) : (
          /* Connected Remote Video Stage */
          <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-b from-zinc-900/90 to-[#0b0d12]">
            {hasRemoteVideo ? (
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className={`w-full h-full object-cover transition-all duration-300 ${
                  partnerBlurred ? 'blur-2xl scale-105 opacity-40' : ''
                }`}
              />
            ) : (
              <div
                className={`text-center px-6 space-y-4 transition-all duration-300 ${
                  partnerBlurred ? 'blur-2xl scale-105 opacity-40' : ''
                }`}
              >
                <div className="w-24 h-24 mx-auto rounded-full liquid-glass flex items-center justify-center">
                  <Users className="w-10 h-10 text-zinc-200" />
                </div>
                <div className="space-y-1">
                  <p className="text-base sm:text-lg font-semibold text-white">
                    {partner?.isLocalTabPeer
                      ? 'Local Preview Mode'
                      : 'Connected — Waiting for Partner Video'}
                  </p>
                  <p className="text-xs sm:text-sm text-zinc-400 max-w-sm mx-auto">
                    {partner?.isLocalTabPeer
                      ? 'Start the signaling server (npm run dev) to match with real users.'
                      : 'Your partner has not turned on their camera yet, or video is connecting.'}
                  </p>
                </div>
                {partner && partner.sharedInterests.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                    {partner.sharedInterests.map((tag) => (
                      <span
                        key={tag}
                        className="px-3 py-1 rounded-full text-xs font-medium liquid-pill text-zinc-100"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Blur Shield Overlay */}
            {partnerBlurred && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/45 backdrop-blur-xl z-10">
                <EyeOff className="w-8 h-8 text-zinc-200" />
                <p className="text-sm font-medium text-white">Privacy Blur Shield Active</p>
                <button
                  type="button"
                  onClick={onRevealBlur}
                  className="px-5 py-2 rounded-full liquid-pill hover:bg-white/20 text-xs font-semibold text-white transition-colors"
                >
                  Reveal Video
                </button>
              </div>
            )}
          </div>
        )}

        {/* Floating Reactions Layer */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
          {reactions.map((rx) => (
            <div
              key={rx.id}
              style={{ left: `${rx.left}%` }}
              className="absolute bottom-24 p-2.5 rounded-full liquid-glass-dark animate-bounce"
            >
              <ReactionIcon name={rx.emoji} className="w-6 h-6" />
            </div>
          ))}
        </div>

        {/* Top Floating Partner Info Pill & Fullscreen/Report */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-20 pointer-events-none">
          {status === 'connected' && partner ? (
            <div className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-full liquid-glass-dark text-xs min-w-0">
              <span className="w-2 h-2 rounded-full bg-[#30D158] shrink-0" />
              <span className="font-medium text-white truncate">Connected to someone</span>
            </div>
          ) : (
            <div />
          )}

          <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsFullscreen((f) => !f)}
              aria-label={isFullscreen ? 'Exit fullscreen video' : 'Fullscreen video'}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Video'}
              className="p-2 rounded-full liquid-glass-dark hover:bg-white/[0.16] text-zinc-200 hover:text-white transition-colors"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>

            {status === 'connected' && partner && (
              <button
                type="button"
                onClick={onOpenReport}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full liquid-glass-dark hover:bg-[#FF453A]/20 text-xs text-zinc-200 hover:text-[#FF453A] transition-colors"
              >
                <Flag className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Report</span>
              </button>
            )}
          </div>
        </div>

        {/* Local Self-View Floating Glass PIP */}
        <div className="absolute bottom-16 sm:bottom-20 right-2.5 sm:right-3.5 w-24 sm:w-40 aspect-[4/3] rounded-2xl liquid-glass-dark overflow-hidden z-20 flex items-center justify-center">
          {cameraActive && camEnabled ? (
            <video
              ref={pipVideoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${shouldMirrorSelf ? 'scale-x-[-1]' : ''}`}
            />
          ) : (
            <div className="text-center p-2">
              <VideoOff className="w-5 h-5 text-zinc-500 mx-auto mb-1" />
              <span className="text-[10px] text-zinc-400 block">You</span>
            </div>
          )}
          {!micEnabled && (
            <span className="absolute top-1.5 right-1.5 p-1 rounded-full bg-[#FF453A] text-white">
              <MicOff className="w-2.5 h-2.5" />
            </span>
          )}
        </div>

        {/* Floating iOS Liquid Glass Control Dock */}
        <div className="absolute bottom-3.5 inset-x-3.5 flex items-center justify-between gap-2 z-20">
          {/* Quick Reaction Pill */}
          <div className="hidden sm:flex items-center gap-1 px-2 py-1.5 rounded-full liquid-glass-dark">
            {REACTION_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  disabled={status !== 'connected'}
                  onClick={() => onTriggerReaction(item.key)}
                  title={item.label}
                  aria-label={item.label}
                  className="p-2 rounded-full hover:bg-white/[0.12] disabled:opacity-35 transition-transform active:scale-125"
                >
                  <Icon className={`w-4 h-4 ${item.color}`} />
                </button>
              );
            })}
          </div>

          {/* Center Media & Skip Pill Dock */}
          <div className="flex items-center gap-1.5 sm:gap-2 mx-auto sm:mx-0 px-2.5 py-1.5 rounded-full liquid-glass-dark">
            <button
              type="button"
              onClick={onToggleMic}
              aria-label={micEnabled ? 'Mute microphone' : 'Unmute microphone'}
              title={micEnabled ? 'Mute microphone' : 'Unmute microphone'}
              className={`p-2.5 rounded-full transition-colors ${
                micEnabled
                  ? 'bg-white/[0.1] hover:bg-white/[0.2] text-white'
                  : 'bg-[#FF453A] text-white hover:bg-[#ff5a50]'
              }`}
            >
              {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={cameraActive ? onToggleCam : onEnableCamera}
              aria-label={camEnabled ? 'Disable camera' : 'Enable camera'}
              title={camEnabled && cameraActive ? 'Turn off camera' : 'Turn on camera'}
              className={`p-2.5 rounded-full transition-colors ${
                camEnabled && cameraActive
                  ? 'bg-white/[0.1] hover:bg-white/[0.2] text-white'
                  : 'bg-white/[0.06] hover:bg-white/[0.16] text-zinc-300'
              }`}
            >
              {camEnabled && cameraActive ? (
                <Video className="w-4 h-4" />
              ) : (
                <VideoOff className="w-4 h-4" />
              )}
            </button>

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
                  : 'bg-white/[0.1] hover:bg-white/[0.2] text-white'
              }`}
            >
              <SwitchCamera className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleBlur}
              aria-label="Toggle privacy blur"
              title="Toggle Privacy Blur Shield"
              className={`p-2.5 rounded-full transition-colors ${
                partnerBlurred
                  ? 'bg-[#FFD60A]/25 text-[#FFD60A] border border-[#FFD60A]/40'
                  : 'bg-white/[0.1] hover:bg-white/[0.2] text-white'
              }`}
            >
              {partnerBlurred ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onSkip}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold transition-all ${
                skipConfirming
                  ? 'bg-[#FF453A] hover:bg-[#ff5a50] text-white'
                  : 'bg-[#0A84FF] hover:bg-[#1a8eff] text-white shadow-[0_6px_20px_rgba(10,132,255,0.35)]'
              }`}
            >
              <SkipForward className="w-4 h-4" />
              <span>
                {status === 'lobby' || status === 'disconnected'
                  ? 'Start'
                  : status === 'searching'
                    ? 'Cancel'
                    : skipConfirming
                      ? 'Really?'
                      : 'Skip'}
              </span>
            </button>

            <button
              type="button"
              onClick={onLeave}
              aria-label="Leave chat"
              title="Back to Lobby"
              className="p-2.5 rounded-full bg-white/[0.1] hover:bg-[#FF453A]/25 text-zinc-200 hover:text-[#FF453A] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
