-- Neon/Postgres migration for Yas-Hub Stories (no Supabase required)
CREATE TABLE IF NOT EXISTS yas_stories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  media_type TEXT NOT NULL CHECK (media_type IN ('text', 'image', 'video')),
  text_content TEXT NOT NULL DEFAULT '',
  media_url TEXT,
  music_url TEXT,
  media_size_bytes INTEGER,
  video_duration_sec INTEGER,
  cloudinary_public_id TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reactions JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_yas_stories_expires_at ON yas_stories (expires_at);
CREATE INDEX IF NOT EXISTS idx_yas_stories_user_id ON yas_stories (user_id);

CREATE TABLE IF NOT EXISTS yas_story_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id UUID NOT NULL,
  reporter_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_yas_story_reports_story_id ON yas_story_reports (story_id);