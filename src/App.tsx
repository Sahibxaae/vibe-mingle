import { useState, useEffect, useRef, useCallback } from 'react';
import { COUNTRIES, REPORT_REASONS } from './constants/chat';
import type {
  AppSettings,
  ChatMessage,
  ChatMode,
  ConnectionStatus,
  FloatingReaction,
  PartnerSession
} from './types/chat';
import { playSoftTone } from './utils/audio';
import { formatTime } from './utils/format';
import { useMediaStream } from './hooks/useMediaStream';
import { useLocalPeerChannel } from './hooks/useLocalPeerChannel';
import { useWebRTCChat } from './hooks/useWebRTCChat';
import { Header } from './components/Header';
import { LobbyView } from './components/LobbyView';
import { VideoStage } from './components/VideoStage';
import { ChatPanel } from './components/ChatPanel';
import { Toast } from './components/Toast';
import { SettingsModal } from './components/modals/SettingsModal';
import { SafetyModal } from './components/modals/SafetyModal';
import { ReportModal } from './components/modals/ReportModal';

const DEFAULT_SETTINGS: AppSettings = {
  instantSkip: false,
  autoBlurNewMatch: false,
  soundEnabled: true,
  mirrorVideo: true
};

export default function App() {
  // Core navigation & matchmaking state
  const [chatMode, setChatMode] = useState<ChatMode>('video');
  const [status, setStatus] = useState<ConnectionStatus>('lobby');
  const [interests, setInterests] = useState<string[]>(['Coding', 'Music']);
  const [interestInput, setInterestInput] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('GLOBAL');
  const [ageConfirmed, setAgeConfirmed] = useState(true);

  // Active session state
  const [partnerBlurred, setPartnerBlurred] = useState(false);
  const [partner, setPartner] = useState<PartnerSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [skipConfirming, setSkipConfirming] = useState(false);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);

  // Modals & notifications
  const [showSettings, setShowSettings] = useState(false);
  const [showSafety, setShowSafety] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportNotes, setReportNotes] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  // User settings
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem('vibemingle_settings');
      if (saved) return JSON.parse(saved) as AppSettings;
    } catch {
      // Ignore storage error in sandbox
    }
    return DEFAULT_SETTINGS;
  });

  // Refs
  const searchTimerRef = useRef<number | null>(null);
  const skipResetTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const replaceVideoTrackRef = useRef<((track: MediaStreamTrack) => void) | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  // Persist settings safely
  useEffect(() => {
    try {
      localStorage.setItem('vibemingle_settings', JSON.stringify(settings));
    } catch {
      // Ignore storage error
    }
  }, [settings]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
      if (skipResetTimerRef.current) window.clearTimeout(skipResetTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    };
  }, []);

  const media = useMediaStream({
    status,
    chatMode,
    onToast: showToast,
    onVideoTrackReplaced: useCallback((track: MediaStreamTrack) => {
      replaceVideoTrackRef.current?.(track);
    }, [])
  });

  const spawnReaction = useCallback((emoji: string) => {
    const id = `rx-${Date.now()}-${Math.random()}`;
    const left = 18 + Math.random() * 64;
    setReactions((prev) => [...prev, { id, emoji, left }]);
    window.setTimeout(() => {
      setReactions((prev) => prev.filter((r) => r.id !== id));
    }, 1800);
  }, []);

  const handleIncomingMessage = useCallback(
    (text: string) => {
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      setPartnerTyping(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}-${Math.random()}`,
          sender: 'partner',
          text,
          timestamp: formatTime()
        }
      ]);
      playSoftTone('message', settings.soundEnabled);
    },
    [settings.soundEnabled]
  );

  const handleIncomingTyping = useCallback(() => {
    setPartnerTyping(true);
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => {
      setPartnerTyping(false);
    }, 1800);
  }, []);

  // Local BroadcastChannel fallback when signaling server is offline
  const localChannel = useLocalPeerChannel({
    onMessage: handleIncomingMessage,
    onTyping: handleIncomingTyping,
    onReaction: spawnReaction
  });

  // Real Socket.IO + WebRTC signaling & chat
  const webrtc = useWebRTCChat({
    localStreamRef: media.localStreamRef,
    onMatched: useCallback(
      (session: PartnerSession) => {
        setPartner(session);
        setStatus('connected');
        playSoftTone('match', settings.soundEnabled);

        const matchSummary =
          session.sharedInterests.length > 0
            ? `Matched on: ${session.sharedInterests.join(', ')}`
            : 'Connected to a live stranger';

        setMessages([
          {
            id: `sys-${Date.now()}`,
            sender: 'system',
            text: `${matchSummary} • Say hello! Tap Next anytime to skip.`,
            timestamp: formatTime()
          }
        ]);
      },
      [settings.soundEnabled]
    ),
    onPartnerLeft: useCallback(() => {
      setPartnerTyping(false);
      showToast('Stranger disconnected');
      setMessages((prev) => [
        ...prev,
        {
          id: `sys-${Date.now()}`,
          sender: 'system',
          text: 'Stranger disconnected. Click Next to find someone new.',
          timestamp: formatTime()
        }
      ]);
    }, [showToast]),
    onMessage: handleIncomingMessage,
    onTyping: handleIncomingTyping,
    onReaction: spawnReaction
  });

  replaceVideoTrackRef.current = webrtc.replaceVideoTrack;

  // Session duration timer
  useEffect(() => {
    if (status !== 'connected') {
      setSessionSeconds(0);
      return;
    }
    const interval = window.setInterval(() => {
      setSessionSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [status]);

  // Interest tags helpers
  const addInterest = useCallback(
    (raw: string) => {
      const clean = raw.trim().replace(/^#/, '');
      if (!clean) return;
      if (interests.length >= 8) {
        showToast('Maximum 8 interest tags reached');
        return;
      }
      if (interests.some((i) => i.toLowerCase() === clean.toLowerCase())) {
        setInterestInput('');
        return;
      }
      setInterests((prev) => [...prev, clean]);
      setInterestInput('');
    },
    [interests, showToast]
  );

  const removeInterest = useCallback((tag: string) => {
    setInterests((prev) => prev.filter((t) => t !== tag));
  }, []);

  // Start matching flow
  const startMatch = useCallback(
    (overrideMode?: ChatMode) => {
      if (!ageConfirmed) {
        showToast('Please confirm you are 18+ to start chatting');
        return;
      }
      const activeMode = overrideMode ?? chatMode;
      if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);

      setStatus('searching');
      setPartner(null);
      setSkipConfirming(false);
      setPartnerBlurred(settings.autoBlurNewMatch);
      setMessages([]);

      const countryObj = COUNTRIES.find((c) => c.code === selectedCountry) || COUNTRIES[0];

      if (webrtc.socketConnected) {
        webrtc.findMatch(activeMode, countryObj, interests);
        return;
      }

      // Offline fallback preview when server is not running
      searchTimerRef.current = window.setTimeout(() => {
        const matchedInterests = interests.slice(0, 3);
        const session: PartnerSession = {
          id: `room-${Math.random().toString(36).slice(2, 8)}`,
          country: countryObj.code === 'GLOBAL' ? 'Global Room' : countryObj.name,
          countryFlag: countryObj.flag,
          sharedInterests: matchedInterests,
          mode: activeMode,
          isLocalTabPeer: true
        };
        setPartner(session);
        setStatus('connected');
        playSoftTone('match', settings.soundEnabled);

        const matchSummary =
          matchedInterests.length > 0
            ? `Matched on: ${matchedInterests.join(', ')}`
            : 'Connected to a local preview room';

        setMessages([
          {
            id: `sys-${Date.now()}`,
            sender: 'system',
            text: `${matchSummary} • Signaling server offline: running in local tab-to-tab preview mode.`,
            timestamp: formatTime()
          }
        ]);
      }, 1150);
    },
    [
      ageConfirmed,
      chatMode,
      interests,
      selectedCountry,
      settings.autoBlurNewMatch,
      settings.soundEnabled,
      showToast,
      webrtc
    ]
  );

  // Skip / Next flow (classic 2-step Esc confirm or instant skip)
  const handleSkip = useCallback(() => {
    if (status === 'searching') {
      if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
      webrtc.cancelSearch();
      setStatus('lobby');
      return;
    }
    if (status !== 'connected') return;

    if (settings.instantSkip || skipConfirming) {
      if (skipResetTimerRef.current) window.clearTimeout(skipResetTimerRef.current);
      setSkipConfirming(false);
      playSoftTone('skip', settings.soundEnabled);
      startMatch();
    } else {
      setSkipConfirming(true);
      if (skipResetTimerRef.current) window.clearTimeout(skipResetTimerRef.current);
      skipResetTimerRef.current = window.setTimeout(() => {
        setSkipConfirming(false);
      }, 3000);
    }
  }, [status, settings.instantSkip, settings.soundEnabled, skipConfirming, startMatch, webrtc]);

  const leaveToLobby = useCallback(() => {
    if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
    webrtc.leaveRoom();
    setStatus('lobby');
    setPartner(null);
    setSkipConfirming(false);
  }, [webrtc]);

  // Keyboard shortcut: Esc to skip or close modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showSettings) {
          setShowSettings(false);
          return;
        }
        if (showSafety) {
          setShowSafety(false);
          return;
        }
        if (showReport) {
          setShowReport(false);
          return;
        }
        if (status === 'connected' || status === 'searching') {
          e.preventDefault();
          handleSkip();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, showSettings, showSafety, showReport, handleSkip]);

  // Send message
  const sendMessage = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean || status !== 'connected') return;

      const msg: ChatMessage = {
        id: `me-${Date.now()}-${Math.random()}`,
        sender: 'me',
        text: clean,
        timestamp: formatTime()
      };
      setMessages((prev) => [...prev, msg]);

      if (webrtc.socketConnected && !partner?.isLocalTabPeer) {
        webrtc.sendMessage(clean);
      } else {
        localChannel.broadcastMessage(clean);
      }
    },
    [status, webrtc, partner?.isLocalTabPeer, localChannel]
  );

  const handleTyping = useCallback(() => {
    if (status !== 'connected') return;
    if (webrtc.socketConnected && !partner?.isLocalTabPeer) {
      webrtc.sendTyping();
    } else {
      localChannel.broadcastTyping();
    }
  }, [status, webrtc, partner?.isLocalTabPeer, localChannel]);

  const triggerReaction = useCallback(
    (key: string) => {
      spawnReaction(key);
      if (webrtc.socketConnected && !partner?.isLocalTabPeer) {
        webrtc.sendReaction(key);
      } else {
        localChannel.broadcastReaction(key);
      }
    },
    [spawnReaction, webrtc, partner?.isLocalTabPeer, localChannel]
  );

  const submitReport = () => {
    setShowReport(false);
    setReportNotes('');
    showToast(`Report submitted (${reportReason}). Finding a new match...`);
    startMatch();
  };

  const currentCountryObj =
    COUNTRIES.find((c) => c.code === selectedCountry) || COUNTRIES[0];

  return (
    <div className="min-h-screen bg-[#0b0d12] text-[#f5f5f7] antialiased selection:bg-[#0A84FF]/30 selection:text-white relative overflow-x-hidden flex flex-col">
      {/* Subtle iOS-style Ambient Mesh Backdrop (no neon gradients) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-48 left-1/4 w-[34rem] h-[34rem] rounded-full bg-sky-200/[0.06] blur-[140px]" />
        <div className="absolute top-1/3 -right-32 w-[30rem] h-[30rem] rounded-full bg-slate-300/[0.05] blur-[150px]" />
        <div className="absolute -bottom-48 -left-24 w-[32rem] h-[32rem] rounded-full bg-blue-400/[0.06] blur-[150px]" />
      </div>

      <div className={status !== 'lobby' ? 'hidden lg:block' : ''}>
        <Header
          cameraActive={media.cameraActive}
          socketConnected={webrtc.socketConnected}
          onlineCount={webrtc.onlineCount}
          onLogoClick={leaveToLobby}
          onOpenSafety={() => setShowSafety(true)}
          onOpenSettings={() => setShowSettings(true)}
        />
      </div>

      <main className="relative z-10 flex-1 flex flex-col">
        {status === 'lobby' ? (
          <LobbyView
            chatMode={chatMode}
            onChatModeChange={setChatMode}
            interests={interests}
            interestInput={interestInput}
            onInterestInputChange={setInterestInput}
            onAddInterest={addInterest}
            onRemoveInterest={removeInterest}
            selectedCountry={selectedCountry}
            onCountryChange={setSelectedCountry}
            ageConfirmed={ageConfirmed}
            onAgeConfirmedChange={setAgeConfirmed}
            onOpenSafety={() => setShowSafety(true)}
            onStartMatch={() => startMatch()}
            cameraActive={media.cameraActive}
            cameraError={media.cameraError}
            micEnabled={media.micEnabled}
            camEnabled={media.camEnabled}
            mirrorVideo={settings.mirrorVideo}
            facingMode={media.facingMode}
            switchingCamera={media.switchingCamera}
            lobbyVideoRef={media.lobbyVideoRef}
            onEnableCamera={media.enableCamera}
            onSwitchCamera={media.switchCamera}
            onStopCamera={media.stopCamera}
            onToggleMic={media.toggleMic}
            onToggleCam={media.toggleCam}
          />
        ) : (
          <div className="max-w-7xl w-full mx-auto p-0 lg:px-6 lg:py-4 flex-1 flex flex-col min-h-0 h-[100dvh] lg:h-auto">
            <div
              className={`flex-1 min-h-0 ${
                chatMode === 'video'
                  ? 'flex flex-col lg:grid lg:grid-cols-12 gap-1.5 lg:gap-4'
                  : 'flex flex-col max-w-3xl w-full mx-auto'
              }`}
            >
              {chatMode === 'video' && (
                <VideoStage
                  status={status}
                  partner={partner}
                  interests={interests}
                  currentCountry={currentCountryObj}
                  sessionSeconds={sessionSeconds}
                  partnerBlurred={partnerBlurred}
                  onToggleBlur={() => setPartnerBlurred((b) => !b)}
                  onRevealBlur={() => setPartnerBlurred(false)}
                  reactions={reactions}
                  onTriggerReaction={triggerReaction}
                  cameraActive={media.cameraActive}
                  camEnabled={media.camEnabled}
                  micEnabled={media.micEnabled}
                  mirrorVideo={settings.mirrorVideo}
                  facingMode={media.facingMode}
                  switchingCamera={media.switchingCamera}
                  remoteStream={webrtc.remoteStream}
                  pipVideoRef={media.pipVideoRef}
                  onToggleMic={media.toggleMic}
                  onToggleCam={media.toggleCam}
                  onEnableCamera={media.enableCamera}
                  onSwitchCamera={media.switchCamera}
                  skipConfirming={skipConfirming}
                  onSkip={handleSkip}
                  onLeave={leaveToLobby}
                  onOpenReport={() => setShowReport(true)}
                />
              )}

              <ChatPanel
                chatMode={chatMode}
                status={status}
                partner={partner}
                sessionSeconds={sessionSeconds}
                messages={messages}
                partnerTyping={partnerTyping}
                skipConfirming={skipConfirming}
                onTyping={handleTyping}
                onSendMessage={sendMessage}
                onSkip={handleSkip}
                onOpenReport={() => setShowReport(true)}
                onLeave={leaveToLobby}
              />
            </div>
          </div>
        )}
      </main>

      <SettingsModal
        open={showSettings}
        settings={settings}
        onToggleSetting={(key) =>
          setSettings((prev) => ({ ...prev, [key]: !prev[key] }))
        }
        onClose={() => setShowSettings(false)}
      />

      <SafetyModal open={showSafety} onClose={() => setShowSafety(false)} />

      <ReportModal
        open={showReport}
        reason={reportReason}
        notes={reportNotes}
        onReasonChange={setReportReason}
        onNotesChange={setReportNotes}
        onClose={() => setShowReport(false)}
        onSubmit={submitReport}
      />

      <Toast message={toast} />
    </div>
  );
}
