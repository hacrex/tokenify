
import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Shield, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

const Hero: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-100px 0px" });
  
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.3
      }
    }
  };
  
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
    }
  };
  
  return (
    <section className="pt-32 pb-24 px-6 overflow-hidden">
      <div className="max-w-7xl mx-auto relative">
        {/* Gradient orbs */}
        <div className="absolute top-0 -left-20 w-72 h-72 bg-primary/20 rounded-full filter blur-3xl opacity-60 animate-pulse-light" />
        <div className="absolute bottom-0 -right-20 w-72 h-72 bg-secondary/20 rounded-full filter blur-3xl opacity-60 animate-pulse-light" />
        
        <div ref={ref} className="relative z-10">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate={isInView ? "visible" : "hidden"}
            className="flex flex-col items-center text-center"
          >
            <motion.div variants={itemVariants} className="inline-flex items-center px-3 py-1 rounded-full border border-border/60 bg-muted/50 text-sm mb-6">
              <Sparkles className="w-4 h-4 mr-2 text-primary" />
              <span>Launching Solana Tokens Made Simple</span>
            </motion.div>
            
            <motion.h1 
              variants={itemVariants} 
              className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-6 max-w-4xl"
            >
              Create <span className="text-gradient">Solana Tokens</span> With Zero Coding Required
            </motion.h1>
            
            <motion.p 
              variants={itemVariants}
              className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-8"
            >
              Deploy custom tokens on Solana in minutes with our intuitive platform. No technical knowledge needed—just connect your wallet and start building.
            </motion.p>
            
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-4">
              <Button
                asChild
                size="lg"
                className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 button-glow"
              >
                <Link to="/create">
                  Start Creating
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
            
            <motion.div 
              variants={itemVariants}
              className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16"
            >
              {[
                {
                  icon: <Zap className="w-5 h-5 text-primary" />,
                  title: "Fast Deployment",
                  description: "Create and deploy tokens in less than 5 minutes with our streamlined process."
                },
                {
                  icon: <Shield className="w-5 h-5 text-primary" />,
                  title: "Secure & Reliable",
                  description: "Built with industry-leading security practices and audited smart contracts."
                },
                {
                  icon: <Sparkles className="w-5 h-5 text-primary" />,
                  title: "Full Customization",
                  description: "Control all parameters of your token from supply to permissions and metadata."
                }
              ].map((feature, index) => (
                <div 
                  key={index}
                  className="p-6 rounded-2xl glass-card hover:shadow-glass-hover transition-all duration-300"
                >
                  <div className="w-10 h-10 rounded-full bg-muted/80 flex items-center justify-center mb-4">
                    {feature.icon}
                  </div>
                  <h3 className="text-xl font-medium mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
