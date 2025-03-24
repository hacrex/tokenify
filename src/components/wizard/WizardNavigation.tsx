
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
  canProceed
}) => {
  if (currentStep >= totalSteps - 1) {
    return null;
  }
  
  return (
    <div className="flex justify-between mt-8">
      <Button
        variant="outline"
        onClick={handleBack}
        disabled={isSubmitting || currentStep === 0}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back
      </Button>
      
      {currentStep < totalSteps - 2 && (
        <Button
          onClick={handleNext}
          disabled={!canProceed || isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader className="mr-2 h-4 w-4 animate-spin" />
              Processing
            </>
          ) : (
            <>
              Next
              <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      )}
      
      {currentStep === totalSteps - 2 && (
        <Button
          onClick={handleNext}
          disabled={!canProceed || isSubmitting}
          className="bg-green-600 hover:bg-green-700"
        >
          {isSubmitting ? (
            <>
              <Loader className="mr-2 h-4 w-4 animate-spin" />
              Creating Token
            </>
          ) : (
            <>
              Create Token
              <Check className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      )}
    </div>
  );
};

export default WizardNavigation;
