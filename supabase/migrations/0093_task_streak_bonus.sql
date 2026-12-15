-- TASK-GE-250: Task Streak (Quy chế đánh giá đóng góp TML v2.0 / v2.1, Điều 2.2).
-- Finishing work on time, first try, builds a streak that never resets by time
-- (members.task_streak, with members.best_task_streak as the record) and pays a
-- percentage of that task's own points: 3–4 → +10%, 5–6 → +20%, 7–9 → +30%,
-- >= 10 → +50% (ceiling). A late report resets the streak to 0; a task with no due
-- date, a task that was sent back before, or a zero-point task keeps the streak
-- unchanged and pays no bonus. Leaders take no part in streaks or points.
-- Days are compared on the Vietnam calendar (Asia/Ho_Chi_Minh) against the day the
-- member actually reported (tasks.submitted_at), so a late review never hurts them.
-- A due date pushed later — or removed — after it had already passed is frozen with
-- tasks.overdue_extended, so an extension given too late cannot save the streak.

-- a) Columns ------------------------------------------------------------------
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS task_streak integer NOT NULL DEFAULT 0
  CHECK (task_streak >= 0);
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS best_task_streak integer NOT NULL DEFAULT 0
  CHECK (best_task_streak >= 0);
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS revision_count integer NOT NULL DEFAULT 0
  CHECK (revision_count >= 0);
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS overdue_extended boolean NOT NULL DEFAULT false;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS streak_at_completion integer;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS streak_bonus_pct integer NOT NULL DEFAULT 0
  CHECK (streak_bonus_pct >= 0);
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS streak_bonus_points integer NOT NULL DEFAULT 0
  CHECK (streak_bonus_points >= 0);

-- b) Late extensions are frozen -------------------------------------------------
-- Only an extension agreed before the deadline keeps the streak. Once the deadline
-- has passed, moving due_on later (or clearing it) on a task that is not done marks
-- the row for good, so approving it later still counts as late. The flag can never
-- be cleared, including by a direct write from the service role.
CREATE OR REPLACE FUNCTION public._tasks_track_overdue_extension()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.overdue_extended THEN
    NEW.overdue_extended := true;
    RETURN NEW;
  END IF;
  IF OLD.status <> 'done'
     AND OLD.due_on IS NOT NULL
     AND NEW.due_on IS DISTINCT FROM OLD.due_on
     AND (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date > OLD.due_on
     AND (NEW.due_on IS NULL OR NEW.due_on > OLD.due_on) THEN
    NEW.overdue_extended := true;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public._tasks_track_overdue_extension() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tasks_track_overdue_extension ON public.tasks;
CREATE TRIGGER tasks_track_overdue_extension
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public._tasks_track_overdue_extension();

-- c) Streak maths --------------------------------------------------------------
-- Same tiers as src/lib/task-streak.ts (TASK_STREAK_TIERS); keep both in step.
CREATE OR REPLACE FUNCTION public._task_streak_bonus_pct(_streak int)
RETURNS int LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE
    WHEN COALESCE(_streak, 0) >= 10 THEN 50
    WHEN COALESCE(_streak, 0) >= 7 THEN 30
    WHEN COALESCE(_streak, 0) >= 5 THEN 20
    WHEN COALESCE(_streak, 0) >= 3 THEN 10
    ELSE 0
  END
$$;
REVOKE ALL ON FUNCTION public._task_streak_bonus_pct(int) FROM PUBLIC, anon, authenticated;

-- `::numeric` keeps round() half away from zero, so 5đ × 50% = 2.5 → +3đ (the
-- Quy chế table) and matches Math.round in TypeScript; a small 5đ task at +10%
-- still earns the minimum +1đ.
CREATE OR REPLACE FUNCTION public._task_streak_bonus_points(_base_points int, _pct int)
RETURNS int LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE
    WHEN COALESCE(_base_points, 0) > 0 AND COALESCE(_pct, 0) > 0
      THEN GREATEST(1, round((_base_points * _pct)::numeric / 100)::int)
    ELSE 0
  END
$$;
REVOKE ALL ON FUNCTION public._task_streak_bonus_points(int, int) FROM PUBLIC, anon, authenticated;

-- d) Members can never write their own streak ----------------------------------
-- Same body as 0075 plus the two streak columns: nobody inserts a member with a
-- streak already running and nobody edits one from the browser.
CREATE OR REPLACE FUNCTION public._guard_member_write()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  -- Definer functions and the service role use their own checked write paths.
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NOT public.has_perm('members.edit', NEW.department) THEN
      RAISE EXCEPTION 'Bạn không có quyền thêm thành viên vào Ban này';
    END IF;
    IF NOT public.can_assign_position(NEW.position) THEN
      RAISE EXCEPTION 'Chỉ được gán chức vụ thấp hơn chức vụ của bạn';
    END IF;
    IF COALESCE(NEW.contribution_points, 0) <> 0 THEN
      RAISE EXCEPTION 'Không được đặt điểm đóng góp khi thêm thành viên';
    END IF;
    IF COALESCE(NEW.task_streak, 0) <> 0 OR COALESCE(NEW.best_task_streak, 0) <> 0 THEN
      RAISE EXCEPTION 'Không được đặt chuỗi nhiệm vụ khi thêm thành viên';
    END IF;
    IF COALESCE(NEW.is_leader, false) AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Chỉ Quản trị viên được gán thẻ Lãnh đạo';
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE
  IF NEW.id <> OLD.id
     OR NEW.member_code IS DISTINCT FROM OLD.member_code
     OR NEW.contribution_points IS DISTINCT FROM OLD.contribution_points
     OR NEW.task_streak IS DISTINCT FROM OLD.task_streak
     OR NEW.best_task_streak IS DISTINCT FROM OLD.best_task_streak
     OR NEW.application_id IS DISTINCT FROM OLD.application_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Không được sửa trực tiếp mã thành viên, điểm đóng góp, chuỗi nhiệm vụ hay hồ sơ gốc';
  END IF;

  IF NEW.is_leader IS DISTINCT FROM OLD.is_leader AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Chỉ Quản trị viên được gán thẻ Lãnh đạo';
  END IF;

  IF NOT public.outranks(OLD.id) THEN
    RAISE EXCEPTION 'Chỉ được sửa hồ sơ của người có chức vụ thấp hơn bạn';
  END IF;

  IF NOT public.has_perm('members.edit', OLD.department) THEN
    RAISE EXCEPTION 'Bạn không có quyền sửa hồ sơ thành viên này';
  END IF;

  IF NEW.department IS DISTINCT FROM OLD.department OR NEW.position IS DISTINCT FROM OLD.position THEN
    IF NOT public.has_perm('members.edit', NEW.department) THEN
      RAISE EXCEPTION 'Bạn không có quyền đổi Ban hoặc chức vụ của thành viên này';
    END IF;
    IF NOT public.can_assign_position(NEW.position) THEN
      RAISE EXCEPTION 'Chỉ được gán chức vụ thấp hơn chức vụ của bạn';
    END IF;
  END IF;

  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public._guard_member_write() FROM PUBLIC, anon, authenticated;

-- e) Points ledger: leaders earn nothing, streak rows included -------------------
-- Same body as 0075 with `kind = 'streak'` treated like a task reward.
CREATE OR REPLACE FUNCTION public._apply_points(
  _member uuid,
  _delta int,
  _reason text,
  _kind text,
  _task uuid,
  _evidence text[] DEFAULT '{}'
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _bal int;
BEGIN
  IF EXISTS (SELECT 1 FROM public.members WHERE id = _member AND is_leader) THEN
    IF _kind IN ('task', 'streak') THEN RETURN; END IF;
    RAISE EXCEPTION 'Người có thẻ Lãnh đạo không nhận điểm đóng góp';
  END IF;
  UPDATE public.members SET contribution_points = contribution_points + _delta WHERE id = _member RETURNING contribution_points INTO _bal;
  IF _bal IS NULL THEN RAISE EXCEPTION 'Không tìm thấy thành viên'; END IF;
  INSERT INTO public.point_transactions(member_id, delta, reason, kind, task_id, balance_after, created_by, evidence_paths)
  VALUES (_member, _delta, _reason, _kind, _task, _bal, auth.uid(), COALESCE(_evidence, ARRAY[]::text[]));
END $$;
REVOKE EXECUTE ON FUNCTION public._apply_points(uuid, int, text, text, uuid, text[]) FROM PUBLIC, anon, authenticated;

-- f) Review: streak changes only here -------------------------------------------
-- Same permission checks as 0067. Sending work back bumps revision_count (a rewritten
-- task keeps the streak but earns no bonus); approving settles the streak, snapshots
-- the result on the task and writes the two ledger rows (task, then streak bonus).
CREATE OR REPLACE FUNCTION public.review_task(_task uuid, _approve boolean, _note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  t public.tasks;
  _cur_streak int;
  _is_leader boolean;
  _submitted_day date;
  _new_streak int;
  _streak_snapshot int;
  _bonus_pct int := 0;
  _bonus_pts int := 0;
BEGIN
  SELECT * INTO t FROM public.tasks WHERE id = _task FOR UPDATE;
  IF t.id IS NULL OR NOT public.has_perm('tasks.edit', t.department) THEN RAISE EXCEPTION 'Không có quyền'; END IF;
  IF NOT public.is_admin() AND t.created_by IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Chỉ người giao việc mới được duyệt nhiệm vụ này';
  END IF;
  IF t.assignee_id = public.my_member_id() AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Không thể tự duyệt nhiệm vụ của chính mình';
  END IF;
  IF t.status <> 'submitted' THEN RAISE EXCEPTION 'Nhiệm vụ chưa được nộp báo cáo'; END IF;

  IF NOT _approve THEN
    IF length(trim(COALESCE(_note,''))) < 3 THEN RAISE EXCEPTION 'Vui lòng nhập lý do yêu cầu làm lại'; END IF;
    UPDATE public.tasks
       SET status = 'revision', review_note = _note, reviewed_by = auth.uid(),
           revision_count = revision_count + 1
     WHERE id = _task;
    RETURN;
  END IF;

  SELECT m.task_streak, m.is_leader INTO _cur_streak, _is_leader
    FROM public.members m WHERE m.id = t.assignee_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Không tìm thấy thành viên'; END IF;
  _cur_streak := COALESCE(_cur_streak, 0);

  _submitted_day := (COALESCE(t.submitted_at, now()) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;

  IF _is_leader THEN
    -- Leaders carry no streak; the snapshot stays empty so the card shows nothing.
    _streak_snapshot := NULL;
  ELSIF t.overdue_extended OR (t.due_on IS NOT NULL AND _submitted_day > t.due_on) THEN
    -- Late, or an extension granted after the deadline: the streak breaks.
    _new_streak := 0;
    _streak_snapshot := 0;
  ELSIF t.due_on IS NULL THEN
    _streak_snapshot := _cur_streak;
  ELSIF t.revision_count > 0 THEN
    -- On time but rewritten: keep the streak, earn no bonus on this one.
    _streak_snapshot := _cur_streak;
  ELSIF t.points <= 0 THEN
    -- A zero-point task cannot build a streak.
    _streak_snapshot := _cur_streak;
  ELSE
    _new_streak := _cur_streak + 1;
    _streak_snapshot := _new_streak;
    _bonus_pct := public._task_streak_bonus_pct(_new_streak);
    _bonus_pts := public._task_streak_bonus_points(t.points, _bonus_pct);
  END IF;

  IF NOT _is_leader AND _new_streak IS NOT NULL AND _new_streak IS DISTINCT FROM _cur_streak THEN
    UPDATE public.members
       SET task_streak = _new_streak,
           best_task_streak = GREATEST(best_task_streak, _new_streak)
     WHERE id = t.assignee_id;
  END IF;

  UPDATE public.tasks
     SET status = 'done',
         review_note = COALESCE(_note, ''),
         reviewed_by = auth.uid(),
         completed_at = now(),
         streak_at_completion = _streak_snapshot,
         streak_bonus_pct = _bonus_pct,
         streak_bonus_points = _bonus_pts
   WHERE id = _task;

  IF t.points > 0 THEN
    PERFORM public._apply_points(t.assignee_id, t.points, 'Hoàn thành: ' || t.title, 'task', t.id);
  END IF;
  IF NOT _is_leader AND _bonus_pts > 0 THEN
    PERFORM public._apply_points(
      t.assignee_id,
      _bonus_pts,
      'Thưởng chuỗi x' || _new_streak || ' (+' || _bonus_pct || '%): ' || t.title,
      'streak',
      t.id);
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.review_task(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_task(uuid, boolean, text) TO authenticated;

-- g) A member reads their own streak ---------------------------------------------
-- The members table stays closed; this definer read returns only the caller's row.
CREATE OR REPLACE FUNCTION public.my_task_streak()
RETURNS TABLE(task_streak int, best_task_streak int, is_leader boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.task_streak, m.best_task_streak, m.is_leader
  FROM public.members m
  WHERE m.id = public.my_member_id()
$$;
REVOKE ALL ON FUNCTION public.my_task_streak() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_task_streak() TO authenticated;

-- h) Leaderboard carries the streak ----------------------------------------------
-- Same body as 0079 plus the two streak columns; RETURNS TABLE cannot be replaced
-- in place, so the function is dropped first.
DROP FUNCTION IF EXISTS public.points_leaderboard();

CREATE OR REPLACE FUNCTION public.points_leaderboard()
RETURNS TABLE(
  id uuid,
  full_name text,
  member_code text,
  department text,
  "position" text,
  contribution_points int,
  avatar_path text,
  task_streak int,
  best_task_streak int
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.id, m.full_name, m.member_code, m.department, m.position, m.contribution_points,
         m.avatar_path, m.task_streak, m.best_task_streak
  FROM public.members m
  JOIN public.member_accounts a ON a.member_id = m.id AND a.account_status = 'active'
  WHERE m.status = 'active'
    AND NOT m.is_leader
    AND (public.is_admin() OR EXISTS (SELECT 1 FROM public.my_active_member()))
  ORDER BY m.contribution_points DESC, m.full_name
$$;
REVOKE ALL ON FUNCTION public.points_leaderboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.points_leaderboard() TO authenticated;

-- Kiểm tra sau khi chạy:
-- SELECT public._task_streak_bonus_pct(2), public._task_streak_bonus_pct(3), public._task_streak_bonus_pct(10); -- 0, 10, 50
-- SELECT public._task_streak_bonus_points(5, 50), public._task_streak_bonus_points(5, 10);                   -- 3, 1
-- SELECT count(*) FROM public.members WHERE task_streak <> 0 OR best_task_streak <> 0;                        -- 0 (không hồi tố)
-- SELECT task_streak, best_task_streak, is_leader FROM public.my_task_streak();
-- SELECT full_name, contribution_points, task_streak FROM public.points_leaderboard() LIMIT 5;
