import { useState, useRef, useCallback, useEffect } from 'react';
import type { ChatMode, ConnectionStatus } from '../types/chat';

interface UseMediaStreamOptions {
  status: ConnectionStatus;
  chatMode: ChatMode;
  onToast: (msg: string) => void;
}

export function useMediaStream({ status, chatMode, onToast }: UseMediaStreamOptions) {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);

  const localStreamRef = useRef<MediaStream | null>(null);
  const lobbyVideoRef = useRef<HTMLVideoElement | null>(null);
  const pipVideoRef = useRef<HTMLVideoElement | null>(null);

  const attachLocalStream = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    if (lobbyVideoRef.current && lobbyVideoRef.current.srcObject !== stream) {
      lobbyVideoRef.current.srcObject = stream;
    }
    if (pipVideoRef.current && pipVideoRef.current.srcObject !== stream) {
      pipVideoRef.current.srcObject = stream;
    }
  }, []);

  useEffect(() => {
    attachLocalStream();
  }, [status, chatMode, cameraActive, camEnabled, attachLocalStream]);

  const enableCamera = useCallback(async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera preview is unavailable in this browser context.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: true
      });
      localStreamRef.current = stream;
      setCameraActive(true);
      setCamEnabled(true);
      setMicEnabled(true);
      attachLocalStream();
      onToast('Camera & microphone ready');
    } catch {
      setCameraError(
        'Camera access was blocked or no device was found. You can still test the full interface.'
      );
    }
  }, [attachLocalStream, onToast]);

  const stopCamera = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const toggleMic = useCallback(() => {
    setMicEnabled((prev) => {
      const next = !prev;
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((t) => {
          t.enabled = next;
        });
      }
      return next;
    });
  }, []);

  const toggleCam = useCallback(() => {
    setCamEnabled((prev) => {
      const next = !prev;
      if (localStreamRef.current) {
        localStreamRef.current.getVideoTracks().forEach((t) => {
          t.enabled = next;
        });
      }
      return next;
    });
  }, []);

  useEffect(() => {
    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  return {
    localStreamRef,
    cameraActive,
    cameraError,
    micEnabled,
    camEnabled,
    lobbyVideoRef,
    pipVideoRef,
    enableCamera,
    stopCamera,
    toggleMic,
    toggleCam
  };
}
