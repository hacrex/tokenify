
import { toast as sonnerToast } from "sonner";
import React from "react";

// Set up a fixed toast ID for programmatically dismissed toasts
const TOAST_REMOVE_ID = "toast-remove";

interface ToasterToast {
  id: string | number;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  dismissible?: boolean;
}

// Store toasts locally to handle the toast state
const toasts = new Map<string | number, ToasterToast>();

type ToastOptions = {
  id?: string | number;
  description?: React.ReactNode;
  action?: React.ReactNode;
  dismissible?: boolean;
};

const toast = (opts: { title: React.ReactNode } & ToastOptions) => {
  const id = opts.id || Math.random().toString(36).substring(2, 9);
  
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
  });
  
  return id;
};

// Additional toast variations
toast.info = (
  opts: { title: React.ReactNode } & ToastOptions
) => {
  return sonnerToast.info(opts.title as string, {
    id: opts.id,
    description: opts.description,
    action: opts.action,
    dismissible: opts.dismissible ?? true,
  });
};

toast.success = (
  opts: { title: React.ReactNode } & ToastOptions
) => {
  return sonnerToast.success(opts.title as string, {
    id: opts.id,
    description: opts.description,
    action: opts.action,
    dismissible: opts.dismissible ?? true,
  });
};

toast.error = (
  opts: { title: React.ReactNode } & ToastOptions
) => {
  return sonnerToast.error(opts.title as string, {
    id: opts.id,
    description: opts.description,
    action: opts.action,
    dismissible: opts.dismissible ?? true,
  });
};

toast.warning = (
  opts: { title: React.ReactNode } & ToastOptions
) => {
  return sonnerToast.warning(opts.title as string, {
    id: opts.id,
    description: opts.description,
    action: opts.action,
    dismissible: opts.dismissible ?? true,
  });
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
