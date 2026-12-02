import { useState, useRef, useCallback, useEffect } from 'react';
import type { ChatMode, ConnectionStatus } from '../types/chat';

export type CameraFacing = 'user' | 'environment';

interface UseMediaStreamOptions {
  status: ConnectionStatus;
  chatMode: ChatMode;
  onToast: (msg: string) => void;
  onVideoTrackReplaced?: (track: MediaStreamTrack) => void;
}

export function useMediaStream({
  status,
  chatMode,
  onToast,
  onVideoTrackReplaced
}: UseMediaStreamOptions) {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [facingMode, setFacingMode] = useState<CameraFacing>('user');
  const [switchingCamera, setSwitchingCamera] = useState(false);

  const localStreamRef = useRef<MediaStream | null>(null);
  const lobbyVideoRef = useRef<HTMLVideoElement | null>(null);
  const pipVideoRef = useRef<HTMLVideoElement | null>(null);
  const onVideoTrackReplacedRef = useRef(onVideoTrackReplaced);
  onVideoTrackReplacedRef.current = onVideoTrackReplaced;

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
  }, [status, chatMode, cameraActive, camEnabled, facingMode, attachLocalStream]);

  const enableCamera = useCallback(async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera preview is unavailable in this browser context.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode },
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
  }, [attachLocalStream, facingMode, onToast]);

  const switchCamera = useCallback(async () => {
    if (switchingCamera) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onToast('Camera switching is unavailable in this browser.');
      return;
    }

    if (!localStreamRef.current) {
      await enableCamera();
      return;
    }

    const nextFacing: CameraFacing = facingMode === 'user' ? 'environment' : 'user';
    setSwitchingCamera(true);

    try {
      let newVideoStream: MediaStream | null = null;
      try {
        newVideoStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: { exact: nextFacing } },
          audio: false
        });
      } catch {
        // Fallback for desktop webcams or browsers that don't support exact facingMode
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter((d) => d.kind === 'videoinput');
        const currentTrack = localStreamRef.current.getVideoTracks()[0];
        const currentDeviceId = currentTrack?.getSettings().deviceId;
        const nextDevice = videoDevices.find((d) => d.deviceId !== currentDeviceId);

        if (nextDevice) {
          newVideoStream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 }, deviceId: { exact: nextDevice.deviceId } },
            audio: false
          });
        }
      }

      if (!newVideoStream) {
        onToast('No secondary camera detected on this device');
        return;
      }

      const newVideoTrack = newVideoStream.getVideoTracks()[0];
      if (!newVideoTrack) return;

      newVideoTrack.enabled = camEnabled;

      const currentStream = localStreamRef.current;
      const oldVideoTracks = currentStream.getVideoTracks();
      oldVideoTracks.forEach((track) => {
        currentStream.removeTrack(track);
        track.stop();
      });
      currentStream.addTrack(newVideoTrack);

      // Force video elements to pick up the updated track
      if (lobbyVideoRef.current) {
        lobbyVideoRef.current.srcObject = null;
        lobbyVideoRef.current.srcObject = currentStream;
      }
      if (pipVideoRef.current) {
        pipVideoRef.current.srcObject = null;
        pipVideoRef.current.srcObject = currentStream;
      }

      onVideoTrackReplacedRef.current?.(newVideoTrack);
      setFacingMode(nextFacing);
      setCameraActive(true);
      onToast(nextFacing === 'environment' ? 'Switched to back camera' : 'Switched to front camera');
    } catch {
      onToast('Could not switch camera');
    } finally {
      setSwitchingCamera(false);
    }
  }, [camEnabled, enableCamera, facingMode, onToast, switchingCamera]);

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
    facingMode,
    switchingCamera,
    lobbyVideoRef,
    pipVideoRef,
    enableCamera,
    switchCamera,
    stopCamera,
    toggleMic,
    toggleCam
  };
}
