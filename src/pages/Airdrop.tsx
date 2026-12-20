import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { AlertTriangle, CheckCircle2, Download, ExternalLink, Loader2, Upload, XCircle } from 'lucide-react';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { getExplorerUrl, getNetworkDisplayName } from '@/utils/network';
import { PRIORITY_PRESETS, PriorityLevel, priorityFeeLamports } from '@/utils/token/priorityFee';
import { formatRaw, MAX_RECIPIENTS, parseRecipients } from '@/utils/airdrop/parseRecipients';
import { Asset, buildBatches, CostEstimate, estimateCost } from '@/utils/airdrop/plan';
import {
  SOL_ASSET,
  SenderBalances,
  countMissingTokenAccounts,
  loadSenderBalances,
  loadSplAsset,
  tokenAccountRent,
} from '@/utils/airdrop/loadAsset';
import { BatchState, initialStates, runAirdrop } from '@/utils/airdrop/runAirdrop';

const LAMPORTS = 1_000_000_000;
const sol = (lamports: number) => (lamports / LAMPORTS).toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
const short = (value: string) => `${value.slice(0, 4)}...${value.slice(-4)}`;

const EXAMPLE = `address,amount
# one recipient per line, amounts in whole tokens (decimals allowed)`;

const Airdrop: React.FC = () => {
  const { toast } = useToast();
  const { connection } = useConnection();
  const { publicKey, sendTransaction, signAllTransactions } = useWallet();
  const network = getNetworkDisplayName();

  const [mode, setMode] = useState<'sol' | 'spl'>('spl');
  const [mintInput, setMintInput] = useState('');
  const [asset, setAsset] = useState<Asset | null>(null);
  const [assetWarnings, setAssetWarnings] = useState<string[]>([]);
  const [assetError, setAssetError] = useState<string | null>(null);
  const [loadingAsset, setLoadingAsset] = useState(false);

  const location = useLocation();
  // A list handed over from the Snapshot page
  const [text, setText] = useState<string>((location.state as { csv?: string } | null)?.csv ?? '');
  const [mergeDuplicates, setMergeDuplicates] = useState(true);
  const [priority, setPriority] = useState<PriorityLevel>('none');

  const [balances, setBalances] = useState<SenderBalances | null>(null);
  const [cost, setCost] = useState<CostEstimate | null>(null);
  const [preflightError, setPreflightError] = useState<string | null>(null);

  const [confirmed, setConfirmed] = useState(false);
  const [running, setRunning] = useState(false);
  const [states, setStates] = useState<BatchState[]>([]);
  const running_ = useRef(false);

  const activeAsset: Asset | null = mode === 'sol' ? SOL_ASSET : asset;

  const parsed = useMemo(
    () => (activeAsset ? parseRecipients(text, activeAsset.decimals, { mergeDuplicates }) : null),
    [text, activeAsset, mergeDuplicates]
  );
  const recipients = useMemo(() => parsed?.recipients ?? [], [parsed]);
  const batches = useMemo(
    () => (activeAsset && recipients.length ? buildBatches(recipients, activeAsset) : []),
    [activeAsset, recipients]
  );

  // Any edit after a run starts a fresh plan
  useEffect(() => {
    if (!running_.current) setStates([]);
    setConfirmed(false);
  }, [text, mergeDuplicates, mode, asset, priority]);

  // Balances and account rent, refreshed when the list or wallet changes
  const recipientsKey = recipients.map((r) => r.address).join(',');
  useEffect(() => {
    let cancelled = false;
    setCost(null);
    setBalances(null);
    setPreflightError(null);
    if (!publicKey || !activeAsset || recipients.length === 0 || (parsed?.tooMany ?? false)) return;

    (async () => {
      try {
        const [bal, missing, rent] = await Promise.all([
          loadSenderBalances(connection, publicKey, activeAsset),
          countMissingTokenAccounts(connection, recipients, activeAsset),
          tokenAccountRent(connection, activeAsset),
        ]);
        if (cancelled) return;
        setBalances(bal);
        setCost(
          estimateCost({
            recipients,
            asset: activeAsset,
            newAccounts: missing,
            ataRentLamports: rent,
            priorityLamportsPerBatch: priorityFeeLamports(
              priority,
              activeAsset.kind === 'sol' ? 5_000 + 500 * 15 : 5_000 + 45_000 * 6
            ),
          })
        );
      } catch (err) {
        if (!cancelled) setPreflightError(err instanceof Error ? err.message : 'Could not check balances.');
      }
    })();
    return () => {
      cancelled = true;
    };
    // recipientsKey covers the recipient list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connection, publicKey, activeAsset, recipientsKey, priority, parsed?.tooMany]);

  const problems: string[] = [];
  if (cost && balances && activeAsset) {
    const needAsset = activeAsset.kind === 'sol' ? cost.totalRaw + BigInt(cost.extraLamports) : cost.totalRaw;
    if (balances.assetRaw < needAsset) {
      problems.push(
        `Not enough ${activeAsset.symbol}: you have ${formatRaw(balances.assetRaw, activeAsset.decimals)}, this needs ${formatRaw(needAsset, activeAsset.decimals)}.`
      );
    }
    if (activeAsset.kind === 'spl' && balances.lamports < cost.extraLamports) {
      problems.push(`Not enough SOL for account rent and fees: you have ${sol(balances.lamports)}, this needs about ${sol(cost.extraLamports)}.`);
    }
  }

  const loadToken = async () => {
    setLoadingAsset(true);
    setAssetError(null);
    setAsset(null);
    try {
      const loaded = await loadSplAsset(connection, mintInput);
      setAsset(loaded.asset);
      setAssetWarnings(loaded.warnings);
    } catch (err) {
      setAssetError(err instanceof Error ? err.message : 'Could not load this token.');
    } finally {
      setLoadingAsset(false);
    }
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      toast({ title: 'File too large', description: 'Please use a CSV under 2 MB.', variant: 'destructive' });
      return;
    }
    setText(await file.text());
    e.target.value = '';
  };

  const start = async (current: BatchState[]) => {
    if (!publicKey || !activeAsset || running_.current) return;
    running_.current = true;
    setRunning(true);
    try {
      const final = await runAirdrop({
        connection,
        wallet: { publicKey, sendTransaction, signAllTransactions: signAllTransactions ?? undefined },
        asset: activeAsset,
        batches,
        states: current,
        priority,
        onUpdate: setStates,
      });
      const failed = final.filter((s) => s.status !== 'confirmed').length;
      toast({
        title: failed === 0 ? 'Airdrop complete' : 'Airdrop finished with failures',
        description: failed === 0 ? `All ${final.length} transactions confirmed.` : `${failed} transaction(s) did not go through. You can retry them.`,
        variant: failed === 0 ? 'success' : 'destructive',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      const rejected = /reject|declin|cancel/i.test(message);
      toast({
        title: rejected ? 'Cancelled in wallet' : 'Airdrop stopped',
        description: rejected ? 'Nothing was sent for the transactions you did not approve.' : message.slice(0, 200),
        variant: 'destructive',
      });
      setStates((prev) => prev.map((s) => (s.status === 'signing' ? { ...s, status: 'pending' } : s)));
    } finally {
      running_.current = false;
      setRunning(false);
    }
  };

  const retryFailed = () =>
    start(states.map((s) => (s.status === 'failed' && !s.final ? { ...s, status: 'pending', error: undefined } : s)));

  const failedRows = () => {
    const bad = new Set(states.filter((s) => s.status !== 'confirmed').map((s) => s.index));
    const rows = batches.filter((b) => bad.has(b.index)).flatMap((b) => b.recipients);
    return activeAsset ? rows.map((r) => `${r.address},${formatRaw(r.raw, activeAsset.decimals).replace(/,/g, '')}`) : [];
  };
  const downloadFailed = () => {
    const blob = new Blob([`address,amount\n${failedRows().join('\n')}\n`], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'airdrop-unsent.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const confirmedCount = states.filter((s) => s.status === 'confirmed').length;
  const hasRun = states.length > 0;
  const allDone = hasRun && confirmedCount === states.length;
  const canSend =
    Boolean(publicKey && activeAsset && cost && balances) &&
    recipients.length > 0 &&
    !parsed?.tooMany &&
    problems.length === 0 &&
    confirmed &&
    !running &&
    !allDone;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-3xl">
        <h1 className="text-2xl md:text-4xl font-bold mb-2 text-gradient text-center">Airdrop and Multisend</h1>
        <p className="text-muted-foreground text-center mb-8">
          Send SOL or any token to many wallets on {network}. Paste a list, check the preview, approve once.
        </p>

        <div className="space-y-6">
          {/* 1. Asset */}
          <section className="bg-card border border-border rounded-xl p-5">
            <h2 className="font-semibold mb-3">1. What are you sending?</h2>
            <div className="flex gap-2 mb-3">
              <Button type="button" variant={mode === 'spl' ? 'default' : 'outline'} onClick={() => setMode('spl')}>
                A token
              </Button>
              <Button type="button" variant={mode === 'sol' ? 'default' : 'outline'} onClick={() => setMode('sol')}>
                SOL
              </Button>
            </div>
            {mode === 'spl' && (
              <>
                <div className="flex gap-2">
                  <Input
                    value={mintInput}
                    onChange={(e) => setMintInput(e.target.value)}
                    placeholder="Token mint address"
                    aria-label="Token mint address"
                    className="font-mono text-sm"
                  />
                  <Button type="button" onClick={loadToken} disabled={!mintInput.trim() || loadingAsset}>
                    {loadingAsset ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Load'}
                  </Button>
                </div>
                {assetError && <p className="mt-2 text-sm text-red-500" role="alert">{assetError}</p>}
                {asset?.kind === 'spl' && (
                  <p className="mt-2 text-sm">
                    <span className="font-medium">{asset.symbol}</span>{' '}
                    <span className="text-muted-foreground">
                      ({asset.decimals} decimals) {short(asset.mint.toBase58())}
                    </span>
                  </p>
                )}
                {assetWarnings.map((w) => (
                  <p key={w} className="mt-2 text-sm text-yellow-600 flex gap-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" /> {w}
                  </p>
                ))}
              </>
            )}
          </section>

          {/* 2. Recipients */}
          <section className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold">2. Recipients</h2>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer text-primary">
                <Upload className="w-4 h-4" /> Upload CSV
                <input type="file" accept=".csv,.txt,text/csv,text/plain" className="sr-only" onChange={onFile} />
              </label>
            </div>
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={EXAMPLE}
              rows={8}
              className="font-mono text-xs"
              aria-label="Recipient list"
              disabled={!activeAsset}
            />
            {!activeAsset && <p className="mt-2 text-xs text-muted-foreground">Load a token first.</p>}
            <div className="mt-3 flex items-center gap-2 text-sm">
              <Checkbox id="merge" checked={mergeDuplicates} onCheckedChange={(v) => setMergeDuplicates(v === true)} />
              <label htmlFor="merge">Add amounts together when an address appears more than once</label>
            </div>
            {parsed && (
              <div className="mt-3 text-sm space-y-1">
                <p>
                  <span className="font-medium">{recipients.length}</span> valid recipient(s)
                  {parsed.mergedDuplicates > 0 && `, ${parsed.mergedDuplicates} duplicate row(s) merged`}
                  {parsed.keptDuplicates > 0 && `, ${parsed.keptDuplicates} duplicate address(es) kept as separate payments`}
                </p>
                {parsed.tooMany && (
                  <p className="text-red-500">Maximum {MAX_RECIPIENTS} recipients per airdrop. Split the list.</p>
                )}
                {parsed.errors.length > 0 && (
                  <details className="border border-red-500/30 bg-red-500/10 rounded-lg p-3" open>
                    <summary className="cursor-pointer font-medium">{parsed.errors.length} row(s) need fixing</summary>
                    <ul className="mt-2 space-y-1 text-xs max-h-40 overflow-auto">
                      {parsed.errors.slice(0, 50).map((e) => (
                        <li key={e.line}>
                          Line {e.line}: {e.message} <span className="font-mono text-muted-foreground">{e.text.slice(0, 60)}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-xs">Rows with errors are skipped.</p>
                  </details>
                )}
              </div>
            )}
          </section>

          {/* 3. Review */}
          {recipients.length > 0 && activeAsset && (
            <section className="bg-card border border-border rounded-xl p-5">
              <h2 className="font-semibold mb-3">3. Review</h2>
              {!publicKey && <p className="text-sm text-muted-foreground">Connect your wallet (top right) to see costs.</p>}
              {preflightError && <p className="text-sm text-red-500">{preflightError}</p>}
              {publicKey && !cost && !preflightError && (
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Checking balances and accounts...
                </p>
              )}
              {cost && balances && (
                <div className="space-y-4 text-sm">
                  <ul className="space-y-1">
                    <li className="flex justify-between"><span>Total to send</span><span className="font-medium">{formatRaw(cost.totalRaw, activeAsset.decimals)} {activeAsset.symbol}</span></li>
                    <li className="flex justify-between"><span>Recipients</span><span>{cost.recipients}</span></li>
                    <li className="flex justify-between"><span>Transactions (one approval)</span><span>{cost.batches}</span></li>
                    {activeAsset.kind === 'spl' && (
                      <li className="flex justify-between"><span>New token accounts ({cost.newAccounts}), rent you pay</span><span>{sol(cost.rentLamports)} SOL</span></li>
                    )}
                    <li className="flex justify-between"><span>Network fees</span><span>{sol(cost.networkLamports)} SOL</span></li>
                    {cost.priorityLamports > 0 && (
                      <li className="flex justify-between"><span>Priority fee (max estimate)</span><span>{sol(cost.priorityLamports)} SOL</span></li>
                    )}
                    <li className="flex justify-between border-t border-border pt-1 font-medium"><span>Extra SOL needed on top</span><span>{sol(cost.extraLamports)} SOL</span></li>
                    <li className="flex justify-between text-muted-foreground"><span>Your balance</span><span>{formatRaw(balances.assetRaw, activeAsset.decimals)} {activeAsset.symbol}{activeAsset.kind === 'spl' && `, ${sol(balances.lamports)} SOL`}</span></li>
                  </ul>

                  <div>
                    <p className="font-medium mb-2">Network speed</p>
                    <div className="grid grid-cols-3 gap-2">
                      {(Object.keys(PRIORITY_PRESETS) as PriorityLevel[]).map((key) => (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={priority === key}
                          onClick={() => setPriority(key)}
                          className={`rounded-lg border p-2 text-left ${priority === key ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted/40'}`}
                        >
                          <span className="block font-medium">{PRIORITY_PRESETS[key].label}</span>
                          <span className="block text-xs text-muted-foreground">{PRIORITY_PRESETS[key].hint}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <details>
                    <summary className="cursor-pointer text-muted-foreground">First 10 recipients</summary>
                    <ul className="mt-2 text-xs font-mono space-y-0.5">
                      {recipients.slice(0, 10).map((r) => (
                        <li key={r.address + r.line}>{short(r.address)}  {formatRaw(r.raw, activeAsset.decimals)}</li>
                      ))}
                    </ul>
                  </details>

                  {problems.map((p) => (
                    <p key={p} className="text-red-500 flex gap-2" role="alert"><XCircle className="w-4 h-4 flex-shrink-0 mt-0.5" /> {p}</p>
                  ))}
                  {!signAllTransactions && (
                    <p className="text-yellow-600 flex gap-2"><AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" /> This wallet cannot approve many transactions at once, so you will be asked once per transaction.</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Transfers cannot be undone. Your wallet shows each transaction before you sign. Nothing is sent without your approval.
                  </p>

                  <div className="flex items-start gap-2">
                    <Checkbox id="confirm" checked={confirmed} onCheckedChange={(v) => setConfirmed(v === true)} disabled={running || hasRun} />
                    <label htmlFor="confirm">
                      I checked the recipients and the total ({formatRaw(cost.totalRaw, activeAsset.decimals)} {activeAsset.symbol}) on {network}.
                    </label>
                  </div>

                  <Button
                    className="w-full bg-gradient-to-r from-primary to-secondary"
                    disabled={!canSend}
                    onClick={() => start(initialStates(batches))}
                  >
                    {running ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending...</> : `Send to ${cost.recipients} wallet(s)`}
                  </Button>
                </div>
              )}
            </section>
          )}

          {/* 4. Progress */}
          {hasRun && (
            <section className="bg-card border border-border rounded-xl p-5" aria-live="polite">
              <h2 className="font-semibold mb-1">Progress</h2>
              <p className="text-sm text-muted-foreground mb-3">{confirmedCount} of {states.length} transactions confirmed</p>
              <ul className="space-y-1 text-sm max-h-72 overflow-auto">
                {states.map((s) => (
                  <li key={s.index} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      {s.status === 'confirmed' && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                      {s.status === 'failed' && <XCircle className="w-4 h-4 text-red-500" />}
                      {(s.status === 'signing' || s.status === 'sent') && <Loader2 className="w-4 h-4 animate-spin" />}
                      {s.status === 'pending' && <span className="w-4 h-4 rounded-full border border-border inline-block" />}
                      Batch {s.index + 1} ({s.recipients})
                      {s.error && s.status === 'failed' && <span className="text-xs text-red-500">{s.error}</span>}
                    </span>
                    {s.signature && (
                      <a href={getExplorerUrl('tx', s.signature)} target="_blank" rel="noopener noreferrer" className="text-primary inline-flex items-center gap-1 text-xs">
                        View <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
              {!running && !allDone && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {states.some((s) => s.status === 'failed' && !s.final) || states.some((s) => s.status === 'pending') ? (
                    <Button onClick={retryFailed}>Retry unsent</Button>
                  ) : null}
                  <Button variant="outline" onClick={downloadFailed}>
                    <Download className="w-4 h-4 mr-2" /> Download unsent list
                  </Button>
                </div>
              )}
              {allDone && <p className="mt-4 text-sm text-green-600">Done. Every recipient was paid.</p>}
            </section>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Airdrop;
