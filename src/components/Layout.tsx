
import React from 'react';
import NavBar from './NavBar';
import { motion } from 'framer-motion';

interface LayoutProps {
  children: React.ReactNode;
}

const pageVariants = {
  initial: {
    opacity: 0,
    y: 20
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1]
    }
  },
  exit: {
    opacity: 0,
    y: -20,
    transition: {
      duration: 0.4,
      ease: [0.22, 1, 0.36, 1]
    }
  }
};

const Layout: React.FC<LayoutProps> = ({
  children
}) => {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <NavBar />
      <motion.main 
        initial="initial" 
        animate="animate" 
        exit="exit" 
        variants={pageVariants} 
        className="flex-grow"
      >
        {children}
      </motion.main>
      <footer className="py-6 md:py-8 px-4 md:px-6 border-t border-border/60">
        <div className="container mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            <div>
              <h3 className="text-lg font-medium mb-3">MemeByte.fun</h3>
              <p className="text-muted-foreground text-sm">Create and deploy Meme tokens effortlessly with our intuitive platform.</p>
            </div>
            <div>
              <h3 className="text-lg font-medium mb-3">Resources</h3>
              <ul className="space-y-2">
                <li><a href="#" className="text-muted-foreground text-sm hover:text-foreground transition-colors">Documentation</a></li>
                <li><a href="#" className="text-muted-foreground text-sm hover:text-foreground transition-colors">API</a></li>
                <li><a href="#" className="text-muted-foreground text-sm hover:text-foreground transition-colors">Pricing</a></li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-medium mb-3">Connect</h3>
              <ul className="space-y-2">
                <li><a href="#" className="text-muted-foreground text-sm hover:text-foreground transition-colors">Twitter</a></li>
                <li><a href="#" className="text-muted-foreground text-sm hover:text-foreground transition-colors">Discord</a></li>
                <li><a href="#" className="text-muted-foreground text-sm hover:text-foreground transition-colors">GitHub</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-4 border-t border-border/60 text-center text-muted-foreground text-sm">
            <p>© {new Date().getFullYear()} Meme Byte. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
