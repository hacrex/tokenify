
import React, { useState, useRef } from 'react';
import { WizardStepProps } from '@/components/TokenCreationWizard';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { InfoIcon, Upload, Pencil, Link as LinkIcon, LockIcon, CopyIcon, PlusCircle } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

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
    description: false,
  });

  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [authorities, setAuthorities] = useState({
    freeze: false,
    mint: false,
    update: false,
  });

  const [socialLinksEnabled, setSocialLinksEnabled] = useState(false);
  const [modifyCreatorInfo, setModifyCreatorInfo] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setLogoPreview(result);
        updateTokenParams({ logo: result });
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleAuthorityChange = (authority: keyof typeof authorities) => {
    setAuthorities(prev => {
      const newAuthorities = { ...prev, [authority]: !prev[authority] };
      updateTokenParams({ authorities: newAuthorities });
      return newAuthorities;
    });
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
      
      <div className="grid md:grid-cols-2 gap-6">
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
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Label>Token Logo (Optional)</Label>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <InfoIcon className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Upload a logo for your token (recommended: 1000x1000px)</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <div 
              className="border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center p-6 h-[200px] cursor-pointer hover:bg-muted/30 transition-colors"
              onClick={triggerFileInput}
            >
              {logoPreview ? (
                <div className="relative w-full h-full flex items-center justify-center">
                  <img 
                    src={logoPreview} 
                    alt="Token logo preview" 
                    className="max-h-full max-w-full object-contain"
                  />
                  <button 
                    className="absolute bottom-0 right-0 bg-primary text-white p-1 rounded-full"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLogoPreview(null);
                      updateTokenParams({ logo: null });
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <>
                  <Upload className="h-10 w-10 text-muted-foreground mb-2" />
                  <p className="text-sm text-center mb-1">Upload logo image</p>
                  <p className="text-xs text-muted-foreground text-center">
                    Most meme coins use a squared 1000x1000 logo
                  </p>
                </>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handleLogoUpload}
              />
            </div>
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
      </div>

      <Separator className="my-4" />
      
      {/* Token Authorities Section */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Token Authorities</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Solana tokens have 3 authorities. Enable the ones you need:
        </p>
        
        <div className="grid md:grid-cols-3 gap-4">
          <div className="border border-border rounded-lg p-4 hover:border-primary/30 transition-colors">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <LockIcon className="h-5 w-5 text-primary" />
                <h4 className="font-medium">Freeze Authority</h4>
              </div>
              <Switch 
                checked={authorities.freeze} 
                onCheckedChange={() => handleAuthorityChange('freeze')}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              Allows you to freeze token accounts of holders
            </p>
          </div>
          
          <div className="border border-border rounded-lg p-4 hover:border-primary/30 transition-colors">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <PlusCircle className="h-5 w-5 text-primary" />
                <h4 className="font-medium">Mint Authority</h4>
              </div>
              <Switch 
                checked={authorities.mint} 
                onCheckedChange={() => handleAuthorityChange('mint')}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              Allows you to mint more supply of your token
            </p>
          </div>
          
          <div className="border border-border rounded-lg p-4 hover:border-primary/30 transition-colors">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Pencil className="h-5 w-5 text-primary" />
                <h4 className="font-medium">Update Authority</h4>
              </div>
              <Switch 
                checked={authorities.update} 
                onCheckedChange={() => handleAuthorityChange('update')}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              Allows you to update token metadata
            </p>
          </div>
        </div>
      </div>
      
      <Separator className="my-4" />
      
      {/* Additional Options */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Additional Options</h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 border border-border rounded-lg hover:border-primary/30 transition-colors">
            <div className="flex items-center gap-2">
              <LinkIcon className="h-5 w-5 text-primary" />
              <div>
                <h4 className="font-medium">Add Social Links & Tags</h4>
                <p className="text-sm text-muted-foreground">Add links to your token metadata</p>
              </div>
            </div>
            <Switch 
              checked={socialLinksEnabled} 
              onCheckedChange={() => setSocialLinksEnabled(!socialLinksEnabled)}
            />
          </div>
          
          <div className="flex items-center justify-between p-4 border border-border rounded-lg hover:border-primary/30 transition-colors">
            <div className="flex items-center gap-2">
              <CopyIcon className="h-5 w-5 text-primary" />
              <div>
                <h4 className="font-medium">Modify Creator Information</h4>
                <p className="text-sm text-muted-foreground">Change the information of the creator in the metadata</p>
              </div>
            </div>
            <Switch 
              checked={modifyCreatorInfo} 
              onCheckedChange={() => setModifyCreatorInfo(!modifyCreatorInfo)}
            />
          </div>
        </div>
      </div>
      
      {socialLinksEnabled && (
        <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
          <h4 className="font-medium">Social Links</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input placeholder="Twitter (e.g. https://twitter.com/yourusername)" />
            <Input placeholder="Telegram (e.g. https://t.me/yourchannel)" />
            <Input placeholder="Discord (e.g. https://discord.gg/yourserver)" />
            <Input placeholder="Medium (e.g. https://medium.com/@yourusername)" />
          </div>
        </div>
      )}
      
      {modifyCreatorInfo && (
        <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
          <h4 className="font-medium">Creator Information</h4>
          <Input placeholder="Creator Name (default: CoinLauncher)" />
        </div>
      )}
    </div>
  );
};

export default TokenParametersStep;
