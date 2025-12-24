-- 1. Create the function that checks for changes
CREATE OR REPLACE FUNCTION lock_user_refcode()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.refCode IS DISTINCT FROM OLD.refCode THEN
        RAISE EXCEPTION 'Field "refCode" is read-only and cannot be modified.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Attach the function to the "User" table
CREATE TRIGGER trigger_lock_refcode
BEFORE UPDATE ON "User"
FOR EACH ROW
EXECUTE FUNCTION lock_user_refcode();