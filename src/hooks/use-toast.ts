
import { toast as sonnerToast, Toast, ToastOptions } from "sonner";
import React from "react";

// Set up a fixed toast ID for programmatically dismissed toasts
const TOAST_REMOVE_ID = "toast-remove";

interface ToasterToast extends ToastOptions {
  id: string | number;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  dismissible?: boolean;
}

// Store toasts locally to handle the toast state
const toasts = new Map<string | number, ToasterToast>();

const toast = (opts: Omit<ToasterToast, "id">) => {
  const id = Math.random().toString(36).substring(2, 9);
  
  const newToast: ToasterToast = {
    ...opts,
    id,
    dismissible: opts.dismissible ?? true,
  };
  
  toasts.set(id, newToast);
  
  sonnerToast(newToast.title as string, {
    id,
    description: newToast.description,
    action: newToast.action,
    dismissible: newToast.dismissible,
    ...opts,
  });
  
  return id;
};

// Additional toast variations
toast.info = (
  opts: Omit<ToasterToast, "id">
) => {
  return toast({ ...opts, variant: "default" });
};

toast.success = (
  opts: Omit<ToasterToast, "id">
) => {
  return toast({ ...opts, variant: "success" });
};

toast.error = (
  opts: Omit<ToasterToast, "id">
) => {
  return toast({ ...opts, variant: "destructive" });
};

toast.warning = (
  opts: Omit<ToasterToast, "id">
) => {
  return toast({ ...opts, variant: "warning" });
};

toast.dismiss = (id?: string | number) => {
  if (id) {
    toasts.delete(id as string);
    sonnerToast.dismiss(id);
  } else {
    toasts.clear();
    sonnerToast.dismiss();
  }
};

export function useToast() {
  return {
    toast,
    toasts: Array.from(toasts.values()),
  };
}

export { toast };
