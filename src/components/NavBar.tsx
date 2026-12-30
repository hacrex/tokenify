import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, ExternalLink, Menu, Moon, Sun, X } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import WalletConnect from './WalletConnect';

interface NavItem {
  to: string;
  label: string;
  hint: string;
  external?: boolean;
}
interface NavGroup {
  label: string;
  items: NavItem[];
}

const GROUPS: NavGroup[] = [
  {
    label: 'Create',
    items: [
      { to: '/create', label: 'Solana token', hint: 'Classic or Token-2022' },
      { to: '/evm', label: 'EVM token', hint: 'Ethereum, Base, BNB, Polygon, Arbitrum' },
    ],
  },
  {
    label: 'Check',
    items: [
      { to: '/token', label: 'Token safety', hint: 'Authorities, holders, metadata' },
      { to: '/wallet-scan', label: 'Wallet scan', hint: 'Reclaim rent, spot risky tokens' },
      { to: '/lp-check', label: 'Liquidity check', hint: 'Who can pull the pool' },
    ],
  },
  {
    label: 'Grow',
    items: [
      { to: '/airdrop', label: 'Airdrop', hint: 'Send to many wallets at once' },
      { to: '/snapshot', label: 'Holder snapshot', hint: 'Export holders as CSV' },
      { to: 'https://raydium.io/liquidity-pools/?tab=standard', label: 'Create pool on Raydium', hint: 'Opens raydium.io', external: true },
      { to: 'https://raydium.io/portfolio/?position_tab=standard', label: 'Manage pools on Raydium', hint: 'Opens raydium.io', external: true },
    ],
  },
];

const linkBase = 'rounded-md px-3 py-2 text-sm font-medium transition-colors';

const NavBar: React.FC = () => {
  const isMobile = useIsMobile();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem('memebyte.theme');
    } catch {
      // storage blocked: fall back to the system setting
    }
    const next = stored === 'light' || stored === 'dark' ? stored : window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.classList.toggle('dark', next === 'dark');
  }, []);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.classList.toggle('dark', next === 'dark');
    try {
      localStorage.setItem('memebyte.theme', next);
    } catch {
      // not persisted in a private window, still applied for this visit
    }
  };

  const groupActive = (g: NavGroup) => g.items.some((i) => !i.external && location.pathname.startsWith(i.to));

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="container mx-auto flex h-16 items-center justify-between gap-4 px-4 md:px-6">
        <Link to="/" className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight">
          <span aria-hidden className="grid h-7 w-7 place-items-center rounded-[5px] bg-signal text-signal-foreground text-sm font-black">M</span>
          MemeByte
        </Link>

        {!isMobile && (
          <nav aria-label="Main" className="flex items-center gap-1">
            {GROUPS.map((group) => (
              <DropdownMenu key={group.label}>
                <DropdownMenuTrigger
                  className={`${linkBase} flex items-center gap-1 hover:bg-accent data-[state=open]:bg-accent ${groupActive(group) ? 'underline decoration-signal decoration-2 underline-offset-[10px]' : ''}`}
                >
                  {group.label}
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-72">
                  {group.items.map((item) => (
                    <DropdownMenuItem key={item.to} asChild className="cursor-pointer">
                      {item.external ? (
                        <a href={item.to} target="_blank" rel="noopener noreferrer" className="flex w-full flex-col items-start gap-0.5 text-left">
                          <span className="flex items-center gap-1.5 font-medium">{item.label}<ExternalLink className="h-3 w-3" aria-hidden /></span>
                          <span className="text-xs text-muted-foreground">{item.hint}</span>
                        </a>
                      ) : (
                        <Link to={item.to} className="flex w-full flex-col items-start gap-0.5 text-left">
                          <span className="font-medium">{item.label}</span>
                          <span className="text-xs text-muted-foreground">{item.hint}</span>
                        </Link>
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ))}
            <NavLink
              to="/dashboard"
              className={({ isActive }) => `${linkBase} hover:bg-accent ${isActive ? 'underline decoration-signal decoration-2 underline-offset-[10px]' : ''}`}
            >
              My tokens
            </NavLink>
          </nav>
        )}

        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="rounded-md p-2 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'dark' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </button>
          <WalletConnect />
          {isMobile && (
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              className="rounded-md p-2 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          )}
        </div>
      </div>

      {isMobile && menuOpen && (
        <nav aria-label="Main" className="max-h-[80vh] overflow-y-auto border-t border-border bg-background px-4 pb-6 pt-2">
          {GROUPS.map((group) => (
            <div key={group.label} className="mt-4">
              <p className="px-3 pb-1 text-sm font-semibold text-muted-foreground">{group.label}</p>
              {group.items.map((item) =>
                item.external ? (
                  <a key={item.to} href={item.to} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between rounded-md px-3 py-3 hover:bg-accent">
                    {item.label}
                    <ExternalLink className="h-4 w-4" aria-hidden />
                  </a>
                ) : (
                  <NavLink key={item.to} to={item.to} className={({ isActive }) => `block rounded-md px-3 py-3 hover:bg-accent ${isActive ? 'bg-accent font-semibold' : ''}`}>
                    {item.label}
                  </NavLink>
                )
              )}
            </div>
          ))}
          <NavLink to="/dashboard" className={({ isActive }) => `mt-4 block rounded-md px-3 py-3 hover:bg-accent ${isActive ? 'bg-accent font-semibold' : ''}`}>
            My tokens
          </NavLink>
        </nav>
      )}
    </header>
  );
};

export default NavBar;
