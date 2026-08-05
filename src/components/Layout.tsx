import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Settings2 } from 'lucide-react';
import { Button } from './ui/button';
import { Toaster } from './ui/sonner';

const Layout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isSettings = location.pathname === '/settings';

  return (
    <>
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
