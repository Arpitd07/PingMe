import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import os from 'node:os';

import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals';
import { v2 as cloudinary } from 'cloudinary';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';

import app from '../src/app.js';
import { realtime, useCases } from '../src/composition-root.js';
import { UserModel } from '../src/db/user-model.js';

interface Signed {
  user: { id: string };
  accessToken: string;
  refreshToken: string;
}

const server = createServer(app);
const sockets: Socket[] = [];
let mongo: MongoMemoryServer;
let url: string;
let alice: Signed;
let bob: Signed;

const bearer = ({ accessToken }: Signed) => ({ Authorization: `Bearer ${accessToken}` });

const signUp = async (name: string): Promise<Signed> => {
  const res = await request(server)
    .post('/auth/signup')
    .send({ fullName: name, email: `${name}@Example.com`, password: 'password123' });
  expect(res.body.Response.outcome).toBe('signed-up');
  return res.body.Response;
};

const connect = (token: string) =>
  new Promise<Socket>((resolve, reject) => {
    const socket = io(url, { auth: { token }, transports: ['websocket'] });
    sockets.push(socket);
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', reject);
  });

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  // The driver loads `os` with a dynamic import, which Jest's sandbox refuses, so hand it over.
  await mongoose.connect(mongo.getUri(), { dbName: 'test', runtimeAdapters: { os } });
  await mongoose.syncIndexes();
  realtime.attach({
    server,
    origins: ['http://localhost'],
    authenticate: useCases.authenticate,
  });
  await new Promise<void>(resolve => server.listen(0, resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No port');
  url = `http://127.0.0.1:${address.port}`;
  alice = await signUp('alice');
  bob = await signUp('bob');
}, 600_000);

afterAll(async () => {
  sockets.forEach(socket => socket.disconnect());
  await realtime.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

describe('auth', () => {
  it('refuses a duplicate email whatever its case', async () => {
    const res = await request(server)
      .post('/auth/signup')
      .send({ fullName: 'Other', email: 'ALICE@example.com', password: 'password123' });
    expect(res.body).toMatchObject({ Status: false, Response: { outcome: 'email-taken' } });
  });

  it('rejects a forged token, for HTTP and for the socket', async () => {
    const forged = jwt.sign({ sid: 'x' }, 'not-the-secret', { subject: alice.user.id });
    const res = await request(server).get('/chats').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
    await expect(connect(forged)).rejects.toThrow('unauthorized');
  });

  it('does not accept a refresh token as an access token', async () => {
    const res = await request(server)
      .get('/users/me')
      .set('Authorization', `Bearer ${alice.refreshToken}`);
    expect(res.status).toBe(401);
  });

  it('revokes only the logged-out session', async () => {
    const login = await request(server)
      .post('/auth/login')
      .send({ email: 'alice@example.com', password: 'password123' });
    const second: Signed = login.body.Response;
    await request(server).post('/auth/logout').set(bearer(second));
    const refresh = await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: second.refreshToken });
    expect(refresh.status).toBe(401);
    expect((await request(server).get('/users/me').set(bearer(second))).status).toBe(401);
    expect((await request(server).get('/users/me').set(bearer(alice))).status).toBe(200);
  });
});

describe('messaging', () => {
  const send = (body: object) =>
    request(server).post(`/chats/${bob.user.id}/messages`).set(bearer(alice)).send(body);

  it('delivers in real time, stores a retried send once, and tracks unread', async () => {
    const socket = await connect(bob.accessToken);
    const received: unknown[] = [];
    socket.on('message:new', message => received.push(message));
    const body = { text: 'hi bob', clientId: randomUUID() };

    const first = await send(body);
    const retry = await send(body);
    expect(retry.body.Response.message.id).toBe(first.body.Response.message.id);
    await new Promise(resolve => setTimeout(resolve, 200));
    expect(received).toHaveLength(1);

    const chats = await request(server).get('/chats').set(bearer(bob));
    const [chat] = chats.body.Response.chats;
    expect(chat).toMatchObject({ unreadCount: 1, lastMessage: { text: 'hi bob' } });
    expect(chat.user).not.toHaveProperty('email');

    await request(server)
      .post(`/chats/${alice.user.id}/seen`)
      .set(bearer(bob))
      .send({ upToId: first.body.Response.message.id });
    const after = await request(server).get('/chats').set(bearer(bob));
    expect(after.body.Response.chats[0].unreadCount).toBe(0);
  });

  it('leaves a message the reader had not received yet unread', async () => {
    const had = await send({ text: 'read this' });
    await send({ text: 'not arrived yet' });
    await request(server)
      .post(`/chats/${alice.user.id}/seen`)
      .set(bearer(bob))
      .send({ upToId: had.body.Response.message.id });
    const chats = await request(server).get('/chats').set(bearer(bob));
    expect(chats.body.Response.chats[0].unreadCount).toBe(1);
  });

  it('pages history oldest-first with a cursor', async () => {
    await send({ text: 'two' });
    await send({ text: 'three' });
    const get = async (query: string) => {
      const res = await request(server)
        .get(`/chats/${alice.user.id}/messages?${query}`)
        .set(bearer(bob));
      const page: { messages: { text: string }[]; nextCursor: string | null } = res.body.Response;
      return { texts: page.messages.map(message => message.text), nextCursor: page.nextCursor };
    };
    const latest = await get('limit=2');
    expect(latest.texts).toEqual(['two', 'three']);
    const older = await get(`limit=2&before=${latest.nextCursor}`);
    expect(older.texts).toEqual(['read this', 'not arrived yet']);
    expect((await get(`limit=2&before=${older.nextCursor}`)).texts).toEqual(['hi bob']);
  });
});

describe('deleting an account', () => {
  const HOUR_MS = 60 * 60 * 1000;
  const chatsOf = async (who: Signed) =>
    (await request(server).get('/chats').set(bearer(who))).body.Response.chats;
  const historyWith = async (peer: Signed) =>
    (await request(server).get(`/chats/${peer.user.id}/messages`).set(bearer(alice))).body.Response
      .messages;
  // Stands in for a day passing.
  const deletedHoursAgo = (who: Signed, hours: number) =>
    UserModel.updateOne(
      { _id: who.user.id },
      { deletedAt: new Date(Date.now() - hours * HOUR_MS) },
    );

  it('closes the account at once and keeps its chats readable for a day', async () => {
    // Stands in for the provider, so no request leaves the machine.
    const deleteImages = jest
      .spyOn(cloudinary.api, 'delete_resources_by_prefix')
      .mockResolvedValue({});
    const carol = await signUp('carol');
    const dave = await signUp('dave');
    await request(server)
      .post(`/chats/${carol.user.id}/messages`)
      .set(bearer(alice))
      .send({ text: 'hi carol', clientId: randomUUID() });
    const aliceSocket = await connect(alice.accessToken);
    const announced = new Promise(resolve => aliceSocket.once('user:deleted', resolve));
    const carolSocket = await connect(carol.accessToken);
    const signedOut = new Promise(resolve => carolSocket.once('disconnect', resolve));
    const remove = (who: Signed, password: string) =>
      request(server).delete('/users/me').set(bearer(who)).send({ password });

    const refused = await remove(carol, 'not-it');
    expect(refused.body).toMatchObject({ Status: false, Response: { outcome: 'wrong-password' } });

    expect((await remove(carol, 'password123')).body.Response.outcome).toBe('account-deleted');
    // Dave never wrote to anyone, so nobody has a chat to keep.
    await remove(dave, 'password123');
    await expect(announced).resolves.toEqual({ userId: carol.user.id });
    await signedOut;

    expect((await request(server).get('/users/me').set(bearer(carol))).status).toBe(401);
    const refresh = await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: carol.refreshToken });
    expect(refresh.status).toBe(401);

    const chats = await chatsOf(alice);
    expect(chats).toContainEqual(
      expect.objectContaining({
        user: expect.objectContaining({ id: carol.user.id, isDeleted: true }),
      }),
    );
    expect(JSON.stringify(chats)).not.toContain(dave.user.id);
    expect(await historyWith(carol)).toHaveLength(1);
    const reply = await request(server)
      .post(`/chats/${carol.user.id}/messages`)
      .set(bearer(alice))
      .send({ text: 'still there?', clientId: randomUUID() });
    expect(reply.body.Response.outcome).toBe('recipient-not-found');
    // The address is free again.
    await signUp('carol');

    await deletedHoursAgo(carol, 23);
    expect((await useCases.purgeDeletedAccounts()).purgedIds).toEqual([]);
    expect(deleteImages).not.toHaveBeenCalled();

    await deletedHoursAgo(carol, 25);
    const purged = new Promise(resolve => aliceSocket.once('user:purged', resolve));
    expect((await useCases.purgeDeletedAccounts()).purgedIds).toEqual([carol.user.id]);
    await expect(purged).resolves.toEqual({ userId: carol.user.id });
    expect(deleteImages).toHaveBeenCalledWith(`pingme/${carol.user.id}/`, expect.anything());
    expect(JSON.stringify(await chatsOf(alice))).not.toContain(carol.user.id);
    expect(await historyWith(carol)).toEqual([]);
    // Accounts still in use are never touched.
    expect((await request(server).get('/users/me').set(bearer(bob))).status).toBe(200);
    deleteImages.mockRestore();
  });
});
