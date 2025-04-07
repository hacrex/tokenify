
import { toast as sonnerToast, type Toast } from "sonner";

// Define proper props interface matching Sonner's expectations
export type ToastProps = {
  title?: string;
  description?: string;
  variant?: "default" | "destructive" | "success";
  // Allow other props from sonner to be passed through
  [key: string]: any;
};

export function useToast() {
  const toast = (props: ToastProps) => {
    const { title, description, variant, ...rest } = props;
    
    if (variant === "destructive") {
      return sonnerToast.error(title, { 
        description, 
        ...rest 
      });
    }
    
    if (variant === "success") {
      return sonnerToast.success(title, { 
        description, 
        ...rest 
      });
    }
    
    return sonnerToast(title, { 
      description, 
      ...rest 
    });
  };
  
  toast.error = (props: ToastProps) => {
    const { title, description, ...rest } = props;
    return sonnerToast.error(title, { 
      description, 
      ...rest 
    });
  };

  toast.success = (props: ToastProps) => {
    const { title, description, ...rest } = props;
    return sonnerToast.success(title, { 
      description, 
      ...rest 
    });
  };
  
  return { toast };
}

// Export the toast function directly for use without the hook
export const toast = (props: ToastProps) => {
  const { toast: toastFn } = useToast();
  return toastFn(props);
};
