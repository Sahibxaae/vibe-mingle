import { useEffect, useRef, useState } from 'react';
import { Flag, Globe, LogOut, Radio, Send, SkipForward } from 'lucide-react';
import { ICEBREAKERS } from '../constants/chat';
import type { ChatMessage, ChatMode, ConnectionStatus, PartnerSession } from '../types/chat';
import { formatDuration } from '../utils/format';

interface ChatPanelProps {
  chatMode: ChatMode;
  status: ConnectionStatus;
  partner: PartnerSession | null;
  sessionSeconds: number;
  messages: ChatMessage[];
  partnerTyping: boolean;
  skipConfirming: boolean;
  onTyping: () => void;
  onSendMessage: (text: string) => void;
  onSkip: () => void;
  onOpenReport: () => void;
  onLeave: () => void;
}

export function ChatPanel({
  chatMode,
  status,
  partner,
  sessionSeconds,
  messages,
  partnerTyping,
  skipConfirming,
  onTyping,
  onSendMessage,
  onSkip,
  onOpenReport,
  onLeave
}: ChatPanelProps) {
  const [messageInput, setMessageInput] = useState('');
  const feedRef = useRef<HTMLDivElement | null>(null);
  const lastTypingSentRef = useRef<number>(0);

  // Scroll only the message feed container (never the outer viewport)
  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, partnerTyping]);

  // Clear input when leaving or starting a new search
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
        chatMode === 'video' ? 'flex-1 min-h-0 lg:flex-none lg:col-span-4' : 'flex-1 min-h-0 w-full'
      } flex flex-col rounded-none lg:rounded-[28px] liquid-glass overflow-hidden h-full lg:h-[calc(100dvh-7rem)] lg:min-h-[520px]`}
    >
      {/* Chat Header */}
      <div className="px-4 py-3.5 border-b border-white/[0.1] flex items-center justify-between gap-2 bg-black/20 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                status === 'connected' ? 'bg-[#30D158]' : 'bg-[#FFD60A] animate-pulse'
              }`}
            />
            <h3 className="text-sm font-semibold text-white truncate">
              {status === 'searching' ? 'Matching...' : 'Messages'}
            </h3>
            {chatMode === 'text' && status === 'connected' && (
              <span className="text-xs font-mono text-zinc-400">
                {formatDuration(sessionSeconds)}
              </span>
            )}
          </div>
          {partner && (
            <p className="text-[11px] text-zinc-400 truncate mt-0.5 flex items-center gap-1.5">
              <Globe className="w-3 h-3 text-[#0A84FF] shrink-0" />
              <span className="truncate">
                {partner.country}
                {partner.sharedInterests.length > 0
                  ? ` • ${partner.sharedInterests.join(', ')}`
                  : ''}
              </span>
            </p>
          )}
        </div>

        {chatMode === 'text' && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onSkip}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                skipConfirming
                  ? 'bg-[#FF453A] text-white'
                  : 'bg-[#0A84FF] hover:bg-[#1a8eff] text-white'
              }`}
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>{skipConfirming ? 'Confirm' : 'Next'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenReport}
              aria-label="Report user"
              className="p-2 rounded-full bg-white/[0.08] hover:bg-[#FF453A]/20 text-zinc-300 hover:text-[#FF453A] transition-colors"
            >
              <Flag className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onLeave}
              aria-label="Back to lobby"
              className="p-2 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-zinc-300 hover:text-white transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Messages Feed */}
      <div ref={feedRef} className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
        {status === 'searching' && (
          <div className="h-full flex flex-col items-center justify-center text-center text-zinc-400 text-xs gap-2 py-12">
            <Radio className="w-6 h-6 text-[#0A84FF] animate-pulse" />
            <p>Finding someone with your vibe...</p>
          </div>
        )}

        {messages.map((m) =>
          m.sender === 'system' ? (
            <div key={m.id} className="flex justify-center">
              <div className="px-3.5 py-2 rounded-2xl bg-white/[0.06] border border-white/[0.1] text-[11px] text-zinc-300 text-center max-w-[92%] leading-relaxed">
                {m.text}
              </div>
            </div>
          ) : (
            <div
              key={m.id}
              className={`flex flex-col ${m.sender === 'me' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed break-words ${
                  m.sender === 'me'
                    ? 'bg-[#0A84FF] text-white rounded-br-sm shadow-sm'
                    : 'bg-white/[0.12] text-zinc-100 border border-white/[0.12] rounded-bl-sm'
                }`}
              >
                {m.text}
              </div>
              <span className="text-[10px] text-zinc-500 mt-1 px-1">
                {m.sender === 'me' ? 'You' : 'Stranger'} • {m.timestamp}
              </span>
            </div>
          )
        )}

        {partnerTyping && (
          <div className="flex items-center gap-2 text-xs text-zinc-400 pl-1">
            <span className="flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-pulse" />
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-pulse [animation-delay:150ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-pulse [animation-delay:300ms]" />
            </span>
            <span>Stranger is typing...</span>
          </div>
        )}
      </div>

      {/* Icebreaker Chips */}
      {status === 'connected' && messages.length <= 2 && (
        <div className="px-3 pb-2 flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {ICEBREAKERS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onSendMessage(prompt)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-white/[0.07] hover:bg-white/[0.15] border border-white/[0.12] text-[11px] text-zinc-200 hover:text-white transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Clean iMessage-style Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-white/[0.1] bg-black/20 flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          disabled={status !== 'connected'}
          value={messageInput}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={status === 'connected' ? 'iMessage-style chat...' : 'Waiting for match...'}
          autoComplete="off"
          className="flex-1 bg-white/[0.07] border border-white/[0.14] focus:border-[#0A84FF] rounded-full px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none disabled:opacity-50 transition-colors"
        />
        <button
          type="submit"
          disabled={status !== 'connected' || !messageInput.trim()}
          aria-label="Send message"
          className="p-2.5 rounded-full bg-[#0A84FF] hover:bg-[#1a8eff] disabled:opacity-40 text-white transition-colors shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
