DROP FUNCTION IF EXISTS public.verify_member_library_pass(text);
DROP FUNCTION IF EXISTS public.has_member_library_access(text);
DROP TABLE IF EXISTS public.member_library_sessions;
DROP FUNCTION IF EXISTS public.rotate_member_pass(uuid);
DROP FUNCTION IF EXISTS public.my_pass();
DROP TABLE IF EXISTS public.member_passes;
