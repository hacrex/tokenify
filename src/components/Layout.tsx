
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
          </div>
          <div className="mt-8 pt-4 border-t border-border/60 text-center text-muted-foreground text-sm">
            <p>© {new Date().getFullYear()} MemeByte. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
