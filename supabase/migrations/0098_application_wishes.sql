-- TASK-GE-281: per-wish status tracking in application_wishes.
-- Idempotent: safe to re-run in Supabase SQL Editor.

-- a) application_wishes table ------------------------------------------------
CREATE TABLE IF NOT EXISTS public.application_wishes (
  application_id uuid NOT NULL REFERENCES public.candidate_applications(id) ON DELETE CASCADE,
  rank smallint NOT NULL CHECK (rank >= 1),
  department text NOT NULL,
  position text NOT NULL,
  status text NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted','reviewing','needs_info','interview','approved','rejected','withdrawn','closed')),
  decided_at timestamptz,
  decided_by uuid,
  PRIMARY KEY (application_id, rank)
);

CREATE INDEX IF NOT EXISTS application_wishes_dept_status_idx
  ON public.application_wishes (department, status);

ALTER TABLE public.application_wishes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.application_wishes FROM anon, authenticated;
GRANT SELECT ON public.application_wishes TO authenticated;
GRANT ALL ON public.application_wishes TO service_role;

DROP POLICY IF EXISTS "Application wishes readable by editors" ON public.application_wishes;
CREATE POLICY "Application wishes readable by editors" ON public.application_wishes
  FOR SELECT TO authenticated
  USING (public.has_perm('candidates.edit'));

-- b) Wish columns on application_status_history ----------------------------
ALTER TABLE public.application_status_history
  ADD COLUMN IF NOT EXISTS wish_rank smallint,
  ADD COLUMN IF NOT EXISTS wish_department text NOT NULL DEFAULT '';

-- c) Seed wishes when a new application is inserted ------------------------
CREATE OR REPLACE FUNCTION public._seed_application_wishes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.application_wishes(application_id, rank, department, position, status)
  SELECT NEW.id, c.ord::smallint, COALESCE(c.item->>'department', ''), COALESCE(c.item->>'position', ''), NEW.status
  FROM jsonb_array_elements(COALESCE(NEW.choices, '[]'::jsonb)) WITH ORDINALITY AS c(item, ord)
  ON CONFLICT (application_id, rank) DO NOTHING;
  RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION public._seed_application_wishes() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS application_wishes_seed ON public.candidate_applications;
CREATE TRIGGER application_wishes_seed
  AFTER INSERT ON public.candidate_applications
  FOR EACH ROW EXECUTE FUNCTION public._seed_application_wishes();

-- d) Settle wishes once an applicant is admitted into members --------------
CREATE OR REPLACE FUNCTION public._settle_approved_wishes(_app uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _dept text;
  _pos text;
  _matched_rank smallint;
BEGIN
  SELECT department, position INTO _dept, _pos
  FROM public.members
  WHERE application_id = _app
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  SELECT rank INTO _matched_rank
  FROM public.application_wishes
  WHERE application_id = _app
    AND department = _dept
  ORDER BY (position = _pos) DESC, rank ASC
  LIMIT 1;

  UPDATE public.application_wishes
  SET status = CASE WHEN rank = _matched_rank THEN 'approved' ELSE 'closed' END
  WHERE application_id = _app;

  RETURN true;
END $$;

REVOKE ALL ON FUNCTION public._settle_approved_wishes(uuid) FROM PUBLIC, anon, authenticated;

-- e) Derive summary status for candidate_applications ----------------------
CREATE OR REPLACE FUNCTION public._application_summary_status(_app uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN EXISTS (SELECT 1 FROM public.members WHERE application_id = _app) THEN 'approved'
    WHEN EXISTS (SELECT 1 FROM public.application_wishes WHERE application_id = _app AND status = 'approved') THEN 'approved'
    WHEN EXISTS (SELECT 1 FROM public.application_wishes WHERE application_id = _app)
     AND NOT EXISTS (SELECT 1 FROM public.application_wishes WHERE application_id = _app AND status NOT IN ('rejected', 'closed')) THEN 'rejected'
    WHEN EXISTS (SELECT 1 FROM public.application_wishes WHERE application_id = _app AND status = 'interview') THEN 'interview'
    WHEN EXISTS (SELECT 1 FROM public.application_wishes WHERE application_id = _app AND status = 'needs_info') THEN 'needs_info'
    WHEN EXISTS (SELECT 1 FROM public.application_wishes WHERE application_id = _app AND status = 'reviewing') THEN 'reviewing'
    WHEN EXISTS (SELECT 1 FROM public.application_wishes WHERE application_id = _app AND status = 'submitted') THEN 'submitted'
    ELSE 'withdrawn'
  END
$$;

REVOKE ALL ON FUNCTION public._application_summary_status(uuid) FROM PUBLIC, anon, authenticated;

-- f) RPC to review a single wish -------------------------------------------
CREATE OR REPLACE FUNCTION public.set_wish_status(_app uuid, _rank smallint, _status text, _note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _app_status text;
  _old_wish text;
  _wish_dept text;
  _m record;
  _role text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_perm('candidates.edit') THEN
    RAISE EXCEPTION 'Bạn không có quyền xử lý hồ sơ này.';
  END IF;
  IF _status NOT IN ('submitted','reviewing','needs_info','interview','approved','rejected') THEN
    RAISE EXCEPTION 'Trạng thái không hợp lệ.';
  END IF;

  SELECT status INTO _app_status FROM public.candidate_applications WHERE id = _app FOR UPDATE;
  IF _app_status IS NULL THEN
    RAISE EXCEPTION 'Không tìm thấy hồ sơ.';
  END IF;

  SELECT status, department INTO _old_wish, _wish_dept
  FROM public.application_wishes
  WHERE application_id = _app AND rank = _rank
  FOR UPDATE;
  IF _old_wish IS NULL THEN
    RAISE EXCEPTION 'Không tìm thấy nguyện vọng.';
  END IF;

  IF _app_status = 'withdrawn' THEN
    RAISE EXCEPTION 'Hồ sơ đã rút, không thể xét nguyện vọng.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.members WHERE application_id = _app) THEN
    RAISE EXCEPTION 'Hồ sơ đã kết nạp, không thể đổi nguyện vọng.';
  END IF;

  IF _old_wish = _status AND COALESCE(trim(_note), '') = '' THEN
    RETURN;
  END IF;

  UPDATE public.application_wishes
  SET status = _status, decided_at = now(), decided_by = auth.uid()
  WHERE application_id = _app AND rank = _rank;

  SELECT m.id, m.member_code, m.full_name, m.department, m.position INTO _m
  FROM public.member_accounts a JOIN public.members m ON m.id = a.member_id WHERE a.user_id = auth.uid();
  _role := CASE WHEN public.is_admin() THEN 'Quản trị viên' ELSE 'Người xét duyệt' END;

  INSERT INTO public.application_status_history(
    application_id, old_status, new_status, note, changed_by,
    reviewer_member_id, reviewer_member_code, reviewer_name, reviewer_department, reviewer_position,
    wish_rank, wish_department
  )
  VALUES (
    _app, _old_wish, _status, left(COALESCE(trim(_note), ''), 2000), auth.uid(),
    _m.id, COALESCE(_m.member_code, ''), COALESCE(_m.full_name, (SELECT email FROM auth.users WHERE id = auth.uid()), ''),
    COALESCE(_m.department, ''), COALESCE(_m.position, _role),
    _rank, _wish_dept
  );

  PERFORM set_config('tml.status_logged', '1', true);
  UPDATE public.candidate_applications
  SET status = public._application_summary_status(_app)
  WHERE id = _app;
  PERFORM set_config('tml.status_logged', '', true);
END $$;

REVOKE ALL ON FUNCTION public.set_wish_status(uuid, smallint, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_wish_status(uuid, smallint, text, text) TO authenticated;

-- g) Sync wishes when set_application_status is called ---------------------
CREATE OR REPLACE FUNCTION public.set_application_status(_app uuid, _status text, _note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _old text; _m record; _role text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_perm('candidates.edit') THEN RAISE EXCEPTION 'Bạn không có quyền xử lý hồ sơ này.'; END IF;
  IF _status NOT IN ('submitted','reviewing','needs_info','interview','approved','rejected','withdrawn') THEN RAISE EXCEPTION 'Trạng thái không hợp lệ.'; END IF;
  SELECT status INTO _old FROM public.candidate_applications WHERE id = _app FOR UPDATE;
  IF _old IS NULL THEN RAISE EXCEPTION 'Không tìm thấy hồ sơ.'; END IF;
  IF _old = _status AND COALESCE(trim(_note),'') = '' THEN RETURN; END IF;
  SELECT m.id, m.member_code, m.full_name, m.department, m.position INTO _m
    FROM public.member_accounts a JOIN public.members m ON m.id = a.member_id WHERE a.user_id = auth.uid();
  _role := CASE WHEN public.is_admin() THEN 'Quản trị viên' ELSE 'Người xét duyệt' END;
  INSERT INTO public.application_status_history(application_id, old_status, new_status, note, changed_by,
    reviewer_member_id, reviewer_member_code, reviewer_name, reviewer_department, reviewer_position)
  VALUES (_app, _old, _status, left(COALESCE(trim(_note),''), 2000), auth.uid(),
    _m.id, COALESCE(_m.member_code,''), COALESCE(_m.full_name, (SELECT email FROM auth.users WHERE id = auth.uid()), ''),
    COALESCE(_m.department,''), COALESCE(_m.position, _role));
  PERFORM set_config('tml.status_logged', '1', true);
  UPDATE public.candidate_applications SET status = _status WHERE id = _app;
  PERFORM set_config('tml.status_logged', '', true);
  IF _status = 'approved' THEN
    IF NOT public._settle_approved_wishes(_app) AND _old <> _status THEN
      UPDATE public.application_wishes SET status = 'approved', decided_at = now(), decided_by = auth.uid()
      WHERE application_id = _app;
    END IF;
  ELSIF _old <> _status THEN
    UPDATE public.application_wishes SET status = _status, decided_at = now(), decided_by = auth.uid()
    WHERE application_id = _app;
  END IF;
END $$;
GRANT EXECUTE ON FUNCTION public.set_application_status(uuid, text, text) TO authenticated;

-- h) Backfill existing applications ----------------------------------------
INSERT INTO public.application_wishes(application_id, rank, department, position, status)
SELECT a.id, c.ord::smallint, COALESCE(c.item->>'department', ''), COALESCE(c.item->>'position', ''), a.status
FROM public.candidate_applications a
CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.choices, '[]'::jsonb)) WITH ORDINALITY AS c(item, ord)
ON CONFLICT (application_id, rank) DO NOTHING;

DO $$
BEGIN
  PERFORM public._settle_approved_wishes(a.id)
  FROM public.candidate_applications a
  WHERE a.status = 'approved';
END $$;

-- i) Truy vấn kiểm tra sau migration (chỉ đọc):
-- Liệt kê hồ sơ có mọi nguyện vọng đều 'closed' (thành viên đã kết nạp vào ban không khớp nguyện vọng nào).
-- SELECT a.code, a.full_name
-- FROM public.candidate_applications a
-- WHERE EXISTS (SELECT 1 FROM public.application_wishes w WHERE w.application_id = a.id)
--   AND NOT EXISTS (
--     SELECT 1 FROM public.application_wishes w
--     WHERE w.application_id = a.id AND w.status <> 'closed'
--   );
