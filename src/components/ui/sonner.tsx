import { Toaster as Sonner } from "sonner"
import type { ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      toastOptions={{
        style: {
          background: '#ffffff',
          color: '#000000',
          border: '1px solid #e5e7eb',
          padding: '16px',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
          opacity: '1',
          backdropFilter: 'none',
        },
        className: 'sonner-toast',
        duration: 3000,
      }}
      theme="light"
      richColors
      {...props}
    />
  )
}

export { Toaster }
