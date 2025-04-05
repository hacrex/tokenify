
import React, { forwardRef, ReactNode } from 'react';
import { Label as RadixLabel } from '@/components/ui/label';
import { TooltipTrigger as RadixTooltipTrigger } from '@/components/ui/tooltip';
import { SelectTrigger as RadixSelectTrigger, SelectContent as RadixSelectContent, SelectItem as RadixSelectItem } from '@/components/ui/select';

// Custom Label component that accepts children
export interface CustomLabelProps {
  children: ReactNode;
  htmlFor?: string;
  className?: string;
}

export const CustomLabel = forwardRef<HTMLLabelElement, CustomLabelProps>(
  ({ children, htmlFor, className }, ref) => {
    return (
      <RadixLabel ref={ref} htmlFor={htmlFor} className={className}>
        {children}
      </RadixLabel>
    );
  }
);
CustomLabel.displayName = "CustomLabel";

// Custom TooltipTrigger that accepts children
export interface CustomTooltipTriggerProps {
  children: ReactNode;
  asChild?: boolean;
  className?: string;
}

export const CustomTooltipTrigger = forwardRef<HTMLButtonElement, CustomTooltipTriggerProps>(
  ({ children, asChild, className }, ref) => {
    return (
      <RadixTooltipTrigger ref={ref} asChild={asChild} className={className}>
        {children}
      </RadixTooltipTrigger>
    );
  }
);
CustomTooltipTrigger.displayName = "CustomTooltipTrigger";

// Custom SelectTrigger that accepts children
export interface CustomSelectTriggerProps {
  children: ReactNode;
  className?: string;
}

export const CustomSelectTrigger = forwardRef<HTMLButtonElement, CustomSelectTriggerProps>(
  ({ children, className }, ref) => {
    return (
      <RadixSelectTrigger ref={ref} className={className}>
        {children}
      </RadixSelectTrigger>
    );
  }
);
CustomSelectTrigger.displayName = "CustomSelectTrigger";

// Custom SelectContent that accepts children
export interface CustomSelectContentProps {
  children: ReactNode;
  position?: "item-aligned" | "popper";
  className?: string;
}

export const CustomSelectContent = forwardRef<HTMLDivElement, CustomSelectContentProps>(
  ({ children, position = "popper", className }, ref) => {
    return (
      <RadixSelectContent ref={ref} position={position} className={className}>
        {children}
      </RadixSelectContent>
    );
  }
);
CustomSelectContent.displayName = "CustomSelectContent";

// Custom SelectItem that accepts children
export interface CustomSelectItemProps {
  children: ReactNode;
  value: string;
  disabled?: boolean;
  className?: string;
}

export const CustomSelectItem = forwardRef<HTMLDivElement, CustomSelectItemProps>(
  ({ children, value, disabled, className }, ref) => {
    return (
      <RadixSelectItem ref={ref} value={value} disabled={disabled} className={className}>
        {children}
      </RadixSelectItem>
    );
  }
);
CustomSelectItem.displayName = "CustomSelectItem";
