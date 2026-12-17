import { useEffect, useState } from 'react';
import Layout, { type AppPage } from './components/Layout';
import BookmarksPage from './pages/BookmarksPage';
import SettingsPage from './pages/SettingsPage';
import { ThemeInitializer } from './components/theme-initializer';

function getPageFromHash(): AppPage {
  return window.location.hash === '#/settings' ? 'settings' : 'bookmarks';
}

function App() {
  const [page, setPage] = useState<AppPage>(getPageFromHash);

  useEffect(() => {
    const onHashChange = () => setPage(getPageFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (next: AppPage) => {
    const hash = next === 'settings' ? '#/settings' : '#/';
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    setPage(next);
  };

  return (
    <>
      <ThemeInitializer />
      <Layout page={page} onNavigate={navigate}>
        {page === 'settings' ? <SettingsPage /> : <BookmarksPage />}
      </Layout>
    </>
  );
}

export default App;
