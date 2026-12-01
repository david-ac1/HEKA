# Memory — Global Validation

Last updated: 2026-12-01 13:30 +02:00

## What was built

- `src/main.ts` registers a global NestJS `ValidationPipe`.
- Validation failures are converted to `BadRequestException` containing an array of `{ property, message }` objects.
- `class-validator` and `class-transformer` were already declared in `package.json` and installed.

## Decisions made

- Enable transformation globally with `transform: true`.
- Combine constraint messages per property with `, `.

## Problems solved

- No issues encountered.

## Current state

- `npm run build` passes.
- `npx oxlint src/main.ts` passes.

## Next session starts with

- Continue with the next requested backend task; the validation pipe is configured in `src/main.ts`.

## Open questions

- None.
