import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Settings2 } from 'lucide-react';
import { Button } from './ui/button';
import { Toaster } from './ui/sonner';
import SplashCursor from './SplashCursor';
import {
  getSplashCursorSettings,
  subscribeSplashCursorSettings,
  type SplashCursorSettings,
} from '@/lib/splashCursor';

const Layout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isSettings = location.pathname === '/settings';
  const [splash, setSplash] = useState<SplashCursorSettings>(() => getSplashCursorSettings());

  useEffect(() => subscribeSplashCursorSettings(setSplash), []);

  return (
    <>
      {/* 鼠标流体溅射特效（pointer-events: none，不影响点击） */}
      {splash.enabled && (
        <SplashCursor
          SIM_RESOLUTION={splash.SIM_RESOLUTION}
          DYE_RESOLUTION={splash.DYE_RESOLUTION}
          DENSITY_DISSIPATION={splash.DENSITY_DISSIPATION}
          VELOCITY_DISSIPATION={splash.VELOCITY_DISSIPATION}
          PRESSURE={splash.PRESSURE}
          PRESSURE_ITERATIONS={splash.PRESSURE_ITERATIONS}
          CURL={splash.CURL}
          SPLAT_RADIUS={splash.SPLAT_RADIUS}
          SPLAT_FORCE={splash.SPLAT_FORCE}
          SHADING={splash.SHADING}
          COLOR_UPDATE_SPEED={splash.COLOR_UPDATE_SPEED}
          RAINBOW_MODE={splash.RAINBOW_MODE}
          COLOR={splash.COLOR}
          TRANSPARENT
        />
      )}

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
