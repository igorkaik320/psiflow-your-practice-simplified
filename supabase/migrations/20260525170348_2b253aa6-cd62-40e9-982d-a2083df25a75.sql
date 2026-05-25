
REVOKE EXECUTE ON FUNCTION public.current_clinica_id() FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.current_clinica_id() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.set_clinica_id()    FROM PUBLIC, anon;
