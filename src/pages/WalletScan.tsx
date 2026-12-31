import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PublicKey } from '@solana/web3.js';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { Loader2 } from 'lucide-react';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { getExplorerUrl, getNetworkDisplayName } from '@/utils/network';
import { inspectToken, TokenReport } from '@/utils/token/inspectToken';
import { reclaimRent, scanWallet, WalletScan as Scan } from '@/utils/wallet/scan';

const MAX_RISK_CHECKS = 20;
const sol = (lamports: number) => (lamports / 1e9).toFixed(4);
const short = (v: string) => `${v.slice(0, 4)}...${v.slice(-4)}`;

const WalletScan: React.FC = () => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const { toast } = useToast();
  const [sp] = useSearchParams();
  const [address, setAddress] = useState(sp.get('address') ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scan, setScan] = useState<Scan | null>(null);
  const [reports, setReports] = useState<Record<string, TokenReport | 'failed'>>({});
  const [checking, setChecking] = useState(false);

  const connected = wallet.publicKey?.toBase58();
  const canReclaim = !!scan && connected === scan.owner && scan.closeable.length > 0;

  const run = async () => {
    setError(null);
    setScan(null);
    setReports({});
    let owner: PublicKey;
    try {
      owner = new PublicKey(address.trim());
    } catch {
      return setError('That is not a valid Solana address.');
    }
    setBusy(true);
    try {
      setScan(await scanWallet(connection, owner));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scan failed. The RPC may be rate limited, try again.');
    } finally {
      setBusy(false);
    }
  };

  const checkRisks = async () => {
    if (!scan) return;
    setChecking(true);
    const mints = [...new Set(scan.withBalance.map((a) => a.mint))].slice(0, MAX_RISK_CHECKS);
    for (const mint of mints) {
      try {
        const report = await inspectToken(connection, mint);
        setReports((r) => ({ ...r, [mint]: report }));
      } catch {
        setReports((r) => ({ ...r, [mint]: 'failed' }));
      }
    }
    setChecking(false);
  };

  const reclaim = async () => {
    if (!scan || !wallet.publicKey || !wallet.sendTransaction) return;
    setBusy(true);
    try {
      const res = await reclaimRent(
        connection,
        { publicKey: wallet.publicKey, sendTransaction: wallet.sendTransaction, signAllTransactions: wallet.signAllTransactions as never },
        scan
      );
      toast({
        title: `Closed ${res.closed} accounts`,
        description: res.failedBatches ? `${res.failedBatches} batch(es) failed. Scan again to retry.` : 'The rent is back in your wallet.',
      });
      setScan(await scanWallet(connection, wallet.publicKey));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reclaim failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-3xl space-y-6">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold">Wallet scan</h1>
          <p className="text-muted-foreground mt-1">
            Paste any Solana address ({getNetworkDisplayName()}). Nothing to connect for the scan. Finds empty token accounts holding
            SOL rent you can take back, and checks the tokens in the wallet for common scam signs.
          </p>
        </div>

        <div className="flex gap-2">
          <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Wallet address" aria-label="Wallet address" />
          {connected && <Button variant="outline" onClick={() => setAddress(connected)}>Mine</Button>}
          <Button onClick={run} disabled={busy || !address.trim()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Scan'}
          </Button>
        </div>

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

        {scan && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-md border p-3"><div className="text-xl font-semibold">{sol(scan.solLamports)}</div><div className="text-xs text-muted-foreground">SOL</div></div>
              <div className="rounded-md border p-3"><div className="text-xl font-semibold">{scan.accounts.length}</div><div className="text-xs text-muted-foreground">token accounts</div></div>
              <div className="rounded-md border p-3"><div className="text-xl font-semibold">{sol(scan.reclaimableLamports)}</div><div className="text-xs text-muted-foreground">SOL reclaimable</div></div>
            </div>

            <div className="rounded-md border p-4 space-y-2 text-sm">
              <p>
                {scan.empty.length} empty account{scan.empty.length === 1 ? '' : 's'}, {scan.closeable.length} can be closed now.
              </p>
              {scan.empty.filter((a) => a.blockedReason).length > 0 && (
                <p className="text-muted-foreground">
                  {scan.empty.filter((a) => a.blockedReason).length} cannot be closed (frozen or restricted by the token).
                </p>
              )}
              {canReclaim ? (
                <Button onClick={reclaim} disabled={busy}>Reclaim {sol(scan.reclaimableLamports)} SOL</Button>
              ) : scan.closeable.length > 0 ? (
                <p className="text-muted-foreground">Connect this wallet to reclaim the rent. Rent can only go back to the owner.</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Tokens held ({scan.withBalance.length})</h2>
                {scan.withBalance.length > 0 && (
                  <Button variant="outline" size="sm" onClick={checkRisks} disabled={checking}>
                    {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : `Check risks (first ${MAX_RISK_CHECKS})`}
                  </Button>
                )}
              </div>
              {scan.withBalance.map((a) => {
                const report = reports[a.mint];
                const detail = report && report !== 'failed' ? report : null;
                const bad = detail ? detail.flags.filter((f) => f.level === 'bad') : [];
                const warn = detail ? detail.flags.filter((f) => f.level === 'warn') : [];
                return (
                  <div key={a.address} className="rounded-md border p-3 text-sm">
                    <div className="flex justify-between gap-2">
                      <a className="underline" href={getExplorerUrl('address', a.mint)} target="_blank" rel="noopener noreferrer">
                        {detail?.metadata ? `${detail.metadata.name} (${detail.metadata.symbol})` : short(a.mint)}
                      </a>
                      <span className="text-muted-foreground">{a.program}</span>
                    </div>
                    {report === 'failed' && <p className="text-muted-foreground">Could not check this token.</p>}
                    {detail && (
                      <ul className="mt-1 list-disc pl-5">
                        {bad.map((f) => <li key={f.id} className="text-destructive">{f.title}</li>)}
                        {warn.map((f) => <li key={f.id}>{f.title}</li>)}
                        {bad.length + warn.length === 0 && <li className="text-muted-foreground">No warnings found.</li>}
                      </ul>
                    )}
                  </div>
                );
              })}
              <p className="text-xs text-muted-foreground">
                Risk flags are on-chain facts (authorities, holder concentration), not a guarantee a token is safe.
              </p>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default WalletScan;
