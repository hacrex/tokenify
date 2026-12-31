import { describe, expect, it } from 'vitest';
import { buildLaunchSteps, MINT } from '../steps';

const status = (facts: Parameters<typeof buildLaunchSteps>[0]) => Object.fromEntries(buildLaunchSteps(facts).map((s) => [s.id, s.status]));

describe('buildLaunchSteps', () => {
  it('with no token, only creation is pending and sharing is optional', () => {
    expect(status(null)).toMatchObject({ create: 'todo', lock: 'todo', share: 'optional' });
  });

  it('a token with live authorities is created but not locked', () => {
    expect(status({ mintAuthority: 'X', freezeAuthority: null })).toMatchObject({ create: 'done', lock: 'todo', share: 'todo' });
  });

  it('locked means both mint and freeze are revoked', () => {
    expect(status({ mintAuthority: null, freezeAuthority: null })).toMatchObject({ create: 'done', lock: 'done' });
    expect(status({ mintAuthority: null, freezeAuthority: 'F' }).lock).toBe('todo');
  });

  it('never marks steps it cannot see as done', () => {
    const s = status({ mintAuthority: null, freezeAuthority: null });
    expect(s.pool).toBe('todo');
    expect(s.prove).toBe('todo');
  });

  it('validates mint addresses', () => {
    expect(MINT.test('So11111111111111111111111111111111111111112')).toBe(true);
    expect(MINT.test('nope')).toBe(false);
  });
});
