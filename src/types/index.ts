export interface Channel {
  id: string;
  name: string;
  url: string;
  logo: string;
  group: string;
  source: string;
  tvgId?: string;
  tvgName?: string;
  resolution?: string;
  isLive: boolean;
  country?: string;
  language?: string;
}

export interface ChannelGroup {
  name: string;
  channels: Channel[];
  source: string;
}

export interface PlaylistSource {
  id: string;
  name: string;
  url: string;
  channelCount: number;
  lastUpdated: number;
  status: "ok" | "error" | "loading" | "idle";
  error?: string;
}

export interface WatchHistoryEntry {
  channelId: string;
  channelName: string;
  channelLogo: string;
  group: string;
  watchedAt: number;
  duration: number;
}

export interface StreamHealth {
  channelId: string;
  status: "online" | "offline" | "checking" | "unknown";
  lastChecked: number;
  latencyMs?: number;
  error?: string;
}

export type ViewMode = "grid" | "list" | "compact";

export type PlayerQuality = "auto" | string;

export interface PlayerState {
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  isFullscreen: boolean;
  isPiP: boolean;
  isTheater: boolean;
  quality: PlayerQuality;
  qualities: { id: number; label: string; bitrate: number }[];
  buffering: boolean;
  error: string | null;
  reconnectAttempts: number;
}
