import { useState, useEffect } from "react";
import { Settings, Shield, Smartphone, Trash2, Download, Info } from "lucide-react";
import { motion } from "framer-motion";
import { PageHeader } from "@/components/common/PageHeader";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useUserStore } from "@/store/userStore";
import { useChannelStore } from "@/store/channelStore";

export function SettingsPage() {
  const { familyMode, setFamilyMode, clearHistory, clearSearchHistory } = useUserStore();
  const { sources, lastLoaded } = useChannelStore();
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);

    const installedHandler = () => setInstalled(true);
    window.addEventListener("appinstalled", installedHandler);

    if (window.matchMedia("(display-mode: standalone)").matches) {
      setInstalled(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installedHandler);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your preferences and app data" icon={<Settings className="h-5 w-5 text-white" />} />

      <div className="mx-auto max-w-2xl space-y-6 px-4 pb-10 sm:px-6 lg:px-8">
        <SettingsSection title="Family & Privacy" icon={<Shield className="h-4 w-4" />}>
          <SettingsRow
            label="Family Access Mode"
            description="Restrict content to family-friendly categories and hide adult/sensitive groups"
          >
            <Switch checked={familyMode} onCheckedChange={setFamilyMode} />
          </SettingsRow>
          <SettingsRow label="Private Browsing" description="Don't save watch history or search history for this session">
            <Switch checked={false} disabled />
          </SettingsRow>
        </SettingsSection>

        <SettingsSection title="App" icon={<Smartphone className="h-4 w-4" />}>
          <SettingsRow label="Install Shahriar TV" description={installed ? "App is installed on this device" : "Add to your home screen for an app-like experience"}>
            <Button variant="brand" size="sm" onClick={handleInstall} disabled={!installPrompt || installed}>
              <Download className="h-4 w-4" /> {installed ? "Installed" : "Install"}
            </Button>
          </SettingsRow>
        </SettingsSection>

        <SettingsSection title="Data Management" icon={<Trash2 className="h-4 w-4" />}>
          <SettingsRow label="Clear Watch History" description="Remove all watched channels from your history">
            <Button variant="secondary" size="sm" onClick={clearHistory}>
              Clear
            </Button>
          </SettingsRow>
          <SettingsRow label="Clear Search History" description="Remove all recent search terms">
            <Button variant="secondary" size="sm" onClick={clearSearchHistory}>
              Clear
            </Button>
          </SettingsRow>
        </SettingsSection>

        <SettingsSection title="About" icon={<Info className="h-4 w-4" />}>
          <div className="space-y-2 text-sm text-white/60">
            <p>
              <span className="font-semibold text-white">Shahriar TV</span> — Your Family Entertainment Hub
            </p>
            <p>Version 1.0.0</p>
            <p>
              Playlists last synced:{" "}
              {lastLoaded ? new Date(lastLoaded).toLocaleString() : "Not yet loaded"}
            </p>
            <div className="mt-3 space-y-1">
              {sources.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-lg bg-surface-200 px-3 py-2">
                  <span className="text-white/80">{s.name}</span>
                  <span
                    className={
                      s.status === "ok"
                        ? "text-emerald-400"
                        : s.status === "error"
                        ? "text-red-400"
                        : "text-white/40"
                    }
                  >
                    {s.status === "ok" ? `${s.channelCount} channels` : s.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </SettingsSection>
      </div>
    </div>
  );
}

function SettingsSection({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl glass p-5">
      <h2 className="mb-4 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-white/70">
        {icon}
        {title}
      </h2>
      <div className="space-y-4">{children}</div>
    </motion.div>
  );
}

function SettingsRow({
  label,
  description,
  children,
}: {
  label: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-white">{label}</p>
        <p className="mt-0.5 text-xs text-white/40">{description}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
