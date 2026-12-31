
// Import our custom patch for util.inherits
import './utils/patchInherits';

import { Toaster } from "@/components/ui/sonner"; // Using just one toaster implementation
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { lazy, Suspense } from "react";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

// Heavy pages load on demand so the first visit downloads less code
const Create = lazy(() => import("./pages/Create"));
const Token = lazy(() => import("./pages/Token"));
const Airdrop = lazy(() => import("./pages/Airdrop"));
const Snapshot = lazy(() => import("./pages/Snapshot"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const EvmCreate = lazy(() => import("./pages/EvmCreate"));
const WalletScan = lazy(() => import("./pages/WalletScan"));
const LpCheck = lazy(() => import("./pages/LpCheck"));
const Launch = lazy(() => import("./pages/Launch"));

// Solana wallet adapter imports
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { PhantomWalletAdapter } from '@solana/wallet-adapter-phantom';
import { SolflareWalletAdapter } from '@solana/wallet-adapter-solflare';
import { useMemo } from 'react';
import { getRpcUrl } from '@/utils/network';

// Import wallet adapter styles
import '@solana/wallet-adapter-react-ui/styles.css';

// Create a new query client instance
const queryClient = new QueryClient();

// Get the base URL from the environment or default to '/'
const baseUrl = import.meta.env.BASE_URL || '/';

const App = () => {
  // Single source of truth: VITE_SOLANA_NETWORK / VITE_SOLANA_RPC_URL (see utils/network.ts)
  const endpoint = useMemo(() => getRpcUrl(), []);
  
  // Phantom and Solflare are listed even when not installed (so users see an install link).
  // Every other Wallet Standard wallet (Backpack, Coinbase Wallet, Glow, ...) is detected
  // automatically when the user has it installed, so it needs no code here.
  const wallets = useMemo(() => [new PhantomWalletAdapter(), new SolflareWalletAdapter()], []);

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <QueryClientProvider client={queryClient}>
            <TooltipProvider>
              <Toaster />
              <BrowserRouter basename={baseUrl}>
                <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-muted-foreground" role="status">Loading...</div>}>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/create" element={<Create />} />
                  <Route path="/token/:mint?" element={<Token />} />
                  <Route path="/launch/:mint?" element={<Launch />} />
                  <Route path="/airdrop" element={<Airdrop />} />
                  <Route path="/snapshot" element={<Snapshot />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/evm" element={<EvmCreate />} />
                  <Route path="/wallet-scan" element={<WalletScan />} />
                  <Route path="/lp-check" element={<LpCheck />} />
                  {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
                </Suspense>
              </BrowserRouter>
            </TooltipProvider>
          </QueryClientProvider>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
};

export default App;
