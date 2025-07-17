import { toast as sonnerToast } from 'sonner';

// 自定义 toast 样式的包装函数
export const toast = {
  success: (message: string) => {
    sonnerToast.success(message, {
      style: {
        color: 'rgb(34 197 94)', // green-500
      },
    });
  },
  error: (message: string) => {
    sonnerToast.error(message, {
      style: {
        color: 'rgb(239 68 68)', // red-500
      },
    });
  },
  info: (message: string) => {
    sonnerToast.info(message, {
      style: {
        color: 'rgb(59 130 246)', // blue-500
      },
    });
  },
  warning: (message: string) => {
    sonnerToast.warning(message, {
      style: {
        color: 'rgb(234 179 8)', // yellow-500
      },
    });
  },
};
