import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import BookmarksPage from './pages/BookmarksPage';
import CloudflareR2Page from './pages/CloudflareR2Page';
import MusicPlayerPage from './pages/MusicPlayerPage';
import SettingsPage from './pages/SettingsPage';
import { ThemeInitializer } from './components/theme-initializer';
import './App.css';
import ApiKeyCheckerPage from './pages/ApiKeyCheckerPage';

function App() {
  return (
    <Router>
      <ThemeInitializer />
      <Routes>
        <Route path="/" element={<Layout />}> 
          <Route index element={<BookmarksPage />} />
          <Route path="bookmarks" element={<BookmarksPage />} />
          <Route path="cloudflare" element={<CloudflareR2Page />} />
          <Route path="music-player" element={<MusicPlayerPage />} />
          <Route path="api-key-checker" element={<ApiKeyCheckerPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        {/* 处理所有未匹配的路径 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
