
import React from 'react';
import { motion } from 'framer-motion';

const HowItWorks: React.FC = () => {
  return (
    <section className="py-24 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">How It Works</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Creating your own Solana token is simple and straightforward with our platform
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              step: '01',
              title: 'Connect Wallet',
              description: 'Link your Solana wallet to securely create and manage your tokens'
            },
            {
              step: '02',
              title: 'Configure Token',
              description: 'Customize your token\'s name, symbol, supply, and other parameters'
            },
            {
              step: '03',
              title: 'Deploy & Share',
              description: 'Launch your token on Solana and share it with the world'
            }
          ].map((item, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              viewport={{ once: true, margin: "-50px" }}
              className="relative p-6 rounded-2xl bg-background border border-border/60 hover:border-primary/20 transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-full bg-muted/80 flex items-center justify-center mb-6">
                <span className="text-xl font-semibold">{item.step}</span>
              </div>
              <h3 className="text-xl font-medium mb-3">{item.title}</h3>
              <p className="text-muted-foreground">{item.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
