GRANT SELECT ON public.diagnoses TO authenticated;

UPDATE storage.buckets
SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY[
    'image/avif',
    'image/bmp',
    'image/gif',
    'image/heic',
    'image/heif',
    'image/jpeg',
    'image/png',
    'image/tiff',
    'image/webp'
  ]
WHERE id = 'uploads';

CREATE OR REPLACE FUNCTION public.rate_limit_check(p_endpoint text, p_max_check int)
RETURNS TABLE (ok boolean, remaining int)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_hits timestamptz[];
  v_now timestamptz := clock_timestamp();
  v_limit int;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required.'
      USING ERRCODE = '42501';
  END IF;

  v_limit := CASE p_endpoint
    WHEN 'diagnose' THEN 5
    WHEN 'advisory' THEN 10
    WHEN 'translate' THEN 10
    WHEN 'upload' THEN 20
    ELSE NULL
  END;

  IF v_limit IS NULL OR p_max_check IS DISTINCT FROM v_limit THEN
    RAISE EXCEPTION 'Invalid rate-limit endpoint or quota.'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.rate_limits (user_id, endpoint, hits, updated_at)
  VALUES (v_user_id, p_endpoint, '{}'::timestamptz[], v_now)
  ON CONFLICT (user_id, endpoint) DO NOTHING;

  SELECT hits
  INTO v_hits
  FROM public.rate_limits
  WHERE user_id = v_user_id AND endpoint = p_endpoint
  FOR UPDATE;

  v_hits := ARRAY(
    SELECT hit
    FROM unnest(COALESCE(v_hits, '{}'::timestamptz[])) AS recent(hit)
    WHERE hit > v_now - INTERVAL '1 hour'
  );

  IF cardinality(v_hits) >= v_limit THEN
    RETURN QUERY SELECT false, 0;
    RETURN;
  END IF;

  v_hits := v_hits || v_now;

  UPDATE public.rate_limits
  SET hits = v_hits, updated_at = v_now
  WHERE user_id = v_user_id AND endpoint = p_endpoint;

  RETURN QUERY SELECT true, GREATEST(0, v_limit - cardinality(v_hits));
END;
$$;

REVOKE ALL ON FUNCTION public.rate_limit_check(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rate_limit_check(text, integer) TO authenticated;

-- Storage checks INSERT in a rolled-back transaction before writing as service_role.
-- Charge the quota in its own authenticated transaction and bind it to one object.
CREATE TABLE IF NOT EXISTS public.upload_reservations (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  object_path text PRIMARY KEY,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS upload_reservations_owner_expiry
  ON public.upload_reservations(user_id, expires_at);
ALTER TABLE public.upload_reservations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.upload_reservations FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.upload_reservations TO authenticated;
DROP POLICY IF EXISTS "Read own reservations" ON public.upload_reservations;
CREATE POLICY "Read own reservations" ON public.upload_reservations
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.reserve_upload(p_path text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  caller uuid := auth.uid();
BEGIN
  IF caller IS NULL OR p_path IS NULL OR p_path !~ (
    '^' || caller::text ||
    '/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}[.][A-Za-z0-9]{1,12}$'
  ) THEN
    RAISE EXCEPTION 'Invalid upload path' USING ERRCODE = '22023';
  END IF;
  IF NOT (SELECT ok FROM public.rate_limit_check('upload', 20)) THEN
    RETURN false;
  END IF;
  DELETE FROM public.upload_reservations WHERE user_id = caller AND expires_at <= now();
  INSERT INTO public.upload_reservations(user_id, object_path, expires_at)
    VALUES (caller, p_path, now() + interval '10 minutes');
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_upload(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reserve_upload(text) TO authenticated;

-- No browser writes to server-managed tables or retired phone fields.
DROP POLICY IF EXISTS "Users can update own phone" ON public.profiles;
REVOKE ALL ON public.profiles, public.diagnoses, public.rate_limits FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.diagnoses TO authenticated;
GRANT SELECT (id, created_at, updated_at) ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "Users can upload own images" ON storage.objects;

CREATE POLICY "Users can upload own images"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'uploads'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND cardinality(storage.foldername(name)) = 1
    AND name ~ (
      '^' || auth.uid()::text
      || '/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}[.][A-Za-z0-9]{1,12}$'
    )
    -- Storage checks permissions before object metadata is finalized.
    -- The bucket enforces content type and size. Diagnose verifies bytes.
    AND EXISTS (SELECT 1 FROM public.upload_reservations r WHERE r.user_id=auth.uid() AND r.object_path=objects.name AND r.expires_at>now())
  );
