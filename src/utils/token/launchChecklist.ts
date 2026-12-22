import type { TokenReport } from './inspectToken';

export interface ChecklistItem {
  id: string;
  title: string;
  detail: string;
  /** true/false for items read from the chain, null for items only the creator can confirm */
  done: boolean | null;
  /** how to fix it, when the fix lives in this app */
  fix?: 'revoke-mint' | 'revoke-freeze' | 'revoke-update';
}

export const MANUAL_ITEMS: { id: string; title: string; detail: string }[] = [
  { id: 'liquidity', title: 'Add liquidity', detail: 'Without a liquidity pool nobody can trade. Use a DEX you trust and start with an amount you can afford to lose.' },
  { id: 'lp-lock', title: 'Lock or burn the liquidity tokens', detail: 'Holders worry that the pool can be removed. Locking or burning the LP tokens removes that risk. Say clearly what you did.' },
  { id: 'links', title: 'Publish your website and social links', detail: 'A token with no public presence looks abandoned. Link them in your metadata so wallets can show them.' },
  { id: 'test-trade', title: 'Test a small buy and a small sell', detail: 'Do it from a different wallet before announcing, so you know trading works.' },
];

const RISKY_EXTENSIONS = ['PermanentDelegate', 'TransferHook', 'DefaultAccountState', 'TransferFeeConfig'];

/** Items the chain can answer. Pure, so it can be tested without a network. */
export function onChainChecklist(report: TokenReport): ChecklistItem[] {
  const items: ChecklistItem[] = [
    {
      id: 'mint-revoked',
      title: 'Mint authority given up',
      detail: report.mintAuthority
        ? 'You (or someone) can still create unlimited new supply. Buyers treat this as a major risk.'
        : 'Nobody can create more supply.',
      done: report.mintAuthority === null,
      fix: report.mintAuthority ? 'revoke-mint' : undefined,
    },
    {
      id: 'freeze-revoked',
      title: 'Freeze authority given up',
      detail: report.freezeAuthority
        ? 'Holders\' tokens can still be frozen. Buyers treat this as a major risk.'
        : 'Nobody can freeze holders\' tokens.',
      done: report.freezeAuthority === null,
      fix: report.freezeAuthority ? 'revoke-freeze' : undefined,
    },
    {
      id: 'metadata',
      title: 'Name, symbol and image are set',
      detail: report.metadata
        ? report.metadata.uri
          ? 'Metadata with an image link was found.'
          : 'Metadata exists but has no link, so wallets may show no image.'
        : 'No metadata found, so wallets will show an unnamed token.',
      done: Boolean(report.metadata?.uri),
    },
    {
      id: 'metadata-locked',
      title: 'Metadata locked (optional)',
      detail: report.metadata
        ? report.metadata.isMutable
          ? 'You can still change the name and image. Lock it once you are sure, so nobody can swap the image later.'
          : 'Metadata can no longer be changed.'
        : 'Not applicable without metadata.',
      done: report.metadata ? !report.metadata.isMutable : null,
      fix: report.metadata?.isMutable ? 'revoke-update' : undefined,
    },
  ];

  if (report.topHolders.length > 0) {
    const concentrated = report.top1Percent > 20;
    items.push({
      id: 'distribution',
      title: 'No single wallet holds more than 20%',
      detail: concentrated
        ? `The largest holder has ${report.top1Percent.toFixed(1)}%. If that is a liquidity pool or your own wallet, explain it publicly.`
        : `The largest holder has ${report.top1Percent.toFixed(1)}%.`,
      done: !concentrated,
    });
  }

  const risky = report.extensions.filter((e) => RISKY_EXTENSIONS.includes(e));
  if (risky.length > 0) {
    items.push({
      id: 'extensions',
      title: 'Special features are explained to buyers',
      detail: `This token uses ${risky.join(', ')}. Safety checkers flag these, so tell buyers exactly what they do.`,
      done: null,
    });
  }
  return items;
}

export const progress = (items: ChecklistItem[], manualDone: Record<string, boolean>) => {
  const all = [...items.map((i) => i.done), ...MANUAL_ITEMS.map((m) => manualDone[m.id] === true)];
  const countable = all.filter((d) => d !== null);
  return { done: countable.filter(Boolean).length, total: countable.length };
};
