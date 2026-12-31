import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, TriangleAlert } from 'lucide-react';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';

const REPORT = [
  { ok: true, title: 'Mint authority revoked', detail: 'No one can create more supply.' },
  { ok: true, title: 'Freeze authority revoked', detail: 'No one can freeze your wallet.' },
  { ok: true, title: 'Metadata locked', detail: 'Name and logo cannot change.' },
  { ok: false, title: 'Top 10 wallets hold 61%', detail: 'A few holders can move the price.' },
];

const STATS = [
  { n: '7', label: 'tools in one place' },
  { n: '6', label: 'networks supported' },
  { n: '3', label: 'free safety checks' },
  { n: '0', label: 'keys or tokens held by us' },
];

const SECTIONS = [
  { id: 'launch', tab: 'Launch', title: 'Launch a token in one transaction', body: 'Pick Solana (classic or Token-2022) or an EVM chain. Set name, symbol, supply and logo, choose which powers to keep, and approve once. The token and its fees succeed or fail together.', to: '/create', cta: 'Create a token' },
  { id: 'check', tab: 'Check', title: 'Check any token before you buy or list it', body: 'Read authorities, metadata, top holders and liquidity straight from the chain, with plain-English flags. Works on tokens made anywhere, and it is free.', to: '/token', cta: 'Check a token' },
  { id: 'wallet', tab: 'Wallet', title: 'Clean up your wallet', body: 'Find empty token accounts and reclaim their rent, and spot risky tokens that landed in your wallet. Rent goes back to you only.', to: '/wallet-scan', cta: 'Scan a wallet' },
  { id: 'grow', tab: 'Grow', title: 'Reward your holders', body: 'Export a holder snapshot as CSV, paste it into the airdrop tool, and send to hundreds of wallets in a few approvals.', to: '/airdrop', cta: 'Open airdrop' },
];

const NETWORKS = ['Solana', 'Ethereum', 'Base', 'BNB Chain', 'Polygon', 'Arbitrum'];

const STEPS = [
  'Connect your wallet.',
  'Enter the name, symbol, supply and logo.',
  'Choose which powers to keep. Revoking mint, freeze or metadata edits costs 0.1 SOL each on Solana.',
  'Approve one transaction.',
];

const FAQ = [
  {
    q: 'Do I need to code?',
    a: 'No. You fill in a form and approve a transaction in your wallet. The token is a standard Solana SPL token, the same kind every major token uses.',
  },
  {
    q: 'What does it cost?',
    a: 'Network fees and the rent for the new accounts, paid to Solana. MemeByte adds 0.1 SOL for each authority you choose to revoke. The checking tools are free.',
  },
  {
    q: 'Which wallets work?',
    a: 'Phantom and Solflare are built in. Other Solana wallets that support Wallet Standard, such as Backpack, show up automatically when installed.',
  },
  {
    q: 'Is a token made here safe to buy?',
    a: 'Not by itself. Revoking authorities removes some ways to cheat, but price, liquidity and who holds the supply still carry risk. The safety check shows these facts. It is not a guarantee or financial advice.',
  },
  {
    q: 'Who controls my token?',
    a: 'You do. The token and all authorities go to your wallet. MemeByte never holds your keys or your tokens.',
  },
];


const Report: React.FC = () => (
  <figure aria-label="Example safety report" className="glass overflow-hidden rounded-2xl">
    <div className="tape h-1.5" aria-hidden />
    <div className="p-5 md:p-6">
      <figcaption className="font-display text-lg font-extrabold">Safety report</figcaption>
      <p className="text-sm text-muted-foreground">Example. Every check is read from the chain.</p>
      <ul className="mt-4 divide-y divide-border">
        {REPORT.map((r) => (
          <li key={r.title} className="flex gap-3 py-3">
            {r.ok ? (
              <Check className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-label="Pass" />
            ) : (
              <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-label="Warning" />
            )}
            <div>
              <p className="font-medium">{r.title}</p>
              <p className="text-sm text-muted-foreground">{r.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  </figure>
);

const Row: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between gap-4 border-b border-border py-3 last:border-0">
    <span className="text-sm text-muted-foreground">{label}</span>
    <span className="font-medium">{value}</span>
  </div>
);

/** Static illustrations of each tool, built from the same components as the app */
const Mock: React.FC<{ id: string }> = ({ id }) => (
  <div className="glass rounded-2xl p-5 md:p-6" aria-hidden>
    {id === 'launch' && (
      <>
        <p className="font-display font-extrabold">New token</p>
        <div className="mt-3 grid gap-3">
          {[['Name', 'Pepe Moon'], ['Symbol', 'PMOON'], ['Supply', '1,000,000,000']].map(([l, v]) => (
            <div key={l}>
              <p className="mb-1 text-xs text-muted-foreground">{l}</p>
              <div className="rounded-md border border-input bg-foreground/5 px-3 py-2 text-sm">{v}</div>
            </div>
          ))}
          <div className="mt-1 flex items-center justify-between rounded-md bg-accent px-3 py-2 text-sm">
            <span>Revoke mint authority</span><span className="font-semibold text-primary">0.1 SOL</span>
          </div>
        </div>
      </>
    )}
    {id === 'check' && (
      <>
        <p className="font-display font-extrabold">Top holders</p>
        <div className="mt-2">
          <Row label="Wallet 1" value="28%" />
          <Row label="Wallet 2" value="11%" />
          <Row label="Wallet 3" value="8%" />
          <Row label="Liquidity pool" value="burned" />
        </div>
      </>
    )}
    {id === 'wallet' && (
      <>
        <p className="font-display font-extrabold">Reclaimable rent</p>
        <div className="mt-2">
          <Row label="Empty accounts" value="14" />
          <Row label="Returned to you" value="0.0286 SOL" />
          <Row label="Risky tokens flagged" value="2" />
        </div>
      </>
    )}
    {id === 'grow' && (
      <>
        <p className="font-display font-extrabold">Airdrop</p>
        <div className="mt-2">
          <Row label="Recipients" value="412" />
          <Row label="Per wallet" value="2,500" />
          <Row label="Approvals needed" value="21" />
        </div>
      </>
    )}
  </div>
);

const Index: React.FC = () => (
  <Layout>
    <section className="mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-14 md:px-6 md:pb-24 md:pt-24 lg:grid-cols-[1.1fr_1fr] lg:items-center">
      <div>
        <h1 className="font-display text-5xl font-black leading-[0.98] tracking-[-0.03em] md:text-7xl">
          Launch a token, then prove it is safe.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted-foreground">
          Create the token without code, give up the powers buyers worry about, and share a safety report anyone can verify on-chain.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/create">Create a token</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/token">Check a token</Link>
          </Button>
        </div>
      </div>
      <Report />
    </section>

    <section className="border-y border-border bg-card">
      <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-8 md:grid-cols-4 md:px-6">
        {STATS.map((st) => (
          <div key={st.label}>
            <dt className="sr-only">{st.label}</dt>
            <dd>
              <span className="block font-display text-4xl font-black text-primary">{st.n}</span>
              <span className="text-sm text-muted-foreground">{st.label}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>

    <nav aria-label="Sections" className="sticky top-16 z-30 border-b border-border bg-background/90 backdrop-blur">
      <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2 md:px-6">
        {SECTIONS.map((sec) => (
          <li key={sec.id}>
            <a href={`#${sec.id}`} className="block whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {sec.tab}
            </a>
          </li>
        ))}
      </ul>
    </nav>

    {SECTIONS.map((sec, n) => (
      <section key={sec.id} id={sec.id} className="mx-auto grid max-w-6xl scroll-mt-32 items-center gap-10 px-4 py-14 md:px-6 md:py-20 lg:grid-cols-2">
        <div className={n % 2 ? 'lg:order-2' : ''}>
          <h2 className="font-display text-3xl font-black md:text-4xl">{sec.title}</h2>
          <p className="mt-4 max-w-lg text-lg text-muted-foreground">{sec.body}</p>
          <Link to={sec.to} className="mt-6 inline-flex items-center gap-2 font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {sec.cta}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <Mock id={sec.id} />
      </section>
    ))}

    <section className="mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-20">
      <h2 className="font-display text-3xl font-black md:text-4xl">One creator, six networks</h2>
      <ul className="mt-6 flex flex-wrap gap-3">
        {NETWORKS.map((nw) => (
          <li key={nw} className="glass rounded-full px-5 py-2 font-medium">{nw}</li>
        ))}
      </ul>
    </section>

    <section className="border-y border-border bg-card">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:px-6 md:py-20 lg:grid-cols-[1fr_1.2fr]">
        <h2 className="font-display text-3xl font-black md:text-4xl">Creating a token takes four steps</h2>
        <ol className="max-w-xl space-y-5">
          {STEPS.map((st, n) => (
            <li key={st} className="flex gap-4 text-lg">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary font-display text-sm font-black text-primary-foreground" aria-hidden>{n + 1}</span>
              <span>{st}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>

    <section className="mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-20">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        <h2 className="font-display text-3xl font-black md:text-4xl">Questions</h2>
        <div className="glass max-w-2xl divide-y divide-border rounded-2xl px-5">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="cursor-pointer list-none font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="mr-2 inline-block transition-transform group-open:rotate-90" aria-hidden>›</span>
                {f.q}
              </summary>
              <p className="mt-2 pl-5 text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>

    <section className="mx-auto max-w-6xl px-4 pb-20 md:px-6">
      <div className="rounded-3xl bg-primary px-6 py-12 text-center text-primary-foreground md:py-16">
        <h2 className="font-display text-3xl font-black md:text-5xl">Ready to launch?</h2>
        <p className="mx-auto mt-3 max-w-md">Connect a wallet and create your token in a few minutes.</p>
        <Button asChild size="lg" variant="secondary" className="mt-6">
          <Link to="/create">Create a token</Link>
        </Button>
      </div>
    </section>
  </Layout>
);

export default Index;
