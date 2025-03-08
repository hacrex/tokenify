
import React from 'react';
import { ArrowLeft, ArrowRight, Check, Loader } from 'lucide-react';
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
  canProceed,
}) => {
  if (currentStep >= totalSteps - 1 || currentStep === 0) {
    return null;
  }

  return (
    <div className="flex justify-between mt-8">
      <Button 
        variant="outline" 
        onClick={handleBack}
        disabled={isSubmitting}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back
      </Button>
      
      <Button 
        onClick={handleNext}
        disabled={!canProceed || isSubmitting}
      >
        {currentStep === totalSteps - 2 ? (
          <>
            {isSubmitting ? (
              <>
                <Loader className="mr-2 h-4 w-4 animate-spin" />
                Processing
              </>
            ) : (
              <>
                Create Token
                <Check className="ml-2 h-4 w-4" />
              </>
            )}
          </>
        ) : (
          <>
            Next
            <ArrowRight className="ml-2 h-4 w-4" />
          </>
        )}
      </Button>
    </div>
  );
};

export default WizardNavigation;
