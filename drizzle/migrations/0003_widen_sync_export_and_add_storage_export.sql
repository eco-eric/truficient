CREATE OR REPLACE FUNCTION public.sync_export_changes(p_table text, p_since timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  result jsonb;
  has_upd boolean;
  has_crt boolean;
  ts_expr text;
  provided text;
  expected text;
BEGIN
  provided := current_setting('request.headers', true)::json ->> 'x-sync-secret';
  SELECT secret INTO expected FROM private.sync_secrets WHERE name = 'sync_export';
  IF provided IS NULL OR expected IS NULL OR provided <> expected THEN
    RAISE EXCEPTION 'Unauthorized: missing or invalid x-sync-secret header' USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name = p_table
  ) THEN
    RAISE EXCEPTION 'Table % is not allowed for sync export', p_table;
  END IF;

  SELECT coalesce(bool_or(column_name = 'updated_at'), false), coalesce(bool_or(column_name = 'created_at'), false)
  INTO has_upd, has_crt
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = p_table
    AND column_name IN ('updated_at', 'created_at');

  ts_expr := CASE
    WHEN has_upd AND has_crt THEN 'COALESCE(updated_at, created_at)'
    WHEN has_upd THEN 'updated_at'
    WHEN has_crt THEN 'created_at'
    ELSE NULL
  END;

  IF ts_expr IS NULL THEN
    IF p_since < '2001-01-01'::timestamptz THEN
      EXECUTE format(
        'SELECT COALESCE(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) FROM (SELECT * FROM public.%I ORDER BY id LIMIT 500) t',
        p_table
      ) INTO result;
    ELSE
      result := '[]'::jsonb;
    END IF;
  ELSE
    EXECUTE format(
      'SELECT COALESCE(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) FROM (SELECT * FROM public.%I WHERE %s > $1 ORDER BY %s LIMIT 500) t',
      p_table, ts_expr, ts_expr
    ) INTO result USING p_since;
  END IF;
  RETURN result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_export_storage(p_bucket text, p_offset int)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'storage'
AS $function$
DECLARE
  result jsonb;
  provided text;
  expected text;
BEGIN
  provided := current_setting('request.headers', true)::json ->> 'x-sync-secret';
  SELECT secret INTO expected FROM private.sync_secrets WHERE name = 'sync_export';
  IF provided IS NULL OR expected IS NULL OR provided <> expected THEN
    RAISE EXCEPTION 'Unauthorized: missing or invalid x-sync-secret header' USING ERRCODE = '42501';
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'name', o.name, 'bucket_id', o.bucket_id, 'created_at', o.created_at, 'metadata', o.metadata
  ) ORDER BY o.name), '[]'::jsonb)
  INTO result
  FROM (
    SELECT name, bucket_id, created_at, metadata FROM storage.objects
    WHERE bucket_id = p_bucket
    ORDER BY name
    OFFSET GREATEST(COALESCE(p_offset, 0), 0) LIMIT 500
  ) o;
  RETURN result;
END;
$function$;

REVOKE ALL ON FUNCTION public.sync_export_storage(text, int) FROM public;
GRANT EXECUTE ON FUNCTION public.sync_export_storage(text, int) TO anon, authenticated, service_role;

DO $tests$
DECLARE
  original_headers text := current_setting('request.headers', true);
  expected_secret text;
  result jsonb;
BEGIN
  PERFORM set_config('request.headers', '{}', true);
  BEGIN
    PERFORM public.sync_export_changes('crm_jobs', now());
    RAISE EXCEPTION 'Missing secret accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.sync_export_storage('attachments', 0);
    RAISE EXCEPTION 'Missing storage secret accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  SELECT secret INTO expected_secret FROM private.sync_secrets WHERE name = 'sync_export';
  PERFORM set_config('request.headers', json_build_object('x-sync-secret', expected_secret)::text, true);
  IF public.sync_export_changes('button_clicks', '2026-01-01') <> '[]'::jsonb THEN
    RAISE EXCEPTION 'No-timestamp table returned rows after 2001';
  END IF;
  result := public.sync_export_changes('equipment_documents', '1900-01-01');
  IF jsonb_typeof(result) <> 'array' OR jsonb_array_length(result) > 500 THEN
    RAISE EXCEPTION 'updated_at-only table failed';
  END IF;
  result := public.sync_export_storage('attachments', 0);
  IF jsonb_typeof(result) <> 'array' OR jsonb_array_length(result) > 500 THEN
    RAISE EXCEPTION 'storage export failed';
  END IF;
  PERFORM set_config('request.headers', coalesce(original_headers, '{}'), true);
END;
$tests$;