-- TASK-128: publishing a recruitment period makes it public immediately; its start
-- date only decides when it begins accepting applications. A published period shows
-- "Sắp mở" until its start date, accepts applications from the start date through the
-- inclusive end date, then reads "Đã kết thúc". Dates are interpreted on the Vietnam
-- calendar (UTC+7) so the database, the server and the public page agree.
--
-- Public reads stay limited to published announcements (status open/scheduled) and the
-- enabled positions of those periods. Drafts, paused/cancelled periods, applicant rows
-- and internal configuration are never exposed.

CREATE OR REPLACE FUNCTION public.recruitment_today()
RETURNS date
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
$$;

-- One predicate, reused by every public policy below: a period is announced while it
-- is published and its inclusive end date has not passed.
CREATE OR REPLACE FUNCTION public.recruitment_period_is_public(
  _status text,
  _ends_on date
)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT _status IN ('open', 'scheduled')
     AND _ends_on >= public.recruitment_today()
$$;

-- a) Periods: name, description, dates and status are the only columns a published
--    row can carry; drafts, paused, cancelled and finished rows stay private.
DROP POLICY IF EXISTS "Open periods public" ON public.recruitment_periods;
DROP POLICY IF EXISTS "Public read announced periods" ON public.recruitment_periods;
CREATE POLICY "Public read announced periods" ON public.recruitment_periods
  FOR SELECT TO anon, authenticated
  USING (public.recruitment_period_is_public(status, ends_on));

-- Explicit public view: even if a future migration adds private columns to
-- recruitment_periods, public consumers receive only announcement-safe fields.
CREATE OR REPLACE VIEW public.recruitment_public_periods AS
SELECT id, name, description, starts_on, ends_on, status
FROM public.recruitment_periods
WHERE public.recruitment_period_is_public(status, ends_on);

GRANT SELECT ON public.recruitment_public_periods TO anon, authenticated;

-- b) Positions: only enabled positions of an announced period.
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
        AND public.recruitment_period_is_public(p.status, p.ends_on)
    )
  );

-- c) Question bank: shared topics (period_id IS NULL) and topics bound to an announced
--    period only. Configuration of drafts and paused periods stays internal.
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
          AND public.recruitment_period_is_public(p.status, p.ends_on)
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
              AND public.recruitment_period_is_public(p.status, p.ends_on)
          )
        )
    )
  );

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
