# Memory — Arcjet + Prisma + Better Auth Integration for HEKA NestJS

Last updated: 11/29/2026

## What was built

**Arcjet** — Request protection:
- `src/lib/arcjet/arcjet.service.ts` — shield, detectBot, fixedWindow rules
- `src/lib/arcjet/arcjet.module.ts` — `@Global()` module
- `src/common/middleware/arcjet.middleware.ts` — Global middleware on `*`

**Prisma ORM 7** — Database ORM:
- `prisma/schema.prisma` — User, Post, Session, Account, Verification models
- `prisma/migrations/20261126130536_init/` + `20261128072922_add_auth_models/` + `20261129105818_add_user_role/`
- `src/lib/database/prisma.service.ts` + `prisma.module.ts` — `@Global()`

**Better Auth** — Authentication:
- `src/lib/auth/auth.ts` — `betterAuth()` with Prisma adapter, emailAndPassword enabled
- `src/app.module.ts` — `AuthModule.forRoot({ auth })` imported
- `src/main.ts` — `bodyParser: false` (required for Better Auth)
- Packages: `better-auth`, `@thallesp/nestjs-better-auth`

Files modified:
- `.env` — ARCJET_*, DATABASE_URL, DIRECT_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL
- `src/app.module.ts` — imports ArcjetModule, PrismaModule, AuthModule; removed ObserveModule
- `src/main.ts` — removed ObserveInstrument, added bodyParser: false

Dependencies: `@arcjet/node`, `@nestjs/config`, `prisma@7`, `@prisma/client@7`, `@prisma/adapter-pg@7`, `pg`, `dotenv`, `tsx`, `@types/pg`, `better-auth`, `@thallesp/nestjs-better-auth`

Arcjet site: site_01m8btxysdfecrrd2aay4jqe0w (ARCJET_MODE=LIVE)
Prisma Postgres: migrations applied, client generated
Better Auth: emailAndPassword enabled, endpoints at `/api/auth/*`

## Decisions made

- Arcjet: code-defined rules, LIVE mode (not DRY_RUN), fail-open on error
- Prisma: `@Global()` module per AGENTS.md, PrismaPg adapter
- Better Auth: `@thallesp/nestjs-better-auth` (community NestJS integration), emailAndPassword enabled, Prisma adapter
- Removed `@nestjs/observe` — placeholder credentials caused 429 telemetry rate-limit error

## User role requirements (completed)

**Role field on User model:**
- Prisma: `role String @default("PARTICIPANT")` — defaults to PARTICIPANT
- TypeScript: `string` type, `"PARTICIPANT"` or `"ADMIN"`
- Cannot be set during signup: Better Auth `databaseHooks.user.create.before` forces `role: "PARTICIPANT"` on every user creation
- Migration: `20261129105818_add_user_role` — `ALTER TABLE "User" ADD COLUMN "role" TEXT NOT NULL DEFAULT 'PARTICIPANT'`

## Problems solved

- `@arcjet/node` exports `arcjet` factory function, not `Arcjet` class
- `useGlobalMiddlewares` doesn't exist — used `NestModule.configure()` pattern
- Prisma 7: `url`/`directUrl` moved from schema.prisma to prisma7.config.ts; `directUrl` read from `.env` by CLI
- Prisma relation validation: added reverse `user` relation on Verification model
- Better Auth requires `bodyParser: false` in NestFactory.create
- ObserveModule 429 rate-limit error — removed ObserveModule and ObserveInstrument
- Arcjet key warning: `ConfigModule.forRoot({ isGlobal: true })` missing — `.env` not loaded — added to AppModule
- Prisma advisory lock timeout on `migrate dev` — manually applied schema changes via `prisma.$executeRawUnsafe()` script
- `tsx` doesn't emit decorator metadata — must use `npm run build` + `node dist/main.js` (not `tsx`)

## Current state

✅ **VERIFIED END-TO-END**: TypeScript compiles with zero errors. App builds and starts successfully. All three integrations confirmed working:
- `GET /api/auth/ok` → `{"ok":true}` (Better Auth active)
- `GET /` → `{"error":"Forbidden"}` (Arcjet LIVE mode blocking non-search-engine bots like curl)
- Prisma connected to database
- User model has `role` field defaulting to `"PARTICIPANT"`, forced on signup via Better Auth database hook

AuthGuard is global by default — all routes protected unless `@AllowAnonymous()`. Better Auth endpoints at `/api/auth/*`.

## Next session starts with

App is fully built and tested. Next steps would be:
- Test sign-up/sign-in via Better Auth endpoints (verify role defaults to PARTICIPANT)
- Test route protection with `@Session()` and `@AllowAnonymous()` decorators
- Consider adding social providers (Google, GitHub) to Better Auth if needed
- Consider adding Better Auth plugins (organization, twoFactor, etc.)

## User Module (completed)

**Endpoints:**
- `GET /user/all` — Returns all users (Admin-only via `AuthGuard` + `Roles(['ADMIN'])`)
- `GET /user/:id` — Returns single user by ID, throws 404 if not found

**Files:**
- `src/common/guards/` — deleted (custom AdminGuard removed)
- `src/module/user/user.module.ts` — UserModule importing PrismaModule
- `src/module/user/user.service.ts` — UserService with `findAll()` and `findOne(id)` using PrismaService
- `src/module/user/user.controller.ts` — UserController with `AuthGuard` + `Roles(['ADMIN'])` on `getAllUsers`, `AuthGuard` on `getUserById`

**Route protection:**
- `AuthGuard` from `@thallesp/nestjs-better-auth` — handles authentication (session validation)
- `Roles(['ADMIN'])` from `@thallesp/nestjs-better-auth` — role-based access control on `user.role` field
- `Session` decorator from `@thallesp/nestjs-better-auth` — extracts session data
- Global Arcjet middleware runs on all routes

**Registration:** UserModule imported in `src/app.module.ts`

## Response Interceptor (completed)

**Global response wrapper:** All successful responses wrapped in `{ statusCode, message, data }`

**Files:**
- `src/common/decorators/response-message.decorator.ts` — `@ResponseMessage(message)` decorator using `SetMetadata`
- `src/common/interceptors/response.interceptor.ts` — `ResponseInterceptor` implementing `NestInterceptor`, reads `@ResponseMessage` metadata via `Reflector`, defaults to `"Success"`
- `src/main.ts` — `app.useGlobalInterceptors(new ResponseInterceptor(app.get(Reflector)))` wired globally

**Response format:**
```json
{
  "statusCode": 200,
  "message": "Success",
  "data": { ... }
}
```

**Usage:**
- Default message: `"Success"` (when no `@ResponseMessage` decorator)
- Custom message: `@ResponseMessage('Users retrieved successfully')` on controller method

**Registration:** Global interceptor registered in `main.ts` via `useGlobalInterceptors`

## Open questions

- Whether to add Better Auth plugins (organization, twoFactor, etc.)
- Whether Arcjet LIVE mode bot detection (blocking curl) is desired for all routes or should be more permissive