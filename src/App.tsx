import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import CloudflareR2Page from './pages/CloudflareR2Page';
import MusicPlayerPage from './pages/MusicPlayerPage';
import SettingsPage from './pages/SettingsPage';
import { ThemeInitializer } from './components/theme-initializer';
import './App.css';

function App() {
  return (
    <Router>
      <ThemeInitializer />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="cloudflare" element={<CloudflareR2Page />} />
          <Route path="music-player" element={<MusicPlayerPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;