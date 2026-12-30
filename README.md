# PingMe

A real-time chat app: typing indicators, read receipts, presence, image sharing, light and dark
themes.

- `server/`: Express 5, Socket.IO, MongoDB, TypeScript.
- `client/`: React, Vite, Tailwind CSS, shadcn/ui, Motion, TanStack Query.

## Run it

You need Node 24 and pnpm.

```sh
pnpm install                      # once, at the root: formatting and git hooks
cd server && pnpm install         # then copy .env.example to .env and fill it in
pnpm dev
```

In a second terminal:

```sh
cd client && pnpm install         # copy .env.example to .env if the API is not on port 5000
pnpm dev
```

## Deploying

The server holds WebSocket connections and keeps presence in memory, so run it as one always-on
process (`pnpm build`, then `pnpm start`). The client is a static site (`pnpm build`, serve `dist/`).
Set the server's `WEB_ORIGIN` to the client's address, and the client's `VITE_BACKEND_URL` to the
server's.

## Contributing

Read `AGENTS.md`.
