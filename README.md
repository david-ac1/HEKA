# HEKA Backend

HEKA is a NestJS and Express API for hackathon events. It uses PostgreSQL with Prisma, Better Auth for authentication, and optional Arcjet protection.

## The name

HEKA takes its name from the ancient Egyptian concept of magic: _heka_ was believed to bring things to life through words, intention, and action. In the same spirit, this project uses code and ideas to create something real out of nothing but imagination.

## Requirements

You need Node.js, npm, and access to a PostgreSQL database.

## Install

Clone the repository, enter its directory, and install the locked dependencies:

```bash
npm ci
```

## Configure

Create a root `.env` file for local development. Set these values in your deployment environment for production.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string used by Prisma and Better Auth |
| `BETTER_AUTH_SECRET` | Yes in production | Random secret used by Better Auth. Use at least 32 characters and keep it private |
| `BETTER_AUTH_URL` | Recommended | Canonical application URL, such as `http://localhost:3000` locally |
| `PORT` | No | HTTP port. Defaults to `3000` |
| `ARCJET_KEY` | No | Enables Arcjet protection when configured |
| `ARCJET_MODE` | No | Arcjet mode. Defaults to `DRY_RUN`; use `LIVE` to enforce its rules |

Without `ARCJET_KEY`, Arcjet protection is disabled. The `.env` file is ignored by Git. Do not commit credentials or production secrets.

## Prepare the database

Prisma uses `prisma7.config.ts` to load the schema and database connection settings. Generate the client and apply migrations in a development database:

```bash
npx prisma generate --config prisma7.config.ts
npx prisma migrate dev --config prisma7.config.ts
```

## Run locally

Start the API in watch mode:

```bash
npm run start:dev
```

The server listens on `http://localhost:3000` by default. Set `PORT` to use another port.

## API overview

Hackathon routes require an authenticated session. Read routes are available to signed in users. Creating, updating, and deleting require the `ADMIN` role. Joining requires the `PARTICIPANT` role.

| Method | Route | Access |
| --- | --- | --- |
| `GET` | `/hackathon?page=1&limit=20` | Signed in user |
| `GET` | `/hackathon/:id` | Signed in user |
| `POST` | `/hackathon` | `ADMIN` |
| `PATCH` | `/hackathon/:id` | `ADMIN` |
| `DELETE` | `/hackathon/:id` | `ADMIN` |
| `POST` | `/hackathon/:id/join` | `PARTICIPANT` |

Create and update requests use `startsAt` and `endsAt` as RFC 3339 date time strings with a timezone. List pages default to 20 items and allow up to 100. Successful responses use the `{ statusCode, message, data }` envelope.

## Test and build

Run the unit tests, end to end tests, coverage report, linter, or production build:

```bash
npm test -- --runInBand
npm run test:e2e
npm run test:cov
npm run lint
npm run build
```

## Deploy

The repository does not include a Dockerfile or configuration for a specific hosting provider. For a Node.js host, provide the production environment variables, build the app, apply migrations once as part of the release, then start the server:

```bash
npm ci
npm run build
npx prisma migrate deploy --config prisma7.config.ts
npm run start:prod
```

Keep `DATABASE_URL` and `BETTER_AUTH_SECRET` in the hosting provider's secret manager. Set `BETTER_AUTH_URL` to the public application URL and configure HTTPS at the host or reverse proxy.

The package also provides `npm run deploy`, which invokes `nest deploy` for NestJS Mau. Use it only after configuring a Mau deployment and its AWS requirements.
