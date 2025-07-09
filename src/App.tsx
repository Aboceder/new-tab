import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import ImagePage from './pages/cloudflare-r2/ImagePage';
import MusicPage from './pages/cloudflare-r2/MusicPage';
import VideoPage from './pages/cloudflare-r2/VideoPage';
import './App.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="cloudflare-r2/image" element={<ImagePage />} />
          <Route path="cloudflare-r2/music" element={<MusicPage />} />
          <Route path="cloudflare-r2/video" element={<VideoPage />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;