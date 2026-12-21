import type { TokenReport } from '@/utils/token/inspectToken';
import type { TokenParams } from '@/types/token';
import { EXTENSION_NAMES, type ExplainFacts, type ExtensionName } from '@/server/explainInput';
import { getFeeBreakdown } from '@/utils/token/feeCalculation';
import { getNetworkFromEnv } from '@/utils/network';
import { isRevoked } from '@/utils/token/feeCalculation';

export function toRiskFacts(report: TokenReport): ExplainFacts {
  return {
    kind: 'token-risk',
    program: report.program,
    mintAuthorityActive: report.mintAuthority !== null,
    freezeAuthorityActive: report.freezeAuthority !== null,
    metadataMutable: report.metadata ? report.metadata.isMutable : null,
    extensions: report.extensions.filter((e): e is ExtensionName => (EXTENSION_NAMES as readonly string[]).includes(e)),
    top1Percent: report.topHolders.length ? Math.min(100, report.top1Percent) : null,
    top10Percent: report.topHolders.length ? Math.min(100, report.top10Percent) : null,
  };
}

export function toCreateFacts(params: TokenParams): ExplainFacts {
  const fee = params.standard === 'token2022' && params.transferFee?.basisPoints ? params.transferFee.basisPoints / 100 : null;
  return {
    kind: 'create-summary',
    standard: params.standard === 'token2022' ? 'token2022' : 'spl',
    network: getNetworkFromEnv(),
    decimals: params.decimals,
    revokeMint: isRevoked(params.authorities, 'mint'),
    revokeFreeze: isRevoked(params.authorities, 'freeze'),
    revokeUpdate: isRevoked(params.authorities, 'update'),
    transferFeePercent: fee,
    nonTransferable: Boolean(params.standard === 'token2022' && params.nonTransferable),
    platformFeeSol: getFeeBreakdown(params.authorities).totalSol,
    priority: params.priorityFee ?? 'none',
  };
}

export type ExplainOutcome = { ok: true; text: string } | { ok: false; message: string };

export async function requestExplanation(facts: ExplainFacts): Promise<ExplainOutcome> {
  try {
    const res = await fetch('/.netlify/functions/explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(facts),
    });
    const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
    if (res.ok && data.text) return { ok: true, text: data.text };
    if (res.status === 501) return { ok: false, message: 'Plain-language explanations are not switched on for this site yet.' };
    return { ok: false, message: data.error ?? 'Could not get an explanation right now.' };
  } catch {
    return { ok: false, message: 'Could not get an explanation right now.' };
  }
}
