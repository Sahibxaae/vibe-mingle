import { useEffect, useRef, useState, useCallback, type RefObject } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { ChatMode, CountryOption, PartnerSession } from '../types/chat';
import {
  decryptText,
  deriveSharedSessionKey,
  encryptText,
  generateEphemeralKeyPair,
  isE2EESupported,
  type EncryptedPayload
} from '../utils/crypto';

const RAW_SIGNALING_URL =
  import.meta.env.VITE_SIGNALING_URL ||
  (import.meta.env.DEV ? 'http://localhost:3001' : 'https://vibe-mingle.onrender.com');
const SIGNALING_URL = RAW_SIGNALING_URL.replace(/\/$/, '');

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
  onSessionReplaced?: () => void;
  onRateLimited?: (message: string) => void;
}

function getOrCreateClientId(): string {
  try {
    const existing = localStorage.getItem('vibemingle_client_id');
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `vm-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('vibemingle_client_id', generated);
    return generated;
  } catch {
    return `vm-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function useWebRTCChat({
  localStreamRef,
  onMatched,
  onPartnerLeft,
  onMessage,
  onTyping,
  onReaction,
  onSessionReplaced,
  onRateLimited
}: UseWebRTCChatOptions) {
  const [socketConnected, setSocketConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [e2eeActive, setE2eeActive] = useState(false);
  const [e2eeFingerprint, setE2eeFingerprint] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

  // Ephemeral E2EE refs (wiped on every skip/leave/disconnect)
  const keyPairRef = useRef<CryptoKeyPair | null>(null);
  const localPublicKeyJwkRef = useRef<JsonWebKey | null>(null);
  const pendingPeerKeyRef = useRef<JsonWebKey | null>(null);
  const sharedKeyRef = useRef<CryptoKey | null>(null);

  const callbacksRef = useRef({
    onMatched,
    onPartnerLeft,
    onMessage,
    onTyping,
    onReaction,
    onSessionReplaced,
    onRateLimited
  });
  callbacksRef.current = {
    onMatched,
    onPartnerLeft,
    onMessage,
    onTyping,
    onReaction,
    onSessionReplaced,
    onRateLimited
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

    // Wipe ephemeral E2EE keys
    keyPairRef.current = null;
    localPublicKeyJwkRef.current = null;
    pendingPeerKeyRef.current = null;
    sharedKeyRef.current = null;
    setE2eeActive(false);
    setE2eeFingerprint(null);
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
    const clientId = getOrCreateClientId();
    const socket = io(SIGNALING_URL, {
      auth: { clientId },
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

      // Start ephemeral ECDH key exchange for E2EE text chat
      if (isE2EESupported()) {
        try {
          const { keyPair, publicKeyJwk } = await generateEphemeralKeyPair();
          keyPairRef.current = keyPair;
          localPublicKeyJwkRef.current = publicKeyJwk;
          socket.emit('e2ee-public-key', publicKeyJwk);

          if (pendingPeerKeyRef.current) {
            const peerKey = pendingPeerKeyRef.current;
            pendingPeerKeyRef.current = null;
            const { sharedKey, fingerprint } = await deriveSharedSessionKey(
              keyPair.privateKey,
              peerKey,
              publicKeyJwk
            );
            sharedKeyRef.current = sharedKey;
            setE2eeFingerprint(fingerprint);
            setE2eeActive(true);
          }
        } catch {
          // Fallback cleanly if Web Crypto is unavailable
        }
      }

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

    socket.on('e2ee-public-key', async (peerKeyJwk: JsonWebKey) => {
      if (!isE2EESupported()) return;
      if (!keyPairRef.current || !localPublicKeyJwkRef.current) {
        pendingPeerKeyRef.current = peerKeyJwk;
        return;
      }
      try {
        const { sharedKey, fingerprint } = await deriveSharedSessionKey(
          keyPairRef.current.privateKey,
          peerKeyJwk,
          localPublicKeyJwkRef.current
        );
        sharedKeyRef.current = sharedKey;
        setE2eeFingerprint(fingerprint);
        setE2eeActive(true);
      } catch {
        // Ignore invalid key payload
      }
    });

    socket.on('partner-left', () => {
      closePeerConnection();
      callbacksRef.current.onPartnerLeft();
    });

    socket.on('chat-message', async (payload: EncryptedPayload | string) => {
      if (typeof payload === 'string') {
        callbacksRef.current.onMessage(payload);
        return;
      }
      if (payload && typeof payload === 'object' && sharedKeyRef.current) {
        const decrypted = await decryptText(sharedKeyRef.current, payload);
        if (decrypted !== null) {
          callbacksRef.current.onMessage(decrypted);
        }
      }
    });

    socket.on('typing', () => {
      callbacksRef.current.onTyping();
    });

    socket.on('reaction', (emoji: string) => {
      callbacksRef.current.onReaction(emoji);
    });

    socket.on('session-replaced', () => {
      closePeerConnection();
      callbacksRef.current.onSessionReplaced?.();
    });

    socket.on('rate-limited', (msg: string) => {
      callbacksRef.current.onRateLimited?.(msg);
    });

    return () => {
      closePeerConnection();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [closePeerConnection, createPeerConnection, flushPendingCandidates]);

  const findMatch = useCallback(
    (mode: ChatMode, country: CountryOption, interests: string[], userCountry = 'Unknown') => {
      closePeerConnection();
      socketRef.current?.emit('find-match', {
        mode,
        countryCode: country.code,
        countryName: country.name,
        countryFlag: country.flag,
        userCountry,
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

  const sendMessage = useCallback(async (text: string) => {
    if (sharedKeyRef.current) {
      try {
        const encrypted = await encryptText(sharedKeyRef.current, text);
        socketRef.current?.emit('chat-message', encrypted);
        return;
      } catch {
        // Fall through if encryption fails
      }
    }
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
    e2eeActive,
    e2eeFingerprint,
    findMatch,
    cancelSearch,
    leaveRoom,
    sendMessage,
    sendTyping,
    sendReaction,
    replaceVideoTrack
  };
}
