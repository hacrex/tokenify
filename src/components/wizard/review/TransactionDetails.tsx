import React from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { PROGRAM_ID as METADATA_PROGRAM_ID } from '@metaplex-foundation/mpl-token-metadata';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { TokenParams } from '@/types/token';
import ExplainButton from '@/components/ExplainButton';
import { toCreateFacts } from '@/utils/explain';
import { FEE_RECEIVER, getFeeBreakdown } from '@/utils/token/feeCalculation';
import {
  PRIORITY_PRESETS,
  PriorityLevel,
  estimatePriorityFeeSol,
} from '@/utils/token/priorityFee';

interface TransactionDetailsProps {
  tokenParams: TokenParams;
  updateTokenParams: (params: Partial<TokenParams>) => void;
}

const short = (address: string) => `${address.slice(0, 4)}...${address.slice(-4)}`;

const TransactionDetails: React.FC<TransactionDetailsProps> = ({ tokenParams, updateTokenParams }) => {
  const { publicKey } = useWallet();
  const fees = getFeeBreakdown(tokenParams.authorities);
  const level: PriorityLevel = tokenParams.priorityFee ?? 'none';
  const priorityLines = estimatePriorityFeeSol(level);

  const accounts: { label: string; address: string; note: string }[] = [
    {
      label: 'Your wallet',
      address: publicKey?.toBase58() ?? 'Not connected',
      note: 'Pays all costs and receives the supply',
    },
    ...(fees.totalLamports > 0
      ? [{ label: 'MemeByte fee wallet', address: FEE_RECEIVER.toBase58(), note: `Receives ${fees.totalSol.toFixed(1)} SOL` }]
      : []),
    { label: 'Token program', address: TOKEN_PROGRAM_ID.toBase58(), note: 'Creates the token and your token account' },
    { label: 'Metadata program', address: METADATA_PROGRAM_ID.toBase58(), note: 'Stores name, symbol and logo link' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h3 className="font-medium mb-2">Network speed (priority fee)</h3>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(PRIORITY_PRESETS) as PriorityLevel[]).map((key) => {
            const preset = PRIORITY_PRESETS[key];
            const selected = key === level;
            return (
              <button
                key={key}
                type="button"
                onClick={() => updateTokenParams({ priorityFee: key })}
                aria-pressed={selected}
                className={`rounded-lg border p-3 text-left text-sm transition-colors ${
                  selected ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted/40'
                }`}
              >
                <span className="block font-medium">{preset.label}</span>
                <span className="block text-xs text-muted-foreground">
                  {key === 'none' ? '0 SOL' : `~${estimatePriorityFeeSol(key).toFixed(5)} SOL`}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {PRIORITY_PRESETS[level].hint}
          {level !== 'none' && ` Estimated tip: ${priorityLines.toFixed(5)} SOL (the exact amount depends on compute used).`}
        </p>
      </div>

      <div>
        <h3 className="font-medium mb-2">Accounts this transaction touches</h3>
        <ul className="space-y-1 text-sm">
          {accounts.map((account) => (
            <li key={account.label} className="flex flex-col sm:flex-row sm:justify-between gap-0.5">
              <span>
                {account.label}{' '}
                <span className="text-xs text-muted-foreground">({account.note})</span>
              </span>
              <span className="font-mono text-xs break-all" title={account.address}>
                {account.address.length > 20 ? short(account.address) : account.address}
              </span>
            </li>
          ))}
          <li className="flex flex-col sm:flex-row sm:justify-between gap-0.5">
            <span>
              New token mint <span className="text-xs text-muted-foreground">(created fresh when you approve)</span>
            </span>
            <span className="text-xs text-muted-foreground">address shown after creation</span>
          </li>
        </ul>
        <div className="mt-3">
          <ExplainButton getFacts={() => toCreateFacts(tokenParams)} label="Explain this transaction" />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Before your wallet opens, the transaction is dry-run on the network. If it would fail, you are told
          here and nothing is sent.
        </p>
      </div>
    </div>
  );
};

export default TransactionDetails;
