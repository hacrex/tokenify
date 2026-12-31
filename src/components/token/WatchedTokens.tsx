import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useConnection } from '@solana/wallet-adapter-react';
import { TriangleAlert, X } from 'lucide-react';
import { inspectToken } from '@/utils/token/inspectToken';
import { authorityChanges, readWatchlist, removeWatch, WatchedToken } from '@/utils/watchlist';

const Item: React.FC<{ token: WatchedToken; onRemove: () => void }> = ({ token, onRemove }) => {
  const { connection } = useConnection();
  const { data, isFetching, error } = useQuery({
    queryKey: ['watch', token.mint],
    queryFn: () => inspectToken(connection, token.mint),
    retry: false,
    staleTime: 60_000,
  });
  const changes = data ? authorityChanges(token, data) : [];

  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3">
      <Link to={`/token/${token.mint}`} className="min-w-0 hover:underline">
        <span className="block truncate font-medium">{token.label}</span>
        <span className="block font-mono text-xs text-muted-foreground">{token.mint.slice(0, 4)}...{token.mint.slice(-4)}</span>
      </Link>
      <span className="flex items-center gap-3 text-sm">
        {isFetching && <span className="text-muted-foreground">Checking...</span>}
        {error && <span className="text-muted-foreground">Could not check</span>}
        {data && changes.length === 0 && <span className="text-success">No change</span>}
        {changes.length > 0 && (
          <span className="flex items-center gap-1 text-warning" role="status">
            <TriangleAlert className="h-4 w-4" aria-hidden /> {changes.join(', ')}
          </span>
        )}
        <button onClick={onRemove} aria-label={`Stop watching ${token.label}`} className="rounded p-1 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <X className="h-4 w-4" />
        </button>
      </span>
    </li>
  );
};

const WatchedTokens: React.FC = () => {
  const [list, setList] = useState<WatchedToken[]>(() => readWatchlist());
  return (
    <section>
      <h2 className="mb-2 font-semibold">Watching</h2>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nothing watched yet. Open a token on <Link to="/token" className="text-primary underline underline-offset-2">Token safety</Link> and choose Watch this token. Checks run when you open this page, in this browser.
        </p>
      ) : (
        <ul className="glass divide-y divide-border overflow-hidden rounded-2xl">
          {list.map((t) => (
            <Item key={t.mint} token={t} onRemove={() => setList(removeWatch(t.mint))} />
          ))}
        </ul>
      )}
    </section>
  );
};

export default WatchedTokens;
