# Verify: Hackathon CRUD · spec 0001 · updated 2026-12-01

_Steps derived from spec 0001 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [ ] Request a list with digit only page and limit values, then omit them. Confirm the response uses the requested values or defaults of page 1 and limit 20. AC-1, AC-5.
- [ ] List active and inactive records. Confirm stable ordering by start date then ID, scalar fields only, API date names, and no more than 100 items. AC-1, AC-5.
- [ ] Compare `total` with the count and items read from the same repeatable read snapshot. AC-1.
- [ ] Check `totalPages` for a populated list, an empty collection, and a page beyond the last page. AC-1, AC-5.
- [ ] Read one Hackathon and confirm its scalar fields use `startsAt` and `endsAt`. AC-1, AC-6.
- [ ] Create as an admin with valid future dates. Confirm the accepted fields, null description, default active state, and database generated ID and timestamps in the response. AC-2.
- [ ] Confirm `authorId` comes from the signed in session. Supply `authorId` in the request and confirm a 400 response. AC-2, AC-6, AC-7.
- [ ] Confirm a create, update, and delete return their agreed status, data, and success message. AC-2, AC-3, AC-4.
- [ ] Update one field at a time. Confirm omitted fields remain unchanged, null clears only the description, and `updatedAt` changes. AC-3.
- [ ] Update one date and confirm it is checked against the unchanged date. Try an invalid range and a concurrent conflicting update. Confirm 400 and 409 respectively, with no invalid stored range. AC-3.
- [ ] Delete a Hackathon without participants and confirm the returned ID. Try one with participants and confirm 409 with both records preserved. AC-4.
- [ ] Try malformed dates, dates without a timezone, non future dates, null required fields, empty updates, unknown fields, and invalid page or limit values. Confirm 400 responses use the property and message array. AC-2, AC-3, AC-5, AC-6.
- [ ] Try invalid IDs and unknown query fields. Confirm 400. Request a missing Hackathon and confirm 404, including a concurrent delete or update race. AC-6.
- [ ] Confirm anonymous requests are denied, signed in users can read, non admins cannot create, update, or delete, and any admin can manage a Hackathon. AC-7.
- [ ] Join an active Hackathon that has not ended as a PARTICIPANT. Confirm the returned participant record uses the route Hackathon ID, the session user ID, and database generated fields. AC-7, AC-8.
- [ ] Try invalid IDs and a missing, inactive, and ended Hackathon. Confirm 400 for invalid IDs, 404 for missing, and 400 for inactive or ended. AC-6, AC-9.
- [ ] Send a request body to the join route. Confirm it is rejected with HTTP 400 and cannot supply or override the session user's ID. AC-6, AC-8.
- [ ] Join twice and submit concurrent join requests for the same user and Hackathon. Confirm each duplicate returns 400 and only one row exists. AC-10.
- [ ] Try the join route as an ADMIN and another signed in role. Confirm both are denied. AC-7.
- [ ] For a successful join, confirm HTTP 201, the message `Hackathon joined successfully`, and the returned data is the created participant record. AC-8.
- [ ] Set `endDate` to the current server time and confirm joining is allowed. Set it before the current time and confirm HTTP 400. AC-8, AC-9.

## Commands

- [ ] `npm test -- --runInBand` → all tests pass. AC-1 through AC-10.
- [ ] `npm run build` → the application builds cleanly. AC-1 through AC-10.

## Acceptance-criteria coverage

- AC-1 through AC-10 are covered by the manual steps and commands above.
