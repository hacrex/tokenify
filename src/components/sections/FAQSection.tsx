
import React from 'react';
import { motion } from 'framer-motion';

const FAQSection: React.FC = () => {
  return (
    <section className="py-24 px-6 bg-muted/30">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Frequently Asked Questions</h2>
          <p className="text-lg text-muted-foreground">
            Find answers to common questions about our platform
          </p>
        </div>
        
        <div className="space-y-6">
          {[
            {
              question: "What is a Solana token?",
              answer: "A Solana token is a digital asset built on the Solana blockchain. These tokens can represent anything from a cryptocurrency to in-game items or membership passes."
            },
            {
              question: "Do I need technical knowledge to create a token?",
              answer: "No, our platform is designed for users of all skill levels. Our intuitive interface guides you through the entire process without requiring any coding knowledge."
            },
            {
              question: "What wallets are supported?",
              answer: "We support Phantom, Solflare, Backpack, and other popular Solana wallets. More wallets are being added regularly."
            },
            {
              question: "How much does it cost to create a token?",
              answer: "Creating a token requires a small amount of SOL to cover network fees. Our base service is free, with premium features available for advanced needs."
            },
            {
              question: "Is my token secure?",
              answer: "Yes, we use industry-standard security practices and deploy tokens using audited smart contracts. Your tokens are created directly on the Solana blockchain for maximum security."
            }
          ].map((faq, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              viewport={{ once: true, margin: "-50px" }}
              className="p-6 rounded-xl bg-background border border-border/60 hover:border-primary/20 transition-all duration-300"
            >
              <h3 className="text-lg font-medium mb-2">{faq.question}</h3>
              <p className="text-muted-foreground">{faq.answer}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
