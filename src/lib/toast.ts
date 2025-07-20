import { toast as sonnerToast, type ToastT } from 'sonner';

type ToastOptions = {
  id?: string | number;
  duration?: number;
  important?: boolean;
  onDismiss?: (toast: ToastT) => void;
  onAutoClose?: (toast: ToastT) => void;
};

// 自定义 toast 样式的包装函数
export const toast = {
  success: (message: string, options?: ToastOptions) => {
    return sonnerToast.success(message, {
      style: {
        color: 'rgb(34 197 94)', // green-500
      },
      ...options,
    });
  },
  error: (message: string, options?: ToastOptions) => {
    return sonnerToast.error(message, {
      style: {
        color: 'rgb(239 68 68)', // red-500
      },
      ...options,
    });
  },
  info: (message: string, options?: ToastOptions) => {
    return sonnerToast.info(message, {
      style: {
        color: 'rgb(59 130 246)', // blue-500
      },
      ...options,
    });
  },
  warning: (message: string, options?: ToastOptions) => {
    return sonnerToast.warning(message, {
      style: {
        color: 'rgb(234 179 8)', // yellow-500
      },
      ...options,
    });
  },
  loading: (message: string, options?: ToastOptions) => {
    return sonnerToast.loading(message, {
      style: {
        color: 'rgb(107 114 128)', // gray-500
      },
      ...options,
    });
  },
  dismiss: (id?: string | number) => {
    sonnerToast.dismiss(id);
  },
};
