
import { toast as sonnerToast, ExternalToast } from "sonner";

// Toast props compatible with Sonner. Extra Sonner options are passed straight through.
export type ToastProps = ExternalToast & {
  title?: string;
  variant?: "default" | "destructive" | "success";
};

// Plain functions (no React hooks) so they are safe to call from anywhere
const show = (props: ToastProps) => {
  const { title, variant, ...rest } = props;
  if (variant === "destructive") return sonnerToast.error(title, rest);
  if (variant === "success") return sonnerToast.success(title, rest);
  return sonnerToast(title, rest);
};

const error = (props: ToastProps) => {
  const { title, ...rest } = props;
  return sonnerToast.error(title, rest);
};

const success = (props: ToastProps) => {
  const { title, ...rest } = props;
  return sonnerToast.success(title, rest);
};

// Export the toast function directly for use without the hook
export const toast = Object.assign(show, { error, success });

export function useToast() {
  return { toast };
}
