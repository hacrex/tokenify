
import React, { useState } from 'react';
import { WizardStepProps } from '@/components/TokenCreationWizard';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { InfoIcon, Pencil } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const TokenParametersStep: React.FC<WizardStepProps> = ({ 
  onNext, 
  onBack, 
  updateTokenParams, 
  tokenParams 
}) => {
  // Form validation
  const [touched, setTouched] = useState({
    name: false,
    symbol: false,
    supply: false,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    // Mark field as touched
    if (!touched[name as keyof typeof touched]) {
      setTouched({ ...touched, [name]: true });
    }
    
    // Update token parameters
    updateTokenParams({ [name]: value });
  };

  const handleSliderChange = (value: number[]) => {
    updateTokenParams({ decimals: value[0] });
  };

  const isFormValid = () => {
    return Boolean(
      tokenParams.name &&
      tokenParams.symbol &&
      tokenParams.supply &&
      !isNaN(Number(tokenParams.supply)) &&
      Number(tokenParams.supply) > 0
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-muted/50 rounded-lg p-4 mb-6">
        <p className="text-sm">
          Configure your token's basic parameters. You'll be able to review before final submission.
        </p>
      </div>
      
      <div className="space-y-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Label htmlFor="name">Token Name</Label>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <InfoIcon className="h-4 w-4 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="max-w-xs">The full name of your token (e.g., "Solana")</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <Input
            id="name"
            name="name"
            placeholder="e.g. Solana Token"
            value={tokenParams.name}
            onChange={handleChange}
            className={`${
              touched.name && !tokenParams.name ? 'border-red-500' : ''
            }`}
          />
          {touched.name && !tokenParams.name && (
            <p className="text-red-500 text-sm mt-1">Token name is required</p>
          )}
        </div>
        
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Label htmlFor="symbol">Token Symbol</Label>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <InfoIcon className="h-4 w-4 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent>
                  <p>A short ticker symbol for your token (e.g., "SOL")</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <Input
            id="symbol"
            name="symbol"
            placeholder="e.g. SOL"
            value={tokenParams.symbol}
            onChange={handleChange}
            className={`uppercase ${
              touched.symbol && !tokenParams.symbol ? 'border-red-500' : ''
            }`}
            maxLength={10}
          />
          {touched.symbol && !tokenParams.symbol && (
            <p className="text-red-500 text-sm mt-1">Token symbol is required</p>
          )}
        </div>
        
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Label htmlFor="supply">Total Supply</Label>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <InfoIcon className="h-4 w-4 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent>
                  <p>The total number of tokens that will be created</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <Input
            id="supply"
            name="supply"
            type="number"
            placeholder="e.g. 1000000"
            value={tokenParams.supply}
            onChange={handleChange}
            min="1"
            className={`${
              touched.supply && (!tokenParams.supply || Number(tokenParams.supply) <= 0) 
                ? 'border-red-500' 
                : ''
            }`}
          />
          {touched.supply && (!tokenParams.supply || Number(tokenParams.supply) <= 0) && (
            <p className="text-red-500 text-sm mt-1">Supply must be greater than 0</p>
          )}
        </div>
        
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Label htmlFor="decimals">Decimals</Label>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <InfoIcon className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>
                      Determines the divisibility of your token. 
                      9 decimals (like SOL) is recommended for most tokens.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <span className="font-medium">{tokenParams.decimals}</span>
          </div>
          <Slider
            id="decimals"
            min={0}
            max={9}
            step={1}
            value={[tokenParams.decimals]}
            onValueChange={handleSliderChange}
          />
          <div className="flex justify-between mt-2 text-sm text-muted-foreground">
            <span>0 (No decimals)</span>
            <span>9 (Like SOL)</span>
          </div>
        </div>
        
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Label htmlFor="website" className="font-medium">Website (Optional)</Label>
          </div>
          <Input
            id="website"
            name="website"
            placeholder="e.g. https://example.com"
            value={tokenParams.website}
            onChange={handleChange}
          />
        </div>
        
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Label htmlFor="description" className="font-medium">Description (Optional)</Label>
          </div>
          <Input
            id="description"
            name="description"
            placeholder="Brief description of your token"
            value={tokenParams.description}
            onChange={handleChange}
          />
        </div>
      </div>
    </div>
  );
};

export default TokenParametersStep;
