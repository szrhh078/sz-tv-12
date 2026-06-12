import { useRef, useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  PictureInPicture2,
  Settings,
  RotateCcw,
  AlertTriangle,
  Loader2,
  X,
  Rows3,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Channel } from "@/types";
import { useHlsPlayer } from "@/hooks/useHlsPlayer";
import { usePlayerUIStore } from "@/store/playerStore";
import { useUserStore } from "@/store/userStore";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface VideoPlayerProps {
  channel: Channel;
  onNextChannel?: () => void;
  onPrevChannel?: () => void;
}

export function VideoPlayer({ channel, onNextChannel, onPrevChannel }: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const navigate = useNavigate();
  const { state, actions } = useHlsPlayer(videoRef, channel.url);
  const [showControls, setShowControls] = useState(true);
  const controlsTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTheater = usePlayerUIStore((s) => s.isTheaterMode);
  const setTheater = usePlayerUIStore((s) => s.setTheaterMode);
  const setMiniPlayer = usePlayerUIStore((s) => s.setMiniPlayerChannel);
  const isFavorite = useUserStore((s) => s.isFavorite(channel.id));
  const toggleFavorite = useUserStore((s) => s.toggleFavorite);

  const resetControlsTimer = useCallback(() => {
    setShowControls(true);
    if (controlsTimeout.current) clearTimeout(controlsTimeout.current);
    controlsTimeout.current = setTimeout(() => {
      if (state.isPlaying) setShowControls(false);
    }, 3000);
  }, [state.isPlaying]);

  useEffect(() => {
    resetControlsTimer();
    return () => {
      if (controlsTimeout.current) clearTimeout(controlsTimeout.current);
    };
  }, [resetControlsTimer]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)) return;
      switch (e.key.toLowerCase()) {
        case " ":
        case "k":
          e.preventDefault();
          actions.togglePlay();
          break;
        case "m":
          actions.toggleMute();
          break;
        case "f":
          actions.toggleFullscreen(containerRef.current);
          break;
        case "p":
          actions.togglePiP();
          break;
        case "t":
          setTheater(!isTheater);
          break;
        case "arrowup":
          e.preventDefault();
          actions.setVolume(state.volume + 0.1);
          break;
        case "arrowdown":
          e.preventDefault();
          actions.setVolume(state.volume - 0.1);
          break;
        case "arrowright":
          if (onNextChannel) onNextChannel();
          break;
        case "arrowleft":
          if (onPrevChannel) onPrevChannel();
          break;
        case "escape":
          if (state.isFullscreen) actions.toggleFullscreen(containerRef.current);
          break;
      }
      resetControlsTimer();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [actions, state, isTheater, setTheater, onNextChannel, onPrevChannel, resetControlsTimer]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "group relative w-full overflow-hidden bg-black select-none",
        isTheater ? "aspect-auto h-[80vh]" : "aspect-video rounded-2xl"
      )}
      onMouseMove={resetControlsTimer}
      onClick={resetControlsTimer}
    >
      <video
        ref={videoRef}
        className="h-full w-full object-contain"
        playsInline
        autoPlay
        muted={state.isMuted}
        onClick={actions.togglePlay}
      />

      {/* Buffering spinner */}
      {state.buffering && !state.error && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/30">
          <Loader2 className="h-12 w-12 animate-spin text-brand-500" />
        </div>
      )}

      {/* Error overlay */}
      {state.error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/80 px-6 text-center">
          <AlertTriangle className="h-12 w-12 text-amber-400" />
          <div>
            <p className="text-lg font-semibold text-white">Stream Error</p>
            <p className="mt-1 text-sm text-white/60">{state.error}</p>
          </div>
          <Button onClick={actions.retry} variant="brand">
            <RotateCcw className="h-4 w-4" /> Retry
          </Button>
        </div>
      )}

      {/* Reconnecting indicator */}
      {state.reconnectAttempts > 0 && !state.error && (
        <div className="absolute top-4 left-4 flex items-center gap-2 rounded-full glass px-3 py-1.5 text-xs font-medium text-amber-300">
          <Loader2 className="h-3 w-3 animate-spin" />
          Reconnecting... ({state.reconnectAttempts}/5)
        </div>
      )}

      {/* Controls overlay */}
      <AnimatePresence>
        {showControls && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-black/80 via-transparent to-black/50"
          >
            {/* Top bar */}
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => navigate(-1)}
                  className="rounded-full p-2 glass text-white hover:bg-white/20 transition-colors focus-ring"
                  aria-label="Go back"
                >
                  <X className="h-5 w-5" />
                </button>
                {channel.logo && (
                  <img src={channel.logo} alt="" className="h-8 w-8 rounded object-contain bg-white/10 p-1" />
                )}
                <div className="min-w-0">
                  <p className="truncate font-semibold text-white text-shadow-lg">{channel.name}</p>
                  <p className="truncate text-xs text-white/60">{channel.group}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => toggleFavorite(channel)}
                  className={cn(
                    "rounded-full p-2 glass text-white hover:bg-white/20 transition-colors focus-ring",
                    isFavorite && "text-brand-400"
                  )}
                  aria-label="Toggle favorite"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill={isFavorite ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                    <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
                  </svg>
                </button>
                <button
                  onClick={() => setTheater(!isTheater)}
                  className="hidden rounded-full p-2 glass text-white hover:bg-white/20 transition-colors focus-ring sm:inline-flex"
                  aria-label="Theater mode"
                >
                  <Rows3 className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Center play/pause + nav buttons */}
            <div className="flex items-center justify-center gap-8">
              {onPrevChannel && (
                <button
                  onClick={onPrevChannel}
                  className="rounded-full p-3 glass text-white hover:bg-white/20 transition-colors focus-ring"
                  aria-label="Previous channel"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
              )}
              <button
                onClick={actions.togglePlay}
                className="flex h-16 w-16 items-center justify-center rounded-full gradient-brand text-white shadow-2xl shadow-brand-600/40 transition-transform hover:scale-105 focus-ring"
                aria-label={state.isPlaying ? "Pause" : "Play"}
              >
                {state.isPlaying ? (
                  <Pause className="h-7 w-7 fill-white" />
                ) : (
                  <Play className="h-7 w-7 fill-white ml-1" />
                )}
              </button>
              {onNextChannel && (
                <button
                  onClick={onNextChannel}
                  className="rounded-full p-3 glass text-white hover:bg-white/20 transition-colors focus-ring"
                  aria-label="Next channel"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              )}
            </div>

            {/* Bottom controls */}
            <div className="flex flex-col gap-2 p-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={actions.togglePlay}
                  className="text-white hover:text-brand-400 transition-colors focus-ring rounded"
                  aria-label={state.isPlaying ? "Pause" : "Play"}
                >
                  {state.isPlaying ? <Pause className="h-5 w-5 fill-white" /> : <Play className="h-5 w-5 fill-white" />}
                </button>

                <div className="group/vol flex items-center gap-2">
                  <button
                    onClick={actions.toggleMute}
                    className="text-white hover:text-brand-400 transition-colors focus-ring rounded"
                    aria-label={state.isMuted ? "Unmute" : "Mute"}
                  >
                    {state.isMuted || state.volume === 0 ? (
                      <VolumeX className="h-5 w-5" />
                    ) : (
                      <Volume2 className="h-5 w-5" />
                    )}
                  </button>
                  <div className="w-0 overflow-hidden transition-all duration-200 group-hover/vol:w-20">
                    <Slider
                      value={[state.isMuted ? 0 : state.volume * 100]}
                      max={100}
                      step={1}
                      onValueChange={([v]) => actions.setVolume(v / 100)}
                      className="w-20"
                    />
                  </div>
                </div>

                <div className="ml-2 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-xs font-bold uppercase tracking-wider text-white">Live</span>
                </div>

                <div className="ml-auto flex items-center gap-1">
                  {state.qualities.length > 0 && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          className="flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/10 transition-colors focus-ring"
                          aria-label="Quality settings"
                        >
                          <Settings className="h-4 w-4" />
                          <span className="hidden sm:inline">{state.quality}</span>
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Quality</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => actions.setQuality("auto")}>
                          Auto {state.quality === "auto" && "✓"}
                        </DropdownMenuItem>
                        {state.qualities
                          .slice()
                          .sort((a, b) => b.bitrate - a.bitrate)
                          .map((q) => (
                            <DropdownMenuItem key={q.id} onClick={() => actions.setQuality(q.label)}>
                              {q.label} {state.quality === q.label && "✓"}
                            </DropdownMenuItem>
                          ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}

                  <button
                    onClick={() => {
                      setMiniPlayer(channel);
                      navigate("/");
                    }}
                    className="hidden rounded-full p-2 text-white hover:bg-white/10 transition-colors focus-ring sm:inline-flex"
                    aria-label="Mini player"
                    title="Mini player"
                  >
                    <Rows3 className="h-4 w-4 rotate-90" />
                  </button>

                  <button
                    onClick={actions.togglePiP}
                    className="rounded-full p-2 text-white hover:bg-white/10 transition-colors focus-ring"
                    aria-label="Picture in picture"
                    title="Picture in picture (P)"
                  >
                    <PictureInPicture2 className="h-4 w-4" />
                  </button>

                  <button
                    onClick={() => actions.toggleFullscreen(containerRef.current)}
                    className="rounded-full p-2 text-white hover:bg-white/10 transition-colors focus-ring"
                    aria-label="Fullscreen"
                    title="Fullscreen (F)"
                  >
                    {state.isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
