DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "Hackathon"
        WHERE "endDate" <= "startDate"
    ) THEN
        RAISE EXCEPTION
            'Cannot add Hackathon date constraint: existing rows have endDate <= startDate';
    END IF;

    ALTER TABLE "Hackathon"
        ADD CONSTRAINT "Hackathon_endDate_after_startDate_check"
        CHECK ("endDate" > "startDate");
END
$$;
