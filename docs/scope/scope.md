# Scope: Hackathon Backend

A backend API for hackathon events. Admins manage events and signed in users browse them.

**Build approach:** Tracer Bullet (build one complete path through data, logic, and API before expanding).
**Workflow:** Beta (run `/check verify` then `/test` after building).

## At a glance

| #   | Feature        | Phase    | Status      |
| --- | -------------- | -------- | ----------- |
| 1   | Hackathon CRUD | Core API | in-progress |

## Core API

### 1. Hackathon CRUD · in-progress

Admins can manage Hackathons, while signed in users can read them.
**Done when:** admins can create, update, and delete valid Hackathons, signed in users can read paginated results, and date and participant constraints hold under concurrent writes.

- [x] Design it (spec): `/architect Hackathon CRUD`
- [x] Build it: `/develop Hackathon CRUD`
  - [x] Add the date constraint and request validation
  - [x] Build paginated list and detail routes
  - [x] Build admin creation with session authorship
  - [x] Build admin updates and deletion conflict handling
  - [x] Build participant joining with eligibility checks and session authorship (AC-7 to AC-9)
  - [x] Enforce duplicate prevention and test join authorization and invalid requests (AC-6 to AC-10)
- [ ] Verify it: `/check verify Hackathon CRUD`
- [ ] Test it: `/test Hackathon CRUD`

Spec [0001-hackathon-crud](../specs/0001-hackathon-crud/index.md) · code in `src/module/hackathon/`
