# mess

A self-hosted, Instagram-inspired messenger with friends, real-time 1:1 chat,
presence, read receipts, and peer-to-peer WebRTC voice and video calls.

- **Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, Prisma + SQLite
- **Real-time:** self-hosted `ws` signaling server + browser WebRTC
- **Auth:** JWT session cookie (`mess_session`) and short-lived WebSocket tokens
- **UI:** dark by default, light/system modes, responsive desktop rail + mobile tabs

## Requirements

- Node.js 20+ (Node 22+ recommended)
- npm

No paid services are required. STUN is public by default; add your own TURN
server for reliable calls behind strict NATs.

## Setup

```bash
npm install
cp .env.example .env.local        # Windows: copy .env.example .env.local
# edit NEXTAUTH_SECRET (required in production)
npx prisma generate
npx prisma db push
npm run db:seed                   # optional demo data
```

Run both processes in separate terminals:

```bash
npm run dev        # Next.js on http://localhost:3000
npm run dev:ws     # signaling server on ws://localhost:3001
```

Or run both together:

```bash
npm run dev:all
```

## Demo accounts

After `npm run db:seed`, every demo user has the password `demo1234`:

| Email | Notes |
| --- | --- |
| `aria@mess.app` | Main account with unread messages and call history |
| `noah@mess.app` | Online friend, active conversation |
| `maya@mess.app` | Away friend |
| `leo@mess.app` | Offline friend |
| `sofia@mess.app` | Has a pending friend request to Aria |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js |
| `npm run dev:ws` | Start the WebSocket signaling server |
| `npm run dev:all` | Start both development processes |
| `npm run build` | Production build (also type-checks) |
| `npm run start` | Start the production Next.js server |
| `npm run start:ws` | Start the production signaling server |
| `npm run lint` | ESLint |
| `npm run db:push` | Apply the Prisma schema to SQLite |
| `npm run db:seed` | Reset and seed demo data |

## Environment

See `.env.example` for the complete list.

- `DATABASE_URL` — SQLite URL. `file:./dev.db` resolves inside `prisma/`.
- `NEXTAUTH_SECRET` — signs session and WebSocket JWTs. Required in production.
- `WS_PORT` — signaling port (default `3001`).
- `NEXT_PUBLIC_WS_URL` — browser-visible WebSocket URL.
- `NEXT_PUBLIC_STUN_URL` — STUN server.
- `NEXT_PUBLIC_TURN_*` — optional TURN credentials for restrictive networks.

## How it works

- The browser authenticates with an HTTP-only session cookie. `/api/auth/ws-token`
  issues a two-minute JWT that is passed to the signaling server in the query
  string.
- Messages are persisted through `POST /api/messages`, then announced over the
  WebSocket (`message:new`). Typing, read receipts, and presence are relayed by
  the signaling server.
- Calls are created in the database first, then signaled over WebSocket. WebRTC
  media is peer-to-peer; the server only relays SDP and ICE candidates. ICE
  restarts and connection-state monitoring are handled by the client.
- Call history is read from `/api/calls`; call summaries are finalized by the
  signaling server when a call ends, is declined, cancelled, or missed.

## Deployment

The Next.js app and WebSocket server both need a long-running Node.js host.
Serverless platforms that do not support persistent WebSockets are not suitable.

1. Build with `npm run build`, then run `npm run start` and `npm run start:ws`
   (for example under systemd, Docker, or a PaaS with persistent processes).
2. Put both behind HTTPS/WSS. Set `NEXT_PUBLIC_WS_URL` to the public `wss://`
   URL. If the paths differ, route WebSocket upgrades to `WS_PORT`.
3. Provide a production `NEXTAUTH_SECRET` and a persistent SQLite volume (or
   switch the Prisma datasource to PostgreSQL for multi-instance deployments).
4. Add TURN credentials if users may be behind symmetric NATs.
5. Run `npx prisma db push` (or migrations) on deploy.

## Privacy

Chats, presence, and calls are self-hosted. WebRTC media is encrypted in transit
(DTLS-SRTP) and does not pass through the signaling server. The server stores
account data, messages, and call metadata in the configured database.
