
import React from 'react';
import Layout from '@/components/Layout';
import TokenCreationWizard from '@/components/TokenCreationWizard';
import { getNetworkDisplayName } from '@/utils/network';

const Create: React.FC = () => {
  const networkName = getNetworkDisplayName();
  
  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 md:py-12">
        <div className="mb-8 max-w-3xl mx-auto">
          <h1 className="font-display text-3xl md:text-4xl font-extrabold mb-3">Create a token</h1>
          <p className="text-muted-foreground max-w-2xl">
            Create a Solana token on {networkName}. You pay network fees, plus one flat 0.15 SOL fee if you revoke any authority.
          </p>
        </div>
        
        <TokenCreationWizard />
      </div>
    </Layout>
  );
};

export default Create;
