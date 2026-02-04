-- This is an empty migration.-- Create the function that checks for changes
CREATE OR REPLACE FUNCTION protect_sponsor_id() 
RETURNS TRIGGER AS $$
BEGIN
    IF OLD."sponsorUserId" IS DISTINCT FROM NEW."sponsorUserId" THEN
        RAISE EXCEPTION 'Field sponsorUserId is immutable and cannot be changed.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply the trigger to the User table
CREATE TRIGGER ensure_sponsor_immutable
BEFORE UPDATE ON "User"
FOR EACH ROW
EXECUTE FUNCTION protect_sponsor_id();