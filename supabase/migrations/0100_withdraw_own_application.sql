-- Applicant self-withdraw via server function (service_role only).
-- Verifies code + email + phone (last 9 digits, >= 8 digits entered) before withdrawing.

CREATE OR REPLACE FUNCTION public.withdraw_application(_code text, _email text, _phone text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _app record;
  _in_digits text;
  _db_digits text;
BEGIN
  SELECT id, status, phone
    INTO _app
    FROM public.candidate_applications
   WHERE upper(code) = upper(trim(COALESCE(_code, '')))
     AND lower(email) = lower(trim(COALESCE(_email, '')))
   FOR UPDATE;

  _in_digits := regexp_replace(COALESCE(_phone, ''), '\D', '', 'g');
  _db_digits := regexp_replace(COALESCE(_app.phone, ''), '\D', '', 'g');

  IF _app.id IS NULL
     OR length(_in_digits) < 8
     OR length(_db_digits) < 8
     OR right(_in_digits, 9) <> right(_db_digits, 9) THEN
    RETURN 'mismatch';
  END IF;

  IF _app.status NOT IN ('submitted', 'reviewing', 'needs_info', 'interview')
     OR EXISTS (SELECT 1 FROM public.members WHERE application_id = _app.id) THEN
    RETURN 'not_allowed';
  END IF;

  INSERT INTO public.application_status_history(
    application_id,
    old_status,
    new_status,
    note,
    changed_by,
    reviewer_member_id,
    reviewer_member_code,
    reviewer_name,
    reviewer_department,
    reviewer_position
  )
  VALUES (
    _app.id,
    _app.status,
    'withdrawn',
    '',
    NULL,
    NULL,
    '',
    'Ứng viên tự rút',
    '',
    ''
  );

  PERFORM set_config('tml.status_logged', '1', true);
  UPDATE public.candidate_applications SET status = 'withdrawn' WHERE id = _app.id;
  PERFORM set_config('tml.status_logged', '', true);

  UPDATE public.application_wishes
     SET status = 'withdrawn',
         decided_at = now(),
         decided_by = NULL
   WHERE application_id = _app.id;

  RETURN 'ok';
END $$;

REVOKE ALL ON FUNCTION public.withdraw_application(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.withdraw_application(text, text, text) TO service_role;
