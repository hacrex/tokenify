
import React from 'react';
import { Check } from 'lucide-react';

interface ProgressBarProps {
  currentStep: number;
  totalSteps: number;
  steps: {
    id: string;
    title: string;
  }[];
}

const ProgressBar: React.FC<ProgressBarProps> = ({ currentStep, totalSteps, steps }) => {
  return (
    <div className="w-full">
      <div className="hidden md:flex justify-between">
        {steps.map((step, index) => {
          const isActive = index === currentStep;
          const isCompleted = index < currentStep;
          
          return (
            <div 
              key={step.id} 
              className="flex flex-col items-center w-1/4"
            >
              <div 
                className={`
                  relative z-10 flex items-center justify-center w-10 h-10 rounded-full 
                  ${isCompleted ? 'bg-primary' : isActive ? 'bg-primary/80' : 'bg-muted'}
                  transition-all duration-300
                `}
              >
                {isCompleted ? (
                  <Check className="w-5 h-5 text-primary-foreground" />
                ) : (
                  <span className={`text-sm font-medium ${isActive ? 'text-primary-foreground' : 'text-muted-foreground'}`}>
                    {index + 1}
                  </span>
                )}
              </div>
              <div className="mt-2 text-sm font-medium">{step.title}</div>
            </div>
          );
        })}
      </div>
      
      {/* Progress line */}
      <div className="hidden md:block h-1 bg-muted mt-4 relative">
        <div 
          className="absolute top-0 left-0 h-full bg-primary transition-all duration-300"
          style={{ width: `${(currentStep / (totalSteps - 1)) * 100}%` }}
        />
      </div>
      
      {/* Mobile version */}
      <div className="md:hidden flex items-center">
        <div 
          className="w-10 h-10 rounded-full bg-primary flex items-center justify-center"
        >
          <span className="text-primary-foreground font-medium">{currentStep + 1}</span>
        </div>
        <div className="ml-3 font-medium">{steps[currentStep].title}</div>
        <div className="ml-auto text-sm text-muted-foreground">
          Step {currentStep + 1} of {totalSteps}
        </div>
      </div>
    </div>
  );
};

export default ProgressBar;
