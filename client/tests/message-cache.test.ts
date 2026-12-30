import { describe, expect, it } from 'vitest';

import {
  applyMessageToChats,
  flattenPages,
  markDeletedInChats,
  markPagesSeen,
  upsertMessage,
} from '../src/lib/message-cache';
import type { Chat, Message } from '../src/types/api';

const message = (id: string, minute: number, senderId = 'peer'): Message => ({
  id,
  senderId,
  receiverId: senderId === 'me' ? 'peer' : 'me',
  text: id,
  imageUrl: null,
  seen: false,
  clientId: null,
  createdAt: new Date(2026, 0, 1, 12, minute).toISOString(),
});

const chat = (id: string): Chat => ({
  user: { id, fullName: id, bio: '', avatarUrl: null, isDeleted: false },
  lastMessage: null,
  unreadCount: 0,
});

describe('upsertMessage', () => {
  const data = {
    pages: [
      { messages: [message('b', 2)], nextCursor: 'b' },
      { messages: [message('a', 1)], nextCursor: null },
    ],
    pageParams: [null, 'b'],
  };

  it('appends a new message to the newest page, once', () => {
    const twice = upsertMessage(upsertMessage(data, message('c', 3)), message('c', 3));
    expect(flattenPages(twice).map(({ id }) => id)).toEqual(['a', 'b', 'c']);
  });
});

describe('a late copy of a message', () => {
  it('does not undo that it was seen', () => {
    const data = {
      pages: [{ messages: [{ ...message('a', 1), seen: true }], nextCursor: null }],
      pageParams: [''],
    };
    expect(flattenPages(upsertMessage(data, message('a', 1)))[0]?.seen).toBe(true);
  });
});

describe('markPagesSeen', () => {
  it('leaves messages newer than the reader had as unread', () => {
    const data = {
      pages: [{ messages: [message('a', 1), message('b', 2)], nextCursor: null }],
      pageParams: [''],
    };
    const marked = markPagesSeen(data, { readerId: 'me', senderId: 'peer', upToId: 'a' });
    expect(flattenPages(marked).map(({ seen }) => seen)).toEqual([true, false]);
  });
});

describe('applyMessageToChats', () => {
  it('moves the chat to the top and counts an incoming message once', () => {
    const once = applyMessageToChats([chat('other'), chat('peer')], message('a', 1), 'me');
    const twice = applyMessageToChats(once, message('a', 1), 'me');
    expect(twice.map(({ user }) => user.id)).toEqual(['peer', 'other']);
    expect(twice[0]?.unreadCount).toBe(1);
  });

  it('does not count my own message as unread', () => {
    const [first] = applyMessageToChats([chat('peer')], message('a', 1, 'me'), 'me');
    expect(first?.unreadCount).toBe(0);
  });
});

describe('markDeletedInChats', () => {
  it('keeps a chat with messages, without the profile, and drops an empty one', () => {
    const talked = {
      ...chat('gone'),
      user: { ...chat('gone').user, bio: 'Hi', avatarUrl: 'photo' },
      lastMessage: message('1', 0),
    };
    const other = chat('other');

    const [kept, untouched] = markDeletedInChats([talked, other], 'gone');
    expect(kept?.user).toMatchObject({ bio: '', avatarUrl: null, isDeleted: true });
    expect(untouched).toBe(other);
    expect(markDeletedInChats([chat('gone'), other], 'gone')).toEqual([other]);
  });
});
