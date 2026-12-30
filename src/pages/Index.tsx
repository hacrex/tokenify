import React from 'react';
import { Link } from 'react-router-dom';
import { Check, TriangleAlert } from 'lucide-react';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';

const REPORT = [
  { ok: true, title: 'Mint authority revoked', detail: 'No one can create more supply.' },
  { ok: true, title: 'Freeze authority revoked', detail: 'No one can freeze your wallet.' },
  { ok: true, title: 'Metadata locked', detail: 'Name and logo cannot change.' },
  { ok: false, title: 'Top 10 wallets hold 61%', detail: 'A few holders can move the price.' },
];

const TOOLS = [
  { to: '/create', name: 'Create a Solana token', note: 'Classic or Token-2022, with transfer fee options', cost: 'Network fees' },
  { to: '/evm', name: 'Create an EVM token', note: 'Ethereum, Base, BNB, Polygon, Arbitrum', cost: 'Network gas' },
  { to: '/token', name: 'Check a token', note: 'Authorities, metadata, top holders, plain-English flags', cost: 'Free' },
  { to: '/wallet-scan', name: 'Scan a wallet', note: 'Reclaim rent from empty accounts, spot risky tokens', cost: 'Free' },
  { to: '/lp-check', name: 'Check liquidity', note: 'See who can pull the pool', cost: 'Free' },
  { to: '/airdrop', name: 'Airdrop', note: 'Paste a list, send to hundreds of wallets in few approvals', cost: 'Network fees' },
  { to: '/snapshot', name: 'Holder snapshot', note: 'Export holders as CSV, feed it to an airdrop', cost: 'Free' },
];

const STEPS = [
  'Connect your Solana wallet.',
  'Enter the name, symbol, supply and logo.',
  'Choose which powers to keep. Revoking mint, freeze or metadata edits costs 0.1 SOL each.',
  'Approve one transaction. The token and its fees succeed or fail together.',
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

const Index: React.FC = () => (
  <Layout>
    <section className="container mx-auto grid gap-12 px-4 py-14 md:px-6 md:py-24 lg:grid-cols-[1.15fr_1fr] lg:items-center">
      <div>
        <h1 className="font-display text-5xl font-extrabold leading-[0.98] md:text-7xl">
          Launch a Solana token, then prove it is safe.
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

      <figure aria-label="Example safety report" className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <div className="tape h-2" aria-hidden />
        <div className="p-5 md:p-6">
          <figcaption className="font-display text-lg font-bold">Safety report</figcaption>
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
    </section>

    <section className="border-t border-border">
      <div className="container mx-auto px-4 py-14 md:px-6 md:py-20">
        <h2 className="font-display text-3xl font-extrabold md:text-4xl">Everything for a launch</h2>
        <ul className="mt-8 divide-y divide-border border-y border-border">
          {TOOLS.map((t) => (
            <li key={t.to}>
              <Link to={t.to} className="grid gap-1 py-4 transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:grid-cols-[18rem_1fr_9rem] md:items-baseline md:gap-6 md:px-3">
                <span className="font-display text-lg font-bold">{t.name}</span>
                <span className="text-muted-foreground">{t.note}</span>
                <span className="text-sm font-medium md:text-right">{t.cost}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>

    <section className="border-t border-border bg-muted/50">
      <div className="container mx-auto grid gap-10 px-4 py-14 md:px-6 md:py-20 lg:grid-cols-[1fr_1.2fr]">
        <h2 className="font-display text-3xl font-extrabold md:text-4xl">Creating a token takes four steps</h2>
        <ol className="max-w-xl list-decimal space-y-4 pl-6 text-lg marker:font-bold">
          {STEPS.map((s) => (
            <li key={s} className="pl-2">{s}</li>
          ))}
        </ol>
      </div>
    </section>

    <section className="border-t border-border">
      <div className="container mx-auto grid gap-10 px-4 py-14 md:px-6 md:py-20 lg:grid-cols-[1fr_1.2fr]">
        <h2 className="font-display text-3xl font-extrabold md:text-4xl">Questions</h2>
        <div className="max-w-2xl divide-y divide-border border-y border-border">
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
  </Layout>
);

export default Index;
