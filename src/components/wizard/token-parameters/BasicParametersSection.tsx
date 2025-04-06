
import React, { useState, useEffect } from 'react';
import { FormControl, FormDescription, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { TokenParams } from '@/types/token';
import { cn } from '@/lib/utils';
import { formatNumber } from '@/utils/format';
import { Info } from 'lucide-react'; // Using Info instead of InfoCircle
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

// Supply presets
const SUPPLY_PRESETS = [
  { label: '1 Million', value: 1_000_000 },
  { label: '10 Million', value: 10_000_000 },
  { label: '100 Million', value: 100_000_000 },
  { label: '1 Billion', value: 1_000_000_000 },
];

// Helper function to format numbers
const formatSupply = (value: number): string => {
  if (value >= 1_000_000_000) {
    return (value / 1_000_000_000).toFixed(1) + 'B';
  } else if (value >= 1_000_000) {
    return (value / 1_000_000).toFixed(1) + 'M';
  } else {
    return value.toLocaleString();
  }
};

export interface BasicParametersSectionProps {
  tokenParams: TokenParams;
  updateTokenParams: (params: Partial<TokenParams>) => void;
  handleChange?: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  handleSliderChange?: (value: number[]) => void;
  touched?: Record<string, boolean>;
}

const BasicParametersSection: React.FC<BasicParametersSectionProps> = ({
  tokenParams,
  updateTokenParams,
  handleChange,
  handleSliderChange,
  touched,
}) => {
  const [supplyValue, setSupplyValue] = useState<number>(tokenParams.supply ? Number(tokenParams.supply) : 10_000_000);
  const [isMinting, setIsMinting] = useState<boolean>(tokenParams.mintable || false);
  
  useEffect(() => {
    // Update token params when supply changes
    updateTokenParams({ supply: String(supplyValue) });
  }, [supplyValue, updateTokenParams]);
  
  useEffect(() => {
    // Update token params when minting capability changes
    updateTokenParams({ mintable: isMinting });
  }, [isMinting, updateTokenParams]);
  
  const handleLocalSupplyChange = (value: number[]) => {
    setSupplyValue(value[0]);
    if (handleSliderChange) {
      handleSliderChange(value);
    }
  };
  
  const handleSupplyInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    if (!isNaN(value) && value >= 0) {
      setSupplyValue(value);
    }
  };
  
  const handlePresetClick = (value: number) => {
    setSupplyValue(value);
    if (handleSliderChange) {
      handleSliderChange([value]);
    }
  };
  
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h3 className="text-lg font-medium">Basic Token Parameters</h3>
        <p className="text-sm text-muted-foreground">
          Set the core parameters for your token.
        </p>
      </div>
      
      <div className="grid gap-4">
        {/* Token Name */}
        <div className="grid gap-2">
          <Label htmlFor="token-name">Token Name</Label>
          <Input
            id="token-name"
            name="name"
            placeholder="My Awesome Token"
            value={tokenParams.name || ''}
            onChange={handleChange || ((e) => updateTokenParams({ name: e.target.value }))}
          />
          <p className="text-xs text-muted-foreground">
            Choose a descriptive name for your token (e.g., "Solana Gold")
          </p>
        </div>
        
        {/* Token Symbol */}
        <div className="grid gap-2">
          <Label htmlFor="token-symbol">Token Symbol</Label>
          <Input
            id="token-symbol"
            name="symbol"
            placeholder="TOKEN"
            maxLength={10}
            className="uppercase"
            value={tokenParams.symbol || ''}
            onChange={handleChange || ((e) => updateTokenParams({ symbol: e.target.value.toUpperCase() }))}
          />
          <p className="text-xs text-muted-foreground">
            A short 3-5 letter symbol for your token (e.g., "GOLD")
          </p>
        </div>
        
        {/* Token Description */}
        <div className="grid gap-2">
          <Label htmlFor="token-description">Token Description</Label>
          <Textarea
            id="token-description"
            name="description"
            placeholder="Describe your token and its purpose"
            value={tokenParams.description || ''}
            onChange={handleChange || ((e) => updateTokenParams({ description: e.target.value }))}
            className="min-h-[80px] resize-y"
          />
          <p className="text-xs text-muted-foreground">
            Provide a brief description of your token's purpose and utility
          </p>
        </div>
        
        {/* Token Decimals */}
        <div className="grid gap-2">
          <div className="flex justify-between">
            <Label htmlFor="token-decimals">Token Decimals</Label>
            <span className="text-sm font-medium">{tokenParams.decimals}</span>
          </div>
          <Slider
            id="token-decimals"
            min={0}
            max={9}
            step={1}
            value={[tokenParams.decimals || 9]}
            onValueChange={handleSliderChange || ((value) => updateTokenParams({ decimals: value[0] }))}
          />
          <p className="text-xs text-muted-foreground flex items-start gap-1">
            <span>
              Number of decimal places (0-9). Most tokens use 9 decimals.
            </span>
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="h-3.5 w-3.5 mt-0.5 cursor-help text-muted-foreground/70" />
              </TooltipTrigger>
              <TooltipContent side="right" className="max-w-80">
                <p>
                  Decimals represent the smallest unit of your token. For example, with 2 decimals, 1.23 tokens can exist.
                  With 0 decimals, only whole tokens can exist. Most tokens use 9 decimals.
                </p>
              </TooltipContent>
            </Tooltip>
          </p>
        </div>
        
        {/* Supply Presets - Vertical display before Total Supply */}
        <div className="space-y-2">
          <Label>Supply Presets</Label>
          <div className="flex flex-col gap-2">
            {SUPPLY_PRESETS.map((preset) => (
              <Button
                key={preset.value}
                type="button"
                variant={supplyValue === preset.value ? "default" : "outline"}
                size="sm"
                onClick={() => handlePresetClick(preset.value)}
                className="justify-start"
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>
        
        {/* Total Supply */}
        <div className="grid gap-2">
          <div className="flex justify-between">
            <Label htmlFor="token-supply">Total Supply</Label>
            <span className="text-sm font-medium">{formatSupply(supplyValue)}</span>
          </div>
          <div className="flex gap-2 items-center">
            <div className="flex-1">
              <Slider
                id="token-supply"
                min={1}
                max={10_000_000_000}
                step={1}
                value={[supplyValue]}
                onValueChange={handleLocalSupplyChange}
              />
            </div>
            <Input
              className="w-24"
              type="number"
              value={supplyValue}
              onChange={handleSupplyInput}
              min={1}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            The total number of tokens that will initially exist.
          </p>
        </div>
        
        {/* Mintable Setting */}
        <div className="flex items-center justify-between space-x-2 pt-2">
          <div className="space-y-0.5">
            <Label className="cursor-pointer" 
                   onClick={() => setIsMinting(!isMinting)}>
              Make Token Mintable
            </Label>
            <p className="text-xs text-muted-foreground">
              Allow creating more tokens after the initial supply
            </p>
          </div>
          <Switch
            checked={isMinting}
            onCheckedChange={setIsMinting}
          />
        </div>
      </div>
    </div>
  );
};

export default BasicParametersSection;
