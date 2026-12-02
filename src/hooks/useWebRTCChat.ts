import { useEffect, useRef, useState, useCallback, type RefObject } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { ChatMode, CountryOption, PartnerSession } from '../types/chat';

const SIGNALING_URL =
  import.meta.env.VITE_SIGNALING_URL ||
  (import.meta.env.DEV ? 'http://localhost:3001' : window.location.origin);

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

interface MatchedPayload {
  roomId: string;
  initiator: boolean;
  mode: ChatMode;
  partnerCountry: string;
  partnerCountryFlag: string;
  sharedInterests: string[];
}

interface UseWebRTCChatOptions {
  localStreamRef: RefObject<MediaStream | null>;
  onMatched: (session: PartnerSession) => void;
  onPartnerLeft: () => void;
  onMessage: (text: string) => void;
  onTyping: () => void;
  onReaction: (emoji: string) => void;
}

export function useWebRTCChat({
  localStreamRef,
  onMatched,
  onPartnerLeft,
  onMessage,
  onTyping,
  onReaction
}: UseWebRTCChatOptions) {
  const [socketConnected, setSocketConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

  const callbacksRef = useRef({
    onMatched,
    onPartnerLeft,
    onMessage,
    onTyping,
    onReaction
  });
  callbacksRef.current = {
    onMatched,
    onPartnerLeft,
    onMessage,
    onTyping,
    onReaction
  };

  const closePeerConnection = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    pendingCandidatesRef.current = [];
    setRemoteStream(null);
  }, []);

  const createPeerConnection = useCallback(
    (mode: ChatMode) => {
      closePeerConnection();

      const pc = new RTCPeerConnection(ICE_SERVERS);
      pcRef.current = pc;

      const stream = localStreamRef.current;
      if (stream) {
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });
      } else if (mode === 'video') {
        // Allow receiving remote video/audio even if local camera is not enabled
        pc.addTransceiver('video', { direction: 'recvonly' });
        pc.addTransceiver('audio', { direction: 'recvonly' });
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socketRef.current?.emit('webrtc-ice-candidate', event.candidate.toJSON());
        }
      };

      pc.ontrack = (event) => {
        const [incomingStream] = event.streams;
        if (incomingStream) {
          setRemoteStream(incomingStream);
        } else {
          setRemoteStream((prev) => {
            const next = prev ? new MediaStream(prev.getTracks()) : new MediaStream();
            next.addTrack(event.track);
            return next;
          });
        }
      };

      return pc;
    },
    [closePeerConnection, localStreamRef]
  );

  const flushPendingCandidates = useCallback(async (pc: RTCPeerConnection) => {
    while (pendingCandidatesRef.current.length > 0) {
      const candidate = pendingCandidatesRef.current.shift();
      if (candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // Ignore stale candidate errors
        }
      }
    }
  }, []);

  useEffect(() => {
    const socket = io(SIGNALING_URL, {
      transports: ['websocket', 'polling']
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
      closePeerConnection();
    });

    socket.on('online-count', (count: number) => {
      setOnlineCount(count);
    });

    socket.on('matched', async (data: MatchedPayload) => {
      const session: PartnerSession = {
        id: data.roomId,
        country: data.partnerCountry,
        countryFlag: data.partnerCountryFlag,
        sharedInterests: data.sharedInterests,
        mode: data.mode,
        isLocalTabPeer: false
      };
      callbacksRef.current.onMatched(session);

      if (data.mode === 'video') {
        const pc = createPeerConnection(data.mode);
        if (data.initiator) {
          try {
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            socket.emit('webrtc-offer', offer);
          } catch {
            // Ignore offer failure if peer disconnected mid-handshake
          }
        }
      }
    });

    socket.on('webrtc-offer', async (offer: RTCSessionDescriptionInit) => {
      const pc = pcRef.current || createPeerConnection('video');
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        await flushPendingCandidates(pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('webrtc-answer', answer);
      } catch {
        // Ignore signaling race condition
      }
    });

    socket.on('webrtc-answer', async (answer: RTCSessionDescriptionInit) => {
      const pc = pcRef.current;
      if (!pc) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
        await flushPendingCandidates(pc);
      } catch {
        // Ignore signaling race condition
      }
    });

    socket.on('webrtc-ice-candidate', async (candidate: RTCIceCandidateInit) => {
      const pc = pcRef.current;
      if (!pc || !pc.remoteDescription) {
        pendingCandidatesRef.current.push(candidate);
        return;
      }
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Ignore stale ICE candidate
      }
    });

    socket.on('partner-left', () => {
      closePeerConnection();
      callbacksRef.current.onPartnerLeft();
    });

    socket.on('chat-message', (text: string) => {
      callbacksRef.current.onMessage(text);
    });

    socket.on('typing', () => {
      callbacksRef.current.onTyping();
    });

    socket.on('reaction', (emoji: string) => {
      callbacksRef.current.onReaction(emoji);
    });

    return () => {
      closePeerConnection();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [closePeerConnection, createPeerConnection, flushPendingCandidates]);

  const findMatch = useCallback(
    (mode: ChatMode, country: CountryOption, interests: string[]) => {
      closePeerConnection();
      socketRef.current?.emit('find-match', {
        mode,
        countryCode: country.code,
        countryName: country.name,
        countryFlag: country.flag,
        interests
      });
    },
    [closePeerConnection]
  );

  const cancelSearch = useCallback(() => {
    closePeerConnection();
    socketRef.current?.emit('cancel-search');
  }, [closePeerConnection]);

  const leaveRoom = useCallback(() => {
    closePeerConnection();
    socketRef.current?.emit('leave-room');
  }, [closePeerConnection]);

  const sendMessage = useCallback((text: string) => {
    socketRef.current?.emit('chat-message', text);
  }, []);

  const sendTyping = useCallback(() => {
    socketRef.current?.emit('typing');
  }, []);

  const sendReaction = useCallback((emoji: string) => {
    socketRef.current?.emit('reaction', emoji);
  }, []);

  const replaceVideoTrack = useCallback(async (newTrack: MediaStreamTrack) => {
    const pc = pcRef.current;
    if (!pc) return;
    const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
    if (sender) {
      try {
        await sender.replaceTrack(newTrack);
      } catch {
        // Ignore if peer connection is closing
      }
    }
  }, []);

  return {
    socketConnected,
    onlineCount,
    remoteStream,
    findMatch,
    cancelSearch,
    leaveRoom,
    sendMessage,
    sendTyping,
    sendReaction,
    replaceVideoTrack
  };
}
