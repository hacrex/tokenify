
import React from 'react';
import Layout from '@/components/Layout';
import Hero from '@/components/Hero';
import Features from '@/components/Features';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const Index: React.FC = () => {
  return (
    <Layout>
      <Hero />
      <Features />
      
      {/* How It Works Section */}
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
                description: 'Link your Solana wallet to securely create and manage your tokens',
              },
              {
                step: '02',
                title: 'Configure Token',
                description: 'Customize your token's name, symbol, supply, and other parameters',
              },
              {
                step: '03',
                title: 'Deploy & Share',
                description: 'Launch your token on Solana and share it with the world',
              },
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
      
      {/* CTA Section */}
      <section className="py-24 px-6 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <div className="relative rounded-3xl overflow-hidden">
            {/* Background gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-secondary/10" />
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full filter blur-3xl opacity-50 -translate-y-1/2 translate-x-1/3" />
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary/10 rounded-full filter blur-3xl opacity-50 translate-y-1/2 -translate-x-1/3" />
            
            {/* Content */}
            <div className="relative z-10 px-8 py-16 md:px-16 md:py-20 text-center">
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                viewport={{ once: true }}
                className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6"
              >
                Ready to Launch Your <span className="text-gradient">Solana Token</span>?
              </motion.h2>
              
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                viewport={{ once: true }}
                className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8"
              >
                Start creating your custom token in minutes with our easy-to-use platform
              </motion.p>
              
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                viewport={{ once: true }}
                className="flex flex-col sm:flex-row items-center justify-center gap-4"
              >
                <Button
                  asChild
                  size="lg"
                  className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 button-glow"
                >
                  <Link to="/create">
                    Create Your Token
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Link>
                </Button>
                
                <Button
                  variant="outline"
                  size="lg"
                  className="border-border/60 hover:bg-muted transition-colors"
                  asChild
                >
                  <a href="#">Learn More</a>
                </Button>
              </motion.div>
            </div>
          </div>
        </div>
      </section>
      
      {/* Testimonials/Trust Indicators */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Trusted by Creators Worldwide</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Join thousands of projects building on Solana with our platform
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                quote: "The simplest way to launch a token on Solana. Saved me hours of development time.",
                name: "Alex Rodriguez",
                title: "Founder, SolanaDAO"
              },
              {
                quote: "Secure, intuitive, and fast. Everything you need to create a professional token.",
                name: "Sarah Chen",
                title: "CTO, MetaVerse Studios"
              },
              {
                quote: "As a non-technical founder, this platform was a game-changer for our project launch.",
                name: "Michael Johnson",
                title: "Creator, NFT Collective"
              }
            ].map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true, margin: "-50px" }}
                className="p-6 rounded-2xl glass-card"
              >
                <div className="flex flex-col h-full">
                  <div className="mb-4">
                    {[...Array(5)].map((_, i) => (
                      <span key={i} className="text-primary">★</span>
                    ))}
                  </div>
                  <p className="text-lg mb-6 flex-grow">{testimonial.quote}</p>
                  <div>
                    <p className="font-medium">{testimonial.name}</p>
                    <p className="text-sm text-muted-foreground">{testimonial.title}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
      
      {/* FAQ Section */}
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
      
      {/* Final CTA */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">Join the Future of Digital Assets</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
            Create your Solana token today and become part of the fastest-growing blockchain ecosystem
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
            <Button
              asChild
              size="lg"
              className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 button-glow"
            >
              <Link to="/create">
                Get Started Now
                <ArrowRight className="ml-2 w-4 h-4" />
              </Link>
            </Button>
          </div>
          
          <div className="flex flex-wrap justify-center gap-4">
            {[
              "No coding required",
              "Secure transactions",
              "Real-time feedback",
              "Custom branding",
              "24/7 support"
            ].map((feature, index) => (
              <div
                key={index}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-muted/50 text-sm"
              >
                <CheckCircle2 className="w-4 h-4 text-primary" />
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Index;
