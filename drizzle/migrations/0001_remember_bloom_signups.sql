CREATE TABLE public.bloom_return_passes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), answers jsonb NOT NULL CHECK (jsonb_typeof(answers) = 'array' AND jsonb_array_length(answers) = 4), created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.bloom_return_passes TO service_role;
REVOKE ALL ON public.bloom_return_passes FROM anon, authenticated;
ALTER TABLE public.bloom_return_passes ENABLE ROW LEVEL SECURITY;