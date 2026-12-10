CREATE TABLE IF NOT EXISTS accounts (
  id BIGSERIAL PRIMARY KEY,
  username VARCHAR(64) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name VARCHAR(160) NOT NULL,
  role VARCHAR(16) NOT NULL CHECK (role IN ('student', 'teacher')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  status VARCHAR(16) NOT NULL DEFAULT 'approved',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE accounts ADD COLUMN IF NOT EXISTS status VARCHAR(16) NOT NULL DEFAULT 'approved';
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS requested_class VARCHAR(24);

CREATE TABLE IF NOT EXISTS system_settings (
  key VARCHAR(100) PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by BIGINT REFERENCES accounts(id)
);

CREATE TABLE IF NOT EXISTS classes (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  grade SMALLINT NOT NULL CHECK (grade BETWEEN 6 AND 9),
  created_by BIGINT REFERENCES accounts(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS enrollments (
  student_id BIGINT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (student_id, class_id)
);

CREATE TABLE IF NOT EXISTS learning_categories (
  id BIGSERIAL PRIMARY KEY,
  kind VARCHAR(16) NOT NULL CHECK (kind IN ('group', 'topic')),
  name VARCHAR(160) NOT NULL,
  created_by BIGINT REFERENCES accounts(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  archived_at TIMESTAMPTZ,
  UNIQUE (kind, name)
);

ALTER TABLE learning_categories ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS lessons (
  id BIGSERIAL PRIMARY KEY,
  slug VARCHAR(180) NOT NULL UNIQUE,
  title VARCHAR(220) NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  objectives TEXT NOT NULL DEFAULT '',
  content_html TEXT NOT NULL DEFAULT '',
  grade SMALLINT CHECK (grade BETWEEN 6 AND 9),
  group_id BIGINT REFERENCES learning_categories(id) ON DELETE SET NULL,
  topic_id BIGINT REFERENCES learning_categories(id) ON DELETE SET NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  visibility VARCHAR(24) NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'authenticated', 'grade_or_class', 'teacher_only')),
  created_by BIGINT REFERENCES accounts(id),
  updated_by BIGINT REFERENCES accounts(id),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS lessons_browse_idx ON lessons (status, visibility, grade, updated_at DESC);
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS cover_image VARCHAR(255);

CREATE TABLE IF NOT EXISTS lesson_categories (
  lesson_id BIGINT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  category_id BIGINT NOT NULL REFERENCES learning_categories(id) ON DELETE CASCADE,
  PRIMARY KEY (lesson_id, category_id)
);
CREATE INDEX IF NOT EXISTS lesson_categories_category_idx ON lesson_categories (category_id, lesson_id);
INSERT INTO lesson_categories (lesson_id, category_id)
SELECT id, group_id FROM lessons WHERE group_id IS NOT NULL
ON CONFLICT DO NOTHING;
INSERT INTO lesson_categories (lesson_id, category_id)
SELECT id, topic_id FROM lessons WHERE topic_id IS NOT NULL
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS lesson_class_scopes (
  lesson_id BIGINT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  PRIMARY KEY (lesson_id, class_id)
);

CREATE TABLE IF NOT EXISTS resources (
  id BIGSERIAL PRIMARY KEY,
  lesson_id BIGINT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  title VARCHAR(220) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  kind VARCHAR(16) NOT NULL CHECK (kind IN ('file', 'link')),
  original_filename VARCHAR(255),
  storage_filename VARCHAR(255),
  mime_type VARCHAR(120),
  size_bytes BIGINT,
  external_url TEXT,
  created_by BIGINT REFERENCES accounts(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  archived_at TIMESTAMPTZ,
  CHECK ((kind = 'file' AND storage_filename IS NOT NULL) OR (kind = 'link' AND external_url IS NOT NULL))
);

ALTER TABLE resources ALTER COLUMN lesson_id DROP NOT NULL;
ALTER TABLE resources ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
CREATE TABLE IF NOT EXISTS resource_lessons (
  resource_id BIGINT NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  lesson_id BIGINT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (resource_id, lesson_id)
);
INSERT INTO resource_lessons (resource_id, lesson_id)
SELECT id, lesson_id FROM resources WHERE lesson_id IS NOT NULL
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS lesson_objectives (
  id BIGSERIAL PRIMARY KEY,
  lesson_id BIGINT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS lesson_objectives_order_idx ON lesson_objectives (lesson_id, sort_order);

INSERT INTO lesson_objectives (lesson_id, body, sort_order)
SELECT id, objectives, 0 FROM lessons
WHERE BTRIM(objectives) <> ''
  AND NOT EXISTS (SELECT 1 FROM lesson_objectives objective WHERE objective.lesson_id = lessons.id);

CREATE TABLE IF NOT EXISTS lesson_objective_progress (
  objective_id BIGINT NOT NULL REFERENCES lesson_objectives(id) ON DELETE CASCADE,
  student_id BIGINT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (objective_id, student_id)
);

CREATE TABLE IF NOT EXISTS lesson_knowledge_maps (
  lesson_id BIGINT PRIMARY KEY REFERENCES lessons(id) ON DELETE CASCADE,
  nodes JSONB NOT NULL DEFAULT '[]'::jsonb,
  edges JSONB NOT NULL DEFAULT '[]'::jsonb,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by BIGINT REFERENCES accounts(id)
);

CREATE TABLE IF NOT EXISTS lesson_annotations (
  id BIGSERIAL PRIMARY KEY,
  lesson_id BIGINT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  account_id BIGINT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  quote TEXT NOT NULL,
  prefix TEXT NOT NULL DEFAULT '',
  suffix TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  color VARCHAR(16) NOT NULL DEFAULT 'yellow',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE lesson_annotations ADD COLUMN IF NOT EXISTS color VARCHAR(16) NOT NULL DEFAULT 'yellow';
ALTER TABLE lesson_annotations ADD COLUMN IF NOT EXISTS start_offset INTEGER;
ALTER TABLE lesson_annotations ADD COLUMN IF NOT EXISTS end_offset INTEGER;

CREATE INDEX IF NOT EXISTS lesson_annotations_owner_idx ON lesson_annotations (lesson_id, account_id, created_at DESC);

CREATE TABLE IF NOT EXISTS lesson_comments (
  id BIGSERIAL PRIMARY KEY,
  lesson_id BIGINT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  account_id BIGINT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  parent_id BIGINT REFERENCES lesson_comments(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden', 'deleted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS lesson_comments_lesson_idx ON lesson_comments (lesson_id, parent_id, created_at);

CREATE TABLE IF NOT EXISTS solution_topics (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(220) NOT NULL,
  prompt TEXT NOT NULL DEFAULT '',
  grade SMALLINT CHECK (grade BETWEEN 6 AND 9),
  status VARCHAR(16) NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  created_by BIGINT NOT NULL REFERENCES accounts(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE solution_topics ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS solution_topic_classes (
  topic_id BIGINT NOT NULL REFERENCES solution_topics(id) ON DELETE CASCADE,
  class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  PRIMARY KEY (topic_id, class_id)
);

CREATE TABLE IF NOT EXISTS solution_entries (
  id BIGSERIAL PRIMARY KEY,
  public_code VARCHAR(32) NOT NULL UNIQUE,
  topic_id BIGINT REFERENCES solution_topics(id) ON DELETE SET NULL,
  submitted_by BIGINT REFERENCES accounts(id),
  submitted_by_name VARCHAR(160),
  title VARCHAR(220) NOT NULL,
  problem TEXT NOT NULL,
  evidence TEXT NOT NULL DEFAULT '',
  perspectives TEXT NOT NULL DEFAULT '',
  solution TEXT NOT NULL,
  action_steps TEXT NOT NULL,
  follow_up TEXT NOT NULL DEFAULT '',
  avoid_note TEXT NOT NULL DEFAULT '',
  source_note TEXT NOT NULL DEFAULT '',
  categories TEXT[] NOT NULL DEFAULT '{}',
  status VARCHAR(24) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending', 'changes_requested', 'approved', 'rejected', 'hidden')),
  teacher_note TEXT NOT NULL DEFAULT '',
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  approved_at TIMESTAMPTZ,
  approved_by BIGINT REFERENCES accounts(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE solution_entries ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
ALTER TABLE solution_entries ALTER COLUMN submitted_by DROP NOT NULL;
ALTER TABLE solution_entries ADD COLUMN IF NOT EXISTS submitted_by_name VARCHAR(160);

CREATE INDEX IF NOT EXISTS solution_entries_browse_idx ON solution_entries (status, featured, approved_at DESC);
CREATE INDEX IF NOT EXISTS solution_entries_topic_idx ON solution_entries (topic_id, status, updated_at DESC);

CREATE TABLE IF NOT EXISTS solution_entry_revisions (
  id BIGSERIAL PRIMARY KEY,
  entry_id BIGINT NOT NULL REFERENCES solution_entries(id) ON DELETE CASCADE,
  revision_number INTEGER NOT NULL,
  problem TEXT NOT NULL,
  evidence TEXT NOT NULL,
  solution TEXT NOT NULL,
  action_steps TEXT NOT NULL,
  follow_up TEXT NOT NULL DEFAULT '',
  status VARCHAR(24) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'changes_requested', 'approved', 'rejected')),
  teacher_note TEXT NOT NULL DEFAULT '',
  reviewed_by BIGINT REFERENCES accounts(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (entry_id, revision_number)
);

CREATE INDEX IF NOT EXISTS solution_entry_revisions_entry_idx ON solution_entry_revisions (entry_id, revision_number DESC);

INSERT INTO solution_entry_revisions (entry_id, revision_number, problem, evidence, solution, action_steps, follow_up, status, teacher_note, reviewed_by, reviewed_at, created_at, updated_at)
SELECT id, 1, problem, CONCAT_WS(E'\n\n', evidence, perspectives), solution, action_steps, follow_up,
       CASE WHEN status = 'approved' THEN 'approved' WHEN status = 'changes_requested' THEN 'changes_requested' WHEN status = 'rejected' THEN 'rejected' ELSE 'pending' END,
       teacher_note, approved_by, approved_at, created_at, updated_at
FROM solution_entries
WHERE NOT EXISTS (SELECT 1 FROM solution_entry_revisions revision WHERE revision.entry_id = solution_entries.id);

CREATE TABLE IF NOT EXISTS solution_comments (
  id BIGSERIAL PRIMARY KEY,
  entry_id BIGINT NOT NULL REFERENCES solution_entries(id) ON DELETE CASCADE,
  account_id BIGINT NOT NULL REFERENCES accounts(id),
  parent_id BIGINT REFERENCES solution_comments(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden', 'deleted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS solution_reports (
  id BIGSERIAL PRIMARY KEY,
  entry_id BIGINT NOT NULL REFERENCES solution_entries(id) ON DELETE CASCADE,
  reported_by BIGINT NOT NULL REFERENCES accounts(id),
  reason VARCHAR(500) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
  reviewed_by BIGINT REFERENCES accounts(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (entry_id, reported_by)
);

CREATE TABLE IF NOT EXISTS lesson_writing_activities (
  id BIGSERIAL PRIMARY KEY,
  lesson_id BIGINT NOT NULL UNIQUE REFERENCES lessons(id) ON DELETE CASCADE,
  instructions TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by BIGINT NOT NULL REFERENCES accounts(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lesson_writing_drafts (
  id BIGSERIAL PRIMARY KEY,
  activity_id BIGINT NOT NULL REFERENCES lesson_writing_activities(id) ON DELETE CASCADE,
  student_id BIGINT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  before_text TEXT NOT NULL DEFAULT '',
  after_text TEXT NOT NULL DEFAULT '',
  revision_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (activity_id, student_id)
);

CREATE TABLE IF NOT EXISTS lesson_writing_cards (
  id BIGSERIAL PRIMARY KEY,
  draft_id BIGINT NOT NULL REFERENCES lesson_writing_drafts(id) ON DELETE CASCADE,
  step VARCHAR(8) NOT NULL CHECK (step IN ('red', 'yellow', 'blue', 'green')),
  position_note VARCHAR(500) NOT NULL,
  issue_note TEXT NOT NULL,
  suggestion TEXT NOT NULL,
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS session (
  sid VARCHAR NOT NULL COLLATE "default" PRIMARY KEY,
  sess JSON NOT NULL,
  expire TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS session_expire_idx ON session (expire);
