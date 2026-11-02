import { marked } from 'marked';

// CMS markdown is written by trusted editors (v1 allowed raw HTML too).
marked.setOptions({ gfm: true, breaks: true });

export function md(source: string | undefined | null): string {
  return source ? (marked.parse(source, { async: false }) as string) : '';
}

export function mdInline(source: string | undefined | null): string {
  return source ? (marked.parseInline(source, { async: false }) as string) : '';
}

/** Markdown -> plain text, for meta descriptions and excerpts. */
export function plain(source: string | undefined | null, max = 160): string {
  const text = (source ?? '')
    .replace(/<[^>]+>/g, '')
    .replace(/!\[[^\]]*]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)]\([^)]*\)/g, '$1')
    .replace(/[#*_>`~-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}
