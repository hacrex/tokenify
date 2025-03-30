
import React, { useState } from 'react';
import Layout from '@/components/Layout';
import TokenCreationWizard from '@/components/TokenCreationWizard';
import PricingPlans from '@/components/subscription/PricingPlans';
import { motion } from 'framer-motion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getRemainingTokenCreations } from '@/services/tokenService';

const Create: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>("create");
  const remainingTokens = getRemainingTokenCreations();

  return (
    <Layout>
      <div className="container md:py-12 my-0 mx-0 px-0 py-[60px]">
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.5 }} 
          className="text-center mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold mb-3 my-[40px] px-[20px] text-gradient">
            Create Your Token
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Launch your own Solana token in minutes with our easy-to-use platform
          </p>
        </motion.div>
        
        <Tabs 
          defaultValue="create" 
          value={activeTab} 
          onValueChange={setActiveTab}
          className="w-full max-w-5xl mx-auto"
        >
          <TabsList className="grid w-full grid-cols-2 mb-8">
            <TabsTrigger value="create">Create Token</TabsTrigger>
            <TabsTrigger value="plans">Subscription Plans</TabsTrigger>
          </TabsList>
          
          <TabsContent value="create">
            {remainingTokens > 0 ? (
              <>
                <div className="bg-muted/50 border-border/50 border rounded-lg p-4 mb-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    You have <span className="font-bold text-primary">{remainingTokens} tokens</span> remaining in your current plan.
                    Need more? <button 
                      className="text-primary underline" 
                      onClick={() => setActiveTab("plans")}
                    >
                      Check our plans
                    </button>
                  </p>
                </div>
                <TokenCreationWizard />
              </>
            ) : (
              <div className="text-center p-10 bg-muted/30 rounded-lg border border-border/50">
                <h3 className="text-xl font-semibold mb-4">You've reached your token creation limit</h3>
                <p className="mb-6">Upgrade your subscription to create more tokens.</p>
                <Button 
                  variant="default" 
                  onClick={() => setActiveTab("plans")}
                >
                  View Subscription Plans
                </Button>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="plans">
            <PricingPlans />
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
};

export default Create;
