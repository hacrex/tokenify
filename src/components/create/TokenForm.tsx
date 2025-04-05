
import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Upload, Image, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TokenParams } from '@/types/form';
import { CustomLabel } from '@/components/ui/custom-components';

interface TokenFormProps {
  onSubmit: (formData: TokenParams) => void;
  isSubmitting: boolean;
}

export const TokenForm: React.FC<TokenFormProps> = ({ onSubmit, isSubmitting }) => {
  const [formData, setFormData] = useState<TokenParams>({
    name: '',
    symbol: '',
    supply: '1000000000',
    decimals: 9,
    description: '',
    logo: null,
  });
  
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setLogoPreview(result);
        setFormData(prev => ({ ...prev, logo: result }));
      };
      reader.readAsDataURL(file);
    }
  };
  
  const removeLogo = () => {
    setLogoPreview(null);
    setFormData(prev => ({ ...prev, logo: null }));
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Create Your Token</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <CustomLabel htmlFor="name">Token Name</CustomLabel>
            <Input 
              id="name" 
              name="name" 
              placeholder="e.g., Solana" 
              value={formData.name} 
              onChange={handleChange} 
              required 
            />
          </div>
          
          <div>
            <CustomLabel htmlFor="symbol">Token Symbol</CustomLabel>
            <Input 
              id="symbol" 
              name="symbol" 
              placeholder="e.g., SOL" 
              value={formData.symbol} 
              onChange={handleChange} 
              required 
              maxLength={10} 
              className="uppercase"
            />
          </div>
          
          <div>
            <CustomLabel htmlFor="supply">Total Supply</CustomLabel>
            <Input 
              id="supply" 
              name="supply" 
              type="number" 
              placeholder="1000000000" 
              value={formData.supply} 
              onChange={handleChange} 
              required 
            />
          </div>
          
          <div>
            <CustomLabel htmlFor="description">Description</CustomLabel>
            <Textarea 
              id="description" 
              name="description" 
              placeholder="Describe your token's purpose" 
              value={formData.description} 
              onChange={handleChange} 
              rows={3}
            />
          </div>
          
          <div>
            <CustomLabel>Logo (Optional)</CustomLabel>
            <div className="mt-1">
              {logoPreview ? (
                <div className="relative w-24 h-24 mb-2">
                  <img src={logoPreview} alt="Token logo" className="w-full h-full object-cover rounded-lg" />
                  <button 
                    type="button"
                    onClick={removeLogo}
                    className="absolute -top-2 -right-2 bg-destructive text-white rounded-full p-1"
                    aria-label="Remove logo"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                  <Upload className="mx-auto h-8 w-8 text-gray-400" />
                  <p className="mt-1 text-sm text-gray-500">Click to upload a logo</p>
                  <Input 
                    id="logo" 
                    name="logo" 
                    type="file" 
                    accept="image/*" 
                    onChange={handleFileUpload} 
                    className="hidden" 
                  />
                </div>
              )}
            </div>
          </div>
          
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? 'Creating...' : 'Create Token'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default TokenForm;
