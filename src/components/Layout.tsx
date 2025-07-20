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
        duration={3000}
        expand={true}
        gap={8}
        closeButton={false}
        richColors={true}
        toastOptions={{
          style: {
            background: 'hsl(var(--background))',
            border: '1px solid hsl(var(--border))',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          },
          classNames: {
            toast: 'group',
            title: 'text-foreground',
            description: 'text-muted-foreground',
            actionButton: 'bg-primary text-primary-foreground',
            cancelButton: 'bg-muted text-muted-foreground',
            closeButton: 'bg-background text-foreground hover:bg-secondary',
            success: 'group toast group-[.toaster]:text-green-500 group-[.toaster]:border-green-200',
            error: 'group toast group-[.toaster]:text-red-500 group-[.toaster]:border-red-200',
            warning: 'group toast group-[.toaster]:text-yellow-500 group-[.toaster]:border-yellow-200',
            info: 'group toast group-[.toaster]:text-blue-500 group-[.toaster]:border-blue-200',
          },
        }}
      />
    </SidebarProvider>
  );
};

export default Layout;
