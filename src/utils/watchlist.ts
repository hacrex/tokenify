export interface WatchedToken {
  mint: string;
  label: string;
  /** authorities as seen when the token was added (null = revoked) */
  mintAuthority: string | null;
  freezeAuthority: string | null;
  addedAt: number;
}

const KEY = 'memebyte.watchlist';

export const readWatchlist = (): WatchedToken[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const write = (list: WatchedToken[]): void => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // storage blocked: the list only lasts for this visit
  }
};

export const isWatched = (mint: string): boolean => readWatchlist().some((t) => t.mint === mint);

export const addWatch = (token: Omit<WatchedToken, 'addedAt'>): WatchedToken[] => {
  const list = readWatchlist().filter((t) => t.mint !== token.mint);
  const next = [{ ...token, addedAt: Date.now() }, ...list].slice(0, 50);
  write(next);
  return next;
};

export const removeWatch = (mint: string): WatchedToken[] => {
  const next = readWatchlist().filter((t) => t.mint !== mint);
  write(next);
  return next;
};

/** Which authorities changed since the token was added. A new authority appearing is the risky direction. */
export const authorityChanges = (
  saved: Pick<WatchedToken, 'mintAuthority' | 'freezeAuthority'>,
  now: { mintAuthority: string | null; freezeAuthority: string | null }
): string[] => {
  const out: string[] = [];
  if (saved.mintAuthority !== now.mintAuthority) out.push(now.mintAuthority ? 'Mint authority changed' : 'Mint authority revoked');
  if (saved.freezeAuthority !== now.freezeAuthority) out.push(now.freezeAuthority ? 'Freeze authority changed' : 'Freeze authority revoked');
  return out;
};
