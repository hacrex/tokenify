import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useConnection } from '@solana/wallet-adapter-react';
import { Download, Loader2, Send } from 'lucide-react';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { getNetworkDisplayName } from '@/utils/network';
import { formatRaw, parseAmount } from '@/utils/airdrop/parseRecipients';
import { HolderSnapshot, snapshotTokenHolders } from '@/utils/snapshot/holders';
import { holdersToAirdropCsv, holdersToCsv } from '@/utils/snapshot/export';
import {
  MAX_NFT_MINTS,
  NftSnapshot,
  countByOwner,
  parseMintList,
  snapshotNftOwners,
} from '@/utils/snapshot/nft';

const short = (value: string) => `${value.slice(0, 4)}...${value.slice(-4)}`;

const download = (name: string, content: string) => {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
};

const Snapshot: React.FC = () => {
  const { connection } = useConnection();
  const { toast } = useToast();
  const navigate = useNavigate();
  const network = getNetworkDisplayName();
  const [tab, setTab] = useState<'token' | 'nft'>('token');

  // Token holders
  const [mint, setMint] = useState('');
  const [minBalance, setMinBalance] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<HolderSnapshot | null>(null);
  const [airdropMode, setAirdropMode] = useState<'equal' | 'proportional'>('equal');
  const [airdropValue, setAirdropValue] = useState('');

  // NFT owners
  const [mintList, setMintList] = useState('');
  const [nft, setNft] = useState<NftSnapshot | null>(null);
  const [nftError, setNftError] = useState<string | null>(null);

  const takeTokenSnapshot = async () => {
    setBusy(true);
    setError(null);
    setSnapshot(null);
    try {
      // Minimum is entered in whole tokens, converted using the token's real decimals
      let minRaw = BigInt(1);
      const probe = await snapshotTokenHolders(connection, mint, BigInt(1));
      if (minBalance.trim()) {
        const parsedMin = parseAmount(minBalance.trim(), probe.decimals);
        if ('error' in parsedMin) throw new Error(`Minimum balance: ${parsedMin.error}`);
        minRaw = parsedMin.raw;
      }
      const filtered = probe.holders.filter((h) => h.raw >= minRaw);
      setSnapshot({ ...probe, holders: filtered });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Snapshot failed.');
    } finally {
      setBusy(false);
    }
  };

  const toAirdrop = () => {
    if (!snapshot) return;
    try {
      const { csv, rows } = holdersToAirdropCsv(
        snapshot.holders,
        airdropMode === 'equal' ? { kind: 'equal', amount: airdropValue.trim() } : { kind: 'proportional', pool: airdropValue.trim() }
      );
      if (airdropMode === 'equal' && !/^\d+(\.\d+)?$/.test(airdropValue.trim())) throw new Error('Enter a valid amount.');
      if (rows === 0) throw new Error('Nobody would receive anything with these settings.');
      navigate('/airdrop', { state: { csv } });
    } catch (err) {
      toast({ title: 'Cannot build the list', description: err instanceof Error ? err.message : 'Check the amount.', variant: 'destructive' });
    }
  };

  const takeNftSnapshot = async () => {
    setBusy(true);
    setNftError(null);
    setNft(null);
    try {
      const { mints, invalid } = parseMintList(mintList);
      if (invalid.length) throw new Error(`Not valid addresses: ${invalid.slice(0, 3).join(', ')}${invalid.length > 3 ? '...' : ''}`);
      if (mints.length === 0) throw new Error('Paste at least one NFT mint address.');
      if (mints.length > MAX_NFT_MINTS) throw new Error(`Maximum ${MAX_NFT_MINTS} NFTs per snapshot.`);
      setNft(await snapshotNftOwners(connection, mints));
    } catch (err) {
      setNftError(err instanceof Error ? err.message : 'Snapshot failed.');
    } finally {
      setBusy(false);
    }
  };

  const total = snapshot?.holders.reduce((s, h) => s + h.raw, BigInt(0)) ?? BigInt(0);

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-3xl">
        <h1 className="text-2xl md:text-4xl font-bold mb-2 text-gradient text-center">Holder Snapshot</h1>
        <p className="text-muted-foreground text-center mb-6">
          Export who holds a token or NFTs on {network}. No wallet needed. Use the result for airdrops.
        </p>

        <div className="flex gap-2 mb-6 justify-center">
          <Button variant={tab === 'token' ? 'default' : 'outline'} onClick={() => setTab('token')}>Token holders</Button>
          <Button variant={tab === 'nft' ? 'default' : 'outline'} onClick={() => setTab('nft')}>NFT owners</Button>
        </div>

        {tab === 'token' && (
          <div className="space-y-5">
            <div className="bg-card border border-border rounded-xl p-5 space-y-3">
              <Input value={mint} onChange={(e) => setMint(e.target.value)} placeholder="Token mint address" aria-label="Token mint address" className="font-mono text-sm" />
              <Input value={minBalance} onChange={(e) => setMinBalance(e.target.value)} placeholder="Minimum balance (optional, in tokens)" aria-label="Minimum balance" />
              <Button onClick={takeTokenSnapshot} disabled={!mint.trim() || busy} className="w-full">
                {busy ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Reading holders...</> : 'Take snapshot'}
              </Button>
              {error && <p className="text-sm text-red-500" role="alert">{error}</p>}
            </div>

            {snapshot && (
              <div className="bg-card border border-border rounded-xl p-5 space-y-4">
                <div className="text-sm">
                  <p className="font-medium">{snapshot.holders.length.toLocaleString()} holders</p>
                  <p className="text-muted-foreground">
                    Total held {formatRaw(total, snapshot.decimals)} | slot {snapshot.slot.toLocaleString()} | {new Date(snapshot.takenAt).toLocaleString()}
                    {snapshot.emptyAccounts > 0 && ` | ${snapshot.emptyAccounts.toLocaleString()} empty accounts left out`}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Exchanges, liquidity pools and program accounts appear as holders too. Remove them from the list before an airdrop if they should not be paid.
                  </p>
                </div>
                <ul className="text-xs font-mono space-y-0.5 max-h-56 overflow-auto">
                  {snapshot.holders.slice(0, 50).map((h) => (
                    <li key={h.owner} className="flex justify-between gap-2">
                      <span title={h.owner}>{short(h.owner)}</span>
                      <span>{formatRaw(h.raw, snapshot.decimals)}</span>
                    </li>
                  ))}
                </ul>
                {snapshot.holders.length > 50 && <p className="text-xs text-muted-foreground">Showing the top 50. The download has everyone.</p>}
                <Button variant="outline" onClick={() => download(`holders-${short(snapshot.mint)}.csv`, holdersToCsv(snapshot.holders, snapshot.decimals))}>
                  <Download className="w-4 h-4 mr-2" /> Download CSV
                </Button>

                <div className="border-t border-border pt-4 space-y-2">
                  <p className="font-medium text-sm">Send an airdrop to these holders</p>
                  <div className="flex gap-2">
                    <Button size="sm" variant={airdropMode === 'equal' ? 'default' : 'outline'} onClick={() => setAirdropMode('equal')}>Same amount each</Button>
                    <Button size="sm" variant={airdropMode === 'proportional' ? 'default' : 'outline'} onClick={() => setAirdropMode('proportional')}>Split by balance</Button>
                  </div>
                  <Input
                    value={airdropValue}
                    onChange={(e) => setAirdropValue(e.target.value)}
                    placeholder={airdropMode === 'equal' ? 'Amount per holder' : 'Total pool to split'}
                    aria-label="Airdrop amount"
                  />
                  <Button onClick={toAirdrop} disabled={!airdropValue.trim()}>
                    <Send className="w-4 h-4 mr-2" /> Open in Airdrop tool
                  </Button>
                  <p className="text-xs text-muted-foreground">You review and edit the list there before anything is sent.</p>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'nft' && (
          <div className="space-y-5">
            <div className="bg-card border border-border rounded-xl p-5 space-y-3">
              <Textarea value={mintList} onChange={(e) => setMintList(e.target.value)} rows={7} className="font-mono text-xs" aria-label="NFT mint addresses" placeholder={`Paste NFT mint addresses, one per line (up to ${MAX_NFT_MINTS}).`} />
              <p className="text-xs text-muted-foreground">
                Paste the mint list of your collection (your minting tool or marketplace can export it). Owners are read directly from the chain.
              </p>
              <Button onClick={takeNftSnapshot} disabled={!mintList.trim() || busy} className="w-full">
                {busy ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Looking up owners...</> : 'Find owners'}
              </Button>
              {nftError && <p className="text-sm text-red-500" role="alert">{nftError}</p>}
            </div>

            {nft && (
              <div className="bg-card border border-border rounded-xl p-5 space-y-3 text-sm">
                <p className="font-medium">
                  {nft.holders.length} NFTs held by {countByOwner(nft.holders).length} owners
                  {nft.failed.length > 0 && `, ${nft.failed.length} could not be read`}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={() => download('nft-owners.csv', ['mint,owner', ...nft.holders.map((h) => `${h.mint},${h.owner}`)].join('\n') + '\n')}>
                    <Download className="w-4 h-4 mr-2" /> NFT to owner CSV
                  </Button>
                  <Button variant="outline" onClick={() => download('nft-holders.csv', ['owner,nft_count', ...countByOwner(nft.holders).map((o) => `${o.owner},${o.count}`)].join('\n') + '\n')}>
                    <Download className="w-4 h-4 mr-2" /> Owners CSV
                  </Button>
                </div>
                {nft.failed.length > 0 && (
                  <details>
                    <summary className="cursor-pointer text-muted-foreground">Failed lookups</summary>
                    <ul className="text-xs mt-2 space-y-0.5">{nft.failed.slice(0, 30).map((f) => <li key={f.mint}>{short(f.mint)}: {f.reason}</li>)}</ul>
                  </details>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Snapshot;
