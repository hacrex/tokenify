
// Import our custom patch for util.inherits
import './utils/patchInherits';

import { Toaster } from "@/components/ui/sonner"; // Using just one toaster implementation
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Create from "./pages/Create";
import NotFound from "./pages/NotFound";
import Token from "./pages/Token";
import Airdrop from "./pages/Airdrop";
import Snapshot from "./pages/Snapshot";
import Dashboard from "./pages/Dashboard";

// Solana wallet adapter imports
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { 
  PhantomWalletAdapter,
  SolflareWalletAdapter,
  // Removing BackpackWalletAdapter as it's not available in the current version
} from '@solana/wallet-adapter-wallets';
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
  
  // Set up supported wallet adapters
  const wallets = useMemo(
    () => [
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter(),
      // Removed BackpackWalletAdapter as it's not available
    ],
    []
  );

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <QueryClientProvider client={queryClient}>
            <TooltipProvider>
              <Toaster />
              <BrowserRouter basename={baseUrl}>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/create" element={<Create />} />
                  <Route path="/token/:mint?" element={<Token />} />
                  <Route path="/airdrop" element={<Airdrop />} />
                  <Route path="/snapshot" element={<Snapshot />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </BrowserRouter>
            </TooltipProvider>
          </QueryClientProvider>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
};

export default App;
