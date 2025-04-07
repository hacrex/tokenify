
import React, { forwardRef, ReactNode } from 'react';
import { Label } from "@/components/ui/label";
import { TooltipTrigger } from "@/components/ui/tooltip";
import { SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select";
import { cn } from '@/lib/utils';

// Custom Label component that accepts children
export interface CustomLabelProps {
  children?: ReactNode;
  htmlFor?: string;
  className?: string;
}

export const CustomLabel = forwardRef<HTMLLabelElement, CustomLabelProps>(
  ({ children, htmlFor, className }, ref) => {
    return (
      <Label ref={ref} htmlFor={htmlFor} className={className}>
        {children}
      </Label>
    );
  }
);
CustomLabel.displayName = "CustomLabel";

// Custom TooltipTrigger that accepts children
export interface CustomTooltipTriggerProps {
  children?: ReactNode;
  asChild?: boolean;
  className?: string;
}

export const CustomTooltipTrigger = forwardRef<HTMLButtonElement, CustomTooltipTriggerProps>(
  ({ children, asChild, className }, ref) => {
    return (
      <TooltipTrigger ref={ref} asChild={asChild} className={className}>
        {children}
      </TooltipTrigger>
    );
  }
);
CustomTooltipTrigger.displayName = "CustomTooltipTrigger";

// Custom SelectTrigger that accepts children
export interface CustomSelectTriggerProps {
  children?: ReactNode;
  className?: string;
}

export const CustomSelectTrigger = forwardRef<HTMLButtonElement, CustomSelectTriggerProps>(
  ({ children, className }, ref) => {
    return (
      <SelectTrigger ref={ref} className={className}>
        {children}
      </SelectTrigger>
    );
  }
);
CustomSelectTrigger.displayName = "CustomSelectTrigger";

// Custom SelectContent that accepts children
export interface CustomSelectContentProps {
  children?: ReactNode;
  position?: "item-aligned" | "popper";
  className?: string;
}

export const CustomSelectContent = forwardRef<HTMLDivElement, CustomSelectContentProps>(
  ({ children, position = "popper", className }, ref) => {
    return (
      <SelectContent ref={ref} position={position} className={className}>
        {children}
      </SelectContent>
    );
  }
);
CustomSelectContent.displayName = "CustomSelectContent";

// Custom SelectItem that accepts children
export interface CustomSelectItemProps {
  children?: ReactNode;
  value: string;
  disabled?: boolean;
  className?: string;
}

export const CustomSelectItem = forwardRef<HTMLDivElement, CustomSelectItemProps>(
  ({ children, value, disabled, className }, ref) => {
    return (
      <SelectItem ref={ref} value={value} disabled={disabled} className={className}>
        {children}
      </SelectItem>
    );
  }
);
CustomSelectItem.displayName = "CustomSelectItem";
