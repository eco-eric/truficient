#!/usr/bin/env node
/**
 * Prints the SQL that puts this website's current page words into Trade OS, so
 * they can be changed from Signpost. Run once per company, by hand, after the
 * `site_page_texts` migration in eco-eric/signpost. Running it again changes
 * nothing: words already stored are kept.
 *
 *   node scripts/page-texts-seed.mjs truficient.com
 */
import { builtInTexts } from './page-texts.mjs';

const domain = process.argv[2]?.toLowerCase().replace(/^www\./, '');
if (!/^[a-z0-9.-]+\.[a-z]+$/.test(domain ?? '')) {
  console.error('Usage: node scripts/page-texts-seed.mjs <website domain>');
  process.exit(1);
}
const quote = (s) => `'${s.replace(/'/g, "''")}'`;
const rows = Object.entries(await builtInTexts()).map(
  ([name, t]) => `  (${quote(`/${name}`)}, ${quote(/^# /.test(t.content) ? 'page' : 'parts')}, ${quote(t.content)}, ${quote(t.changedAt)}::timestamptz)`,
);
console.log(`insert into public.site_page_texts (tenant_id, path, layout, content, changed_at)
select s.tenant_id, v.path, v.layout, v.content, v.changed_at
  from public.website_sites s
 cross join (values
${rows.join(',\n')}
 ) as v (path, layout, content, changed_at)
 where regexp_replace(lower(s.domain), '^www\\.', '') = ${quote(domain)}
on conflict (tenant_id, path) do nothing;`);
