// Pure logic for the launch guide: which steps are done, given what the chain says about a token.

export interface LaunchFacts {
  /** null = revoked */
  mintAuthority: string | null;
  freezeAuthority: string | null;
}

export type StepStatus = 'done' | 'todo' | 'optional';

export interface LaunchStep {
  id: 'create' | 'lock' | 'pool' | 'prove' | 'airdrop' | 'share';
  title: string;
  detail: string;
  status: StepStatus;
}

export const buildLaunchSteps = (facts: LaunchFacts | null): LaunchStep[] => {
  const created = facts !== null;
  const locked = created && facts.mintAuthority === null && facts.freezeAuthority === null;
  return [
    {
      id: 'create',
      title: 'Create the token',
      detail: created ? 'Your token exists on-chain.' : 'Create it first, or paste an existing token address above.',
      status: created ? 'done' : 'todo',
    },
    {
      id: 'lock',
      title: 'Give up the powers buyers worry about',
      detail: locked
        ? 'Mint and freeze authority are both revoked.'
        : 'Revoke mint and freeze authority. One flat fee covers everything you pick.',
      status: locked ? 'done' : 'todo',
    },
    {
      id: 'pool',
      title: 'Add liquidity',
      detail: 'Create a pool on Raydium so people can trade. We cannot see this step from here, so tick it off yourself.',
      status: 'todo',
    },
    {
      id: 'prove',
      title: 'Show that liquidity is locked or burned',
      detail: 'Paste your LP token address into the liquidity check and share the result.',
      status: 'todo',
    },
    {
      id: 'airdrop',
      title: 'Reward your first holders',
      detail: 'Send tokens to a list of wallets in a few approvals.',
      status: 'optional',
    },
    {
      id: 'share',
      title: 'Share the safety report',
      detail: 'One link anyone can open to run the same on-chain checks.',
      status: created ? 'todo' : 'optional',
    },
  ];
};

export const MINT = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
