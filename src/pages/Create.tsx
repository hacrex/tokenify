
import React from 'react';
import Layout from '@/components/Layout';
import TokenCreationWizard from '@/components/TokenCreationWizard';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { ExternalLink } from 'lucide-react';

const Create: React.FC = () => {
  return <Layout>
      <div className="container md:py-12 my-0 mx-0 px-0 py-[60px]">
        <motion.div initial={{
        opacity: 0,
        y: 20
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        duration: 0.5
      }} className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-3 my-[40px] px-[20px] text-gradient">Create Your Token</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Launch your own Solana token in minutes with our easy-to-use platform
          </p>
          <div className="flex justify-center gap-4 mt-6">
            <Button variant="outline" asChild className="flex items-center gap-2">
              <a href="https://raydium.io/liquidity-pools/?tab=standard" target="_blank" rel="noopener noreferrer">
                Create Liquidity on Raydium
                <ExternalLink className="h-4 w-4" />
              </a>
            </Button>
          </div>
        </motion.div>
        
        <TokenCreationWizard />
      </div>
    </Layout>;
};

export default Create;
