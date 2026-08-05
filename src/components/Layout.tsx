import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Settings2 } from 'lucide-react';
import { Button } from './ui/button';
import { Toaster } from './ui/sonner';
import SplashCursor from './SplashCursor';

const Layout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isSettings = location.pathname === '/settings';

  return (
    <>
      {/* 鼠标流体溅射特效（pointer-events: none，不影响点击） */}
      <SplashCursor
        DENSITY_DISSIPATION={3.5}
        VELOCITY_DISSIPATION={2}
        PRESSURE={0.1}
        CURL={3}
        SPLAT_RADIUS={0.2}
        SPLAT_FORCE={6000}
        COLOR_UPDATE_SPEED={10}
        SHADING
        RAINBOW_MODE={false}
        COLOR="#A855F7"
      />

      <main className="h-screen overflow-hidden">
        <Outlet />
      </main>

      {/* 角落悬浮入口：书签页显示设置齿轮，设置页显示返回 */}
      <Button
        variant="outline"
        size="icon"
        onClick={() => navigate(isSettings ? '/' : '/settings')}
        aria-label={isSettings ? '返回书签页' : '设置'}
        className="fixed bottom-6 right-6 z-50 h-10 w-10 rounded-full text-muted-foreground shadow-sm hover:text-foreground"
      >
        {isSettings ? <ArrowLeft className="h-4 w-4" /> : <Settings2 className="h-4 w-4" />}
      </Button>

      <Toaster
        position="top-right"
        duration={3000}
        expand={true}
        gap={8}
        closeButton={false}
        richColors={false}
      />
    </>
  );
};

export default Layout;
