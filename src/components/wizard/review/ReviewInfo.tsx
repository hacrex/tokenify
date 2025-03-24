
import React from 'react';
import { Info } from 'lucide-react';

const ReviewInfo: React.FC = () => {
  return (
    <div className="bg-muted/50 rounded-lg p-4 mb-6 flex items-start">
      <Info className="w-5 h-5 text-primary mr-3 mt-0.5 flex-shrink-0" />
      <p className="text-sm">
        Review your token's parameters carefully. Once created, some properties cannot be changed.
      </p>
    </div>
  );
};

export default ReviewInfo;
