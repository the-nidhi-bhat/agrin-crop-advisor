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
SET search_path = public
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
    AND metadata->>'mimetype' IN (
      'image/avif',
      'image/bmp',
      'image/gif',
      'image/heic',
      'image/heif',
      'image/jpeg',
      'image/png',
      'image/tiff',
      'image/webp'
    )
    AND CASE
      WHEN metadata->>'size' ~ '^[0-9]{1,7}$'
      THEN (metadata->>'size')::bigint <= 5242880
      ELSE false
    END
    AND (
      SELECT allowed.ok
      FROM public.rate_limit_check('upload', 20) AS allowed
    )
  );
