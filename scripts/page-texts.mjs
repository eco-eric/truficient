/**
 * The words on the pages built into this website (contact, privacy policy,
 * terms of service).
 *
 * Trade OS keeps the approved words in `site_page_texts`; Signpost changes
 * them. This Vite plugin reads them once per build and serves each page's as
 * `virtual:page-text/<name>`, so the prerendered HTML, the page in the browser
 * and the consent wording saved with a form are always the same words. A page
 * with nothing stored uses src/content/page-texts/<name>.md.
 *
 * Seed a new company's rows with `node scripts/page-texts-seed.mjs`.
 */
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PREFIX = 'virtual:page-text/';
export const TEXTS_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../src/content/page-texts');

/** Splits the "updated" date off a page text file. */
export function parseTextFile(raw) {
  const m = /^---\r?\nupdated: (\d{4}-\d{2}-\d{2})\r?\n---\r?\n([\s\S]*)$/.exec(raw);
  if (!m) throw new Error('A page text file must start with its "updated" date.');
  return { changedAt: `${m[1]}T18:00:00Z`, content: m[2].replace(/\r\n/g, '\n') };
}

/** The words that ship with the website: { contact: { content, changedAt } }. */
export async function builtInTexts() {
  const files = (await readdir(TEXTS_DIR)).filter((f) => f.endsWith('.md'));
  return Object.fromEntries(
    await Promise.all(files.map(async (f) => [f.slice(0, -3), parseTextFile(await readFile(join(TEXTS_DIR, f), 'utf8'))])),
  );
}

/** The approved words from Trade OS, by page name. Throws when they can't be read. */
export async function storedTexts({ url, key, domain, fetch: get = fetch }) {
  const res = await get(`${url}/rest/v1/site_page_texts?select=path,content,changed_at`, {
    headers: { apikey: key, authorization: `Bearer ${key}`, 'x-site-domain': domain },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    // The table isn't in this database yet, so nothing can have been approved.
    if (body.code === 'PGRST205' || body.code === '42P01') return {};
    throw new Error(`site_page_texts answered ${res.status} ${body.message ?? ''}`.trim());
  }
  return Object.fromEntries((await res.json()).map((r) => [r.path.replace(/^\//, ''), { content: r.content, changedAt: r.changed_at }]));
}

/** @param env the build's VITE_ settings */
export function pageTexts(env) {
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const domain = env.VITE_SITE_DOMAIN || 'truficient.com';
  const timeZone = env.VITE_SITE_TIMEZONE || 'America/Chicago';
  let texts;
  let building = false;
  const load = async () => {
    const builtIn = await builtInTexts();
    let stored = {};
    for (let attempt = 1; ; attempt++) {
      try {
        stored = await storedTexts({ url, key, domain });
        break;
      } catch (err) {
        if (attempt < 3) continue;
        // Never quietly put the old words back over ones a person approved.
        if (building) throw new Error(`[page-texts] Couldn't read the approved page texts: ${err.message}`);
        console.warn(`[page-texts] Using the built-in words: ${err.message}`);
        break;
      }
    }
    const used = Object.keys(builtIn).filter((name) => stored[name]);
    console.log(`[page-texts] ${used.length} of ${Object.keys(builtIn).length} pages use words from Trade OS${used.length ? ` (${used.join(', ')})` : ''}.`);
    return Object.fromEntries(Object.entries(builtIn).map(([name, own]) => [name, { builtIn: own.content, ...own, ...stored[name] }]));
  };
  return {
    name: 'page-texts',
    configResolved(config) {
      building = config.command === 'build';
    },
    resolveId: (id) => (id.startsWith(PREFIX) ? `\0${id}` : null),
    async load(id) {
      if (!id.startsWith(`\0${PREFIX}`)) return null;
      const text = (await (texts ??= load()))[id.slice(PREFIX.length + 1)];
      if (!text) throw new Error(`No page text called ${id.slice(PREFIX.length + 1)}`);
      const updated = new Date(text.changedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone });
      return `export default ${JSON.stringify({ content: text.content, builtIn: text.content === text.builtIn ? null : text.builtIn, updated })};`;
    },
  };
}
