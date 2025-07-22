import { Outlet } from 'react-router-dom';
import { AppSidebar } from "./app-sidebar";
import {
  SidebarInset,
  SidebarProvider,
} from "./ui/sidebar";
import { Toaster } from './ui/sonner';

const Layout = () => {
  return (
    <SidebarProvider defaultOpen={false}>
      <AppSidebar />
      <SidebarInset>
        <main className="flex flex-1 flex-col h-full overflow-hidden">
          <Outlet />
        </main>
      </SidebarInset>
      <Toaster 
        position="top-right"
        duration={3000}
        expand={true}
        gap={8}
        closeButton={false}
        richColors={false}
      />
    </SidebarProvider>
  );
};

export default Layout;
