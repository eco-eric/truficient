import { motion } from 'framer-motion';
import ReactMarkdown, { type Components } from 'react-markdown';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/card';
import { usePageSEO } from '@/hooks/usePageSEO';
import { safeHref } from '@/lib/pageText';

interface LegalPageProps {
  path: string;
  text: { content: string; updated: string };
}

const link: Components['a'] = ({ href, children }) => {
  const outside = /^https:/i.test(href ?? '');
  return (
    <a href={href} className="text-secondary hover:underline font-medium" {...(outside ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  );
};

const parts: Components = {
  a: link,
  h3: ({ children }) => <h3 className="text-xl font-bold text-primary mt-6 mb-3">{children}</h3>,
  p: ({ children }) => <p className="text-muted-foreground mb-4">{children}</p>,
  ul: ({ children }) => <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4 mb-4">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal list-inside text-muted-foreground space-y-2 ml-4 mb-4">{children}</ol>,
  blockquote: ({ children }) => (
    <div className="bg-muted border-l-4 border-secondary p-4 mb-6 rounded [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">{children}</div>
  ),
};

/** The company's address box at the end of the page. */
const lastSection: Components = {
  ...parts,
  blockquote: ({ children }) => (
    <div className="bg-primary p-6 rounded-lg [&_p]:mb-2 [&_p]:text-primary-foreground [&_a]:text-primary-foreground [&_h3]:mt-0 [&_h3]:mb-4 [&_h3]:text-secondary">
      {children}
    </div>
  ),
};

/** "5. SMS Communications" → "sms-communications" */
const anchor = (heading: string) =>
  heading.toLowerCase().replace(/^[\d.\s]+/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** A policy page made from its Markdown text: headline, introduction, table of contents, then a section per "##". */
export function LegalPage({ path, text }: LegalPageProps) {
  usePageSEO(path);
  const [top, ...rest] = text.content.split(/^## /m);
  const title = /^# (.+)$/m.exec(top)?.[1] ?? '';
  const introduction = top.replace(/^# .+$/m, '').trim();
  const sections = rest.map((s) => {
    const end = s.indexOf('\n') === -1 ? s.length : s.indexOf('\n');
    const heading = s.slice(0, end).trim();
    return { heading, id: anchor(heading), body: s.slice(end).trim() };
  });

  return (
    <div className="min-h-screen bg-muted">
      <Header />

      <motion.section
        className="bg-primary text-primary-foreground py-16"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
      >
        <div className="container mx-auto px-4">
          <motion.h1
            className="text-4xl md:text-5xl font-bold mb-2"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            {title}
          </motion.h1>
          <motion.p
            className="text-primary-foreground/80"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            Last Updated: {text.updated}
          </motion.p>
        </div>
      </motion.section>

      <div className="container mx-auto px-4 py-12">
        <motion.div
          className="max-w-4xl mx-auto"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
        >
          <Card className="shadow-lg">
            <CardContent className="p-8 md:p-12">
              {introduction && (
                <div className="bg-muted border-l-4 border-secondary p-6 mb-8 rounded [&>*:last-child]:mb-0">
                  <ReactMarkdown components={parts} urlTransform={safeHref}>
                    {introduction}
                  </ReactMarkdown>
                </div>
              )}

              <div className="bg-muted border-l-4 border-secondary p-6 mb-8 rounded">
                <h2 className="text-xl font-bold text-primary mb-4">Table of Contents</h2>
                <nav className="space-y-2">
                  {sections.map((s) => (
                    <a key={s.id} href={`#${s.id}`} className="block text-primary hover:text-secondary transition-colors">
                      {s.heading}
                    </a>
                  ))}
                </nav>
              </div>

              {sections.map((s, i) => (
                <section key={s.id} id={s.id} className="mb-12 last:mb-0">
                  <h2 className="text-3xl font-bold text-primary mb-4 pb-2 border-b-2 border-secondary">{s.heading}</h2>
                  <ReactMarkdown components={i === sections.length - 1 ? lastSection : parts} urlTransform={safeHref}>
                    {s.body}
                  </ReactMarkdown>
                </section>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <Footer />
    </div>
  );
}
