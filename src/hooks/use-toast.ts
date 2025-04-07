
import { toast as sonnerToast, type Toast } from "sonner";

type ToastProps = Omit<Toast, "description"> & {
  title?: string;
  description?: string;
  variant?: "default" | "destructive" | "success";
};

export const useToast = () => {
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
};
