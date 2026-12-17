CREATE TABLE public.crm_access (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  pin_hash text NOT NULL,
  failed_attempts integer NOT NULL DEFAULT 0,
  locked_until timestamptz
);
GRANT ALL ON public.crm_access TO service_role;
ALTER TABLE public.crm_access ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.crm_sessions (
  token_hash bytea PRIMARY KEY,
  expires_at timestamptz NOT NULL
);
CREATE INDEX crm_sessions_expires_at_idx ON public.crm_sessions (expires_at);
GRANT ALL ON public.crm_sessions TO service_role;
ALTER TABLE public.crm_sessions ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.crm_token_valid(p_token uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
  SELECT p_token IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.crm_sessions
    WHERE token_hash = digest(p_token::text, 'sha256') AND expires_at > now()
  );
$$;

CREATE FUNCTION public.crm_sign_in(p_pin text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  access public.crm_access%ROWTYPE;
  token uuid;
BEGIN
  SELECT * INTO access FROM public.crm_access WHERE id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'locked', false); END IF;
  IF access.locked_until IS NOT NULL AND access.locked_until > now() THEN
    RETURN jsonb_build_object('ok', false, 'locked', true);
  END IF;
  IF p_pin ~ '^[0-9]{4}$' AND access.pin_hash = crypt(p_pin, access.pin_hash) THEN
    UPDATE public.crm_access SET failed_attempts = 0, locked_until = NULL WHERE id;
    DELETE FROM public.crm_sessions WHERE expires_at <= now();
    token := gen_random_uuid();
    INSERT INTO public.crm_sessions (token_hash, expires_at)
    VALUES (digest(token::text, 'sha256'), now() + interval '8 hours');
    RETURN jsonb_build_object('ok', true, 'token', token);
  END IF;
  IF access.failed_attempts + 1 >= 8 THEN
    UPDATE public.crm_access SET failed_attempts = 0, locked_until = now() + interval '10 minutes' WHERE id;
    RETURN jsonb_build_object('ok', false, 'locked', true);
  END IF;
  UPDATE public.crm_access SET failed_attempts = failed_attempts + 1 WHERE id;
  RETURN jsonb_build_object('ok', false, 'locked', false);
END;
$$;

CREATE FUNCTION public.crm_check(p_token uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
  SELECT public.crm_token_valid(p_token);
$$;

CREATE FUNCTION public.crm_sign_out(p_token uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  DELETE FROM public.crm_sessions WHERE token_hash = digest(p_token::text, 'sha256');
  RETURN true;
END;
$$;

CREATE FUNCTION public.crm_contacts(p_token uuid, p_search text, p_page integer) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  pattern text;
  result jsonb;
BEGIN
  IF NOT public.crm_token_valid(p_token) THEN RETURN NULL; END IF;
  pattern := '%' || replace(replace(replace(btrim(left(coalesce(p_search, ''), 200)), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM public.bloom_signups s WHERE s.name ILIKE pattern OR s.phone ILIKE pattern OR s.flower ILIKE pattern),
    'rows', coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY page.created_at DESC, page.id DESC) FROM (
      SELECT * FROM public.bloom_signups s
      WHERE s.name ILIKE pattern OR s.phone ILIKE pattern OR s.flower ILIKE pattern
      ORDER BY s.created_at DESC, s.id DESC
      LIMIT 25 OFFSET (greatest(coalesce(p_page, 1), 1) - 1) * 25
    ) page), '[]'::jsonb)
  ) INTO result;
  RETURN result;
END;
$$;

CREATE FUNCTION public.crm_save_notes(p_token uuid, p_id uuid, p_notes text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  IF NOT public.crm_token_valid(p_token) THEN RETURN NULL; END IF;
  UPDATE public.bloom_signups SET notes = left(coalesce(p_notes, ''), 1000) WHERE id = p_id;
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.crm_token_valid(uuid), public.crm_sign_in(text), public.crm_check(uuid), public.crm_sign_out(uuid), public.crm_contacts(uuid, text, integer), public.crm_save_notes(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.crm_sign_in(text), public.crm_check(uuid), public.crm_sign_out(uuid), public.crm_contacts(uuid, text, integer), public.crm_save_notes(uuid, uuid, text) TO anon, authenticated;