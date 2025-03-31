
import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useIsMobile } from '@/hooks/use-mobile';
import { Menu, X, ChevronRight, Moon, Sun, ExternalLink } from 'lucide-react';
import WalletConnect from './WalletConnect';

const NavBar: React.FC = () => {
  const isMobile = useIsMobile();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };

  useEffect(() => {
    // Set initial theme based on system preference
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
      document.documentElement.classList.add('dark');
    } else {
      setTheme('light');
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/create', label: 'Create Token' },
    { to: 'https://raydium.io/liquidity-pools/?tab=standard', label: 'Create Liquidity', external: true }
  ];

  return <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? 'py-3 bg-background/80 backdrop-blur-lg shadow-sm' : 'py-5 bg-transparent'}`}>
      <div className="container flex items-center justify-between py-0 my-0 mx-0 px-0">
        <NavLink to="/" className="flex items-center gap-2 text-2xl font-semibold mx-0 px-0 my-0">
          <motion.div initial={{
          opacity: 0,
          scale: 0.8
        }} animate={{
          opacity: 1,
          scale: 1
        }} transition={{
          duration: 0.3
        }} className="relative w-8 h-8 bg-gradient-to-br from-solana-purple to-solana-green px-0 mx-0 my-0 rounded-sm">
            <motion.div className="absolute inset-1 bg-background rounded" initial={{
            scale: 0
          }} animate={{
            scale: 0.6
          }} transition={{
            delay: 0.1,
            duration: 0.3
          }} />
          </motion.div>
          <span className="text-gradient font-extrabold text-xl">Meme Byte</span>
        </NavLink>

        {!isMobile && <nav className="hidden md:flex items-center gap-8 py-0 px-[4px]">
            {navLinks.map(({ to, label, external }) => 
              external ? (
                <a 
                  key={to} 
                  href={to} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="relative text-base font-medium transition-colors hover:text-primary flex items-center gap-1"
                >
                  {label}
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                <NavLink key={to} to={to} className={({ isActive }) => `
                  relative text-base font-medium transition-colors hover:text-primary
                  ${isActive ? 'text-primary' : 'text-foreground'}
                `}>
                  {({ isActive }) => <>
                    {label}
                    {isActive && <motion.span className="absolute -bottom-1 left-0 w-full h-0.5 bg-primary" layoutId="navbar-indicator" initial={{
                      opacity: 0
                    }} animate={{
                      opacity: 1
                    }} transition={{
                      duration: 0.3
                    }} />}
                  </>}
                </NavLink>
              )
            )}
          </nav>}

        <div className="flex items-center gap-3 py-0 ">
          <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-muted transition-colors" aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={theme} initial={{
              y: -10,
              opacity: 0
            }} animate={{
              y: 0,
              opacity: 1
            }} exit={{
              y: 10,
              opacity: 0
            }} transition={{
              duration: 0.2
            }}>
                {theme === 'dark' ? <Moon className="w-5 h-5px-0 py-0 my-0 rounded-sm" /> : <Sun className="w-5 h-5" />}
              </motion.div>
            </AnimatePresence>
          </button>

          <WalletConnect />

          {isMobile && <button onClick={() => setIsMenuOpen(!isMenuOpen)} aria-label="Toggle menu" className="p-2 rounded-md hover:bg-muted transition-colors md:hidden px-0 py-0">
              {isMenuOpen ? <X className="w-6 h-6 my-0 rounded-lg" /> : <Menu className="w-6 h-6" />}
            </button>}
        </div>
      </div>

      <AnimatePresence>
        {isMenuOpen && isMobile && <motion.div initial={{
        opacity: 0,
        height: 0
      }} animate={{
        opacity: 1,
        height: 'auto'
      }} exit={{
        opacity: 0,
        height: 0
      }} transition={{
        duration: 0.3,
        ease: [0.22, 1, 0.36, 1]
      }} className="md:hidden overflow-hidden">
            <div className="container mx-auto px-6 py-4 flex flex-col gap-3 bg-background border-t border-border/10">
              {navLinks.map(({ to, label, external }) => 
                external ? (
                  <a 
                    key={to} 
                    href={to} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center justify-between p-3 rounded-md hover:bg-muted"
                  >
                    <span>{label}</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                ) : (
                  <NavLink key={to} to={to} onClick={() => setIsMenuOpen(false)} className={({ isActive }) => `
                    flex items-center justify-between p-3 rounded-md
                    ${isActive ? 'bg-primary/10 text-primary' : 'hover:bg-muted'}
                  `}>
                    <span>{label}</span>
                    <ChevronRight className="w-4 h-4" />
                  </NavLink>
                )
              )}
            </div>
          </motion.div>}
      </AnimatePresence>
    </header>;
};

export default NavBar;
