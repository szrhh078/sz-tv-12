import type { Channel, ViewMode } from "@/types";
import { ChannelCard } from "./ChannelCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Tv2 } from "lucide-react";

interface ChannelGridProps {
  channels: Channel[];
  viewMode?: ViewMode;
  isLoading?: boolean;
  emptyMessage?: string;
}

export function ChannelGrid({ channels, viewMode = "grid", isLoading, emptyMessage }: ChannelGridProps) {
  if (isLoading) {
    return <ChannelGridSkeleton viewMode={viewMode} />;
  }

  if (channels.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-300">
          <Tv2 className="h-8 w-8 text-white/30" />
        </div>
        <p className="text-lg font-semibold text-white/70">{emptyMessage || "No channels found"}</p>
        <p className="mt-1 text-sm text-white/40">Try adjusting your search or filters</p>
      </div>
    );
  }

  if (viewMode === "list") {
    return (
      <div className="flex flex-col divide-y divide-white/5">
        {channels.map((ch, i) => (
          <ChannelCard key={ch.id} channel={ch} index={i} variant="list" />
        ))}
      </div>
    );
  }

  if (viewMode === "compact") {
    return (
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10">
        {channels.map((ch, i) => (
          <ChannelCard key={ch.id} channel={ch} index={i} variant="compact" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {channels.map((ch, i) => (
        <ChannelCard key={ch.id} channel={ch} index={i} variant="grid" />
      ))}
    </div>
  );
}

function ChannelGridSkeleton({ viewMode }: { viewMode: ViewMode }) {
  if (viewMode === "list") {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 p-3">
            <Skeleton className="h-14 w-14 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-1/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (viewMode === "compact") {
    return (
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10">
        {Array.from({ length: 20 }).map((_, i) => (
          <Skeleton key={i} className="aspect-square rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="aspect-video w-full rounded-xl" />
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="h-2.5 w-1/3" />
        </div>
      ))}
    </div>
  );
}
