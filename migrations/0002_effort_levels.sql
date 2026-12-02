ALTER TABLE enrollments ADD COLUMN effort_percent INTEGER NOT NULL DEFAULT 100 CHECK (effort_percent IN (25,50,75,100));
ALTER TABLE completions ADD COLUMN effort_percent INTEGER NOT NULL DEFAULT 100 CHECK (effort_percent IN (25,50,75,100));
