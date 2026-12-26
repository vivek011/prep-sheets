import 'server-only';
import { Marked } from 'marked';
import { codeToHtml } from 'shiki';
import { basePath } from '@/lib/base-path';

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function highlight(code: string, language: string): Promise<string> {
  try {
    return await codeToHtml(code, { lang: language, theme: 'github-dark-default' });
  } catch {
    // Unknown language: show it plainly rather than fail the build.
    return codeToHtml(code, { lang: 'text', theme: 'github-dark-default' });
  }
}

export const slugify = (text: string) =>
  text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

export interface Heading { id: string; text: string; depth: number }

/** Markdown to HTML. Raw HTML is shown as text, and only safe link targets are kept. */
export async function renderMarkdown(source: string): Promise<{ html: string; headings: Heading[] }> {
  const headings: Heading[] = [];
  const marked = new Marked({ async: true, gfm: true });
  marked.use({
    async walkTokens(token) {
      if (token.type === 'code') Object.assign(token, { highlighted: await highlight(token.text, token.lang || 'text') });
    },
    renderer: {
      html: ({ text }) => escapeHtml(text),
      code: (token) => (token as unknown as { highlighted: string }).highlighted,
      heading({ tokens, depth, text }) {
        const base = slugify(text) || 'section';
        const seen = headings.filter((h) => h.id === base || h.id.startsWith(`${base}-`)).length;
        const id = seen ? `${base}-${seen + 1}` : base;
        headings.push({ id, text: text.replace(/[`*_]/g, ''), depth });
        // The page title is the only h1.
        const level = Math.max(depth, 2);
        return `<h${level} id="${escapeHtml(id)}">${this.parser.parseInline(tokens)}</h${level}>`;
      },
      link({ href, tokens }) {
        const label = this.parser.parseInline(tokens);
        if (!/^(https?:|mailto:|\/(?!\/)|#)/i.test(href)) return label;
        return `<a href="${escapeHtml(href.startsWith('/') ? basePath + href : href)}">${label}</a>`;
      },
      // Images would load from other sites; show the alternative text instead.
      image: ({ text }) => escapeHtml(text),
    },
  });
  return { html: await marked.parse(source), headings };
}
