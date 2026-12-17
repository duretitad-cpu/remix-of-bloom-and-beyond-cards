CREATE OR REPLACE FUNCTION public.crm_delete_contact(p_token uuid, p_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
BEGIN
  IF NOT public.crm_token_valid(p_token) THEN RETURN NULL; END IF;
  DELETE FROM public.bloom_signups WHERE id = p_id;
  RETURN FOUND;
END;
$function$;

REVOKE ALL ON FUNCTION public.crm_delete_contact(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.crm_delete_contact(uuid, uuid) TO anon, authenticated;