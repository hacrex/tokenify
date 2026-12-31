import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, TriangleAlert } from 'lucide-react';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import Tilt from '@/components/Tilt';
import { percent, type PublicStats } from '@/server/stats';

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

const TOOLS = [
  { to: '/create', name: 'Create a Solana token', note: 'Classic or Token-2022', cost: 'Network fees' },
  { to: '/evm', name: 'Create an EVM token', note: 'Ethereum, Base, BNB, Polygon, Arbitrum', cost: 'Network gas' },
  { to: '/token', name: 'Check a token', note: 'Authorities, holders, plain-English flags', cost: 'Free' },
  { to: '/wallet-scan', name: 'Scan a wallet', note: 'Reclaim rent, spot risky tokens', cost: 'Free' },
  { to: '/lp-check', name: 'Check liquidity', note: 'See who can pull the pool', cost: 'Free' },
  { to: '/airdrop', name: 'Airdrop', note: 'Send to hundreds of wallets', cost: 'Network fees' },
  { to: '/snapshot', name: 'Holder snapshot', note: 'Export holders as CSV', cost: 'Free' },
];

const NETWORKS = ['Solana', 'Ethereum', 'Base', 'BNB Chain', 'Polygon', 'Arbitrum'];

const STEPS = [
  'Connect your wallet.',
  'Enter the name, symbol, supply and logo.',
  'Choose which powers to keep. One flat 0.15 SOL fee covers any number of revocations on Solana. Keeping everything is free.',
  'Approve one transaction.',
];

const FAQ = [
  {
    q: 'Do I need to code?',
    a: 'No. You fill in a form and approve a transaction in your wallet. The token is a standard Solana SPL token, the same kind every major token uses.',
  },
  {
    q: 'What does it cost?',
    a: 'Network fees and the rent for the new accounts, paid to Solana. MemeByte adds one flat 0.15 SOL fee if you revoke any authority, however many. Keeping them all is free. The checking tools are free.',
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
  <div className="glass rounded-2xl p-5 md:p-6" aria-hidden style={{ transform: 'perspective(1200px) rotateY(-6deg) rotateX(2deg)' }}>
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
            <span>Revoke authorities</span><span className="font-semibold text-primary">0.15 SOL flat</span>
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

/** Real counts when the backend is configured and at least one token exists; otherwise null and the page keeps the static strip */
const useLiveStats = (): PublicStats | null => {
  const [stats, setStats] = useState<PublicStats | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch('/.netlify/functions/stats')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d && Number.isInteger(d.tokens) && d.tokens > 0) setStats(d);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);
  return stats;
};

const Index: React.FC = () => {
  const live = useLiveStats();
  const stats = live
    ? [
        { n: live.tokens.toLocaleString(), label: 'tokens created on mainnet' },
        { n: `${percent(live.mintRevoked, live.tokens) ?? 0}%`, label: 'gave up mint authority' },
        STATS[1],
        STATS[3],
      ]
    : STATS;
  return (
  <Layout>
    <section className="mx-auto max-w-6xl px-4 pb-10 pt-14 text-center md:px-6 md:pt-24">
      <h1 className="mx-auto max-w-4xl font-display text-5xl font-black leading-[0.98] tracking-[-0.035em] md:text-8xl">
        Launch a token. Prove it is safe.
      </h1>
      <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground md:text-xl">
        Create the token without code, give up the powers buyers worry about, and share a safety report anyone can verify on-chain.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild size="lg">
          <Link to="/create">Create a token</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link to="/token">Check a token</Link>
        </Button>
      </div>

      <div className="mx-auto mt-14 max-w-4xl [perspective:1400px] md:mt-20">
        <Tilt max={7} className="relative mx-auto h-[27rem] w-full text-left md:h-[32rem]">
          <div aria-hidden className="orb absolute hidden sm:block left-[2%] top-[12%] h-28 w-28 md:h-40 md:w-40" style={{ transform: 'translateZ(-90px)' }} />
          <div aria-hidden className="orb absolute hidden sm:block bottom-[6%] right-[4%] h-24 w-24 md:h-36 md:w-36" style={{ transform: 'translateZ(-60px)', ['--orb-a' as string]: '268 90% 74%', ['--orb-b' as string]: '286 80% 50%' }} />
          <div className="absolute inset-x-0 top-6 mx-auto max-w-md" style={{ transform: 'translateZ(0)' }}>
            <Report />
          </div>
          <div className="glass absolute left-0 top-[14%] hidden items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold sm:flex" style={{ transform: 'translateZ(90px)' }}>
            <Check className="h-4 w-4 text-success" aria-hidden /> Mint revoked
          </div>
          <div className="glass absolute right-0 top-[40%] hidden items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold sm:flex" style={{ transform: 'translateZ(130px)' }}>
            <Check className="h-4 w-4 text-success" aria-hidden /> Liquidity burned
          </div>
          <div className="glass absolute bottom-[8%] left-[6%] hidden items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold sm:flex" style={{ transform: 'translateZ(60px)' }}>
            <TriangleAlert className="h-4 w-4 text-warning" aria-hidden /> Top 10 hold 61%
          </div>
        </Tilt>
      </div>
    </section>

    <section className="mx-auto max-w-6xl px-4 md:px-6">
      <dl className="glass grid grid-cols-2 gap-6 rounded-3xl px-6 py-8 md:grid-cols-4">
        {stats.map((st) => (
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

    <nav aria-label="Sections" className="sticky top-16 z-30 border-b border-white/30 bg-background/55 backdrop-blur-xl backdrop-saturate-150 dark:border-white/10">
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
      <h2 className="font-display text-3xl font-black md:text-5xl">All tools</h2>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map((t) => (
          <li key={t.to}>
            <Link to={t.to} className="glass flex h-full flex-col justify-between gap-6 rounded-2xl p-5 transition-transform hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span>
                <span className="block font-display text-lg font-extrabold">{t.name}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{t.note}</span>
              </span>
              <span className="text-sm font-semibold text-primary">{t.cost}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>

    <section className="mx-auto max-w-6xl px-4 pb-14 md:px-6 md:pb-20">
      <h2 className="font-display text-3xl font-black md:text-4xl">One creator, six networks</h2>
      <ul className="mt-6 flex flex-wrap gap-3">
        {NETWORKS.map((nw) => (
          <li key={nw} className="glass rounded-full px-5 py-2 font-medium">{nw}</li>
        ))}
      </ul>
    </section>

    <section className="mx-auto max-w-6xl px-4 md:px-6">
      <div className="glass grid gap-10 rounded-3xl px-6 py-12 md:px-10 md:py-16 lg:grid-cols-[1fr_1.2fr]">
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
};

export default Index;
