
import React, { useRef } from 'react';
import { Label } from '@/components/ui/label';
import { InfoIcon, Upload, Pencil, X } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';
import { TokenParams } from '@/types/token';
import { CustomTooltipTrigger } from '@/components/ui/custom-components';

interface LogoUploadSectionProps {
  logoPreview: string | null;
  setLogoPreview: (preview: string | null) => void;
  updateTokenParams: (params: Partial<TokenParams>) => void;
}

const LogoUploadSection: React.FC<LogoUploadSectionProps> = ({
  logoPreview,
  setLogoPreview,
  updateTokenParams,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("File is too large! Please upload an image smaller than 5MB.");
        return;
      }
      
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        console.log("Logo uploaded, size:", Math.round(result.length / 1024), "KB");
        setLogoPreview(result);
        updateTokenParams({ logo: result });
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <Label>Token Logo (Optional)</Label>
        <TooltipProvider>
          <Tooltip>
            <CustomTooltipTrigger asChild>
              <InfoIcon className="h-4 w-4 text-muted-foreground" />
            </CustomTooltipTrigger>
            <TooltipContent>
              <p>Upload a logo for your token (recommended: 1000x1000px or smaller)</p>
              <p className="text-xs">File should be less than 5MB</p>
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
            <div className="absolute bottom-0 right-0 flex space-x-1">
              <button 
                className="bg-primary text-primary-foreground p-1 rounded-full"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerFileInput();
                }}
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button 
                className="bg-destructive text-destructive-foreground p-1 rounded-full"
                onClick={(e) => {
                  e.stopPropagation();
                  setLogoPreview(null);
                  updateTokenParams({ logo: null });
                }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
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
  );
};

export default LogoUploadSection;
