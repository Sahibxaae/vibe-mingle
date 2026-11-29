import { useEffect, useRef, type RefObject } from 'react';
import {
  Eye,
  EyeOff,
  Flag,
  Flame,
  Hand,
  Heart,
  Laugh,
  LogOut,
  Mic,
  MicOff,
  Radio,
  SkipForward,
  ThumbsUp,
  Users,
  Video,
  VideoOff
} from 'lucide-react';
import type { ConnectionStatus, CountryOption, FloatingReaction, PartnerSession } from '../types/chat';
import { formatDuration } from '../utils/format';

interface VideoStageProps {
  status: ConnectionStatus;
  partner: PartnerSession | null;
  interests: string[];
  currentCountry: CountryOption;
  sessionSeconds: number;
  partnerBlurred: boolean;
  onToggleBlur: () => void;
  onRevealBlur: () => void;
  reactions: FloatingReaction[];
  onTriggerReaction: (emoji: string) => void;
  cameraActive: boolean;
  camEnabled: boolean;
  micEnabled: boolean;
  mirrorVideo: boolean;
  remoteStream: MediaStream | null;
  pipVideoRef: RefObject<HTMLVideoElement | null>;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onEnableCamera: () => void;
  skipConfirming: boolean;
  onSkip: () => void;
  onLeave: () => void;
  onOpenReport: () => void;
}

const REACTION_ITEMS = [
  { e: '👋', icon: Hand, label: 'Wave' },
  { e: '😂', icon: Laugh, label: 'Laugh' },
  { e: '🔥', icon: Flame, label: 'Fire' },
  { e: '❤️', icon: Heart, label: 'Heart' },
  { e: '👍', icon: ThumbsUp, label: 'Like' }
];

export function VideoStage({
  status,
  partner,
  interests,
  currentCountry,
  sessionSeconds,
  partnerBlurred,
  onToggleBlur,
  onRevealBlur,
  reactions,
  onTriggerReaction,
  cameraActive,
  camEnabled,
  micEnabled,
  mirrorVideo,
  remoteStream,
  pipVideoRef,
  onToggleMic,
  onToggleCam,
  onEnableCamera,
  skipConfirming,
  onSkip,
  onLeave,
  onOpenReport
}: VideoStageProps) {
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  const hasRemoteVideo = Boolean(remoteStream && remoteStream.getVideoTracks().length > 0);

  return (
    <div className="lg:col-span-8 flex flex-col gap-3">
      <div className="relative flex-1 min-h-[340px] sm:min-h-[460px] rounded-3xl bg-zinc-950 border border-white/[0.09] overflow-hidden shadow-2xl flex items-center justify-center">
        {/* Partner Stage Backdrop */}
        {status === 'searching' ? (
          <div className="text-center space-y-5 px-6">
            <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
              <span className="absolute inset-0 rounded-full bg-violet-500/25 animate-ping" />
              <span className="absolute inset-3 rounded-full bg-cyan-500/20 animate-pulse" />
              <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-violet-500/30">
                <Radio className="w-8 h-8 text-white animate-pulse" />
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
          <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-900 via-zinc-950 to-violet-950/60">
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
                <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-tr from-violet-500/30 via-indigo-500/30 to-cyan-400/30 border border-white/15 flex items-center justify-center shadow-2xl">
                  <Users className="w-10 h-10 text-violet-200" />
                </div>
                <div className="space-y-1">
                  <p className="text-base sm:text-lg font-semibold text-white">
                    {partner?.isLocalTabPeer
                      ? 'Local Preview Mode'
                      : 'Connected — Waiting for Partner Video'}
                  </p>
                  <p className="text-xs sm:text-sm text-zinc-400 max-w-sm mx-auto">
                    {partner?.isLocalTabPeer
                      ? 'Start the signaling server (`npm run dev`) to match with real users.'
                      : 'Your partner has not turned on their camera yet, or video is connecting.'}
                  </p>
                </div>
                {partner && partner.sharedInterests.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                    {partner.sharedInterests.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 rounded-full text-xs font-medium bg-violet-500/20 text-violet-200 border border-violet-500/30"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Blur Shield Overlay */}
            {partnerBlurred && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/40 backdrop-blur-md z-10">
                <EyeOff className="w-8 h-8 text-zinc-300" />
                <p className="text-sm font-medium text-white">Privacy Blur Shield Active</p>
                <button
                  type="button"
                  onClick={onRevealBlur}
                  className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-medium text-white border border-white/20 transition-colors"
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
            <span
              key={rx.id}
              style={{ left: `${rx.left}%` }}
              className="absolute bottom-20 text-3xl animate-bounce opacity-95 drop-shadow-lg"
            >
              {rx.emoji}
            </span>
          ))}
        </div>

        {/* Top Partner Info Overlay */}
        {status === 'connected' && partner && (
          <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 z-20 pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-black/55 backdrop-blur-xl border border-white/10 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="font-medium text-white">
                {partner.countryFlag} {partner.country}
              </span>
              <span className="text-zinc-400">•</span>
              <span className="font-mono text-zinc-300">{formatDuration(sessionSeconds)}</span>
            </div>

            <button
              type="button"
              onClick={onOpenReport}
              className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-black/55 hover:bg-rose-500/25 backdrop-blur-xl border border-white/10 hover:border-rose-500/40 text-xs text-zinc-300 hover:text-rose-200 transition-colors"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Report</span>
            </button>
          </div>
        )}

        {/* Local Self-View PIP */}
        <div className="absolute bottom-20 right-3.5 w-28 sm:w-40 aspect-[4/3] rounded-2xl bg-zinc-900 border border-white/15 overflow-hidden shadow-2xl z-20 flex items-center justify-center">
          {cameraActive && camEnabled ? (
            <video
              ref={pipVideoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${mirrorVideo ? 'scale-x-[-1]' : ''}`}
            />
          ) : (
            <div className="text-center p-2">
              <VideoOff className="w-5 h-5 text-zinc-500 mx-auto mb-1" />
              <span className="text-[10px] text-zinc-400 block">You</span>
            </div>
          )}
          {!micEnabled && (
            <span className="absolute top-1.5 right-1.5 p-1 rounded-full bg-rose-500/90 text-white">
              <MicOff className="w-2.5 h-2.5" />
            </span>
          )}
        </div>

        {/* Floating Bottom Control Dock */}
        <div className="absolute bottom-3.5 inset-x-3.5 flex items-center justify-between gap-2 z-20">
          {/* Quick Reaction Bar */}
          <div className="hidden sm:flex items-center gap-1 px-2 py-1.5 rounded-2xl bg-black/55 backdrop-blur-xl border border-white/10">
            {REACTION_ITEMS.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={status !== 'connected'}
                onClick={() => onTriggerReaction(item.e)}
                title={item.label}
                className="p-1.5 rounded-xl hover:bg-white/10 disabled:opacity-40 transition-transform active:scale-125 text-base leading-none"
              >
                {item.e}
              </button>
            ))}
          </div>

          {/* Center Media & Skip Controls */}
          <div className="flex items-center gap-2 mx-auto sm:mx-0 px-2.5 py-2 rounded-2xl bg-black/65 backdrop-blur-xl border border-white/10 shadow-xl">
            <button
              type="button"
              onClick={onToggleMic}
              aria-label={micEnabled ? 'Mute microphone' : 'Unmute microphone'}
              className={`p-2.5 rounded-xl transition-colors ${
                micEnabled
                  ? 'bg-white/10 hover:bg-white/20 text-white'
                  : 'bg-rose-500 text-white hover:bg-rose-600'
              }`}
            >
              {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={cameraActive ? onToggleCam : onEnableCamera}
              aria-label={camEnabled ? 'Disable camera' : 'Enable camera'}
              className={`p-2.5 rounded-xl transition-colors ${
                camEnabled && cameraActive
                  ? 'bg-white/10 hover:bg-white/20 text-white'
                  : 'bg-white/10 hover:bg-white/20 text-zinc-400'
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
              onClick={onToggleBlur}
              aria-label="Toggle privacy blur"
              title="Toggle Privacy Blur Shield"
              className={`p-2.5 rounded-xl transition-colors ${
                partnerBlurred
                  ? 'bg-amber-500/25 text-amber-300 border border-amber-500/40'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              {partnerBlurred ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onSkip}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                skipConfirming
                  ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30'
                  : 'bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white shadow-lg shadow-violet-600/25'
              }`}
            >
              <SkipForward className="w-4 h-4" />
              <span>
                {status === 'searching'
                  ? 'Cancel'
                  : skipConfirming
                    ? 'Really? (Esc)'
                    : 'Next'}
              </span>
            </button>

            <button
              type="button"
              onClick={onLeave}
              aria-label="Leave chat"
              title="Back to Lobby"
              className="p-2.5 rounded-xl bg-white/10 hover:bg-rose-500/25 text-zinc-300 hover:text-rose-200 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
