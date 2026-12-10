import { useEffect, useRef, useState } from 'react';
import {
  Flag,
  Globe,
  Lock,
  Radio,
  Send,
  Square
} from 'lucide-react';
import { COUNTRIES } from '../constants/chat';
import type { ChatMessage, ChatMode, ConnectionStatus, PartnerSession } from '../types/chat';

interface UmingleChatBoxProps {
  chatMode: ChatMode;
  status: ConnectionStatus;
  partner: PartnerSession | null;
  selectedCountry: string;
  messages: ChatMessage[];
  partnerTyping: boolean;
  skipConfirming: boolean;
  e2eeActive: boolean;
  e2eeFingerprint: string | null;
  onCountryChange: (code: string) => void;
  onStartOrNext: () => void;
  onStop: () => void;
  onTyping: () => void;
  onSendMessage: (text: string) => void;
  onOpenReport: () => void;
}

export function UmingleChatBox({
  chatMode,
  status,
  partner,
  selectedCountry,
  messages,
  partnerTyping,
  skipConfirming,
  e2eeActive,
  e2eeFingerprint,
  onCountryChange,
  onStartOrNext,
  onStop,
  onTyping,
  onSendMessage,
  onOpenReport
}: UmingleChatBoxProps) {
  const [messageInput, setMessageInput] = useState('');
  const feedRef = useRef<HTMLDivElement | null>(null);
  const lastTypingSentRef = useRef<number>(0);

  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, partnerTyping, status]);

  useEffect(() => {
    if (status !== 'connected') {
      setMessageInput('');
    }
  }, [status]);

  const handleChange = (val: string) => {
    setMessageInput(val);
    if (status === 'connected' && val.trim().length > 0) {
      const now = Date.now();
      if (now - lastTypingSentRef.current > 1200) {
        lastTypingSentRef.current = now;
        onTyping();
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = messageInput.trim();
    if (!trimmed || status !== 'connected') return;
    onSendMessage(trimmed);
    setMessageInput('');
  };

  return (
    <div
      className={`${
        chatMode === 'video' ? 'flex-1 min-h-0 lg:col-span-5' : 'flex-1 min-h-0 w-full'
      } flex flex-col gap-2.5`}
    >
      {/* Main Dark Chat Card */}
      <div className="relative flex-1 min-h-0 rounded-2xl bg-[#09090D] border border-white/[0.08] flex flex-col overflow-hidden">
        {/* Top Bar inside Chat Card (E2EE badge left, Red Flag right) */}
        <div className="px-4 pt-3 pb-1 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {status === 'connected' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                <span>
                  {partner?.country && partner.country !== 'Unknown'
                    ? `Connected to someone from ${partner.country}`
                    : 'Connected to someone'}
                </span>
              </span>
            )}
            {status === 'searching' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                <span>Matching...</span>
              </span>
            )}
            {status === 'disconnected' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                <span className="w-2 h-2 rounded-full bg-zinc-500" />
                <span>Disconnected</span>
              </span>
            )}
            {e2eeActive && (
              <span
                title={`End-to-End Encrypted • Safety Code: ${e2eeFingerprint ?? ''}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/30 text-[10px] font-medium text-[#22C55E]"
              >
                <Lock className="w-2.5 h-2.5" />
                <span>E2EE</span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenReport}
            disabled={status !== 'connected'}
            aria-label="Report user"
            title="Report user"
            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/15 disabled:opacity-75 transition-colors"
          >
            <Flag className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Chat / Welcome Content */}
        <div ref={feedRef} className="flex-1 overflow-y-auto px-4 sm:px-5 pb-4 flex flex-col min-h-0">
          {status === 'lobby' ? (
            <div className="mt-auto space-y-2.5 pt-6">
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                Welcome to VibeMingle.
              </h1>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#E11D48] text-white text-[11px] font-bold">
                  18+
                </span>
                <span className="text-sm font-semibold text-[#9D7BFF]">
                  You must be 18 or older
                </span>
              </div>
              <ul className="space-y-1 text-sm text-zinc-200 leading-snug">
                <li>No nudity, hate speech, or harassment</li>
                <li>Your camera must show you, live</li>
                <li>Do not ask for gender — this is not a dating site</li>
              </ul>
              <p className="text-sm font-semibold text-zinc-400">
                Violators will be banned
              </p>
            </div>
          ) : status === 'searching' ? (
            <div className="mt-auto space-y-2 pt-6">
              <p className="text-sm text-zinc-300">
                Looking for someone you can chat with...
              </p>
            </div>
          ) : (
            <div className="mt-auto space-y-2.5 pt-4">
              {messages.map((m) =>
                m.sender === 'system' ? (
                  <p key={m.id} className="text-xs text-zinc-400 leading-relaxed">
                    {m.text}
                  </p>
                ) : (
                  <div key={m.id} className="text-sm leading-relaxed break-words">
                    <span
                      className={`font-semibold mr-1.5 ${
                        m.sender === 'me' ? 'text-[#8B6DFF]' : 'text-rose-400'
                      }`}
                    >
                      {m.sender === 'me' ? 'You:' : 'Stranger:'}
                    </span>
                    <span className="text-zinc-100">{m.text}</span>
                  </div>
                )
              )}

              {partnerTyping && (
                <p className="text-xs text-zinc-400 italic">Stranger is typing...</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Middle Action Pill Row */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        {/* Region Selector Pill */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#09090D] border border-white/[0.1] text-xs text-zinc-200">
          <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <select
            aria-label="Region filter"
            value={selectedCountry}
            onChange={(e) => onCountryChange(e.target.value)}
            className="bg-transparent text-xs font-medium text-zinc-100 focus:outline-none cursor-pointer pr-1"
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code} className="bg-zinc-900 text-zinc-100">
                {c.code === 'GLOBAL' ? 'Smart Match' : c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Stop Pill (only while searching or connected; disconnects immediately) */}
        {(status === 'connected' || status === 'searching') && (
          <button
            type="button"
            onClick={onStop}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-rose-500/20 border border-white/[0.1] text-xs font-medium text-zinc-200 hover:text-rose-300 transition-colors"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>Stop</span>
          </button>
        )}
      </div>

      {/* Bottom Signature Bar: [Start/Cancel/Skip/Really?] + [Message Input + Send] */}
      <div className="flex items-stretch gap-2 shrink-0 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={onStartOrNext}
          className={`w-24 sm:w-28 h-12 rounded-xl border flex flex-col items-center justify-center transition-colors shrink-0 ${
            skipConfirming
              ? 'bg-rose-600/25 border-rose-500/60 text-rose-200'
              : status === 'disconnected' || status === 'lobby'
                ? 'bg-[#7C4DFF] hover:bg-[#8B6DFF] border-[#7C4DFF] text-white'
                : 'bg-[#0C0C14] hover:bg-[#141422] border-white/[0.12] text-white'
          }`}
        >
          <span className="text-sm font-semibold leading-none">
            {status === 'lobby' || status === 'disconnected'
              ? 'Start'
              : status === 'searching'
                ? 'Cancel'
                : skipConfirming
                  ? 'Really?'
                  : 'Skip'}
          </span>
          <span className="hidden sm:block text-[10px] text-zinc-300/80 mt-1 leading-none">
            Esc
          </span>
        </button>

        <form
          onSubmit={handleSubmit}
          className="flex-1 h-12 rounded-xl bg-[#09090D] border border-white/[0.1] focus-within:border-[#7C4DFF]/70 flex items-center px-3 gap-2 transition-colors"
        >
          <input
            type="text"
            disabled={status !== 'connected'}
            value={messageInput}
            onChange={(e) => handleChange(e.target.value)}
            placeholder={status === 'connected' ? 'Type a message...' : ''}
            autoComplete="off"
            className="flex-1 min-w-0 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={status !== 'connected' || !messageInput.trim()}
            aria-label="Send message"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white disabled:opacity-35 transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
