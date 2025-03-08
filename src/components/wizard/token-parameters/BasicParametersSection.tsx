
import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { InfoIcon } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { TokenParams } from '@/components/TokenCreationWizard';
import { Textarea } from '@/components/ui/textarea';

interface BasicParametersSectionProps {
  tokenParams: TokenParams;
  handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  handleSliderChange: (value: number[]) => void;
  touched: {
    name: boolean;
    symbol: boolean;
    supply: boolean;
    description: boolean;
  };
}

const BasicParametersSection: React.FC<BasicParametersSectionProps> = ({
  tokenParams,
  handleChange,
  handleSliderChange,
  touched,
}) => {
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Label htmlFor="name">Token Name <span className="text-primary">*</span></Label>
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
          placeholder="Token name (e.g., Solana)"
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
          <Label htmlFor="symbol">Token Symbol <span className="text-primary">*</span></Label>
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
          placeholder="Token symbol (e.g., SOL)"
          value={tokenParams.symbol}
          onChange={handleChange}
          className={`uppercase ${
            touched.symbol && !tokenParams.symbol ? 'border-red-500' : ''
          }`}
          maxLength={8}
        />
        {touched.symbol && !tokenParams.symbol && (
          <p className="text-red-500 text-sm mt-1">Token symbol is required</p>
        )}
        <p className="text-xs text-muted-foreground mt-1">Maximum 8 characters</p>
      </div>
      
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Label htmlFor="supply">Total Supply <span className="text-primary">*</span></Label>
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
          placeholder="1000000000"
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
        <p className="text-xs text-muted-foreground mt-1">Most meme coins usually have 1B supply</p>
      </div>
      
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Label htmlFor="decimals">Decimals <span className="text-primary">*</span></Label>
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
        <p className="text-xs text-muted-foreground mt-1">Most meme coins use 9 decimals</p>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-2">
          <Label htmlFor="description">Description <span className="text-primary">*</span></Label>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <InfoIcon className="h-4 w-4 text-muted-foreground" />
              </TooltipTrigger>
              <TooltipContent>
                <p>Briefly describe your token and its purpose</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <Textarea
          id="description"
          name="description"
          placeholder="Describe your token's purpose and vision"
          value={tokenParams.description || ""}
          onChange={handleChange}
          className={`min-h-[120px] ${
            touched.description && !tokenParams.description ? 'border-red-500' : ''
          }`}
        />
        {touched.description && !tokenParams.description && (
          <p className="text-red-500 text-sm mt-1">Description is required</p>
        )}
      </div>

      <div>
        <div className="flex items-center gap-2 mb-2">
          <Label htmlFor="website">Website (Optional)</Label>
        </div>
        <Input
          id="website"
          name="website"
          placeholder="e.g. https://example.com"
          value={tokenParams.website}
          onChange={handleChange}
        />
      </div>
    </div>
  );
};

export default BasicParametersSection;
