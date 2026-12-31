import React from 'react';
import { Link } from 'react-router-dom';
import NavBar from './NavBar';

interface LayoutProps {
  children: React.ReactNode;
}

const FOOTER_LINKS = [
  { to: '/create', label: 'Create a token' },
  { to: '/token', label: 'Token safety' },
  { to: '/wallet-scan', label: 'Wallet scan' },
  { to: '/airdrop', label: 'Airdrop' },
];

const Layout: React.FC<LayoutProps> = ({ children }) => (
  <div className="vault flex min-h-screen flex-col text-foreground">
    <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-signal focus:px-3 focus:py-2 focus:text-signal-foreground">
      Skip to content
    </a>
    <div className="aurora" aria-hidden><i /><i /><i /><i /></div>
    <NavBar />
    <main id="main" className="flex-grow">
      {children}
    </main>
    <footer className="border-t border-border px-4 py-8 md:px-6">
      <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-4 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <p>© {new Date().getFullYear()} MemeByte. Open source. Not financial advice.</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
          {FOOTER_LINKS.map((l) => (
            <Link key={l.to} to={l.to} className="hover:text-foreground hover:underline">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
      </div>
    </footer>
  </div>
);

export default Layout;
