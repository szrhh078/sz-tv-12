import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { HomePage } from "@/pages/HomePage";
import { LiveTVPage } from "@/pages/LiveTVPage";
import { ChannelsPage } from "@/pages/ChannelsPage";
import { CategoryPage } from "@/pages/CategoryPage";
import { WatchPage } from "@/pages/WatchPage";
import { SearchPage } from "@/pages/SearchPage";
import { FavoritesPage } from "@/pages/FavoritesPage";
import { PinnedPage } from "@/pages/PinnedPage";
import { HistoryPage } from "@/pages/HistoryPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { AdminPage } from "@/pages/AdminPage";
import { NotFoundPage } from "@/pages/NotFoundPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/live" element={<LiveTVPage />} />
          <Route path="/channels" element={<ChannelsPage />} />
          <Route path="/category/:category" element={<CategoryPage />} />
          <Route path="/watch/:channelId" element={<WatchPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/pinned" element={<PinnedPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
