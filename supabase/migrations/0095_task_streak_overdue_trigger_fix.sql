-- Fix _tasks_track_overdue_extension(): a task already submitted on time must not be flagged
-- as overdue_extended if its due_on is moved while waiting for review.
CREATE OR REPLACE FUNCTION public._tasks_track_overdue_extension()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.overdue_extended THEN
    NEW.overdue_extended := true;
    RETURN NEW;
  END IF;
  IF OLD.status NOT IN ('submitted', 'done')
     AND OLD.due_on IS NOT NULL
     AND NEW.due_on IS DISTINCT FROM OLD.due_on
     AND (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date > OLD.due_on
     AND (NEW.due_on IS NULL OR NEW.due_on > OLD.due_on) THEN
    NEW.overdue_extended := true;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public._tasks_track_overdue_extension() FROM PUBLIC, anon, authenticated;

-- SELECT pg_get_functiondef('public._tasks_track_overdue_extension()'::regprocedure);
