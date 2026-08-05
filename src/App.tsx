import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import BookmarksPage from './pages/BookmarksPage';
import SettingsPage from './pages/SettingsPage';
import { ThemeInitializer } from './components/theme-initializer';

function App() {
  return (
    <Router>
      <ThemeInitializer />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<BookmarksPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
