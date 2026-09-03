ALTER TABLE workspaces
ADD COLUMN owner_id INT NULL;

UPDATE workspaces
SET owner_id = created_by
WHERE owner_id IS NULL;
