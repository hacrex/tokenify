import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { Loader2 } from 'lucide-react';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import WatchedTokens from '@/components/token/WatchedTokens';
import { formatRaw } from '@/utils/airdrop/parseRecipients';
import { getNetworkDisplayName } from '@/utils/network';
import { findMintsControlledBy, getCreatedTokens, loadHoldings } from '@/utils/token/myTokens';

const short = (v: string) => `${v.slice(0, 4)}...${v.slice(-4)}`;

const Row: React.FC<{ mint: string; title: string; detail?: string }> = ({ mint, title, detail }) => (
  <Link
    to={`/token/${mint}`}
    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/40 transition-colors"
  >
    <span className="min-w-0">
      <span className="block font-medium truncate">{title}</span>
      <span className="block font-mono text-xs text-muted-foreground">{short(mint)}</span>
    </span>
    {detail && <span className="text-sm text-muted-foreground flex-shrink-0">{detail}</span>}
  </Link>
);

const Dashboard: React.FC = () => {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const { setVisible } = useWalletModal();
  const network = getNetworkDisplayName();
  const wallet = publicKey?.toBase58();

  const created = wallet ? getCreatedTokens(wallet, network) : [];

  const holdings = useQuery({
    queryKey: ['holdings', wallet, network],
    queryFn: () => loadHoldings(connection, publicKey!),
    enabled: Boolean(publicKey),
    staleTime: 30_000,
    retry: false,
  });

  const controlled = useQuery({
    queryKey: ['controlled', wallet, network],
    queryFn: () => findMintsControlledBy(connection, publicKey!),
    enabled: false, // the scan can be heavy, so it runs only when asked
    retry: false,
  });

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-3xl">
        <h1 className="font-display text-3xl md:text-4xl font-extrabold mb-2">My tokens</h1>
        <p className="text-muted-foreground mb-8">Tokens you created, hold or control on {network}.</p>

        <div className="mb-8"><WatchedTokens /></div>

        {!publicKey ? (
          <div className="glass rounded-2xl p-6">
            <p className="font-medium">No wallet connected</p>
            <p className="mt-1 text-sm text-muted-foreground">Connect your wallet to see the tokens you created, hold or control.</p>
            <Button className="mt-4" onClick={() => setVisible(true)}>Connect wallet</Button>
          </div>
        ) : (
          <div className="space-y-8">
            <section>
              <h2 className="font-semibold mb-2">Created with MemeByte in this browser</h2>
              {created.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nothing yet. Tokens you create here show up in this list. <Link to="/create" className="text-primary underline underline-offset-2">Create a token</Link>
                </p>
              ) : (
                <div className="glass rounded-2xl divide-y divide-border overflow-hidden">
                  {created.map((t) => (
                    <Row key={t.mint} mint={t.mint} title={`${t.name} (${t.symbol})`} detail={new Date(t.createdAt).toLocaleDateString()} />
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="font-semibold mb-2">Tokens in your wallet</h2>
              {holdings.isFetching && <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading...</p>}
              {holdings.error && <p className="text-sm text-destructive" role="alert">Could not load your tokens. Try again in a moment.</p>}
              {holdings.data && holdings.data.length === 0 && <p className="text-sm text-muted-foreground">No tokens found in this wallet.</p>}
              {holdings.data && holdings.data.length > 0 && (
                <div className="glass rounded-2xl divide-y divide-border overflow-hidden">
                  {holdings.data.map((h) => (
                    <Row
                      key={h.mint}
                      mint={h.mint}
                      title={h.name ? `${h.name}${h.symbol ? ` (${h.symbol})` : ''}` : 'Unnamed token'}
                      detail={`${formatRaw(h.raw, h.decimals)}${h.program === 'Token-2022' ? ' | 2022' : ''}`}
                    />
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="font-semibold mb-1">Tokens you can still mint</h2>
              <p className="text-sm text-muted-foreground mb-3">
                Finds tokens where your wallet is still the mint authority. Tokens whose authority you revoked do not appear here.
              </p>
              <Button variant="outline" onClick={() => controlled.refetch()} disabled={controlled.isFetching}>
                {controlled.isFetching && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Scan
              </Button>
              {controlled.data?.limited && (
                <p className="text-sm text-warning mt-2">
                  Your RPC endpoint refused part of this scan. Set VITE_SOLANA_RPC_URL to your own provider for full results.
                </p>
              )}
              {controlled.data && controlled.data.mints.length === 0 && !controlled.data.limited && (
                <p className="text-sm text-muted-foreground mt-2">No tokens found where you still hold the mint authority.</p>
              )}
              {controlled.data && controlled.data.mints.length > 0 && (
                <div className="border border-border rounded-xl divide-y divide-border overflow-hidden mt-3">
                  {controlled.data.mints.map((mint) => <Row key={mint} mint={mint} title="Token you control" />)}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Dashboard;
