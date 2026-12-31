import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { PublicKey } from '@solana/web3.js';
import { useConnection } from '@solana/wallet-adapter-react';
import { Loader2 } from 'lucide-react';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getExplorerUrl, getNetworkDisplayName } from '@/utils/network';
import { LpSafetyReport, checkLpSafety } from '@/utils/liquidity/lpSafety';

const short = (v: string) => `${v.slice(0, 4)}...${v.slice(-4)}`;
const KIND_LABEL = { burned: 'Burned', program: 'Program-controlled', wallet: 'Wallet' } as const;
const VERDICT_LABEL = { strong: 'Liquidity burned', partial: 'Program-held: verify', weak: 'Can be removed' } as const;

const LpCheck: React.FC = () => {
  const { connection } = useConnection();
  const [sp] = useSearchParams();
  const [mint, setMint] = useState(sp.get('mint') ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<LpSafetyReport | null>(null);

  const run = async () => {
    setError(null);
    setReport(null);
    let key: PublicKey;
    try {
      key = new PublicKey(mint.trim());
    } catch {
      return setError('That is not a valid address.');
    }
    setBusy(true);
    try {
      setReport(await checkLpSafety(connection, key));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-3xl space-y-6">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold">Liquidity safety check</h1>
          <p className="text-muted-foreground mt-1">
            Paste the LP token mint of a pool ({getNetworkDisplayName()}). Shows who holds the LP tokens, because whoever holds them can
            remove the liquidity. Pools are created on{' '}
            <a className="underline" href="https://raydium.io/liquidity-pools/?tab=standard" target="_blank" rel="noopener noreferrer">Raydium</a>.
            To burn your own LP tokens, open the LP mint in the <Link className="underline" to={`/token/${mint.trim()}`}>token page</Link> and use Burn.
          </p>
        </div>

        <div className="flex gap-2">
          <Input value={mint} onChange={(e) => setMint(e.target.value)} placeholder="LP token mint address" aria-label="LP mint address" />
          <Button onClick={run} disabled={busy || !mint.trim()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Check'}
          </Button>
        </div>

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

        {report && (
          <div className="space-y-4">
            <div className="rounded-md border p-4 space-y-1">
              <p className="font-semibold">{VERDICT_LABEL[report.verdict]}</p>
              <p className="text-sm">{report.summary}</p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center text-sm">
              <div className="rounded-md border p-3"><div className="text-lg font-semibold">{report.burnedPercent}%</div>burned</div>
              <div className="rounded-md border p-3"><div className="text-lg font-semibold">{report.programPercent}%</div>program-held</div>
              <div className="rounded-md border p-3"><div className="text-lg font-semibold">{report.walletPercent}%</div>in wallets</div>
            </div>
            <ul className="space-y-1 text-sm">
              {report.holders.map((h) => (
                <li key={h.tokenAccount} className="flex justify-between rounded-md border px-3 py-2">
                  <a className="underline" href={getExplorerUrl('address', h.owner)} target="_blank" rel="noopener noreferrer">{short(h.owner)}</a>
                  <span>{KIND_LABEL[h.kind]}</span>
                  <span>{h.percent}%</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              Looks at the 20 largest holders. LP tokens destroyed with a burn instruction reduce the supply, so they do not appear here:
              compare the supply with the pool page. A program-held share is only a lock if the program is a real locker with an unlock date.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default LpCheck;
