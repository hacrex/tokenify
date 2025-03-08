
import React from 'react';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { LinkIcon, CopyIcon } from 'lucide-react';

interface AdditionalOptionsSectionProps {
  socialLinksEnabled: boolean;
  setSocialLinksEnabled: (enabled: boolean) => void;
  modifyCreatorInfo: boolean;
  setModifyCreatorInfo: (enabled: boolean) => void;
}

const AdditionalOptionsSection: React.FC<AdditionalOptionsSectionProps> = ({
  socialLinksEnabled,
  setSocialLinksEnabled,
  modifyCreatorInfo,
  setModifyCreatorInfo,
}) => {
  return (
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

export default AdditionalOptionsSection;
