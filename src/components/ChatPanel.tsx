import type { RefObject } from 'react';
import { Flag, LogOut, Radio, Send, SkipForward, Smile } from 'lucide-react';
import { ICEBREAKERS, QUICK_EMOJIS } from '../constants/chat';
import type { ChatMessage, ChatMode, ConnectionStatus, PartnerSession } from '../types/chat';
import { formatDuration } from '../utils/format';

interface ChatPanelProps {
  chatMode: ChatMode;
  status: ConnectionStatus;
  partner: PartnerSession | null;
  sessionSeconds: number;
  messages: ChatMessage[];
  partnerTyping: boolean;
  messageInput: string;
  showEmojiPicker: boolean;
  skipConfirming: boolean;
  chatEndRef: RefObject<HTMLDivElement | null>;
  onTypingChange: (val: string) => void;
  onSendMessage: (customText?: string) => void;
  onToggleEmojiPicker: () => void;
  onAppendEmoji: (emoji: string) => void;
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
  messageInput,
  showEmojiPicker,
  skipConfirming,
  chatEndRef,
  onTypingChange,
  onSendMessage,
  onToggleEmojiPicker,
  onAppendEmoji,
  onSkip,
  onOpenReport,
  onLeave
}: ChatPanelProps) {
  return (
    <div
      className={`${
        chatMode === 'video' ? 'lg:col-span-4' : 'w-full'
      } flex flex-col rounded-3xl bg-zinc-900/65 backdrop-blur-2xl border border-white/[0.09] overflow-hidden shadow-2xl min-h-[420px] max-h-[78vh]`}
    >
      {/* Chat Header */}
      <div className="px-4 py-3.5 border-b border-white/[0.07] flex items-center justify-between gap-2 bg-black/25">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                status === 'connected' ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
              }`}
            />
            <h3 className="text-sm font-semibold text-white truncate">
              {status === 'searching' ? 'Matching...' : 'Live Chat'}
            </h3>
            {chatMode === 'text' && status === 'connected' && (
              <span className="text-xs font-mono text-zinc-400">
                {formatDuration(sessionSeconds)}
              </span>
            )}
          </div>
          {partner && (
            <p className="text-[11px] text-zinc-400 truncate mt-0.5">
              {partner.countryFlag} {partner.country}
              {partner.sharedInterests.length > 0
                ? ` • ${partner.sharedInterests.join(', ')}`
                : ''}
            </p>
          )}
        </div>

        {chatMode === 'text' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onSkip}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                skipConfirming
                  ? 'bg-rose-600 text-white'
                  : 'bg-violet-600 hover:bg-violet-500 text-white'
              }`}
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>{skipConfirming ? 'Confirm' : 'Next'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenReport}
              aria-label="Report user"
              className="p-1.5 rounded-xl bg-white/[0.05] hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300 transition-colors"
            >
              <Flag className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onLeave}
              aria-label="Back to lobby"
              className="p-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] text-zinc-400 hover:text-white transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {status === 'searching' && (
          <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500 text-xs gap-2 py-12">
            <Radio className="w-6 h-6 text-violet-400 animate-pulse" />
            <p>Finding someone with your vibe...</p>
          </div>
        )}

        {messages.map((m) =>
          m.sender === 'system' ? (
            <div key={m.id} className="flex justify-center">
              <div className="px-3.5 py-2 rounded-2xl bg-white/[0.04] border border-white/[0.07] text-[11px] text-zinc-400 text-center max-w-[92%] leading-relaxed">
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
                    ? 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white rounded-br-md shadow-md shadow-violet-600/20'
                    : 'bg-zinc-800/90 text-zinc-100 border border-white/[0.07] rounded-bl-md'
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
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:150ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:300ms]" />
            </span>
            <span>Stranger is typing...</span>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Icebreaker Chips (when conversation just started) */}
      {status === 'connected' && messages.length <= 2 && (
        <div className="px-3 pb-2 flex gap-1.5 overflow-x-auto no-scrollbar">
          {ICEBREAKERS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onSendMessage(prompt)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-violet-500/20 border border-white/[0.08] hover:border-violet-500/35 text-[11px] text-zinc-300 hover:text-white transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Emoji Picker Popover */}
      {showEmojiPicker && (
        <div className="mx-3 mb-2 p-2 rounded-2xl bg-zinc-900 border border-white/10 flex flex-wrap gap-1.5 shadow-xl">
          {QUICK_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => onAppendEmoji(em)}
              className="w-8 h-8 rounded-xl hover:bg-white/10 flex items-center justify-center text-lg transition-transform active:scale-110"
            >
              {em}
            </button>
          ))}
        </div>
      )}

      {/* Chat Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSendMessage();
        }}
        className="p-3 border-t border-white/[0.07] bg-black/30 flex items-center gap-2"
      >
        <button
          type="button"
          disabled={status !== 'connected'}
          onClick={onToggleEmojiPicker}
          aria-label="Toggle emoji picker"
          className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.07] disabled:opacity-40 transition-colors"
        >
          <Smile className="w-5 h-5" />
        </button>
        <input
          type="text"
          disabled={status !== 'connected'}
          value={messageInput}
          onChange={(e) => onTypingChange(e.target.value)}
          placeholder={status === 'connected' ? 'Type a message...' : 'Waiting for match...'}
          className="flex-1 bg-white/[0.05] border border-white/[0.08] focus:border-violet-500/60 rounded-xl px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={status !== 'connected' || !messageInput.trim()}
          aria-label="Send message"
          className="p-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white transition-colors"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
