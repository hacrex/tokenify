import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import type { EIP1193Provider } from 'viem';
import { formatEther } from 'viem';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { EVM_CHAINS, getEvmChain } from '@/chains/evm/chains';
import { deployMemeToken, renounceEvmOwnership, EvmDeployResult } from '@/chains/evm/deploy';
import { getEvmFee, validateEvmToken } from '@/chains/evm/params';

const getProvider = (): EIP1193Provider | undefined =>
  typeof window === 'undefined' ? undefined : (window as unknown as { ethereum?: EIP1193Provider }).ethereum;

const EvmCreate: React.FC = () => {
  const { toast } = useToast();
  const [params] = useSearchParams();
  const initialChain = EVM_CHAINS.some((c) => c.key === params.get('chain')) ? (params.get('chain') as string) : 'base';
  const [chainKey, setChainKey] = useState(initialChain);
  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [decimals, setDecimals] = useState('18');
  const [supply, setSupply] = useState('1000000000');
  const [mintable, setMintable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EvmDeployResult | null>(null);
  const [renounced, setRenounced] = useState<string | null>(null);

  const chain = getEvmChain(chainKey) ?? EVM_CHAINS[0];
  const fee = useMemo(() => getEvmFee(chain.key), [chain.key]);
  const input = { name, symbol, decimals: Number(decimals), supply, mintable };

  const deploy = async () => {
    setError(null);
    setResult(null);
    setRenounced(null);
    const problem = validateEvmToken(input);
    if (problem) return setError(problem);
    const provider = getProvider();
    if (!provider) return setError('No EVM wallet found. Install MetaMask, Rabby or another browser wallet.');
    setBusy(true);
    try {
      const res = await deployMemeToken(provider, chain, input, fee);
      setResult(res);
      toast({ title: 'Token deployed', description: res.address });
    } catch (err) {
      const e = err as { shortMessage?: string; message?: string };
      setError(e.shortMessage || e.message || 'Deployment failed.');
    } finally {
      setBusy(false);
    }
  };

  const renounce = async () => {
    const provider = getProvider();
    if (!provider || !result) return;
    setBusy(true);
    try {
      setRenounced(await renounceEvmOwnership(provider, chain, result.address));
    } catch (err) {
      const e = err as { shortMessage?: string; message?: string };
      setError(e.shortMessage || e.message || 'Transaction failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-3xl space-y-6">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold">Create an EVM token</h1>
          <p className="text-muted-foreground mt-1">
            A standard ERC-20 built on OpenZeppelin. No fees on transfers, no blacklist, no pause. The whole supply goes to your wallet.
          </p>
        </div>

        <div className="glass space-y-6 rounded-2xl p-5 md:p-6">
        <div className="space-y-2">
          <Label htmlFor="chain">Network</Label>
          <select
            id="chain"
            value={chainKey}
            onChange={(e) => setChainKey(e.target.value)}
            className="h-10 w-full rounded-md border border-input bg-card/80 px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {EVM_CHAINS.map((c) => (
              <option key={c.key} value={c.key}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Doge Cat" maxLength={40} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="symbol">Symbol</Label>
            <Input id="symbol" value={symbol} onChange={(e) => setSymbol(e.target.value)} placeholder="DCAT" maxLength={11} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="supply">Supply (whole tokens)</Label>
            <Input id="supply" value={supply} onChange={(e) => setSupply(e.target.value)} inputMode="numeric" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="decimals">Decimals</Label>
            <Input id="decimals" value={decimals} onChange={(e) => setDecimals(e.target.value)} inputMode="numeric" />
          </div>
        </div>

        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={mintable} onChange={(e) => setMintable(e.target.checked)} className="mt-1" />
          <span>
            Allow minting more tokens later. Holders will trust the token less. Leave off for a fixed supply. You can give up the minting power later.
          </span>
        </label>

        <p className="text-sm text-muted-foreground">
          Platform fee: {fee ? `${formatEther(fee.value)} ${chain.nativeSymbol}` : 'none'}. You also pay the network gas.
        </p>

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

        <Button onClick={deploy} disabled={busy} className="w-full">
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Deploy on {chain.name}
        </Button>

        {result && (
          <div className="rounded-md border p-4 space-y-3 text-sm">
            <p className="font-medium">Deployed</p>
            <p className="break-all">
              Contract: <a className="underline" href={chain.addressUrl(result.address)} target="_blank" rel="noopener noreferrer">{result.address}</a>
            </p>
            <p>
              <a className="underline" href={chain.txUrl(result.txHash)} target="_blank" rel="noopener noreferrer">View transaction</a>
            </p>
            {mintable && !renounced && (
              <Button variant="outline" onClick={renounce} disabled={busy}>
                Give up minting power forever
              </Button>
            )}
            {renounced && <p>Ownership renounced. No one can mint again.</p>}
          </div>
        )}
        </div>
      </div>
    </Layout>
  );
};

export default EvmCreate;
