-- TASK-GE-282: summary status waits until no wish is pending,
-- and inserting a member settles wishes automatically.
-- Idempotent: safe to re-run in Supabase SQL Editor.

CREATE OR REPLACE FUNCTION public._application_summary_status(_app uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN EXISTS (SELECT 1 FROM public.members WHERE application_id = _app) THEN 'approved'
    WHEN EXISTS (SELECT 1 FROM public.application_wishes WHERE application_id = _app AND status = 'interview') THEN 'interview'
    WHEN EXISTS (SELECT 1 FROM public.application_wishes WHERE application_id = _app AND status = 'needs_info') THEN 'needs_info'
    WHEN EXISTS (SELECT 1 FROM public.application_wishes WHERE application_id = _app AND status = 'reviewing') THEN 'reviewing'
    WHEN EXISTS (SELECT 1 FROM public.application_wishes WHERE application_id = _app AND status = 'submitted')
     AND EXISTS (SELECT 1 FROM public.application_wishes WHERE application_id = _app AND status = 'approved') THEN 'reviewing'
    WHEN EXISTS (SELECT 1 FROM public.application_wishes WHERE application_id = _app AND status = 'submitted') THEN 'submitted'
    WHEN EXISTS (SELECT 1 FROM public.application_wishes WHERE application_id = _app AND status = 'approved') THEN 'approved'
    WHEN EXISTS (SELECT 1 FROM public.application_wishes WHERE application_id = _app)
     AND NOT EXISTS (SELECT 1 FROM public.application_wishes WHERE application_id = _app AND status NOT IN ('rejected', 'closed')) THEN 'rejected'
    ELSE 'withdrawn'
  END
$$;

REVOKE ALL ON FUNCTION public._application_summary_status(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public._on_member_admitted_settle_wishes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public._settle_approved_wishes(NEW.application_id);
  RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION public._on_member_admitted_settle_wishes() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS members_settle_wishes ON public.members;
CREATE TRIGGER members_settle_wishes
  AFTER INSERT ON public.members
  FOR EACH ROW
  WHEN (NEW.application_id IS NOT NULL)
  EXECUTE FUNCTION public._on_member_admitted_settle_wishes();
