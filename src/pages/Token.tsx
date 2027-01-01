
import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { AlertTriangle, Eye, EyeOff, ExternalLink, Link2, Loader2, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import ManageToken from '@/components/token/ManageToken';
import ExplainButton from '@/components/ExplainButton';
import LaunchChecklist from '@/components/token/LaunchChecklist';
import { toRiskFacts } from '@/utils/explain';
import { FlagLevel, inspectToken } from '@/utils/token/inspectToken';
import { revokeAuthorities } from '@/utils/token/revokeAuthority';
import { AuthorityKey, getFeeBreakdown } from '@/utils/token/feeCalculation';
import { getExplorerUrl, getNetworkDisplayName } from '@/utils/network';
import { addWatch, isWatched, removeWatch } from '@/utils/watchlist';

const short = (value: string): string => `${value.slice(0, 4)}...${value.slice(-4)}`;

const LEVEL_STYLE: Record<FlagLevel, { box: string; icon: React.ReactNode }> = {
  good: {
    box: 'border-success/30 bg-success/10',
    icon: <ShieldCheck className="w-5 h-5 text-success flex-shrink-0" />,
  },
  warn: {
    box: 'border-warning/30 bg-warning/10',
    icon: <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0" />,
  },
  bad: {
    box: 'border-destructive/30 bg-destructive/10',
    icon: <ShieldAlert className="w-5 h-5 text-destructive flex-shrink-0" />,
  },
};

const Token: React.FC = () => {
  const { mint } = useParams<{ mint?: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const network = getNetworkDisplayName();

  const [input, setInput] = useState(mint ?? '');
  const [selected, setSelected] = useState<AuthorityKey[]>([]);
  const [isRevoking, setIsRevoking] = useState(false);
  const [watched, setWatched] = useState(false);

  const { data: report, error, isFetching, refetch } = useQuery({
    queryKey: ['token-report', mint, network],
    queryFn: () => inspectToken(connection, mint as string),
    enabled: Boolean(mint),
    retry: false,
    staleTime: 30_000,
  });

  React.useEffect(() => setWatched(mint ? isWatched(mint) : false), [mint]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/token/${report?.mint ?? mint}`);
      toast({ title: 'Report link copied', description: 'Anyone with the link can run the same on-chain checks.' });
    } catch {
      toast({ title: 'Could not copy', description: 'Copy the address from the page instead.', variant: 'destructive' });
    }
  };

  const toggleWatch = () => {
    if (!report) return;
    if (watched) {
      removeWatch(report.mint);
      setWatched(false);
      return;
    }
    addWatch({
      mint: report.mint,
      label: report.metadata?.symbol || report.metadata?.name || report.mint.slice(0, 6),
      mintAuthority: report.mintAuthority,
      freezeAuthority: report.freezeAuthority,
    });
    setWatched(true);
    toast({ title: 'Watching this token', description: 'It shows on My tokens. You see a flag there if an authority changes.' });
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = input.trim();
    if (value) navigate(`/token/${value}`);
  };

  // Which authorities can the connected wallet revoke right now?
  const wallet = publicKey?.toBase58();
  const revocable: { key: AuthorityKey; label: string }[] = [];
  if (report && wallet) {
    if (report.mintAuthority === wallet) revocable.push({ key: 'mint', label: 'Mint authority' });
    if (report.freezeAuthority === wallet) revocable.push({ key: 'freeze', label: 'Freeze authority' });
    if (report.metadata?.isMutable && report.metadata.updateAuthority === wallet) {
      revocable.push({ key: 'update', label: 'Update authority (make metadata immutable)' });
    }
  }

  const toggle = (key: AuthorityKey) =>
    setSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  const feeSol = getFeeBreakdown({
    mint: !selected.includes('mint'),
    freeze: !selected.includes('freeze'),
    update: !selected.includes('update'),
  }).totalSol;

  const handleRevoke = async () => {
    if (!publicKey || !report || selected.length === 0) return;
    setIsRevoking(true);
    try {
      await revokeAuthorities(connection, publicKey, sendTransaction, report.mint, selected);
      toast({ title: 'Authorities revoked', description: 'The change is permanent.', variant: 'success' });
      setSelected([]);
      await refetch();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      toast({ title: 'Revoke failed', description: message.slice(0, 160), variant: 'destructive' });
    } finally {
      setIsRevoking(false);
    }
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-3xl">
        <h1 className="font-display text-3xl md:text-4xl font-extrabold mb-2">Token safety check</h1>
        <p className="text-muted-foreground mb-6">
          Paste any Solana token address on {network} to see its authorities, metadata and holder spread. No wallet needed.
        </p>

        <form onSubmit={onSubmit} className="flex gap-2 mb-8">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Token mint address"
            aria-label="Token mint address"
            className="font-mono text-sm"
          />
          <Button type="submit" disabled={!input.trim() || isFetching}>
            {isFetching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span className="ml-2 hidden sm:inline">Check</span>
          </Button>
        </form>

        {error && (
          <div className="border border-destructive/30 bg-destructive/10 rounded-lg p-4 text-sm" role="alert">
            {error instanceof Error ? error.message : 'Could not load this token.'}
          </div>
        )}

        {report && (
          <div className="space-y-6">
            <div className="glass rounded-2xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="text-xl font-semibold truncate">
                    {report.metadata?.name || 'Unnamed token'}{' '}
                    {report.metadata?.symbol && (
                      <span className="text-muted-foreground font-normal">({report.metadata.symbol})</span>
                    )}
                  </h2>
                  <p className="font-mono text-xs text-muted-foreground break-all">{report.mint}</p>
                </div>
                <a
                  href={getExplorerUrl('address', report.mint)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-primary flex items-center gap-1 flex-shrink-0"
                >
                  Explorer <ExternalLink className="w-4 h-4" />
                </a>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={copyLink}>
                  <Link2 className="h-4 w-4" aria-hidden /> Copy report link
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={toggleWatch} aria-pressed={watched}>
                  {watched ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                  {watched ? 'Stop watching' : 'Watch this token'}
                </Button>
              </div>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">Program</dt>
                  <dd className="font-medium">{report.program}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Decimals</dt>
                  <dd className="font-medium">{report.decimals}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Supply</dt>
                  <dd className="font-medium">
                    {(() => {
                      const raw = BigInt(report.supplyRaw);
                      const base = BigInt('1' + '0'.repeat(report.decimals));
                      return (raw / base).toLocaleString('en-US');
                    })()}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h3 className="font-semibold">Checks</h3>
                <ExplainButton getFacts={() => toRiskFacts(report)} />
              </div>
              {report.flags.map((flag) => (
                <div key={flag.id} className={`flex gap-3 border rounded-lg p-3 ${LEVEL_STYLE[flag.level].box}`}>
                  {LEVEL_STYLE[flag.level].icon}
                  <div>
                    <p className="font-medium text-sm">{flag.title}</p>
                    <p className="text-sm text-muted-foreground">{flag.detail}</p>
                  </div>
                </div>
              ))}
            </div>

            {report.topHolders.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Top holders</h3>
                <div className="border border-border rounded-lg divide-y divide-border text-sm">
                  {report.topHolders.map((holder, index) => (
                    <div key={holder.address} className="flex justify-between px-3 py-2">
                      <span className="font-mono">
                        {index + 1}. {short(holder.address)}
                      </span>
                      <span className="font-medium">{holder.percent.toFixed(2)}%</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  These are token accounts, so liquidity pools and exchanges appear here too.
                </p>
              </div>
            )}

            {revocable.length > 0 && (
              <div className="border border-primary/30 bg-primary/5 rounded-xl p-5">
                <h3 className="font-semibold mb-1">You control this token</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Revoking is permanent. One flat 0.15 SOL fee covers everything you select. Buyers trust tokens with revoked authorities more.
                </p>
                <div className="space-y-3 mb-4">
                  {revocable.map(({ key, label }) => (
                    <label key={key} className="flex items-center gap-3 cursor-pointer">
                      <Checkbox checked={selected.includes(key)} onCheckedChange={() => toggle(key)} />
                      <span className="text-sm">{label}</span>
                    </label>
                  ))}
                </div>
                <Button onClick={handleRevoke} disabled={selected.length === 0 || isRevoking} className="w-full sm:w-auto">
                  {isRevoking && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Revoke selected{selected.length > 0 && ` (${feeSol.toFixed(1)} SOL)`}
                </Button>
              </div>
            )}

            <LaunchChecklist report={report} />

            {publicKey && <ManageToken key={report.mint + (wallet ?? '')} report={report} onChanged={() => void refetch()} />}

            <p className="text-xs text-muted-foreground">
              This report reads public on-chain data and uses simple rules. It is not financial advice and cannot detect
              every scam. Always do your own research.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Token;
