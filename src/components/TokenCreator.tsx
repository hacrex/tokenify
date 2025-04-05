
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import {
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Image,
  DollarSign,
  Shield,
  Check,
  Info,
  HelpCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
} from '@/components/ui/tooltip';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectValue,
} from '@/components/ui/select';
import { CustomLabel, CustomTooltipTrigger, CustomSelectTrigger, CustomSelectContent, CustomSelectItem } from '@/components/ui/custom-components';

interface TokenData {
  name: string;
  symbol: string;
  description: string;
  image: File | null;
  imagePreview: string;
  supply: string;
  decimals: string;
  revokeMint: boolean;
  freezeSupply: boolean;
}

const TokenCreator: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [tokenData, setTokenData] = useState<TokenData>({
    name: '',
    symbol: '',
    description: '',
    image: null,
    imagePreview: '',
    supply: '1000000',
    decimals: '9',
    revokeMint: true,
    freezeSupply: false,
  });

  const steps = [
    { number: 1, title: 'Basic Info' },
    { number: 2, title: 'Supply & Decimals' },
    { number: 3, title: 'Security' },
    { number: 4, title: 'Review & Create' },
  ];

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      
      reader.onload = (event) => {
        setTokenData({
          ...tokenData,
          image: file,
          imagePreview: event.target?.result as string,
        });
      };
      
      reader.readAsDataURL(file);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setTokenData({ ...tokenData, [name]: value });
  };

  const handleSwitchChange = (name: string, checked: boolean) => {
    setTokenData({ ...tokenData, [name]: checked });
  };

  const handleSelectChange = (name: string, value: string) => {
    setTokenData({ ...tokenData, [name]: value });
  };

  const nextStep = () => {
    if (step < steps.length) {
      setStep(step + 1);
    }
  };

  const prevStep = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const createToken = () => {
    setLoading(true);
    
    // Simulate token creation
    setTimeout(() => {
      setLoading(false);
      toast({
        title: "Token Created!",
        description: `Your token ${tokenData.name} (${tokenData.symbol}) was successfully deployed.`,
      });
      
      // Navigate to dashboard
      navigate('/dashboard');
    }, 2000);
  };

  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <CustomLabel htmlFor="name">Token Name</CustomLabel>
              <Input
                id="name"
                name="name"
                placeholder="e.g. My Awesome Token"
                value={tokenData.name}
                onChange={handleChange}
                className="glass-input"
              />
            </div>
            
            <div className="space-y-2">
              <CustomLabel htmlFor="symbol">Token Symbol</CustomLabel>
              <Input
                id="symbol"
                name="symbol"
                placeholder="e.g. MAT"
                value={tokenData.symbol}
                onChange={handleChange}
                className="glass-input"
                maxLength={5}
              />
              <p className="text-xs text-muted-foreground">Maximum 5 characters, typically uppercase.</p>
            </div>
            
            <div className="space-y-2">
              <CustomLabel htmlFor="description">Description</CustomLabel>
              <textarea
                id="description"
                name="description"
                placeholder="Describe your token and its purpose"
                value={tokenData.description}
                onChange={handleChange}
                className="glass-input w-full min-h-[100px] rounded-md p-3 resize-none"
              />
            </div>
            
            <div className="space-y-2">
              <CustomLabel htmlFor="image">Token Image</CustomLabel>
              <div className="border border-dashed border-border/60 rounded-md p-4 text-center">
                {tokenData.imagePreview ? (
                  <div className="relative mx-auto w-24 h-24 mb-2">
                    <img
                      src={tokenData.imagePreview}
                      alt="Token preview"
                      className="w-full h-full object-cover rounded-md"
                    />
                    <button
                      onClick={() => setTokenData({ ...tokenData, image: null, imagePreview: '' })}
                      className="absolute -top-2 -right-2 bg-background rounded-full p-1 shadow-sm"
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <div className="w-24 h-24 bg-muted/50 rounded-md flex items-center justify-center mx-auto mb-2">
                    <Image className="w-8 h-8 text-muted-foreground" />
                  </div>
                )}
                <label className="inline-flex items-center justify-center h-9 px-4 py-2 rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer">
                  {tokenData.image ? 'Change Image' : 'Upload Image'}
                  <input
                    type="file"
                    id="image"
                    name="image"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="sr-only"
                  />
                </label>
                <p className="text-xs text-muted-foreground mt-2">
                  Recommended: 512×512px PNG or JPG. Max 2MB.
                </p>
              </div>
            </div>
          </div>
        );
      
      case 2:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <CustomLabel htmlFor="supply">Total Supply</CustomLabel>
                <TooltipProvider>
                  <Tooltip>
                    <CustomTooltipTrigger asChild>
                      <HelpCircle className="w-4 h-4 text-muted-foreground" />
                    </CustomTooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">The total number of tokens that will be created initially.</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <div className="flex items-center">
                <Input
                  id="supply"
                  name="supply"
                  type="number"
                  min="1"
                  value={tokenData.supply}
                  onChange={handleChange}
                  className="glass-input"
                />
                <div className="ml-4 p-2 bg-muted/50 rounded-md">
                  <DollarSign className="w-5 h-5 text-muted-foreground" />
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <CustomLabel htmlFor="decimals">Decimals</CustomLabel>
                <TooltipProvider>
                  <Tooltip>
                    <CustomTooltipTrigger asChild>
                      <HelpCircle className="w-4 h-4 text-muted-foreground" />
                    </CustomTooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">Determines the divisibility of your token. Solana standard is 9 decimals.</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <Select 
                defaultValue={tokenData.decimals}
                onValueChange={(value) => handleSelectChange('decimals', value)}
              >
                <CustomSelectTrigger className="glass-input">
                  <SelectValue placeholder="Select decimals" />
                </CustomSelectTrigger>
                <CustomSelectContent>
                  {[0, 2, 4, 6, 9].map((decimal) => (
                    <CustomSelectItem key={decimal} value={decimal.toString()}>
                      {decimal} {decimal === 9 && "(Recommended)"}
                    </CustomSelectItem>
                  ))}
                </CustomSelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                9 decimals is the Solana standard (like 18 on Ethereum)
              </p>
            </div>
            
            <div className="p-4 rounded-md bg-muted/50 border border-border/60">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium mb-1">Supply Calculator</h4>
                  <p className="text-sm text-muted-foreground">
                    With {tokenData.decimals} decimals, your actual supply will be:
                  </p>
                  <p className="text-lg font-mono mt-2 bg-background/50 p-2 rounded-md overflow-x-auto">
                    {Number(tokenData.supply).toLocaleString()} × 10<sup>{tokenData.decimals}</sup> = {Number(tokenData.supply) * Math.pow(10, Number(tokenData.decimals))} raw units
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      
      case 3:
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between py-4 border-b border-border/60">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-medium">Revoke Mint Authority</h3>
                  <TooltipProvider>
                    <Tooltip>
                      <CustomTooltipTrigger asChild>
                        <HelpCircle className="w-4 h-4 text-muted-foreground" />
                      </CustomTooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">When enabled, removes the ability to mint more tokens after initial creation.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <p className="text-sm text-muted-foreground">
                  Prevents the creation of additional tokens after launch
                </p>
              </div>
              <Switch
                checked={tokenData.revokeMint}
                onCheckedChange={(checked) => handleSwitchChange('revokeMint', checked)}
              />
            </div>
            
            <div className="flex items-center justify-between py-4 border-b border-border/60">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-medium">Freeze Total Supply</h3>
                  <TooltipProvider>
                    <Tooltip>
                      <CustomTooltipTrigger asChild>
                        <HelpCircle className="w-4 h-4 text-muted-foreground" />
                      </CustomTooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">When enabled, permanently locks the total supply of tokens.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <p className="text-sm text-muted-foreground">
                  Permanently locks the total supply at the initial amount
                </p>
              </div>
              <Switch
                checked={tokenData.freezeSupply}
                onCheckedChange={(checked) => handleSwitchChange('freezeSupply', checked)}
              />
            </div>
            
            <div className="p-4 rounded-md bg-primary/5 border border-primary/20">
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium mb-1">Security Recommendation</h4>
                  <p className="text-sm text-muted-foreground">
                    For maximum security and trust, we recommend enabling both options. This ensures your token supply is fixed and cannot be manipulated after creation.
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      
      case 4:
        return (
          <div className="space-y-6">
            <div className="rounded-xl overflow-hidden border border-border/60">
              <div className="bg-muted/30 p-4 flex items-center gap-4">
                {tokenData.imagePreview ? (
                  <img
                    src={tokenData.imagePreview}
                    alt={tokenData.name}
                    className="w-12 h-12 rounded-md object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 bg-muted/50 rounded-md flex items-center justify-center">
                    <Sparkles className="w-6 h-6 text-muted-foreground" />
                  </div>
                )}
                <div>
                  <h3 className="font-medium text-lg">{tokenData.name || "Unnamed Token"}</h3>
                  <p className="text-muted-foreground">{tokenData.symbol || "???"}</p>
                </div>
              </div>
              
              <div className="p-4 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Supply</p>
                    <p className="font-medium">{Number(tokenData.supply).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Decimals</p>
                    <p className="font-medium">{tokenData.decimals}</p>
                  </div>
                </div>
                
                <div>
                  <p className="text-sm text-muted-foreground">Description</p>
                  <p className="text-sm mt-1">{tokenData.description || "No description provided."}</p>
                </div>
                
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Security Settings</p>
                  <div className="flex items-center gap-2">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center ${tokenData.revokeMint ? 'bg-secondary/20' : 'bg-muted'}`}>
                      {tokenData.revokeMint && <Check className="w-3 h-3 text-secondary" />}
                    </div>
                    <span className="text-sm">Revoke Mint Authority</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center ${tokenData.freezeSupply ? 'bg-secondary/20' : 'bg-muted'}`}>
                      {tokenData.freezeSupply && <Check className="w-3 h-3 text-secondary" />}
                    </div>
                    <span className="text-sm">Freeze Total Supply</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="p-4 rounded-md bg-muted/30 border border-border/60">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium mb-1">Ready to Deploy</h4>
                  <p className="text-sm text-muted-foreground">
                    You're about to create a new token on the Solana blockchain. This action cannot be undone. Please review all details before proceeding.
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <div className="flex justify-between items-center mb-6">
          {steps.map((s) => (
            <div
              key={s.number}
              className={`flex flex-col items-center ${
                s.number < step
                  ? 'text-primary'
                  : s.number === step
                  ? 'text-foreground'
                  : 'text-muted-foreground'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 ${
                  s.number < step
                    ? 'bg-primary text-primary-foreground'
                    : s.number === step
                    ? 'bg-background border-2 border-primary'
                    : 'bg-muted border border-border/60'
                }`}
              >
                {s.number < step ? (
                  <Check className="w-5 h-5" />
                ) : (
                  s.number
                )}
              </div>
              <span className="text-sm hidden md:block">{s.title}</span>
            </div>
          ))}
        </div>
        
        <div className="h-1 bg-muted/80 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-primary"
            initial={{ width: '0%' }}
            animate={{ width: `${((step - 1) / (steps.length - 1)) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>
      
      <div className="bg-background rounded-xl border border-border/60 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-border/60">
          <h2 className="text-2xl font-semibold">{steps[step - 1].title}</h2>
          <p className="text-muted-foreground mt-1">
            {step === 1 && "Enter the basic information about your token."}
            {step === 2 && "Configure the supply and decimal precision of your token."}
            {step === 3 && "Set security options to protect your token."}
            {step === 4 && "Review all details before creating your token."}
          </p>
        </div>
        
        <div className="p-6">
          {renderStepContent()}
        </div>
        
        <div className="p-6 border-t border-border/60 flex items-center justify-between">
          <Button
            variant="outline"
            onClick={prevStep}
            disabled={step === 1}
            className="border-border/60"
          >
            <ChevronLeft className="mr-2 w-4 h-4" />
            Back
          </Button>
          
          {step < steps.length ? (
            <Button onClick={nextStep}>
              Next Step
              <ChevronRight className="ml-2 w-4 h-4" />
            </Button>
          ) : (
            <Button 
              onClick={createToken} 
              disabled={loading}
              className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 button-glow"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Creating...
                </>
              ) : (
                <>
                  Create Token
                  <Sparkles className="ml-2 w-4 h-4" />
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default TokenCreator;
