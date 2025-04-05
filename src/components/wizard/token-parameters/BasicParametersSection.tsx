
import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { HelpCircle } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';
import { Switch } from '@/components/ui/switch';
import { TokenParams } from '@/types/token';
import LogoUploadSection from './LogoUploadSection';
import { CustomLabel, CustomTooltipTrigger } from '@/components/ui/custom-components';

interface BasicParametersSectionProps {
  tokenParams: TokenParams;
  updateTokenParams: (params: Partial<TokenParams>) => void;
}

const BasicParametersSection: React.FC<BasicParametersSectionProps> = ({
  tokenParams,
  updateTokenParams,
}) => {
  const [logoPreview, setLogoPreview] = useState<string | null>(tokenParams.logo || null);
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
  };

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
            value={tokenParams.name}
            onChange={(e) => updateTokenParams({ name: e.target.value })}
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
            value={tokenParams.symbol}
            onChange={(e) => updateTokenParams({ symbol: e.target.value.toUpperCase() })}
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
            value={tokenParams.description || ''}
            onChange={(e) => updateTokenParams({ description: e.target.value })}
            placeholder="Describe your token's purpose and features..."
            className="w-full min-h-[100px]"
          />
        </div>
      </div>

      <LogoUploadSection 
        logoPreview={logoPreview} 
        setLogoPreview={setLogoPreview} 
        updateTokenParams={updateTokenParams}
      />

      <div className="border border-border rounded-lg p-5 space-y-6">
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
              className="w-[150px] text-right"
              value={tokenParams.supply}
              onChange={(e) => updateTokenParams({ supply: e.target.value })}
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
