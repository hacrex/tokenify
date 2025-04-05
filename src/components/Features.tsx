
import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Shield, Sliders, Wallet, LineChart, Smartphone, FileCode, RefreshCw, Award } from 'lucide-react';

const Features: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, {
    once: true,
    margin: "-100px 0px"
  });
  
  const containerVariants = {
    hidden: {
      opacity: 0
    },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2
      }
    }
  };
  
  const itemVariants = {
    hidden: {
      opacity: 0,
      y: 20
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1]
      }
    }
  };
  
  const features = [
    {
      icon: <FileCode className="w-6 h-6 text-primary" />,
      title: "No-Code Token Creation",
      description: "Generate Solana tokens with custom supply, decimals, and metadata without writing a single line of code."
    }, 
    {
      icon: <Wallet className="w-6 h-6 text-primary" />,
      title: "Multi-Wallet Support",
      description: "Compatible with Phantom, Solflare, and other Solana wallets for easy integration and management."
    }, 
    {
      icon: <Shield className="w-6 h-6 text-primary" />,
      title: "Advanced Security Controls",
      description: "Revoke mint authority, freeze supply, and implement anti-bot measures to protect your token."
    }, 
    {
      icon: <RefreshCw className="w-6 h-6 text-primary" />,
      title: "Real-Time Feedback",
      description: "Get instant validation and progress updates throughout the token creation process."
    }, 
    {
      icon: <LineChart className="w-6 h-6 text-primary" />,
      title: "Transaction Dashboard",
      description: "Track your token's creation, metadata, and important metrics in one intuitive interface."
    }, 
    {
      icon: <Sliders className="w-6 h-6 text-primary" />,
      title: "Custom Branding",
      description: "Personalize your token with logos, descriptions, and branding elements to stand out."
    }, 
    {
      icon: <Smartphone className="w-6 h-6 text-primary" />,
      title: "Mobile Optimized",
      description: "Create and manage tokens on any device with our responsive, mobile-friendly design."
    }, 
    {
      icon: <Award className="w-6 h-6 text-primary" />,
      title: "Enterprise Ready",
      description: "Built for both individual creators and teams with role-based access control and advanced features."
    }
  ];

  return (
    <section className="py-24 px-6 bg-muted/30" ref={ref}>
      <div className="max-w-7xl mx-auto">
        <motion.div 
          variants={containerVariants} 
          initial="hidden" 
          animate={isInView ? "visible" : "hidden"} 
          className="text-center mb-16"
        >
          <motion.h2 
            variants={itemVariants} 
            className="text-3xl md:text-4xl font-bold mb-4"
          >
            Powerful Features for Meme Token Creators
          </motion.h2>
          <motion.p 
            variants={itemVariants} 
            className="text-lg text-muted-foreground max-w-2xl mx-auto"
          >
            Everything you need to create, deploy, and manage mem tokens with confidence and ease.
          </motion.p>
        </motion.div>

        <motion.div 
          variants={containerVariants} 
          initial="hidden" 
          animate={isInView ? "visible" : "hidden"} 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {features.map((feature, index) => (
            <motion.div 
              key={index} 
              variants={itemVariants} 
              className="p-6 rounded-2xl bg-background border border-border/60 hover:shadow-sm hover:border-primary/20 transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                {feature.icon}
              </div>
              <h3 className="text-xl font-medium mb-2">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.description}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

export default Features;
