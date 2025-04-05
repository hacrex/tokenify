
import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { HelpCircle } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';
import { Switch } from '@/components/ui/switch';
import { TokenParams } from '@/types/token';
import { CustomLabel, CustomTooltipTrigger } from '@/components/ui/custom-components';
import { ChangeEvent } from 'react';

export interface BasicParametersSectionProps {
  tokenParams: TokenParams;
  updateTokenParams: (params: Partial<TokenParams>) => void;
  handleChange?: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  handleSliderChange?: (values: number[]) => void;
  touched?: Record<string, boolean>;
}

const BasicParametersSection: React.FC<BasicParametersSectionProps> = ({
  tokenParams,
  updateTokenParams,
  handleChange,
  handleSliderChange,
  touched
}) => {
  const [supplySlider, setSupplySlider] = useState<number[]>([6]);
  
  useEffect(() => {
    // Convert initial supply to match slider scale (1-10)
    const log10Supply = Math.log10(Number(tokenParams.supply) || 1000000);
    setSupplySlider([Math.min(Math.max(log10Supply, 1), 10)]);
  }, []);
  
  const handleSupplySliderChange = (values: number[]) => {
    const value = values[0];
    setSupplySlider([value]);
    const newSupply = Math.floor(Math.pow(10, value)).toString();
    updateTokenParams({ supply: newSupply });
    
    // If an external handler is provided, call it too
    if (handleSliderChange) {
      handleSliderChange(values);
    }
  };

  // Create an internal handler that calls the external one if provided
  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (handleChange) {
      handleChange(e);
    } else {
      const { name, value } = e.target;
      updateTokenParams({ [name]: value });
    }
  };

  // Common supply presets
  const supplyPresets = [
    { label: "1 Million", value: "1000000" },
    { label: "10 Million", value: "10000000" },
    { label: "100 Million", value: "100000000" },
    { label: "1 Billion", value: "1000000000" }
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <CustomLabel htmlFor="name">Token Name</CustomLabel>
            <TooltipProvider>
              <Tooltip>
                <CustomTooltipTrigger asChild>
                  <HelpCircle className="w-4 h-4 text-muted-foreground" />
                </CustomTooltipTrigger>
                <TooltipContent>
                  <p>Enter the full name of your token (e.g., Solana)</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <Input
            id="name"
            name="name"
            value={tokenParams.name}
            onChange={handleInputChange}
            placeholder="e.g., Solana"
            className="w-full"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <CustomLabel htmlFor="symbol">Token Symbol</CustomLabel>
            <TooltipProvider>
              <Tooltip>
                <CustomTooltipTrigger asChild>
                  <HelpCircle className="w-4 h-4 text-muted-foreground" />
                </CustomTooltipTrigger>
                <TooltipContent>
                  <p>Enter a short symbol for your token (e.g., SOL)</p>
                  <p className="text-xs">Typically 3-5 characters, uppercase</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <Input
            id="symbol"
            name="symbol"
            value={tokenParams.symbol}
            onChange={handleInputChange}
            placeholder="e.g., SOL"
            className="w-full uppercase"
            maxLength={10}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <CustomLabel htmlFor="description">Description</CustomLabel>
            <TooltipProvider>
              <Tooltip>
                <CustomTooltipTrigger asChild>
                  <HelpCircle className="w-4 h-4 text-muted-foreground" />
                </CustomTooltipTrigger>
                <TooltipContent>
                  <p>Describe the purpose or features of your token</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <Textarea
            id="description"
            name="description"
            value={tokenParams.description || ''}
            onChange={handleInputChange}
            placeholder="Describe your token's purpose and features..."
            className="w-full min-h-[100px]"
          />
        </div>
      </div>

      <div className="border border-border rounded-lg p-5 space-y-6">
        {/* Supply presets - now placed before total supply and vertical */}
        <div className="space-y-2">
          <CustomLabel>Supply Presets</CustomLabel>
          <div className="flex flex-col space-y-2">
            {supplyPresets.map(preset => (
              <Button
                key={preset.value}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => updateTokenParams({ supply: preset.value })}
                className={tokenParams.supply === preset.value ? 'bg-primary/10 border-primary' : ''}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CustomLabel htmlFor="supply-slider">Total Supply</CustomLabel>
              <TooltipProvider>
                <Tooltip>
                  <CustomTooltipTrigger asChild>
                    <HelpCircle className="w-4 h-4 text-muted-foreground" />
                  </CustomTooltipTrigger>
                  <TooltipContent>
                    <p>Set the initial total supply of your token</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <Input
              type="number"
              name="supply"
              className="w-[150px] text-right"
              value={tokenParams.supply}
              onChange={handleInputChange}
            />
          </div>
          
          <Slider
            name="supply-slider"
            min={1}
            max={10}
            step={0.1}
            value={supplySlider}
            onValueChange={handleSupplySliderChange}
          />
          
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>10</span>
            <span>100</span>
            <span>10K</span>
            <span>1M</span>
            <span>100M</span>
            <span>10B</span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <CustomLabel htmlFor="decimals">Decimals</CustomLabel>
            <TooltipProvider>
              <Tooltip>
                <CustomTooltipTrigger asChild>
                  <HelpCircle className="w-4 h-4 text-muted-foreground" />
                </CustomTooltipTrigger>
                <TooltipContent>
                  <p>Set the decimal precision of your token</p>
                  <p className="text-xs">9 decimals is standard for Solana tokens</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[0, 2, 6, 9].map((decimal) => (
              <Button
                key={decimal}
                type="button"
                variant={tokenParams.decimals === decimal ? "default" : "outline"}
                onClick={() => updateTokenParams({ decimals: decimal })}
                className={`${tokenParams.decimals === decimal ? 'bg-primary text-primary-foreground' : ''}`}
              >
                {decimal} {decimal === 9 && "(Standard)"}
              </Button>
            ))}
          </div>
        </div>
        
        <div className="flex items-center justify-between space-x-2">
          <CustomLabel htmlFor="fixed">Fixed Supply</CustomLabel>
          <Switch
            id="fixed"
            checked={!tokenParams.mintable}
            onCheckedChange={(checked) => updateTokenParams({ mintable: !checked })}
          />
        </div>
      </div>
    </div>
  );
};

export default BasicParametersSection;
