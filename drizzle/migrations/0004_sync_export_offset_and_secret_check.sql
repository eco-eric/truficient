DROP FUNCTION IF EXISTS public.sync_export_changes(text, timestamptz);
CREATE FUNCTION public.sync_export_changes(p_table text, p_since timestamptz, p_offset integer DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE result jsonb; has_upd boolean; has_crt boolean; ts_expr text; provided text; expected text;
BEGIN
  provided := current_setting('request.headers', true)::json ->> 'x-sync-secret';
  SELECT secret INTO expected FROM private.sync_secrets WHERE name = 'sync_export';
  IF provided IS NULL OR expected IS NULL OR provided <> expected THEN
    RAISE EXCEPTION 'Unauthorized: missing or invalid x-sync-secret header' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name=p_table) THEN
    RAISE EXCEPTION 'Table % is not allowed for sync export', p_table;
  END IF;
  IF p_offset IS NOT NULL THEN
    EXECUTE format('SELECT COALESCE(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) FROM (SELECT * FROM public.%I ORDER BY id OFFSET $1 LIMIT 500) t', p_table)
      INTO result USING GREATEST(p_offset, 0);
    RETURN result;
  END IF;
  SELECT coalesce(bool_or(column_name='updated_at'),false), coalesce(bool_or(column_name='created_at'),false) INTO has_upd, has_crt
  FROM information_schema.columns WHERE table_schema='public' AND table_name=p_table AND column_name IN ('updated_at','created_at');
  ts_expr := CASE WHEN has_upd AND has_crt THEN 'COALESCE(updated_at, created_at)' WHEN has_upd THEN 'updated_at' WHEN has_crt THEN 'created_at' ELSE NULL END;
  IF ts_expr IS NULL THEN
    IF p_since < '2001-01-01'::timestamptz THEN
      EXECUTE format('SELECT COALESCE(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) FROM (SELECT * FROM public.%I ORDER BY id LIMIT 500) t', p_table) INTO result;
    ELSE result := '[]'::jsonb; END IF;
  ELSE
    EXECUTE format('SELECT COALESCE(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) FROM (SELECT * FROM public.%I WHERE %s > $1 ORDER BY %s LIMIT 500) t', p_table, ts_expr, ts_expr)
      INTO result USING p_since;
  END IF;
  RETURN result;
END; $$;
GRANT EXECUTE ON FUNCTION public.sync_export_changes(text, timestamptz, integer) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.check_sync_export_secret(p_secret text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM private.sync_secrets WHERE name='sync_export' AND p_secret IS NOT NULL AND secret = p_secret);
$$;
REVOKE ALL ON FUNCTION public.check_sync_export_secret(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_sync_export_secret(text) TO service_role;