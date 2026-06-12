import { useEffect, useRef, useState, useCallback } from "react";
import Hls from "hls.js";
import type { PlayerState, PlayerQuality } from "@/types";

const INITIAL_STATE: PlayerState = {
  isPlaying: false,
  isMuted: false,
  volume: 1,
  isFullscreen: false,
  isPiP: false,
  isTheater: false,
  quality: "auto",
  qualities: [],
  buffering: true,
  error: null,
  reconnectAttempts: 0,
};

const MAX_RECONNECT_ATTEMPTS = 5;

export function useHlsPlayer(videoRef: React.RefObject<HTMLVideoElement | null>, streamUrl: string | null) {
  const hlsRef = useRef<Hls | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [state, setState] = useState<PlayerState>(INITIAL_STATE);

  const update = useCallback((patch: Partial<PlayerState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  // Setup / teardown HLS instance whenever stream URL changes
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !streamUrl) return;

    update({ ...INITIAL_STATE, volume: state.volume, isMuted: state.isMuted, quality: "auto" });

    const cleanup = () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };

    cleanup();

    const attemptReconnect = (hls: Hls) => {
      setState((prev) => {
        if (prev.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
          return { ...prev, error: "Stream unavailable. Please try another channel.", buffering: false };
        }
        const attempt = prev.reconnectAttempts + 1;
        reconnectTimeoutRef.current = setTimeout(() => {
          hls.startLoad();
        }, Math.min(1000 * attempt, 5000));
        return { ...prev, reconnectAttempts: attempt, buffering: true, error: null };
      });
    };

    if (Hls.isSupported()) {
      const hls = new Hls({
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        liveSyncDurationCount: 3,
        enableWorker: true,
        lowLatencyMode: true,
        fragLoadingMaxRetry: 6,
        manifestLoadingMaxRetry: 6,
        levelLoadingMaxRetry: 6,
      });
      hlsRef.current = hls;

      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_evt, data) => {
        const levels = data.levels.map((lvl, idx) => ({
          id: idx,
          label: lvl.height ? `${lvl.height}p` : `Level ${idx}`,
          bitrate: lvl.bitrate,
        }));
        update({ qualities: levels, buffering: false, reconnectAttempts: 0, error: null });
        video.play().catch(() => {
          // autoplay might be blocked; user gesture required
        });
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_evt, data) => {
        const level = hls.levels[data.level];
        if (level) {
          update({ quality: level.height ? `${level.height}p` : "auto" });
        }
      });

      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              update({ buffering: true });
              attemptReconnect(hls);
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              attemptReconnect(hls);
              break;
          }
        }
      });

      hls.on(Hls.Events.BUFFER_APPENDING, () => update({ buffering: false }));
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Native HLS support (Safari)
      video.src = streamUrl;
      const onLoaded = () => {
        update({ buffering: false });
        video.play().catch(() => {});
      };
      const onError = () => update({ error: "Failed to load stream", buffering: false });
      video.addEventListener("loadedmetadata", onLoaded);
      video.addEventListener("error", onError);
      return () => {
        video.removeEventListener("loadedmetadata", onLoaded);
        video.removeEventListener("error", onError);
      };
    } else {
      update({ error: "HLS playback not supported in this browser.", buffering: false });
    }

    return cleanup;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streamUrl]);

  // Sync video element events -> state
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onPlay = () => update({ isPlaying: true });
    const onPause = () => update({ isPlaying: false });
    const onWaiting = () => update({ buffering: true });
    const onPlaying = () => update({ buffering: false });
    const onVolumeChange = () => update({ volume: video.volume, isMuted: video.muted });
    const onEnterPiP = () => update({ isPiP: true });
    const onLeavePiP = () => update({ isPiP: false });

    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("playing", onPlaying);
    video.addEventListener("volumechange", onVolumeChange);
    video.addEventListener("enterpictureinpicture", onEnterPiP);
    video.addEventListener("leavepictureinpicture", onLeavePiP);

    return () => {
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("volumechange", onVolumeChange);
      video.removeEventListener("enterpictureinpicture", onEnterPiP);
      video.removeEventListener("leavepictureinpicture", onLeavePiP);
    };
  }, [videoRef, update]);

  // Fullscreen change listener
  useEffect(() => {
    const onFsChange = () => update({ isFullscreen: !!document.fullscreenElement });
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, [update]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }, [videoRef]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
  }, [videoRef]);

  const setVolume = useCallback(
    (vol: number) => {
      const video = videoRef.current;
      if (!video) return;
      video.volume = Math.max(0, Math.min(1, vol));
      if (vol > 0 && video.muted) video.muted = false;
    },
    [videoRef]
  );

  const toggleFullscreen = useCallback((containerEl?: HTMLElement | null) => {
    const target = containerEl || videoRef.current;
    if (!target) return;
    if (!document.fullscreenElement) {
      target.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, [videoRef]);

  const togglePiP = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await video.requestPictureInPicture();
      }
    } catch {
      // PiP not supported / failed silently
    }
  }, [videoRef]);

  const setQuality = useCallback((quality: PlayerQuality) => {
    const hls = hlsRef.current;
    if (!hls) return;
    if (quality === "auto") {
      hls.currentLevel = -1;
      update({ quality: "auto" });
    } else {
      const idx = hls.levels.findIndex((l) => (l.height ? `${l.height}p` : "") === quality);
      if (idx >= 0) {
        hls.currentLevel = idx;
        update({ quality });
      }
    }
  }, [update]);

  const retry = useCallback(() => {
    const hls = hlsRef.current;
    update({ error: null, reconnectAttempts: 0, buffering: true });
    if (hls) {
      hls.startLoad();
    } else if (videoRef.current && streamUrl) {
      videoRef.current.src = streamUrl;
      videoRef.current.load();
    }
  }, [streamUrl, update, videoRef]);

  return {
    state,
    actions: {
      togglePlay,
      toggleMute,
      setVolume,
      toggleFullscreen,
      togglePiP,
      setQuality,
      retry,
    },
  };
}
