import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useConnection } from '@solana/wallet-adapter-react';
import { Check, Circle, ExternalLink, Loader2 } from 'lucide-react';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { inspectToken } from '@/utils/token/inspectToken';
import { buildLaunchSteps, MINT, type LaunchStep } from '@/utils/launch/steps';
import { getExplorerUrl } from '@/utils/network';
import { useToast } from '@/hooks/use-toast';

const ACTIONS: Record<LaunchStep['id'], (mint: string | null) => { label: string; to: string; external?: boolean } | null> = {
  create: (m) => (m ? null : { label: 'Create a token', to: '/create' }),
  lock: (m) => (m ? { label: 'Revoke authorities', to: `/token/${m}` } : null),
  pool: () => ({ label: 'Create a pool on Raydium', to: 'https://raydium.io/liquidity-pools/?tab=standard', external: true }),
  prove: () => ({ label: 'Open liquidity check', to: '/lp-check' }),
  airdrop: () => ({ label: 'Open airdrop', to: '/airdrop' }),
  share: (m) => (m ? { label: 'Open safety report', to: `/token/${m}` } : null),
};

const Launch: React.FC = () => {
  const { mint: param } = useParams();
  const navigate = useNavigate();
  const { connection } = useConnection();
  const { toast } = useToast();
  const [input, setInput] = useState(param ?? '');
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const mint = param && MINT.test(param) ? param : null;
  const storeKey = mint ? `memebyte.launch.${mint}` : null;

  useEffect(() => {
    setInput(param ?? '');
    try {
      setTicked(storeKey ? JSON.parse(localStorage.getItem(storeKey) ?? '{}') : {});
    } catch {
      setTicked({});
    }
  }, [param, storeKey]);

  const { data, isFetching, error } = useQuery({
    queryKey: ['launch', mint],
    queryFn: () => inspectToken(connection, mint!),
    enabled: !!mint,
    retry: false,
  });

  const steps = buildLaunchSteps(data ? { mintAuthority: data.mintAuthority, freezeAuthority: data.freezeAuthority } : null);
  const isDone = (s: LaunchStep) => s.status === 'done' || ticked[s.id] === true;
  const doneCount = steps.filter(isDone).length;

  const tick = (id: string) => {
    const next = { ...ticked, [id]: !ticked[id] };
    setTicked(next);
    try {
      if (storeKey) localStorage.setItem(storeKey, JSON.stringify(next));
    } catch {
      // storage blocked: the tick lasts for this visit only
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = input.trim();
    if (!MINT.test(v)) {
      toast({ title: 'That is not a token address', description: 'Paste the mint address, 32 to 44 letters and numbers.', variant: 'destructive' });
      return;
    }
    navigate(`/launch/${v}`);
  };

  return (
    <Layout>
      <div className="container mx-auto max-w-3xl px-4 py-8 md:py-12">
        <h1 className="mb-2 font-display text-3xl font-extrabold md:text-4xl">Launch guide</h1>
        <p className="mb-6 text-muted-foreground">
          Six steps from a new token to a launch people can trust. Steps we can read from the chain tick themselves; the rest you tick off.
        </p>

        <form onSubmit={submit} className="mb-6 flex gap-2">
          <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Token mint address (optional)" aria-label="Token mint address" className="font-mono" />
          <Button type="submit">Load</Button>
        </form>

        {param && !mint && <p role="alert" className="mb-4 text-sm text-destructive">That address is not valid.</p>}
        {isFetching && <p className="mb-4 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Reading the chain...</p>}
        {error && <p role="alert" className="mb-4 text-sm text-destructive">Could not find that token on this network.</p>}

        <div className="glass mb-4 rounded-2xl p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">{doneCount} of {steps.length} done</span>
            {mint && (
              <a className="inline-flex items-center gap-1 text-primary underline underline-offset-2" href={getExplorerUrl('address', mint)} target="_blank" rel="noopener noreferrer">
                View on explorer <ExternalLink className="h-3 w-3" aria-hidden />
              </a>
            )}
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Launch progress" aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={steps.length}>
            <div className="h-full bg-primary transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
          </div>
        </div>

        <ol className="space-y-3">
          {steps.map((s) => {
            const done = isDone(s);
            const auto = s.status === 'done';
            const action = ACTIONS[s.id](mint);
            return (
              <li key={s.id} className="glass flex gap-4 rounded-2xl p-4">
                <button
                  type="button"
                  onClick={() => !auto && tick(s.id)}
                  disabled={auto}
                  aria-pressed={done}
                  aria-label={`${s.title}: ${done ? 'done' : 'not done'}`}
                  className="mt-0.5 h-6 w-6 shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {done ? <Check className="h-6 w-6 rounded-full bg-success p-1 text-background" aria-hidden /> : <Circle className="h-6 w-6 text-muted-foreground" aria-hidden />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="font-display font-extrabold">{s.title}{s.status === 'optional' && <span className="ml-2 text-xs font-normal text-muted-foreground">optional</span>}</p>
                  <p className="text-sm text-muted-foreground">{s.detail}</p>
                  {action && (
                    <div className="mt-2">
                      {action.external ? (
                        <a href={action.to} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-primary underline underline-offset-2">{action.label}</a>
                      ) : (
                        <Link to={action.to} className="text-sm font-semibold text-primary underline underline-offset-2">{action.label}</Link>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </Layout>
  );
};

export default Launch;
