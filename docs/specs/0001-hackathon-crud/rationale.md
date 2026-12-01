# 0001. Hackathon CRUD rationale

## Context

The project has a Hackathon database model, session authentication, and a response wrapper. The Hackathon API now supports reads and admin management, but it does not yet have a participant join route. The participant table already links each registration to a user and a Hackathon.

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

## Participant join decision

Adding a join route does not replace an existing participant workflow, so a strangler cutover is not needed. Replacing the Hackathon module would add migration and integration risk without improving this single operation.

### Option 1: Extend the existing Hackathon module

Add the join route to the current controller and service. Reuse its authentication guard, role decorator, Prisma service, response wrapper, and the participant model's unique constraint.

**Pros**:

1. Keeps the route beside the Hackathon resource it acts on.
2. Uses the existing unique constraint to prevent concurrent duplicate registrations.
3. Requires no schema migration or new infrastructure.

**Cons**:

1. The Hackathon service gains one participant operation.

### Option 2: Add a separate participation module

Create a dedicated controller and service for participant registration.

**Pros**:

1. Separates participant behavior if registration grows into a broader lifecycle.

**Cons**:

1. Adds module and provider wiring for one operation.
2. Requires cross module integration with the existing Hackathon routes and shared validation patterns.

### Option 3: Replace the Hackathon module

Move existing Hackathon routes and participant registration into a new subsystem.

**Pros**:

1. Could establish a separate boundary if the Hackathon API were already unmaintainable.

**Cons**:

1. Replaces working CRUD routes without a demonstrated need.
2. Adds route migration risk and broader testing work for no benefit to this request.

The existing module is maintained and already owns the target resource. Extending it is the smallest safe change. Reading eligibility once and then inserting leaves the unique database constraint as the atomic protection against duplicate joins. A concurrent admin update after the eligibility read does not cancel the in flight join, as chosen for this feature.
