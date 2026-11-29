import { useEffect, useRef, useCallback } from 'react';

interface BroadcastPayload {
  type: 'message' | 'typing' | 'reaction';
  from: string;
  text?: string;
  emoji?: string;
}

interface UseLocalPeerChannelOptions {
  onMessage: (text: string) => void;
  onTyping: () => void;
  onReaction: (emoji: string) => void;
}

export function useLocalPeerChannel({
  onMessage,
  onTyping,
  onReaction
}: UseLocalPeerChannelOptions) {
  const channelRef = useRef<BroadcastChannel | null>(null);
  const tabIdRef = useRef<string>(`tab-${Math.random().toString(36).slice(2, 9)}`);

  // Keep latest callbacks in refs so the channel doesn't reconnect on every render
  const callbacksRef = useRef({ onMessage, onTyping, onReaction });
  callbacksRef.current = { onMessage, onTyping, onReaction };

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel('vibemingle-local-p2p');
    channelRef.current = ch;

    ch.onmessage = (event: MessageEvent<BroadcastPayload>) => {
      const payload = event.data;
      if (!payload || payload.from === tabIdRef.current) return;

      if (payload.type === 'message') {
        callbacksRef.current.onMessage(payload.text || '');
      } else if (payload.type === 'typing') {
        callbacksRef.current.onTyping();
      } else if (payload.type === 'reaction' && payload.emoji) {
        callbacksRef.current.onReaction(payload.emoji);
      }
    };

    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, []);

  const broadcastMessage = useCallback((text: string) => {
    channelRef.current?.postMessage({
      type: 'message',
      from: tabIdRef.current,
      text
    });
  }, []);

  const broadcastTyping = useCallback(() => {
    channelRef.current?.postMessage({
      type: 'typing',
      from: tabIdRef.current
    });
  }, []);

  const broadcastReaction = useCallback((emoji: string) => {
    channelRef.current?.postMessage({
      type: 'reaction',
      from: tabIdRef.current,
      emoji
    });
  }, []);

  return {
    broadcastMessage,
    broadcastTyping,
    broadcastReaction
  };
}
