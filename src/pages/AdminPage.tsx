import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  RefreshCw,
  Activity,
  Database,
  Tv2,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Loader2,
  BarChart3,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useChannelStore } from "@/store/channelStore";
import { useUserStore } from "@/store/userStore";
import { useStreamHealth } from "@/hooks/useStreamHealth";
import { formatTimeAgo } from "@/lib/utils";

export function AdminPage() {
  const { channels, groups, sources, isLoading, lastLoaded, loadChannels, refreshSource } = useChannelStore();
  const { favorites, history, pinned } = useUserStore();
  const { healthMap, checking, progress, checkAll } = useStreamHealth();
  const [sampleSize, setSampleSize] = useState(20);

  useEffect(() => {
    loadChannels();
  }, [loadChannels]);

  const stats = useMemo(() => {
    return {
      totalChannels: channels.length,
      totalGroups: groups.length,
      totalSources: sources.length,
      okSources: sources.filter((s) => s.status === "ok").length,
      favorites: favorites.length,
      pinned: pinned.length,
      historyEntries: history.length,
    };
  }, [channels, groups, sources, favorites, pinned, history]);

  const healthCounts = useMemo(() => {
    let online = 0,
      offline = 0,
      unknown = 0;
    healthMap.forEach((h) => {
      if (h.status === "online") online++;
      else if (h.status === "offline") offline++;
      else unknown++;
    });
    return { online, offline, unknown, total: healthMap.size };
  }, [healthMap]);

  const handleCheckHealth = () => {
    const sample = channels.slice(0, sampleSize);
    checkAll(sample);
  };

  return (
    <div>
      <PageHeader
        title="Admin Dashboard"
        subtitle="Manage playlists, monitor stream health, and view platform statistics"
        icon={<ShieldCheck className="h-5 w-5 text-white" />}
        action={
          <Button variant="brand" onClick={() => loadChannels(true)} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} /> Refresh All Playlists
          </Button>
        }
      />

      <div className="space-y-6 px-4 pb-10 sm:px-6 lg:px-8">
        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          <StatCard icon={<Tv2 className="h-5 w-5" />} label="Total Channels" value={stats.totalChannels} color="brand" />
          <StatCard icon={<Database className="h-5 w-5" />} label="Categories" value={stats.totalGroups} color="cyan" />
          <StatCard icon={<Activity className="h-5 w-5" />} label="Active Sources" value={`${stats.okSources}/${stats.totalSources}`} color="emerald" />
          <StatCard icon={<BarChart3 className="h-5 w-5" />} label="Watch History" value={stats.historyEntries} color="violet" />
          <StatCard icon={<Tv2 className="h-5 w-5" />} label="Favorites" value={stats.favorites} color="brand" />
          <StatCard icon={<Tv2 className="h-5 w-5" />} label="Pinned" value={stats.pinned} color="gold" />
          <StatCard
            icon={<RefreshCw className="h-5 w-5" />}
            label="Last Sync"
            value={lastLoaded ? formatTimeAgo(lastLoaded) : "Never"}
            color="cyan"
            small
          />
        </div>

        {/* Playlist sources */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl glass p-5">
          <h2 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-white/70">Playlist Sources</h2>
          <div className="space-y-3">
            {sources.map((src) => (
              <div key={src.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-200 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-white">{src.name}</p>
                    <SourceStatusBadge status={src.status} />
                  </div>
                  <p className="mt-1 truncate text-xs text-white/40">{src.url}</p>
                  {src.error && <p className="mt-1 text-xs text-red-400">{src.error}</p>}
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-lg font-bold text-white">{src.channelCount}</p>
                    <p className="text-xs text-white/40">channels</p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => refreshSource(src.id)}
                    disabled={src.status === "loading"}
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${src.status === "loading" ? "animate-spin" : ""}`} />
                    Reload
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Stream health monitor */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl glass p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white/70">Stream Health Check</h2>
            <div className="flex items-center gap-2">
              <select
                value={sampleSize}
                onChange={(e) => setSampleSize(Number(e.target.value))}
                className="rounded-lg border border-white/10 bg-surface-200 px-3 py-1.5 text-sm text-white focus-ring"
                disabled={checking}
              >
                <option value={10}>10 channels</option>
                <option value={20}>20 channels</option>
                <option value={50}>50 channels</option>
                <option value={100}>100 channels</option>
              </select>
              <Button variant="brand" size="sm" onClick={handleCheckHealth} disabled={checking}>
                {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Activity className="h-4 w-4" />}
                {checking ? `Checking... ${progress}%` : "Run Health Check"}
              </Button>
            </div>
          </div>

          {healthMap.size > 0 && (
            <>
              <div className="mb-4 grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-center">
                  <p className="text-2xl font-bold text-emerald-400">{healthCounts.online}</p>
                  <p className="text-xs text-white/50">Online</p>
                </div>
                <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-3 text-center">
                  <p className="text-2xl font-bold text-red-400">{healthCounts.offline}</p>
                  <p className="text-xs text-white/50">Offline</p>
                </div>
                <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center">
                  <p className="text-2xl font-bold text-white/60">{healthCounts.unknown}</p>
                  <p className="text-xs text-white/50">Unknown</p>
                </div>
              </div>

              <div className="max-h-80 space-y-1 overflow-y-auto pr-1">
                {channels.slice(0, sampleSize).map((ch) => {
                  const health = healthMap.get(ch.id);
                  if (!health) return null;
                  return (
                    <div key={ch.id} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 hover:bg-white/5">
                      <div className="flex min-w-0 items-center gap-2">
                        {health.status === "online" && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />}
                        {health.status === "offline" && <XCircle className="h-4 w-4 shrink-0 text-red-400" />}
                        {health.status === "unknown" && <HelpCircle className="h-4 w-4 shrink-0 text-white/40" />}
                        <span className="truncate text-sm text-white/80">{ch.name}</span>
                      </div>
                      {health.latencyMs && <span className="shrink-0 text-xs text-white/40">{health.latencyMs}ms</span>}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {healthMap.size === 0 && !checking && (
            <p className="text-sm text-white/40">
              Run a health check to test stream connectivity. Note: due to browser CORS restrictions, results marked
              "Unknown" may still be working streams that simply block diagnostic requests.
            </p>
          )}
        </motion.div>

        {/* Active channels by category */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl glass p-5">
          <h2 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-white/70">Channels by Category</h2>
          <div className="space-y-2">
            {groups.slice(0, 15).map((group) => {
              const count = channels.filter((c) => c.group === group).length;
              const pct = Math.round((count / channels.length) * 100);
              return (
                <div key={group} className="flex items-center gap-3">
                  <span className="w-32 shrink-0 truncate text-sm text-white/70">{group}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-300">
                    <div className="h-full gradient-brand rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-10 shrink-0 text-right text-xs text-white/40">{count}</span>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
  small,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: "brand" | "cyan" | "emerald" | "violet" | "gold";
  small?: boolean;
}) {
  const colorMap = {
    brand: "text-brand-400 bg-brand-500/10",
    cyan: "text-accent-cyan bg-accent-cyan/10",
    emerald: "text-emerald-400 bg-emerald-500/10",
    violet: "text-accent-violet bg-accent-violet/10",
    gold: "text-accent-gold bg-accent-gold/10",
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl glass p-4">
      <div className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg ${colorMap[color]}`}>{icon}</div>
      <p className={`font-display font-extrabold text-white ${small ? "text-base" : "text-2xl"}`}>{value}</p>
      <p className="mt-0.5 text-xs text-white/40">{label}</p>
    </motion.div>
  );
}

function SourceStatusBadge({ status }: { status: string }) {
  if (status === "ok") return <Badge variant="success">Online</Badge>;
  if (status === "error") return <Badge variant="warning">Error</Badge>;
  if (status === "loading") return <Badge variant="outline">Loading...</Badge>;
  return <Badge variant="outline">Idle</Badge>;
}
