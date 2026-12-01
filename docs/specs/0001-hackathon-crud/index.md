# 0001. Hackathon CRUD

**Date**: 2026-12-01
**Status**: In Progress

## Summary

Admins need a safe way to manage hackathons, while signed in users can browse them. This spec uses the existing database model and authentication setup. It adds paginated REST routes (standard web routes) and keeps author identity controlled by the server.

## Requirements

**User stories**:

1. As an admin, I want to create, update, and delete Hackathons so that I can manage events.
2. As a signed in user, I want to browse Hackathons so that I can find event details.

**Acceptance criteria**:

1. **AC-1**: Any signed in user can list and read Hackathons. Lists include active and inactive records, use the requested page and limit, order by start date then ID ascending, and return pagination metadata. Items and metadata come from the same repeatable read database snapshot. Empty or out of range pages return an empty `items` array with accurate metadata.
2. **AC-2**: An admin can create a Hackathon with a string name of at least 3 characters, an optional description of 10 to 1000 characters, future start and end dates, and an optional boolean active state. Date inputs must be RFC 3339 date time strings with an explicit timezone and are transformed to dates. Dates must be strictly later than the server's current time, and the end date must be later than the start date. A missing or null description is stored as null. Null for the name, dates, or `isActive` returns HTTP 400. The server sets the author from the signed in user's session, defaults `isActive` to true when omitted, and returns HTTP 201 with the created record and a success message.
3. **AC-3**: An admin can partially update a Hackathon. Supplied fields follow the create constraints, except explicit `null` clears only the description. Omitted fields remain unchanged. A supplied date must be an RFC 3339 date time with an explicit timezone and strictly later than the server's current time. The final end date must remain later than the final start date. Empty updates, null values for required fields, and unknown fields return HTTP 400. A normal invalid date range returns HTTP 400. A concurrent update that violates the database date constraint returns HTTP 409. A successful update returns HTTP 200 with the updated record and a success message.
4. **AC-4**: An admin can delete a Hackathon that has no participants. The response is HTTP 200 with the deleted ID and a success message. If participants exist, the API returns HTTP 409 and preserves the Hackathon and registrations, including when a participant is registered concurrently with deletion.
5. **AC-5**: The list accepts positive safe integer `page` and `limit` values. Query strings are accepted only when they contain integer digits. `page` defaults to 1, `limit` defaults to 20, and `limit` must be between 1 and 100. Values outside those bounds return HTTP 400 rather than being clamped. A valid page beyond the last page returns empty items, the actual total, and the actual total page count. An empty collection has `totalPages` equal to 0. Unknown query fields return HTTP 400.
6. **AC-6**: IDs must be positive safe integers; invalid IDs return HTTP 400. Invalid request data returns HTTP 400 using the project's validation error format. Unknown request fields, including client supplied `authorId`, return HTTP 400. A missing Hackathon returns HTTP 404 from detail, update, and delete routes, including a concurrent delete or update race.
7. **AC-7**: The package AuthGuard protects every route. Non admin signed in users can read but cannot write. Only users with the ADMIN role can write, and any admin can manage any Hackathon. No client supplied author ID can override the session user ID.

## Decision

**Chosen option**: Option 1: Paginated REST with the existing Prisma model.

Use the existing Hackathon model, expose list, detail, create, partial update, and delete routes, and use the existing Better Auth, Prisma, and response interceptor patterns.

## Feature design

**Data model sketch**:

| Entity | Fields | Relationships and constraints |
| --- | --- | --- |
| `Hackathon` | `id` integer primary key; `name` required string; `description` nullable string; `startDate` and `endDate` required dates; `isActive` required boolean defaulting to true; `authorId` required integer; `createdAt` and `updatedAt` dates | `authorId` references `User.id`. A user can author many Hackathons. A Hackathon can have many participant rows. A database check requires `endDate > startDate`. |
| `HackathonParticipant` | Existing integer `id`, `userId`, `hackathonId`, and `createdAt` | References `User` and `Hackathon`. The `(userId, hackathonId)` pair is unique. This feature does not create or update participants. The existing foreign key restricts deleting a Hackathon that still has participants. |

One migration adds the date range check constraint. It must verify existing rows before applying the constraint and must not silently rewrite invalid rows. API input and output use `startsAt` and `endsAt`, mapped to database fields `startDate` and `endDate`.

**State transitions**:

`isActive` can change between true and false through an admin update. No other lifecycle states are introduced.

**API surface**:

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
| --- | --- | --- | --- | --- | --- |
| `/hackathon` | GET | `page` positive safe integer, default 1; `limit` integer from 1 to 100, default 20; digits only in query strings | `items`, `page`, `limit`, `total`, `totalPages`; each item has scalar Hackathon fields and API date names, with rows and totals from one repeatable read snapshot | AuthGuard, any signed in user | 400 invalid or unknown query fields; 401 not signed in |
| `/hackathon/:id` | GET | Positive safe integer `id` | Scalar Hackathon fields, including `authorId`, with `startsAt` and `endsAt` names | AuthGuard, any signed in user | 400 invalid ID or unknown fields; 401 not signed in; 404 missing |
| `/hackathon` | POST | `name` string, min 3; `startsAt` and `endsAt` RFC 3339 date time strings with explicit timezone; `description` string, 10 to 1000 characters or null, optional; `isActive` boolean, optional | HTTP 201, created record in the response envelope, message `Hackathon created successfully` | AuthGuard and `Roles(['ADMIN'])` | 400 invalid data, unknown fields, or date order; 401 not signed in; 403 not admin |
| `/hackathon/:id` | PATCH | Positive safe integer `id`; any non empty subset of writable fields, with create constraints; `description` may be null to clear | HTTP 200, updated record in the response envelope, message `Hackathon updated successfully` | AuthGuard and `Roles(['ADMIN'])` | 400 invalid data, unknown fields, empty update, or date order; 401 not signed in; 403 not admin; 404 missing; 409 concurrent date conflict |
| `/hackathon/:id` | DELETE | Positive safe integer `id` | HTTP 200, deleted ID in the response envelope, message `Hackathon deleted successfully` | AuthGuard and `Roles(['ADMIN'])` | 400 invalid ID; 401 not signed in; 403 not admin; 404 missing; 409 participants exist |

The existing response interceptor supplies `{ statusCode, message, data }`. Read routes use its default `Success` message. Validation failures use the global pipe's array of `{ property, message }` entries. Hackathon request DTOs reject unknown fields without changing validation behavior for other controllers.

**Value sourcing**:

| Action | Value produced or displayed | Source |
| --- | --- | --- |
| List Hackathons | `page` and `limit` | Digit only query strings or the confirmed defaults, validated as positive safe integers within the limit bounds |
| List Hackathons | `items` and each scalar field | Hackathon rows from Prisma in the same repeatable read snapshot as the count; `startDate` maps to `startsAt`, and `endDate` maps to `endsAt` |
| List Hackathons | `total` | Prisma count using the same list scope and snapshot as the items |
| List Hackathons | `totalPages` | Derived from `total` and `limit`, with zero when total is zero |
| Read one Hackathon | Record fields | The row selected by the route `id`; date fields use the confirmed API names |
| Create Hackathon | `name`, `description`, `startsAt`, `endsAt`, `isActive` | Validated request body, with `isActive` defaulting to the database default when omitted |
| Create Hackathon | `authorId` | Authenticated session user's `id`, never a request body value |
| Create Hackathon | `id`, `createdAt`, `updatedAt` | Prisma and database generated values |
| Update Hackathon | Changed fields | Validated PATCH body; omitted fields come from the existing row |
| Update Hackathon | Effective start and end dates | Supplied date values combined with unchanged values from the existing row |
| Update Hackathon | `updatedAt` | Prisma managed timestamp |
| Delete Hackathon | Deleted ID | The ID of the row deleted by Prisma |
| All successful writes | Message and status code | The confirmed route status and `@ResponseMessage` value |

**Key invariants**:

1. A Hackathon's `authorId` is set from the authenticated session on creation and cannot be changed through the API.
2. Date inputs are RFC 3339 date time strings with explicit timezone offsets. Their instants must be strictly later than the server clock.
3. Created dates are valid future dates and `endsAt` is strictly later than `startsAt`. A database check constraint preserves this relation under concurrent updates.
4. Any date supplied during an update is in the future. The effective dates after the update still satisfy `endsAt > startsAt`; ordinary invalid ranges return 400 and a concurrent constraint conflict returns 409.
5. Omitted PATCH fields remain unchanged. Only `description` may be explicitly set to null. Empty PATCH requests and undeclared fields are rejected.
6. A Hackathon with participant rows cannot be deleted. The database foreign key remains the final protection against a concurrent registration.
7. List responses never exceed 100 Hackathons and use start date ascending, then Hackathon ID ascending. Items and totals use the same repeatable read snapshot.
8. Read responses include active and inactive records and do not include nested user or participant objects.
9. Route IDs are positive safe integers. Unknown body and query fields are rejected on Hackathon routes.

**Security model**:

Every route requires the package AuthGuard and a signed in session. Reads do not require a specific role. Create, update, and delete require `Roles(['ADMIN'])`. Any admin may manage any Hackathon, regardless of authorship. The create service derives `authorId` from `@Session().user.id`. Responses expose the numeric author ID but no user profile details. No additional privacy or compliance controls were requested.

**Configuration required**:

None.

**Critical test scenarios**:

1. Happy path: an admin creates a Hackathon with future dates and the response uses the session user's ID, API date names, HTTP 201, and the agreed message. Verifies **AC-2**.
2. Failure case: a participant registration blocks deletion with HTTP 409 and leaves both records intact. Verifies **AC-4**.
3. Auth and permission: an anonymous request is denied, a signed in non admin can read but receives 403 on writes, and an admin can manage a Hackathon authored by another user. Verifies **AC-7**.
4. Pagination: valid page requests include both active states, sort by start date and ID, and return accurate metadata for empty and beyond last pages. Verifies **AC-1** and **AC-5**.
5. Validation: short names, descriptions outside 10 to 1000 characters, malformed RFC 3339 timestamps, timezone free dates, non future supplied dates, reversed date ranges, invalid pagination, unsafe IDs, unknown fields, null required fields, and empty updates return HTTP 400 in the established format. Verifies **AC-2**, **AC-3**, **AC-5**, and **AC-6**.
6. Concurrency: a date update that races with another update cannot violate the database date constraint, and returns HTTP 409 when the final range conflicts. Verifies **AC-3**.

## Build plan

1. [x] Add and apply a migration for the `endDate > startDate` database constraint. Check existing rows before applying it and do not silently rewrite data. Satisfies **AC-3**.
2. [x] Add list query and partial update DTOs, including strict integer parsing, pagination bounds, date format checks, null handling, unknown field rejection, and empty update validation. Satisfies **AC-2**, **AC-3**, **AC-5**, and **AC-6**.
3. [x] Implement the paginated list service and GET route end to end, including date field mapping, stable ordering, metadata, and a repeatable read snapshot for rows and counts. Satisfies **AC-1** and **AC-5**.
4. [x] Implement detail and create service operations and routes, deriving authorship from the session and returning the agreed response shapes and messages. Satisfies **AC-2**, **AC-6**, and **AC-7**.
5. [x] Implement partial update and delete operations, enforcing effective date order, mapping concurrent constraint conflicts to 409, missing record races to 404, participant conflicts to 409, and returning write messages. Satisfies **AC-3**, **AC-4**, **AC-6**, and **AC-7**.
6. [x] Add focused service and controller tests for pagination, field mapping, validation, authorization, response messages, database date constraints, and deletion conflicts. Satisfies **AC-1** through **AC-7**.

## Consequences

**Positive**:

1. Admin writes and signed in reads follow the existing authentication setup.
2. Pagination bounds list work and makes the list response self describing.
3. Existing data and participant relationships stay intact.

**Negative / tradeoffs**:

1. Page based results can shift when records change between requests.
2. A Hackathon with participants cannot be deleted until a separate participant workflow removes those rows.
3. Concurrent updates use last write wins when the date range remains valid. A conflicting date change returns 409 instead of persisting an invalid range.

**Neutral**:

1. One migration adds the date range check constraint. No new environment variable or third party service is required.
2. API date names differ from database names and need consistent mapping in all response paths.

## Follow-up

1. [ ] Document the existing Better Auth session and role model in a separate architecture spec before expanding authentication behavior.
