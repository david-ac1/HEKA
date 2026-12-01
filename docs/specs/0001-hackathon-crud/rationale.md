# 0001. Hackathon CRUD rationale

## Context

The project has a Hackathon database model, a create request DTO, session authentication, and a response wrapper, but no Hackathon read or write routes. The model already links each Hackathon to its author and to any participant registrations.

> **Premise note:** This feature relies on the existing Better Auth session and ADMIN role setup, but that authentication design has no spec in the repository. This CRUD spec treats the current integration as established and adds a follow up to document the auth and session model before expanding it.

Hackathon reads must remain bounded as the number of records grows. The service also needs to preserve the existing participant relation when an admin deletes a Hackathon.

## Options considered

### Option 1: Paginated REST with the existing Prisma model

Use the existing NestJS controller and service, Prisma queries, page and limit pagination, and the current authentication and response patterns.

**Pros**:

1. Fits the current backend and keeps the read surface bounded.
2. Reuses the existing model, DTO validation, session guard, roles, and response wrapper.
3. Gives clients a simple list and detail contract.
4. Adds one database constraint to protect the date range invariant during concurrent writes.
5. Reads list items and totals from one repeatable read snapshot.

**Cons**:

1. Page based pagination can shift when records are inserted or removed between requests.
2. Mapping API date names to database date names needs a small service mapping.
3. A migration is needed for the database date range constraint.
4. A repeatable read transaction adds a small cost to list queries.

### Option 2: Unpaginated REST

Use the same REST routes and Prisma model, but return every Hackathon from the list route.

**Pros**:

1. The first version has fewer query parameters and less response metadata.
2. It is straightforward for clients with very small data sets.

**Cons**:

1. Response size and database work grow with the full table.
2. It does not meet the project's requirement to paginate list endpoints.

### Option 3: Cursor based REST

Use a cursor and page size for the list route, while retaining the same CRUD routes and model.

**Pros**:

1. It is more stable than page offsets when new records are added.
2. It is a better fit for very large, frequently changing lists.

**Cons**:

1. It adds cursor state and client handling that this feature does not currently need.
2. The current model and expected use do not require that extra complexity.

## Rationale

The model, authentication provider, and response wrapper are already in the project, so reusing them avoids new infrastructure and keeps the feature within the existing NestJS module. Page based pagination provides a practical bound without introducing cursor state. The requested author identity and role rules fit the current session and role model.
