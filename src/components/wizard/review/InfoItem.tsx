
import React from 'react';

interface InfoItemProps {
  label: string;
  value: string;
  isRequired: boolean;
}

const InfoItem: React.FC<InfoItemProps> = ({ label, value, isRequired }) => {
  return (
    <div className="bg-muted/30 p-3 rounded-md">
      <div className="text-sm text-muted-foreground mb-1 flex items-center">
        {label}
        {isRequired && (
          <span className="ml-1 text-primary">*</span>
        )}
      </div>
      <div className="font-medium">
        {value || <span className="text-muted-foreground">Not provided</span>}
      </div>
    </div>
  );
};

export default InfoItem;
