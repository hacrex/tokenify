
import React from 'react';
import { TooltipProvider as RadixTooltipProvider } from '@radix-ui/react-tooltip';
import { TooltipProvider as LocalTooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';

// Check if we're client-side before rendering the TooltipProvider
const SafeTooltipProvider: React.FC<React.PropsWithChildren<{delayDuration?: number}>> = ({ 
  children,
  delayDuration = 0
}) => {
  const [isMounted, setIsMounted] = React.useState(false);
  
  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <>{children}</>;
  }

  // Use our local TooltipProvider which wraps RadixTooltipProvider
  return (
    <LocalTooltipProvider delayDuration={delayDuration}>
      {children}
    </LocalTooltipProvider>
  );
};

export { 
  SafeTooltipProvider,
  Tooltip, 
  TooltipTrigger, 
  TooltipContent
};
