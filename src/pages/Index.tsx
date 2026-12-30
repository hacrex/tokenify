import React from 'react';
import { Link } from 'react-router-dom';
import { Check, TriangleAlert } from 'lucide-react';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import Coin from '@/components/coin/Coin';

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

const NETWORKS = [
  { sym: 'SOL', name: 'Solana' },
  { sym: 'ETH', name: 'Ethereum' },
  { sym: 'BASE', name: 'Base' },
  { sym: 'BNB', name: 'BNB Chain' },
  { sym: 'POL', name: 'Polygon' },
  { sym: 'ARB', name: 'Arbitrum' },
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
    <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-14 pt-10 md:px-6 md:pb-24 md:pt-16 lg:grid-cols-[1.05fr_1fr] lg:items-center">
      <div>
        <h1 className="font-display text-5xl font-black leading-[0.96] tracking-[-0.03em] md:text-7xl">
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

      <div className="mx-auto w-full max-w-md">
        <div className="relative h-[17rem] w-full sm:h-[19rem]" aria-hidden>
          <Coin sym="BTC" size={84} lean={-18} blur={1.5} className="absolute left-0 top-4" />
          <Coin sym="ETH" size={72} lean={16} blur={1} className="absolute right-4 top-0" />
          <Coin sym="BNB" size={60} lean={-14} blur={1.5} className="absolute bottom-4 left-4 hidden sm:block" />
          <Coin sym="SOL" size={92} lean={12} className="absolute bottom-2 right-0 hidden sm:block" />
          <Coin sym="MEME" size={200} lean={-10} shadow interactive className="absolute left-1/2 top-4 -translate-x-1/2" />
        </div>
      <figure aria-label="Example safety report" className="glass relative mt-2 overflow-hidden rounded-2xl">
        <div className="tape h-2" aria-hidden />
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
      </div>
    </section>

    <section className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-24">
      <h2 className="font-display text-3xl font-black md:text-5xl">Everything for a launch</h2>
      <ul className="mt-8 grid gap-4 md:grid-cols-3">
        {TOOLS.map((t, i) => (
          <li key={t.to} className={i === 0 ? 'md:col-span-2' : ''}>
            <Link
              to={t.to}
              className="glass group flex h-full flex-col justify-between gap-6 rounded-2xl p-5 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:p-6"
            >
              <span>
                <span className="block font-display text-xl font-extrabold">{t.name}</span>
                <span className="mt-1 block text-muted-foreground">{t.note}</span>
              </span>
              <span className="text-sm font-semibold text-primary">{t.cost}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>

    <section className="mx-auto max-w-6xl px-4 pb-16 md:px-6 md:pb-24">
      <div className="glass grid gap-10 rounded-3xl p-6 md:p-10 lg:grid-cols-[1fr_1.2fr]">
        <h2 className="font-display text-3xl font-black md:text-4xl">Creating a token takes four steps</h2>
        <ol className="max-w-xl space-y-5">
          {STEPS.map((st, n) => (
            <li key={st} className="flex gap-4 text-lg">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-signal font-display text-sm font-black text-signal-foreground" aria-hidden>{n + 1}</span>
              <span>{st}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>

    <section className="mx-auto max-w-6xl px-4 pb-16 md:px-6 md:pb-24">
      <h2 className="font-display text-3xl font-black md:text-4xl">One creator, six networks</h2>
      <p className="mt-2 max-w-xl text-muted-foreground">Coin art is illustrative. Tickers are engraved, not official logos.</p>
      <ul className="mt-8 grid grid-cols-3 gap-6 sm:grid-cols-6">
        {NETWORKS.map((n) => (
          <li key={n.sym} className="flex flex-col items-center gap-3">
            <Coin sym={n.sym} size={72} lean={-10} shadow aria-hidden />
            <span className="text-sm font-medium">{n.name}</span>
          </li>
        ))}
      </ul>
    </section>

    <section className="mx-auto max-w-6xl px-4 pb-8 md:px-6">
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
  </Layout>
);

export default Index;
