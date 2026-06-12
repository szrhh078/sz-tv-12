import { create } from "zustand";
import type { Channel } from "@/types";

interface PlayerUIStore {
  miniPlayerChannel: Channel | null;
  isTheaterMode: boolean;

  setMiniPlayerChannel: (channel: Channel | null) => void;
  setTheaterMode: (val: boolean) => void;
}

export const usePlayerUIStore = create<PlayerUIStore>((set) => ({
  miniPlayerChannel: null,
  isTheaterMode: false,

  setMiniPlayerChannel: (channel) => set({ miniPlayerChannel: channel }),
  setTheaterMode: (val) => set({ isTheaterMode: val }),
}));
