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
  const [messageInput, setMessageInput] = useState('');
  const [skipConfirming, setSkipConfirming] = useState(false);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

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
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const searchTimerRef = useRef<number | null>(null);
  const skipResetTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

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
    };
  }, []);

  const media = useMediaStream({
    status,
    chatMode,
    onToast: showToast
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
    window.setTimeout(() => setPartnerTyping(false), 1800);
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
            text: `${matchSummary} • Say hello! Press Esc or Next anytime to skip.`,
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

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, partnerTyping]);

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
    setShowEmojiPicker(false);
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
    (customText?: string) => {
      const text = (customText ?? messageInput).trim();
      if (!text || status !== 'connected') return;

      const msg: ChatMessage = {
        id: `me-${Date.now()}-${Math.random()}`,
        sender: 'me',
        text,
        timestamp: formatTime()
      };
      setMessages((prev) => [...prev, msg]);
      if (!customText) setMessageInput('');
      setShowEmojiPicker(false);

      if (webrtc.socketConnected && !partner?.isLocalTabPeer) {
        webrtc.sendMessage(text);
      } else {
        localChannel.broadcastMessage(text);
      }
    },
    [messageInput, status, webrtc, partner?.isLocalTabPeer, localChannel]
  );

  const handleTypingChange = (val: string) => {
    setMessageInput(val);
    if (status === 'connected' && val.trim().length > 0) {
      if (webrtc.socketConnected && !partner?.isLocalTabPeer) {
        webrtc.sendTyping();
      } else {
        localChannel.broadcastTyping();
      }
    }
  };

  const triggerReaction = (emoji: string) => {
    spawnReaction(emoji);
    if (webrtc.socketConnected && !partner?.isLocalTabPeer) {
      webrtc.sendReaction(emoji);
    } else {
      localChannel.broadcastReaction(emoji);
    }
  };

  const submitReport = () => {
    setShowReport(false);
    setReportNotes('');
    showToast(`Report submitted (${reportReason}). Finding a new match...`);
    startMatch();
  };

  const currentCountryObj =
    COUNTRIES.find((c) => c.code === selectedCountry) || COUNTRIES[0];

  return (
    <div className="min-h-screen bg-[#07080d] text-zinc-100 font-sans antialiased selection:bg-violet-500/30 selection:text-white relative overflow-x-hidden flex flex-col">
      {/* Ambient Aurora Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 -left-32 w-96 h-96 rounded-full bg-violet-600/20 blur-[120px]" />
        <div className="absolute top-1/3 -right-32 w-96 h-96 rounded-full bg-cyan-500/15 blur-[130px]" />
        <div className="absolute -bottom-40 left-1/3 w-96 h-96 rounded-full bg-fuchsia-600/10 blur-[130px]" />
      </div>

      <Header
        cameraActive={media.cameraActive}
        socketConnected={webrtc.socketConnected}
        onlineCount={webrtc.onlineCount}
        onLogoClick={leaveToLobby}
        onOpenSafety={() => setShowSafety(true)}
        onOpenSettings={() => setShowSettings(true)}
      />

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
            lobbyVideoRef={media.lobbyVideoRef}
            onEnableCamera={media.enableCamera}
            onStopCamera={media.stopCamera}
            onToggleMic={media.toggleMic}
            onToggleCam={media.toggleCam}
          />
        ) : (
          <div className="max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 flex-1 flex flex-col gap-4 min-h-0">
            <div
              className={`flex-1 grid gap-4 min-h-[540px] ${
                chatMode === 'video'
                  ? 'grid-cols-1 lg:grid-cols-12'
                  : 'grid-cols-1 max-w-3xl w-full mx-auto'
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
                  remoteStream={webrtc.remoteStream}
                  pipVideoRef={media.pipVideoRef}
                  onToggleMic={media.toggleMic}
                  onToggleCam={media.toggleCam}
                  onEnableCamera={media.enableCamera}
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
                messageInput={messageInput}
                showEmojiPicker={showEmojiPicker}
                skipConfirming={skipConfirming}
                chatEndRef={chatEndRef}
                onTypingChange={handleTypingChange}
                onSendMessage={sendMessage}
                onToggleEmojiPicker={() => setShowEmojiPicker((s) => !s)}
                onAppendEmoji={(em) => setMessageInput((prev) => prev + em)}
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
