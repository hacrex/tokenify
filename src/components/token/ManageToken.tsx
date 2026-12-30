import React, { useState } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import type { TokenReport } from '@/utils/token/inspectToken';
import { burnTokens, mintMoreTokens, updateTokenMetadata, validateMetadataEdit } from '@/utils/token/lifecycle';

interface Props {
  report: TokenReport;
  onChanged: () => void;
}

const reason = (err: unknown) => {
  const message = err instanceof Error ? err.message : 'Unknown error';
  return /reject|declin|cancel/i.test(message) ? 'You cancelled in your wallet. Nothing changed.' : message.slice(0, 200);
};

const Card: React.FC<{ title: string; note: string; children: React.ReactNode }> = ({ title, note, children }) => (
  <div className="border border-border rounded-xl p-5 bg-card space-y-3">
    <div>
      <h3 className="font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground">{note}</p>
    </div>
    {children}
  </div>
);

const ManageToken: React.FC<Props> = ({ report, onChanged }) => {
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const { toast } = useToast();
  const wallet = publicKey?.toBase58();

  const [busy, setBusy] = useState<'mint' | 'burn' | 'meta' | null>(null);
  const [mintAmount, setMintAmount] = useState('');
  const [mintTo, setMintTo] = useState('');
  const [burnAmount, setBurnAmount] = useState('');
  const [meta, setMeta] = useState({
    name: report.metadata?.name ?? '',
    symbol: report.metadata?.symbol ?? '',
    uri: report.metadata?.uri ?? '',
  });

  if (!publicKey || !wallet) return null;

  const canMint = report.mintAuthority === wallet;
  const canEditMeta = Boolean(report.metadata?.isMutable && report.metadata.updateAuthority === wallet);

  const run = async (kind: 'mint' | 'burn' | 'meta', title: string, action: () => Promise<string>) => {
    setBusy(kind);
    try {
      await action();
      toast({ title, description: 'Confirmed on-chain.', variant: 'success' });
      if (kind === 'mint') setMintAmount('');
      if (kind === 'burn') setBurnAmount('');
      onChanged();
    } catch (err) {
      toast({ title: 'Failed', description: reason(err), variant: 'destructive' });
    } finally {
      setBusy(null);
    }
  };

  const metaProblem = validateMetadataEdit(meta);

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-lg">Manage this token</h3>

      {canMint && (
        <Card title="Mint more tokens" note="You still hold the mint authority, so you can create new supply. Holders may see this as a risk until it is revoked.">
          <div className="grid sm:grid-cols-2 gap-2">
            <Input value={mintAmount} onChange={(e) => setMintAmount(e.target.value)} placeholder="Amount" aria-label="Amount to mint" inputMode="decimal" />
            <Input value={mintTo} onChange={(e) => setMintTo(e.target.value)} placeholder="Send to (blank = your wallet)" aria-label="Recipient" className="font-mono text-xs" />
          </div>
          <Button
            disabled={!mintAmount.trim() || busy !== null}
            onClick={() => run('mint', 'Tokens minted', () => mintMoreTokens(connection, publicKey, sendTransaction, report.mint, mintAmount, mintTo))}
          >
            {busy === 'mint' && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Mint
          </Button>
        </Card>
      )}

      <Card title="Burn your tokens" note="Permanently destroys tokens from your wallet and lowers the total supply. This cannot be undone.">
        <div className="flex gap-2">
          <Input value={burnAmount} onChange={(e) => setBurnAmount(e.target.value)} placeholder="Amount to burn" aria-label="Amount to burn" inputMode="decimal" />
          <Button
            variant="destructive"
            disabled={!burnAmount.trim() || busy !== null}
            onClick={() => {
              if (window.confirm(`Burn ${burnAmount} tokens permanently? This cannot be undone.`)) {
                void run('burn', 'Tokens burned', () => burnTokens(connection, publicKey, sendTransaction, report.mint, burnAmount));
              }
            }}
          >
            {busy === 'burn' && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Burn
          </Button>
        </div>
      </Card>

      {canEditMeta && (
        <Card title="Edit name, symbol and link" note="Possible only while metadata is unlocked. Locking it later (revoke update authority) is permanent.">
          <div className="grid sm:grid-cols-2 gap-2">
            <Input value={meta.name} onChange={(e) => setMeta({ ...meta, name: e.target.value })} placeholder="Name" aria-label="Name" />
            <Input value={meta.symbol} onChange={(e) => setMeta({ ...meta, symbol: e.target.value })} placeholder="Symbol" aria-label="Symbol" />
            <Input value={meta.uri} onChange={(e) => setMeta({ ...meta, uri: e.target.value })} placeholder="Metadata link (https:// or ipfs://)" aria-label="Metadata link" className="sm:col-span-2 font-mono text-xs" />
          </div>
          {metaProblem && <p className="text-sm text-destructive" role="alert">{metaProblem}</p>}
          <Button
            disabled={Boolean(metaProblem) || busy !== null}
            onClick={() => run('meta', 'Metadata updated', () => updateTokenMetadata(connection, publicKey, sendTransaction, report.mint, meta))}
          >
            {busy === 'meta' && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Save changes
          </Button>
        </Card>
      )}
    </div>
  );
};

export default ManageToken;
