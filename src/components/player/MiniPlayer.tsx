import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, Maximize2, Volume2, VolumeX, Play, Pause } from "lucide-react";
import { useHlsPlayer } from "@/hooks/useHlsPlayer";
import { usePlayerUIStore } from "@/store/playerStore";

export function MiniPlayer() {
  const channel = usePlayerUIStore((s) => s.miniPlayerChannel);
  const setMiniPlayer = usePlayerUIStore((s) => s.setMiniPlayerChannel);
  const videoRef = useRef<HTMLVideoElement>(null);
  const navigate = useNavigate();
  const { state, actions } = useHlsPlayer(videoRef, channel?.url || null);

  return (
    <AnimatePresence>
      {channel && (
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.9 }}
          drag
          dragConstraints={{ top: 0, left: 0, right: 0, bottom: 0 }}
          dragElastic={0.1}
          className="fixed bottom-20 right-4 z-50 w-64 overflow-hidden rounded-xl glass-strong shadow-2xl lg:bottom-4"
        >
          <div className="relative aspect-video bg-black">
            <video ref={videoRef} className="h-full w-full object-contain" playsInline autoPlay muted={state.isMuted} />
            <div className="absolute inset-0 flex items-center justify-center bg-black/0 hover:bg-black/30 transition-colors group">
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={actions.togglePlay}
                  className="rounded-full bg-black/50 p-2 text-white"
                  aria-label="Play/Pause"
                >
                  {state.isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
                <button
                  onClick={actions.toggleMute}
                  className="rounded-full bg-black/50 p-2 text-white"
                  aria-label="Mute"
                >
                  {state.isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="absolute top-1.5 right-1.5 flex gap-1">
              <button
                onClick={() => {
                  navigate(`/watch/${channel.id}`);
                  setMiniPlayer(null);
                }}
                className="rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80 transition-colors"
                aria-label="Expand"
              >
                <Maximize2 className="h-3 w-3" />
              </button>
              <button
                onClick={() => setMiniPlayer(null)}
                className="rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80 transition-colors"
                aria-label="Close"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2 p-2">
            {channel.logo && <img src={channel.logo} alt="" className="h-6 w-6 rounded object-contain bg-white/10 p-0.5" />}
            <p className="truncate text-xs font-medium text-white">{channel.name}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
