import { create } from "zustand";
import type { Channel, PlaylistSource } from "@/types";
import { parseM3U, deduplicateChannels } from "@/lib/m3uParser";
import { fetchPlaylistText } from "@/lib/playlistFetcher";

export const PLAYLIST_SOURCES: { id: string; name: string; url: string }[] = [
  {
    id: "bangla",
    name: "Bangla TV",
    url: "https://raw.githubusercontent.com/SHAJON-404/iptv/refs/heads/main/app/data/bangla.m3u",
  },
  {
    id: "fifa",
    name: "FIFA",
    url: "https://raw.githubusercontent.com/SHAJON-404/iptv/refs/heads/main/app/data/fifa.m3u",
  },
  {
    id: "sports",
    name: "Sports",
    url: "https://raw.githubusercontent.com/SHAJON-404/iptv/refs/heads/main/app/data/sports.m3u",
  },
];

const CACHE_KEY = "shahriar-tv-channel-cache-v1";
const CACHE_TTL = 1000 * 60 * 60 * 6; // 6 hours

interface ChannelCache {
  channels: Channel[];
  sources: PlaylistSource[];
  cachedAt: number;
}

interface ChannelStore {
  channels: Channel[];
  groups: string[];
  sources: PlaylistSource[];
  isLoading: boolean;
  error: string | null;
  lastLoaded: number | null;

  loadChannels: (force?: boolean) => Promise<void>;
  refreshSource: (sourceId: string) => Promise<void>;
  getChannelById: (id: string) => Channel | undefined;
  getChannelsByGroup: (group: string) => Channel[];
}

function loadCache(): ChannelCache | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as ChannelCache;
    return data;
  } catch {
    return null;
  }
}

function saveCache(data: ChannelCache) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

function deriveGroups(channels: Channel[]): string[] {
  const set = new Set<string>();
  channels.forEach((c) => set.add(c.group));
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export const useChannelStore = create<ChannelStore>((set, get) => ({
  channels: [],
  groups: [],
  sources: PLAYLIST_SOURCES.map((s) => ({
    id: s.id,
    name: s.name,
    url: s.url,
    channelCount: 0,
    lastUpdated: 0,
    status: "idle",
  })),
  isLoading: false,
  error: null,
  lastLoaded: null,

  loadChannels: async (force = false) => {
    const state = get();
    if (state.isLoading) return;

    // Use cache if fresh and not forced
    if (!force) {
      const cache = loadCache();
      if (cache && Date.now() - cache.cachedAt < CACHE_TTL && cache.channels.length > 0) {
        set({
          channels: cache.channels,
          groups: deriveGroups(cache.channels),
          sources: cache.sources,
          lastLoaded: cache.cachedAt,
        });
        return;
      }
      // Show stale cache immediately while refreshing in background
      if (cache && cache.channels.length > 0) {
        set({
          channels: cache.channels,
          groups: deriveGroups(cache.channels),
          sources: cache.sources,
          lastLoaded: cache.cachedAt,
        });
      }
    }

    set({ isLoading: true, error: null });

    const sourcesState: PlaylistSource[] = PLAYLIST_SOURCES.map((s) => ({
      id: s.id,
      name: s.name,
      url: s.url,
      channelCount: 0,
      lastUpdated: 0,
      status: "loading",
    }));
    set({ sources: sourcesState });

    const results = await Promise.allSettled(
      PLAYLIST_SOURCES.map(async (src) => {
        const text = await fetchPlaylistText(src.url);
        const parsed = parseM3U(text, src.id, src.name);
        return { src, parsed };
      })
    );

    let allChannels: Channel[] = [];
    const updatedSources: PlaylistSource[] = [];

    results.forEach((result, idx) => {
      const src = PLAYLIST_SOURCES[idx];
      if (result.status === "fulfilled") {
        allChannels = allChannels.concat(result.value.parsed);
        updatedSources.push({
          id: src.id,
          name: src.name,
          url: src.url,
          channelCount: result.value.parsed.length,
          lastUpdated: Date.now(),
          status: "ok",
        });
      } else {
        updatedSources.push({
          id: src.id,
          name: src.name,
          url: src.url,
          channelCount: 0,
          lastUpdated: Date.now(),
          status: "error",
          error: result.reason instanceof Error ? result.reason.message : "Unknown error",
        });
      }
    });

    allChannels = deduplicateChannels(allChannels);

    const successCount = updatedSources.filter((s) => s.status === "ok").length;

    if (allChannels.length === 0 && successCount === 0) {
      // All failed - keep existing cache if any, just report error
      const cache = loadCache();
      set({
        isLoading: false,
        error: "Unable to load any playlists. Please check your connection and try again.",
        sources: updatedSources,
        channels: cache?.channels || [],
        groups: cache ? deriveGroups(cache.channels) : [],
      });
      return;
    }

    const cacheData: ChannelCache = {
      channels: allChannels,
      sources: updatedSources,
      cachedAt: Date.now(),
    };
    saveCache(cacheData);

    set({
      channels: allChannels,
      groups: deriveGroups(allChannels),
      sources: updatedSources,
      isLoading: false,
      error: successCount < PLAYLIST_SOURCES.length ? "Some playlists failed to load." : null,
      lastLoaded: Date.now(),
    });
  },

  refreshSource: async (sourceId: string) => {
    const src = PLAYLIST_SOURCES.find((s) => s.id === sourceId);
    if (!src) return;

    set((state) => ({
      sources: state.sources.map((s) => (s.id === sourceId ? { ...s, status: "loading" } : s)),
    }));

    try {
      const text = await fetchPlaylistText(src.url);
      const parsed = parseM3U(text, src.id, src.name);

      set((state) => {
        const otherChannels = state.channels.filter((c) => c.source !== src.name);
        const merged = deduplicateChannels([...otherChannels, ...parsed]);
        const updatedSources = state.sources.map((s) =>
          s.id === sourceId
            ? { ...s, channelCount: parsed.length, lastUpdated: Date.now(), status: "ok" as const, error: undefined }
            : s
        );

        saveCache({ channels: merged, sources: updatedSources, cachedAt: Date.now() });

        return {
          channels: merged,
          groups: deriveGroups(merged),
          sources: updatedSources,
          lastLoaded: Date.now(),
        };
      });
    } catch (err) {
      set((state) => ({
        sources: state.sources.map((s) =>
          s.id === sourceId
            ? { ...s, status: "error" as const, error: err instanceof Error ? err.message : "Unknown error" }
            : s
        ),
      }));
    }
  },

  getChannelById: (id: string) => get().channels.find((c) => c.id === id),

  getChannelsByGroup: (group: string) => get().channels.filter((c) => c.group === group),
}));
