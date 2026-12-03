-- ============================================================
-- Luna's English Adventure — Neon Postgres schema
-- Apply via: psql "$DATABASE_URL" -f schema.sql
-- ============================================================

-- Students (ADA is one student; schema supports siblings)
CREATE TABLE IF NOT EXISTS students (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Sections/topics (mirrors assets/js/registry.js TOPICS ids)
CREATE TABLE IF NOT EXISTS topics (
  id          TEXT PRIMARY KEY,          -- e.g. 'food', 'g1', 'toys'
  title       TEXT NOT NULL,
  module_no   INT NOT NULL,
  icon        TEXT NOT NULL
);

-- Progress per student x topic (completed sections)
CREATE TABLE IF NOT EXISTS progress (
  student_id  INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  topic_id    TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  completed   BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, topic_id)
);

-- Answers / mistakes per student
CREATE TABLE IF NOT EXISTS answers (
  id          BIGSERIAL PRIMARY KEY,
  student_id  INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  event_id    TEXT NOT NULL,
  topic_id    TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  question    TEXT NOT NULL,
  correct     TEXT NOT NULL,
  chosen      TEXT,
  was_correct BOOLEAN NOT NULL,
  answered_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Migrate existing local installations before enabling idempotent sync.
ALTER TABLE answers ADD COLUMN IF NOT EXISTS event_id TEXT;
UPDATE answers SET event_id='legacy-' || id::text WHERE event_id IS NULL;
ALTER TABLE answers ALTER COLUMN event_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS answers_student_idx ON answers(student_id, answered_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS answers_student_event_uq ON answers(student_id, event_id);
CREATE UNIQUE INDEX IF NOT EXISTS students_name_uq ON students(name);

-- Star totals per student
CREATE TABLE IF NOT EXISTS stars (
  student_id  INT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
  total       INT NOT NULL DEFAULT 0
);

-- Synced device clock (used as the last-write-wins tiebreaker)
CREATE TABLE IF NOT EXISTS sync_meta (
  student_id  INT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
  last_sync   TIMESTAMPTZ NOT NULL DEFAULT now()
);
