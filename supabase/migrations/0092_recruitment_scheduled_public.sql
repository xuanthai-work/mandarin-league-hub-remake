-- TASK-GE-247: recruitment periods support three publish modes:
--   - draft: internal only, never shown on /join.
--   - open: announced immediately on /join (shows "Sắp mở" before starts_on, accepts
--     applications from starts_on through inclusive ends_on, then "Đã kết thúc").
--   - scheduled: hidden until starts_on, then becomes public and accepts applications
--     automatically without anyone opening admin.
-- Dates are interpreted on the Vietnam calendar (UTC+7) so the database, the server
-- and the public page agree.
--
-- Public reads stay limited to published periods via table RLS (never a definer view).
-- Drafts, paused/cancelled periods, future scheduled periods, applicant rows and
-- internal configuration are never exposed.

DROP VIEW IF EXISTS public.recruitment_public_periods;

CREATE OR REPLACE FUNCTION public.recruitment_today()
RETURNS date
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
$$;

-- One predicate, reused by every public policy below: `open` is public until its
-- inclusive end date; `scheduled` is hidden until `starts_on` and public through `ends_on`.
CREATE OR REPLACE FUNCTION public.recruitment_period_is_public(
  _status text,
  _starts_on date,
  _ends_on date
)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT _status IN ('open', 'scheduled')
     AND _ends_on >= public.recruitment_today()
     AND (_status = 'open' OR _starts_on <= public.recruitment_today())
$$;

-- a) Periods: drafts, paused, cancelled, finished and future scheduled rows stay private.
DROP POLICY IF EXISTS "Open periods public" ON public.recruitment_periods;
DROP POLICY IF EXISTS "Public read announced periods" ON public.recruitment_periods;
CREATE POLICY "Public read announced periods" ON public.recruitment_periods
  FOR SELECT TO anon, authenticated
  USING (public.recruitment_period_is_public(status, starts_on, ends_on));

-- b) Positions: only enabled positions of a publicly visible period.
DROP POLICY IF EXISTS "Open positions public" ON public.recruitment_positions;
DROP POLICY IF EXISTS "Public read announced positions" ON public.recruitment_positions;
CREATE POLICY "Public read announced positions" ON public.recruitment_positions
  FOR SELECT TO anon, authenticated
  USING (
    enabled
    AND EXISTS (
      SELECT 1
      FROM public.recruitment_periods p
      WHERE p.id = period_id
        AND public.recruitment_period_is_public(p.status, p.starts_on, p.ends_on)
    )
  );

-- c) Question bank: shared topics (period_id IS NULL) and topics bound to a publicly
--    visible period only. Configuration of drafts and hidden periods stays internal.
DROP POLICY IF EXISTS "Visible topics public" ON public.recruitment_topics;
DROP POLICY IF EXISTS "Public read announced topics" ON public.recruitment_topics;
CREATE POLICY "Public read announced topics" ON public.recruitment_topics
  FOR SELECT TO anon, authenticated
  USING (
    visible
    AND (
      period_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.recruitment_periods p
        WHERE p.id = period_id
          AND public.recruitment_period_is_public(p.status, p.starts_on, p.ends_on)
      )
    )
  );

DROP POLICY IF EXISTS "Visible questions public" ON public.recruitment_questions;
DROP POLICY IF EXISTS "Public read announced questions" ON public.recruitment_questions;
CREATE POLICY "Public read announced questions" ON public.recruitment_questions
  FOR SELECT TO anon, authenticated
  USING (
    visible
    AND EXISTS (
      SELECT 1
      FROM public.recruitment_topics t
      WHERE t.id = topic_id
        AND t.visible
        AND (
          t.period_id IS NULL
          OR EXISTS (
            SELECT 1
            FROM public.recruitment_periods p
            WHERE p.id = t.period_id
              AND public.recruitment_period_is_public(p.status, p.starts_on, p.ends_on)
          )
        )
    )
  );

DROP FUNCTION IF EXISTS public.recruitment_period_is_public(text, date);

CREATE TABLE IF NOT EXISTS public.maintenance_runs (
  key text PRIMARY KEY,
  ran_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.maintenance_runs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.maintenance_runs FROM anon, authenticated;

DO $$
BEGIN
  INSERT INTO public.maintenance_runs (key) VALUES ('recruitment-legacy-scheduled-to-draft')
  ON CONFLICT (key) DO NOTHING;
  IF NOT FOUND THEN
    RETURN;
  END IF;
  UPDATE public.recruitment_periods SET status = 'draft' WHERE status = 'scheduled';
END $$;

-- d) Two announced periods may never overlap, so at most one period can accept
--    applications on any given day. This replaces the old single-`open` unique index,
--    which was wrong once a future campaign could be published while today's runs.
DROP INDEX IF EXISTS public.recruitment_one_open;

CREATE OR REPLACE FUNCTION public.recruitment_period_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status IN ('open', 'scheduled') AND NEW.ends_on >= public.recruitment_today() THEN
    IF EXISTS (
      SELECT 1
      FROM public.recruitment_periods p
      WHERE p.id <> NEW.id
        AND p.status IN ('open', 'scheduled')
        AND p.ends_on >= public.recruitment_today()
        AND daterange(p.starts_on, p.ends_on, '[]')
            && daterange(NEW.starts_on, NEW.ends_on, '[]')
    ) THEN
      RAISE EXCEPTION
        'Khoảng ngày của đợt "%" trùng với một đợt tuyển đã công bố. Hãy chọn ngày bắt đầu và kết thúc khác.',
        NEW.name
        USING ERRCODE = 'P0001';
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS recruitment_period_guard ON public.recruitment_periods;
CREATE TRIGGER recruitment_period_guard
  BEFORE INSERT OR UPDATE ON public.recruitment_periods
  FOR EACH ROW EXECUTE FUNCTION public.recruitment_period_guard();
