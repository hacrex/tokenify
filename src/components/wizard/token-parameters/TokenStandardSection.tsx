import React, { useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { TokenParams } from '@/types/token';

interface Props {
  tokenParams: TokenParams;
  updateTokenParams: (params: Partial<TokenParams>) => void;
  errors: { transferFee?: string; maxFee?: string; extensions?: string };
}

const CARD = 'rounded-lg border p-4 text-left transition-colors';

const TokenStandardSection: React.FC<Props> = ({ tokenParams, updateTokenParams, errors }) => {
  const is2022 = tokenParams.standard === 'token2022';
  const fee = tokenParams.transferFee;
  const [percent, setPercent] = useState(fee?.basisPoints ? String(fee.basisPoints / 100) : '');

  const setFeePercent = (text: string) => {
    setPercent(text);
    const value = Number(text);
    const basisPoints = text.trim() && Number.isFinite(value) ? Math.round(value * 100) : 0;
    updateTokenParams({ transferFee: basisPoints ? { ...fee, basisPoints } : undefined });
  };

  const choose = (standard: 'spl' | 'token2022') => {
    if (standard === 'spl') {
      setPercent('');
      updateTokenParams({ standard, transferFee: undefined, nonTransferable: false });
    } else {
      updateTokenParams({ standard });
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Token Standard</h3>
      <div className="grid sm:grid-cols-2 gap-3">
        <button
          type="button"
          aria-pressed={!is2022}
          onClick={() => choose('spl')}
          className={`${CARD} ${!is2022 ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted/40'}`}
        >
          <span className="block font-medium">Classic SPL (recommended)</span>
          <span className="block text-sm text-muted-foreground">
            Works everywhere: wallets, DEXs, launch tools. Best for most meme coins.
          </span>
        </button>
        <button
          type="button"
          aria-pressed={is2022}
          onClick={() => choose('token2022')}
          className={`${CARD} ${is2022 ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted/40'}`}
        >
          <span className="block font-medium">Token-2022 (advanced)</span>
          <span className="block text-sm text-muted-foreground">
            Adds built-in features such as transfer fees. Some wallets and DEXs support it only partly.
          </span>
        </button>
      </div>

      {is2022 && (
        <div className="space-y-4 border border-border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">
            Name, symbol and logo link are stored on the token itself, so no separate metadata account is needed.
            Test your token on devnet and with the wallets and DEX you plan to use before launching.
          </p>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-medium">Transfer fee</p>
                <p className="text-sm text-muted-foreground">Takes a percentage of every transfer, collected by you.</p>
              </div>
              <Switch
                checked={Boolean(fee)}
                disabled={tokenParams.nonTransferable}
                onCheckedChange={(on) => {
                  if (on) setFeePercent(percent || '1');
                  else setFeePercent('');
                }}
                aria-label="Enable transfer fee"
              />
            </div>
            {fee && (
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm" htmlFor="fee-percent">Fee per transfer (%)</label>
                  <Input id="fee-percent" inputMode="decimal" value={percent} onChange={(e) => setFeePercent(e.target.value)} placeholder="1" />
                </div>
                <div>
                  <label className="text-sm" htmlFor="fee-max">Maximum fee per transfer (tokens, optional)</label>
                  <Input
                    id="fee-max"
                    inputMode="decimal"
                    value={fee.maxFee ?? ''}
                    onChange={(e) => updateTokenParams({ transferFee: { ...fee, maxFee: e.target.value } })}
                    placeholder="No cap"
                  />
                </div>
                <div className="sm:col-span-2 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">Lock the fee permanently</p>
                    <p className="text-xs text-muted-foreground">You can never change the fee later. Buyers trust this more.</p>
                  </div>
                  <Switch
                    checked={Boolean(fee.lockConfig)}
                    onCheckedChange={(lockConfig) => updateTokenParams({ transferFee: { ...fee, lockConfig } })}
                    aria-label="Lock transfer fee"
                  />
                </div>
                {Number(percent) > 5 && (
                  <p className="sm:col-span-2 text-sm text-warning">
                    A fee above 5% is a red flag for buyers, and safety checkers will warn about it.
                  </p>
                )}
                {(errors.transferFee || errors.maxFee) && (
                  <p className="sm:col-span-2 text-sm text-destructive" role="alert">{errors.transferFee || errors.maxFee}</p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-medium">Non-transferable (soulbound)</p>
              <p className="text-sm text-muted-foreground">Holders cannot send or trade it. For badges, points or access passes, not for trading.</p>
            </div>
            <Switch
              checked={Boolean(tokenParams.nonTransferable)}
              disabled={Boolean(fee)}
              onCheckedChange={(on) => updateTokenParams({ nonTransferable: on })}
              aria-label="Non-transferable"
            />
          </div>
          {errors.extensions && <p className="text-sm text-destructive" role="alert">{errors.extensions}</p>}
        </div>
      )}
    </div>
  );
};

export default TokenStandardSection;
