
import React from 'react';
import { ArrowLeft, ArrowRight, Loader } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface WizardNavigationProps {
  currentStep: number;
  totalSteps: number;
  handleBack: () => void;
  handleNext: () => void;
  isSubmitting: boolean;
  canProceed: boolean;
}

const WizardNavigation: React.FC<WizardNavigationProps> = ({
  currentStep,
  totalSteps,
  handleBack,
  handleNext,
  isSubmitting,
  canProceed
}) => {
  if (currentStep >= totalSteps - 1) {
    return null;
  }
  
  // Skip navigation on Review step since it has its own buttons
  if (currentStep === totalSteps - 2) {
    return null;
  }
  
  return (
    <div className="flex justify-between items-center mt-8 w-full px-2 sm:px-4">
      <Button 
        variant="outline" 
        onClick={handleBack} 
        disabled={isSubmitting || currentStep === 0}
        className="px-3 sm:px-4"
        size="sm"
      >
        <ArrowLeft className="mr-1 sm:mr-2 h-4 w-4" />
        <span className="hidden sm:inline">Back</span>
      </Button>
      
      <Button 
        onClick={handleNext} 
        disabled={!canProceed || isSubmitting}
        className="px-3 sm:px-4"
        size="sm"
      >
        {isSubmitting ? (
          <>
            <Loader className="mr-1 sm:mr-2 h-4 w-4 animate-spin" />
            <span className="hidden sm:inline">Processing</span>
          </>
        ) : (
          <>
            <span className="hidden sm:inline">Next</span>
            <ArrowRight className="ml-1 sm:ml-2 h-4 w-4" />
          </>
        )}
      </Button>
    </div>
  );
};

export default WizardNavigation;
