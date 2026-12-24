/// <reference types="vite/client" />

/** The words on one built-in page. See scripts/page-texts.mjs. */
declare module 'virtual:page-text/*' {
  const text: {
    content: string;
    /** The words that ship with the website, when `content` is a newer version. */
    builtIn: string | null;
    updated: string;
  };
  export default text;
}
