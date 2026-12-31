
import React, { useState } from 'react';
import { WizardStepProps } from '@/components/TokenCreationWizard';
import { Separator } from '@/components/ui/separator';
import TokenParametersIntro from './token-parameters/TokenParametersIntro';
import BasicParametersSection from './token-parameters/BasicParametersSection';
import LogoUploadSection from './token-parameters/LogoUploadSection';
import TokenAuthoritiesSection from './token-parameters/TokenAuthoritiesSection';
import TokenStandardSection from './token-parameters/TokenStandardSection';
import { validateTokenParams } from '@/lib/validation';
import AiStudio from './token-parameters/AiStudio';
import AdditionalOptionsSection from './token-parameters/AdditionalOptionsSection';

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
  
  // Initialize authorities with false values (disabled by default)
  const [authorities, setAuthorities] = useState({
    freeze: tokenParams.authorities?.freeze || false,
    mint: tokenParams.authorities?.mint || false,
    update: tokenParams.authorities?.update || false,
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
      <TokenParametersIntro />

      <div className="glass flex items-center gap-5 rounded-2xl p-4 md:p-5" aria-label="Token preview">
        <span aria-hidden className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-primary font-display text-xl font-black text-primary-foreground">
          {((tokenParams.symbol || 'M').trim() || 'M').slice(0, 3).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate font-display text-xl font-extrabold">{tokenParams.name || 'Your token'}</p>
          <p className="text-sm text-muted-foreground">
            {(tokenParams.symbol || 'SYMBOL').toUpperCase()}, {tokenParams.supply ? Number(tokenParams.supply).toLocaleString() : '0'} supply, {tokenParams.decimals} decimals
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Preview only. This avatar is not stored on-chain.</p>
        </div>
      </div>

      <AiStudio tokenParams={tokenParams} updateTokenParams={updateTokenParams} setLogoPreview={setLogoPreview} />
      
      <div className="grid md:grid-cols-2 gap-6">
        <BasicParametersSection
          tokenParams={tokenParams}
          updateTokenParams={updateTokenParams}
          handleChange={handleChange}
          handleSliderChange={handleSliderChange}
          touched={touched}
        />

        <div className="space-y-4">
          <LogoUploadSection
            logoPreview={logoPreview}
            setLogoPreview={setLogoPreview}
            updateTokenParams={updateTokenParams}
          />
        </div>
      </div>

      <Separator />
      
      <TokenStandardSection
        tokenParams={tokenParams}
        updateTokenParams={updateTokenParams}
        errors={validateTokenParams(tokenParams).errors}
      />

      <Separator />

      {/* Token Authorities Section */}
      <TokenAuthoritiesSection
        authorities={authorities}
        handleAuthorityChange={handleAuthorityChange}
      />
      
      <Separator />
      
      {/* Additional Options */}
      <AdditionalOptionsSection
        socialLinksEnabled={socialLinksEnabled}
        setSocialLinksEnabled={setSocialLinksEnabled}
        modifyCreatorInfo={modifyCreatorInfo}
        setModifyCreatorInfo={setModifyCreatorInfo}
      />
    </div>
  );
};

export default TokenParametersStep;
