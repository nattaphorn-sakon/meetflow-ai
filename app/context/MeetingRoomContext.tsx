"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

type MediaStatus = "idle" | "requesting" | "ready" | "denied" | "unsupported";

type MeetingRoomValue = {
  micOn: boolean;
  cameraOn: boolean;
  recording: boolean;
  mediaStatus: MediaStatus;
  mediaError: string | null;
  elapsed: string;
  stream: MediaStream | null;
  outgoingStream: MediaStream | null;
  screenStream: MediaStream | null;
  screenSharing: boolean;
  startLocalMedia: () => Promise<void>;
  toggleMic: () => Promise<void>;
  toggleCamera: () => Promise<void>;
  toggleScreenShare: () => Promise<void>;
  stopAll: () => void;
};

const MeetingRoomContext = createContext<MeetingRoomValue | null>(null);

function formatElapsed(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function logMediaError(error: unknown) {
  const err = error as { name?: string; message?: string } | null;
  console.error("[MEDIA ERROR]", {
    name: err?.name ?? "UnknownError",
    message: err?.message ?? String(error),
  });
}

function mediaErrorName(error: unknown): string {
  if (error && typeof error === "object" && "name" in error) {
    return String((error as { name?: string }).name || "");
  }
  return "";
}

function messageForMediaError(error: unknown): string {
  if (typeof window !== "undefined" && !window.isSecureContext) {
    return "Camera and microphone need a secure HTTPS connection. Open the app using the https:// link.";
  }
  switch (mediaErrorName(error)) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return "Camera or microphone access is blocked. Please allow access in your browser settings and reload.";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No camera or microphone was found on this device.";
    case "NotReadableError":
    case "TrackStartError":
      return "Camera or microphone is already in use by another app or browser tab.";
    case "OverconstrainedError":
    case "ConstraintNotSatisfiedError":
      return "The requested camera or microphone settings are not supported on this device.";
    case "SecurityError":
      return "Camera or microphone access is blocked by the browser. Use HTTPS and allow access when prompted.";
    case "NotSupportedError":
      return "This browser does not support camera or microphone access.";
    default:
      return "Could not access camera or microphone.";
  }
}

async function queryMediaPermission(
  name: "camera" | "microphone"
): Promise<PermissionState | "unsupported"> {
  try {
    if (!navigator.permissions?.query) return "unsupported";
    const status = await navigator.permissions.query({
      name,
    } as PermissionDescriptor);
    return status.state;
  } catch {
    return "unsupported";
  }
}

const MOBILE_AUDIO_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
};

const MOBILE_VIDEO_CONSTRAINTS: MediaTrackConstraints = {
  facingMode: { ideal: "user" },
  width: { ideal: 1280 },
  height: { ideal: 720 },
};

async function getMedia(
  constraints: MediaStreamConstraints
): Promise<{ stream: MediaStream | null; error: unknown }> {
  try {
    if (typeof window !== "undefined" && !window.isSecureContext) {
      return {
        stream: null,
        error: {
          name: "SecurityError",
          message: "Secure context (HTTPS) required for getUserMedia",
        },
      };
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      return {
        stream: null,
        error: {
          name: "NotSupportedError",
          message: "mediaDevices.getUserMedia is unavailable",
        },
      };
    }
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    return { stream, error: null };
  } catch (error) {
    logMediaError(error);
    return { stream: null, error };
  }
}

function logCameraError(error: unknown) {
  const err = error as { name?: string; message?: string } | null;
  console.error("[CAMERA ERROR]", {
    name: err?.name ?? "UnknownError",
    message: err?.message ?? String(error),
  });
}

async function acquireMicrophone(): Promise<{ stream: MediaStream | null; error: unknown }> {
  const first = await getMedia({ audio: MOBILE_AUDIO_CONSTRAINTS, video: false });
  if (first.stream) return first;
  return getMedia({ audio: true, video: false });
}

async function acquireCamera(): Promise<{ stream: MediaStream | null; error: unknown }> {
  const first = await getMedia({ video: MOBILE_VIDEO_CONSTRAINTS, audio: false });
  if (first.stream) return first;
  logCameraError(first.error);

  let devices: MediaDeviceInfo[] = [];
  try {
    devices = await navigator.mediaDevices.enumerateDevices();
  } catch (error) {
    logCameraError(error);
  }
  const videoInputs = devices.filter((device) => device.kind === "videoinput");
  const audioInputs = devices.filter((device) => device.kind === "audioinput");
  console.info("[MEDIA DEVICES]", {
    videoInputs: videoInputs.map((device) => ({
      deviceId: device.deviceId,
      label: device.label,
    })),
    audioInputs: audioInputs.map((device) => ({
      deviceId: device.deviceId,
      label: device.label,
    })),
  });

  for (const device of videoInputs) {
    if (!device.deviceId) continue;
    const exact = await getMedia({
      video: { deviceId: { exact: device.deviceId } },
      audio: false,
    });
    if (exact.stream) return exact;
    logCameraError(exact.error);
  }

  const fallback = await getMedia({ video: true, audio: false });
  if (!fallback.stream) logCameraError(fallback.error);
  return fallback;
}

function addTracks(target: MediaStream, source: MediaStream) {
  for (const track of source.getTracks()) {
    if (!target.getTracks().some((existing) => existing.id === track.id)) {
      target.addTrack(track);
    }
  }
}

export function MeetingRoomProvider({ children }: { children: ReactNode }) {
  const [micOn, setMicOn] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [mediaStatus, setMediaStatus] = useState<MediaStatus>("idle");
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);

  const stopScreenShare = useCallback(() => {
    screenStreamRef.current?.getTracks().forEach((track) => track.stop());
    screenStreamRef.current = null;
    setScreenStream(null);
  }, []);

  const toggleScreenShare = useCallback(async () => {
    if (screenStreamRef.current) {
      stopScreenShare();
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) return;
    try {
      const next = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      const videoTrack = next.getVideoTracks()[0];
      if (!videoTrack) return;
      screenStreamRef.current = next;
      setScreenStream(next);
      videoTrack.onended = stopScreenShare;
    } catch {
      // The user cancelled the browser share dialog.
    }
  }, [stopScreenShare]);

  const outgoingStream = useMemo(() => {
    const tracks = [
      ...(stream?.getAudioTracks() ?? []),
      ...(screenStream?.getVideoTracks() ?? stream?.getVideoTracks() ?? []),
    ];
    return tracks.length > 0 ? new MediaStream(tracks) : null;
  }, [screenStream, stream]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((value) => value + 1);
    }, 1000);
    return () => {
      window.clearInterval(timer);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      screenStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const publishStream = useCallback((next: MediaStream | null, flags?: { micOn: boolean; cameraOn: boolean }) => {
    const published = next ? new MediaStream(next.getTracks()) : null;
    streamRef.current = published;
    setStream(published);
    if (flags) {
      setMicOn(flags.micOn);
      setCameraOn(flags.cameraOn);
    }
    setMediaStatus(published && published.getTracks().length > 0 ? "ready" : "idle");
  }, []);

  const acquireLocalMedia = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setMediaStatus("unsupported");
      setMediaError("This browser does not support camera or microphone access.");
      setMicOn(false);
      setCameraOn(false);
      return;
    }

    const [cameraPermission, microphonePermission] = await Promise.all([
      queryMediaPermission("camera"),
      queryMediaPermission("microphone"),
    ]);
    console.info("[MEDIA PERMISSION]", {
      camera: cameraPermission,
      microphone: microphonePermission,
    });

    setMediaStatus("requesting");
    setMediaError(null);

    const audioOnly = await acquireMicrophone();
    const videoOnly = await acquireCamera();
    const combined = new MediaStream();
    if (audioOnly.stream) addTracks(combined, audioOnly.stream);
    if (videoOnly.stream) addTracks(combined, videoOnly.stream);

    if (audioOnly.stream && !videoOnly.stream) {
      setMediaError("Camera is unavailable. You can retry with the camera button.");
    } else if (videoOnly.stream && !audioOnly.stream) {
      setMediaError("Microphone is unavailable. Continuing with camera only.");
    } else if (!audioOnly.stream && !videoOnly.stream) {
      setMediaError(messageForMediaError(videoOnly.error || audioOnly.error));
    } else {
      setMediaError(null);
    }

    publishStream(combined, {
      micOn: Boolean(audioOnly.stream?.getAudioTracks()[0]?.enabled),
      cameraOn: Boolean(videoOnly.stream?.getVideoTracks()[0]?.enabled),
    });
    if (combined.getTracks().length === 0) {
      setMediaStatus("denied");
    }
  }, [publishStream]);

  const stopKind = useCallback((kind: "audio" | "video") => {
    const current = streamRef.current;
    if (!current) return;
    const tracks = kind === "audio" ? current.getAudioTracks() : current.getVideoTracks();
    for (const track of tracks) {
      current.removeTrack(track);
      track.stop();
    }
  }, []);

  const applyConstraints = useCallback(
    async (nextMic: boolean, nextCamera: boolean) => {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setMediaStatus("unsupported");
        setMediaError("This browser does not support camera or microphone access.");
        setMicOn(false);
        setCameraOn(false);
        return;
      }

      let current = streamRef.current;
      if (!current) {
        current = new MediaStream();
        streamRef.current = current;
      }

      try {
        if (!nextMic) {
          stopKind("audio");
        } else if (!current.getAudioTracks().some((track) => track.readyState === "live")) {
          setMediaStatus("requesting");
          const extra = await acquireMicrophone();
          if (extra.stream) addTracks(current, extra.stream);
          else throw extra.error;
        }

        if (!nextCamera) {
          stopKind("video");
        } else if (!current.getVideoTracks().some((track) => track.readyState === "live")) {
          setMediaStatus("requesting");
          const extra = await acquireCamera();
          if (extra.stream) {
            const nextVideo = extra.stream.getVideoTracks()[0];
            current.getVideoTracks().forEach((track) => {
              current.removeTrack(track);
              if (track !== nextVideo) track.stop();
            });
            if (nextVideo && !current.getVideoTracks().some((track) => track.id === nextVideo.id)) {
              current.addTrack(nextVideo);
            }
          } else {
            throw extra.error;
          }
        }

        current.getAudioTracks().forEach((track) => {
          track.enabled = nextMic;
        });
        current.getVideoTracks().forEach((track) => {
          if (track.readyState === "live") track.enabled = nextCamera;
        });
        const micReady = nextMic && current.getAudioTracks().some((track) => track.readyState === "live");
        const cameraReady =
          nextCamera && current.getVideoTracks().some((track) => track.readyState === "live");
        publishStream(current, { micOn: micReady, cameraOn: cameraReady });
        if ((nextCamera && cameraReady) || (nextMic && micReady)) {
          setMediaError(null);
        }
      } catch (error) {
        logMediaError(error);
        logCameraError(error);
        setMediaError(messageForMediaError(error));
        publishStream(current, {
          micOn: current.getAudioTracks().some((track) => track.readyState === "live" && track.enabled),
          cameraOn: current.getVideoTracks().some((track) => track.readyState === "live" && track.enabled),
        });
      }
    },
    [publishStream, stopKind]
  );

  const startLocalMedia = useCallback(async () => {
    await acquireLocalMedia();
  }, [acquireLocalMedia]);

  const toggleMic = useCallback(async () => {
    await applyConstraints(!micOn, cameraOn);
  }, [applyConstraints, cameraOn, micOn]);

  const toggleCamera = useCallback(async () => {
    await applyConstraints(micOn, !cameraOn);
  }, [applyConstraints, cameraOn, micOn]);

  const stopAll = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setStream(null);
    setMicOn(false);
    setCameraOn(false);
    setMediaStatus("idle");
    stopScreenShare();
  }, [stopScreenShare]);

  return (
    <MeetingRoomContext.Provider
      value={{
        micOn,
        cameraOn,
        recording: false,
        mediaStatus,
        mediaError,
        elapsed: formatElapsed(elapsedSeconds),
        stream,
        outgoingStream,
        screenStream,
        screenSharing: Boolean(screenStream),
        startLocalMedia,
        toggleMic,
        toggleCamera,
        toggleScreenShare,
        stopAll,
      }}
    >
      {children}
    </MeetingRoomContext.Provider>
  );
}

export function useMeetingRoom() {
  const context = useContext(MeetingRoomContext);
  if (!context) {
    throw new Error("useMeetingRoom must be used inside MeetingRoomProvider");
  }
  return context;
}
