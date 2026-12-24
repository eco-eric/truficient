import { Fragment, type ReactNode } from 'react';
import { safeHref } from '@/lib/pageText';

const INLINE = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

/** One piece of text with its **bold** and [links](/like-this/), without loading a Markdown library. */
export function InlineText({ children, boldClass, linkClass = 'underline' }: { children: string; boldClass?: string; linkClass?: string }) {
  const out: ReactNode[] = [];
  let at = 0;
  for (const m of children.matchAll(INLINE)) {
    out.push(children.slice(at, m.index));
    const href = safeHref(m[3]);
    out.push(
      m[1] ? (
        <strong className={boldClass}>{m[1]}</strong>
      ) : href ? (
        <a href={href} target="_blank" rel="noopener" className={linkClass}>
          {m[2]}
        </a>
      ) : (
        m[2]
      ),
    );
    at = m.index! + m[0].length;
  }
  out.push(children.slice(at));
  return (
    <>
      {out.map((node, i) => (
        <Fragment key={i}>{node}</Fragment>
      ))}
    </>
  );
}
