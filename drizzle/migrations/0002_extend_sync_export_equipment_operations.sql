DO $migration$
DECLARE
  old_definition text;
  new_definition text;
  anchor text := '''estimates'', ''estimate_line_items'', ''estimate_versions'', ''estimate_templates'', ''estimate_template_items''';
BEGIN
  SELECT pg_get_functiondef('public.sync_export_changes(text,timestamptz)'::regprocedure) INTO old_definition;
  IF strpos(old_definition, anchor) = 0 THEN
    RAISE EXCEPTION 'Existing allow-list anchor not found; refusing to change export function';
  END IF;
  new_definition := replace(old_definition, anchor, anchor || E',\n    ''equipment_systems'', ''equipment_system_price_history'', ''individual_equipment_pricing'',\n    ''individual_equipment_price_history'', ''materials_catalog'', ''crm_location_equipment'',\n    ''equipment_scans'', ''time_entries'', ''crm_customer_notes'', ''file_attachments''');
  EXECUTE new_definition;
END;
$migration$;

-- Regression checks: secret protection and export behavior, without returning data or the secret.
DO $tests$
DECLARE
  table_name text;
  result jsonb;
  original_headers text := current_setting('request.headers', true);
  expected_secret text;
  definition text;
BEGIN
  SELECT pg_get_functiondef('public.sync_export_changes(text,timestamptz)'::regprocedure) INTO definition;
  FOREACH table_name IN ARRAY ARRAY['equipment_systems','equipment_system_price_history','individual_equipment_pricing','individual_equipment_price_history','materials_catalog','crm_location_equipment','equipment_scans','time_entries','crm_customer_notes','file_attachments'] LOOP
    IF strpos(definition, quote_literal(table_name)) = 0 THEN
      RAISE EXCEPTION 'Requested table % missing from allow-list', table_name;
    END IF;
    PERFORM set_config('request.headers', '{}', true);
    BEGIN
      PERFORM public.sync_export_changes(table_name, '9999-01-01'::timestamptz);
      RAISE EXCEPTION 'Missing secret accepted for %', table_name;
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    PERFORM set_config('request.headers', '{"x-sync-secret":"invalid-test-secret"}', true);
    BEGIN
      PERFORM public.sync_export_changes(table_name, '9999-01-01'::timestamptz);
      RAISE EXCEPTION 'Invalid secret accepted for %', table_name;
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
  END LOOP;
  SELECT secret INTO expected_secret FROM private.sync_secrets WHERE name = 'sync_export';
  PERFORM set_config('request.headers', json_build_object('x-sync-secret', expected_secret)::text, true);
  FOREACH table_name IN ARRAY ARRAY['equipment_systems','individual_equipment_pricing','materials_catalog','crm_location_equipment','equipment_scans','time_entries','crm_customer_notes','file_attachments','estimates','page_seo','crm_jobs'] LOOP
    result := public.sync_export_changes(table_name, '9999-01-01'::timestamptz);
    IF result IS DISTINCT FROM '[]'::jsonb THEN
      RAISE EXCEPTION 'Date filtering failed for %', table_name;
    END IF;
    result := public.sync_export_changes(table_name, '1900-01-01'::timestamptz);
    IF jsonb_typeof(result) <> 'array' OR jsonb_array_length(result) > 500 THEN
      RAISE EXCEPTION 'JSON array or 500-row limit failed for %', table_name;
    END IF;
  END LOOP;
  PERFORM set_config('request.headers', coalesce(original_headers, '{}'), true);
END;
$tests$;