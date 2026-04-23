-- Add expired_at column to polls table (this will be the actual expiration time)
-- The existing created_at was being used as expiration time, so we need to:
-- 1. Add expired_at column
-- 2. Copy created_at values to expired_at (since created_at was being used as expiration)
-- 3. Update created_at to use the tweet's created_at time (as the actual poll creation time)
-- 4. Add poll_id column to poll_choices table for bidirectional mapping
-- 5. Migrate data from polls_poll_choices join table
-- 6. Drop the old polls_poll_choices join table

-- Step 1: Add expired_at column
ALTER TABLE polls ADD COLUMN expired_at TIMESTAMP;

-- Step 2: Copy existing created_at values to expired_at (since created_at was being used as expiration time)
UPDATE polls SET expired_at = created_at;

-- Step 3: Update created_at to use the tweet's created_at time as the actual poll creation time
UPDATE polls p 
SET created_at = (SELECT t.created_at FROM tweets t WHERE t.poll_id = p.id)
WHERE EXISTS (SELECT 1 FROM tweets t WHERE t.poll_id = p.id);

-- Step 4: Make expired_at NOT NULL after data migration
ALTER TABLE polls ALTER COLUMN expired_at SET NOT NULL;

-- Step 5: Add poll_id column to poll_choices table
ALTER TABLE poll_choices ADD COLUMN poll_id INT8;

-- Step 6: Create index for poll_id
CREATE INDEX poll_choices_poll_id_idx ON poll_choices (poll_id);

-- Step 7: Add foreign key constraint
ALTER TABLE poll_choices 
    ADD CONSTRAINT fk_poll_choices_poll 
    FOREIGN KEY (poll_id) REFERENCES polls(id);

-- Step 8: Migrate data from polls_poll_choices join table to poll_choices.poll_id
UPDATE poll_choices pc 
SET poll_id = ppc.poll_id 
FROM polls_poll_choices ppc 
WHERE pc.id = ppc.poll_choices_id;

-- Step 9: Drop the old polls_poll_choices join table
DROP TABLE polls_poll_choices;
