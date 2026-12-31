import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { GROUPS } from './navItems';

// Solana addresses are base58, 32 to 44 characters
const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

const CommandPalette: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (to: string, external?: boolean) => {
    setOpen(false);
    setQuery('');
    if (external) window.open(to, '_blank', 'noopener,noreferrer');
    else navigate(to);
  };

  const address = query.trim();
  const isAddress = BASE58.test(address);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Search tools"
        className="hidden items-center gap-2 rounded-md p-2 text-sm sm:flex text-muted-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:border md:border-border md:px-3 md:py-1.5"
      >
        <Search className="h-4 w-4" aria-hidden />
        <span className="hidden md:inline">Search</span>
        <kbd className="hidden rounded border border-border px-1.5 text-xs md:inline">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQuery(''); }}>
        <CommandInput placeholder="Search tools or paste an address" value={query} onValueChange={setQuery} />
        <CommandList>
          <CommandEmpty>No match. Paste a Solana address to check it.</CommandEmpty>
          {isAddress && (
            <CommandGroup heading="Address">
              <CommandItem value={`check ${address}`} onSelect={() => go(`/token/${address}`)}>Check this token</CommandItem>
              <CommandItem value={`scan ${address}`} onSelect={() => go(`/wallet-scan?address=${address}`)}>Scan this wallet</CommandItem>
              <CommandItem value={`liquidity ${address}`} onSelect={() => go(`/lp-check?mint=${address}`)}>Check liquidity for this token</CommandItem>
            </CommandGroup>
          )}
          {GROUPS.map((g) => (
            <CommandGroup key={g.label} heading={g.label}>
              {g.items.map((i) => (
                <CommandItem key={i.to} value={`${g.label} ${i.label} ${i.hint}`} onSelect={() => go(i.to, i.external)}>
                  <span className="flex flex-col">
                    <span>{i.label}</span>
                    <span className="text-xs text-muted-foreground">{i.hint}</span>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
          <CommandGroup heading="Account">
            <CommandItem value="My tokens dashboard watchlist" onSelect={() => go('/dashboard')}>My tokens</CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
};

export default CommandPalette;
