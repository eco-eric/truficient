/** Reads "## Name" pieces of a page text into { name: words }. */
export function readParts(content: string): Record<string, string> {
  const parts: Record<string, string> = {};
  for (const block of content.split(/^## /m).slice(1)) {
    const end = block.indexOf('\n');
    if (end > 0) parts[block.slice(0, end).trim()] = block.slice(end).trim();
  }
  return parts;
}

/** The named pieces of a page. A piece that is missing or empty shows the words that ship with the website. */
export function pageParts(text: { content: string; builtIn: string | null }): (name: string) => string {
  const now = readParts(text.content);
  const own = text.builtIn === null ? now : readParts(text.builtIn);
  return (name) => now[name] || own[name] || '';
}

/** Web, phone, email and own-page links only. */
export function safeHref(href: string | undefined): string | undefined {
  return href && /^(https:\/\/|tel:|mailto:|\/(?!\/)|#)/i.test(href) ? href : undefined;
}
