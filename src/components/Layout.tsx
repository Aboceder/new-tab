import { Outlet } from 'react-router-dom';
import { AppSidebar } from "./app-sidebar";
import {
  SidebarInset,
  SidebarProvider,
} from "./ui/sidebar";
import { Toaster } from 'sonner';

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
        duration={1500}
        toastOptions={{
          style: {
            background: 'hsl(var(--background))',
            border: '1px solid hsl(var(--border))',
          },
          classNames: {
            toast: 'group',
            title: 'text-foreground',
            description: 'text-muted-foreground',
            actionButton: 'bg-primary text-primary-foreground',
            cancelButton: 'bg-muted text-muted-foreground',
            closeButton: 'bg-background text-foreground',
            success: 'group toast group-[.toaster]:text-green-500',
            error: 'group toast group-[.toaster]:text-red-500',
            warning: 'group toast group-[.toaster]:text-yellow-500',
            info: 'group toast group-[.toaster]:text-blue-500',
          },
        }}
      />
    </SidebarProvider>
  );
};

export default Layout;
