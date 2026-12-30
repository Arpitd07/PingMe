import { describe, expect, it } from 'vitest';

import { isSameGroup, showsMeta } from '../src/lib/message-groups';

const at = (minute: number) => new Date(2026, 0, 5, 12, minute).toISOString();
const mine = (minute: number, state: 'sending' | 'failed' | 'sent' | 'seen' = 'sent') => ({
  isMine: true,
  createdAt: at(minute),
  state,
});

describe('isSameGroup', () => {
  it('joins messages from one author sent minutes apart', () => {
    expect(isSameGroup(mine(0), mine(4))).toBe(true);
  });

  it('splits on a long gap or a change of author', () => {
    expect(isSameGroup(mine(0), mine(5))).toBe(false);
    expect(isSameGroup(mine(0), { ...mine(1), isMine: false })).toBe(false);
  });
});

describe('showsMeta', () => {
  it('shows it on the last message only', () => {
    expect(showsMeta(mine(0), mine(1))).toBe(false);
    expect(showsMeta(mine(1), undefined)).toBe(true);
  });

  it('keeps a seen message labelled when the next one is still unread', () => {
    expect(showsMeta(mine(0, 'seen'), mine(1, 'sent'))).toBe(true);
  });

  it('marks where a send failed or is still going', () => {
    expect(showsMeta(mine(0, 'failed'), mine(1, 'sending'))).toBe(true);
  });

  it('ignores read state on incoming messages, which show no status', () => {
    const theirs = (minute: number, state: 'sent' | 'seen') => ({
      ...mine(minute, state),
      isMine: false,
    });
    expect(showsMeta(theirs(0, 'seen'), theirs(1, 'sent'))).toBe(false);
  });
});
