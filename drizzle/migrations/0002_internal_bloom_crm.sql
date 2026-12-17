CREATE TABLE public.bloom_signups (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), receipt_id uuid NOT NULL UNIQUE, journey text NOT NULL, name text NOT NULL, phone text NOT NULL, flower text NOT NULL, answers jsonb NOT NULL, answer_details jsonb NOT NULL, email text NOT NULL DEFAULT '', contact_type text NOT NULL DEFAULT 'member', notes text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, UPDATE, DELETE ON public.bloom_signups TO authenticated;
GRANT ALL ON public.bloom_signups TO service_role;
ALTER TABLE public.bloom_signups ENABLE ROW LEVEL SECURITY;
CREATE INDEX bloom_signups_created_idx ON public.bloom_signups (created_at DESC, id DESC);
CREATE POLICY "Owner reads Bloom CRM" ON public.bloom_signups FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')) AND lower((select auth.jwt())->>'email') = 'home@ingida.com');
CREATE POLICY "Owner updates Bloom CRM" ON public.bloom_signups FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')) AND lower((select auth.jwt())->>'email') = 'home@ingida.com') WITH CHECK ((select public.has_role((select auth.uid()), 'admin')) AND lower((select auth.jwt())->>'email') = 'home@ingida.com');
CREATE POLICY "Owner deletes Bloom CRM" ON public.bloom_signups FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')) AND lower((select auth.jwt())->>'email') = 'home@ingida.com');
CREATE FUNCTION public.submit_internal_bloom(p_name text, p_phone text, p_flower text, p_answers jsonb, p_details jsonb, p_journey text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE receipt uuid;
BEGIN
 IF length(trim(p_name)) NOT BETWEEN 1 AND 80 OR p_name IS NULL OR p_phone IS NULL OR p_phone !~ '^\+?[0-9 ()-]{7,20}$' OR p_flower IS NULL OR length(p_flower) NOT BETWEEN 1 AND 80 THEN RAISE EXCEPTION 'Invalid contact'; END IF;
 IF jsonb_typeof(p_answers) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid answers'; END IF;
 IF jsonb_array_length(p_answers) <> 4 OR EXISTS (SELECT 1 FROM jsonb_array_elements(p_answers) a WHERE a::text NOT IN ('0','1','2','3')) THEN RAISE EXCEPTION 'Complete all four questions'; END IF;
 IF jsonb_typeof(p_details) IS DISTINCT FROM 'object' OR octet_length(p_details::text)>4000 THEN RAISE EXCEPTION 'Invalid details'; END IF;
 IF p_journey = 'home' THEN INSERT INTO public.bloom_return_passes(answers) VALUES(p_answers) RETURNING id INTO receipt;
 ELSE receipt := public.unlock_card(p_journey::uuid, p_name, p_phone, p_answers); END IF;
 INSERT INTO public.bloom_signups(receipt_id,journey,name,phone,flower,answers,answer_details) VALUES(receipt,p_journey,trim(p_name),regexp_replace(p_phone,'[ ()-]','','g'),p_flower,p_answers,p_details);
 RETURN receipt;
END $$;
REVOKE ALL ON FUNCTION public.submit_internal_bloom(text,text,text,jsonb,jsonb,text) FROM public;
GRANT EXECUTE ON FUNCTION public.submit_internal_bloom(text,text,text,jsonb,jsonb,text) TO anon, authenticated;
CREATE FUNCTION public.restore_internal_bloom(p_receipt uuid, p_journey text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE saved jsonb;
BEGIN
 IF p_journey='home' THEN SELECT answers INTO saved FROM public.bloom_return_passes WHERE id=p_receipt;
 ELSE SELECT answers INTO saved FROM public.card_unlocks WHERE id=p_receipt AND batch_id=p_journey::uuid; END IF;
 RETURN saved;
END $$;
REVOKE ALL ON FUNCTION public.restore_internal_bloom(uuid,text) FROM public;
GRANT EXECUTE ON FUNCTION public.restore_internal_bloom(uuid,text) TO anon, authenticated;
CREATE FUNCTION public.grant_bloom_owner() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF lower(NEW.email)='home@ingida.com' AND NEW.email_confirmed_at IS NOT NULL THEN INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'admin') ON CONFLICT DO NOTHING; END IF; RETURN NEW; END $$;
CREATE TRIGGER grant_bloom_owner AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users FOR EACH ROW EXECUTE FUNCTION public.grant_bloom_owner();