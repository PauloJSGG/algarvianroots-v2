import { marked } from 'marked';

// CMS markdown is written by trusted editors (v1 allowed raw HTML too).
marked.setOptions({ gfm: true, breaks: true });

export function md(source: string | undefined | null): string {
  return source ? (marked.parse(embedYouTube(source), { async: false }) as string) : '';
}

/**
 * YouTube video id (and start time in seconds) from a watch, youtu.be, shorts, live or embed URL.
 * Keep in sync with youTubeId in algarvianroots-cms/src/components/MarkdownField.tsx.
 */
export function youTubeVideo(input: string): { id: string; start?: number } | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, '');
  let id: string | null | undefined = null;
  if (host === 'youtu.be') id = url.pathname.split('/')[1];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/]+)/)?.[1];
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  const start = parseSeconds(url.searchParams.get('t') ?? url.searchParams.get('start'));
  return { id, ...(start ? { start } : {}) };
}

/** "90", "90s", "1m30s", "1h2m3s" -> seconds. */
function parseSeconds(value: string | null): number | undefined {
  if (!value) return undefined;
  if (/^\d+$/.test(value)) return Number(value);
  const m = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) || undefined : undefined;
}

// A line holding only a URL: bare, <autolink> or [text](url "title").
const URL_LINE = /^\s*(?:<([^>\s]+)>|\[([^\]]*)\]\((\S+?)(?:\s+"[^"]*")?\)|(\S+))\s*$/;

/**
 * Turns every YouTube link that sits on a line of its own (as the CMS "Insert YouTube video" button
 * writes it, or a pasted URL) into an embedded player. Links inside sentences stay links.
 */
function embedYouTube(source: string): string {
  let fence: string | null = null;
  return source
    .split('\n')
    .map(line => {
      const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
      if (marker && (!fence || marker[0] === fence[0])) fence = fence ? null : marker;
      if (fence || marker) return line;

      const m = line.match(URL_LINE);
      if (!m) return line;
      // The CMS editor escapes markdown characters in plain text (e.g. "a\_b").
      const url = (m[1] ?? m[3] ?? m[4]).replace(/\\(.)/g, '$1');
      const video = youTubeVideo(url);
      if (!video) return line;

      const text = m[2]?.replace(/\\(.)/g, '$1').trim();
      const title = text && text !== url ? text : 'YouTube video';
      const params = new URLSearchParams({ rel: '0', ...(video.start ? { start: String(video.start) } : {}) });
      // Blank lines around it make marked treat it as a raw HTML block.
      return (
        `\n<div class="video-embed"><iframe src="https://www.youtube-nocookie.com/embed/${video.id}?${escapeAttr(params.toString())}"` +
        ` title="${escapeAttr(title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"` +
        ` allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>\n`
      );
    })
    .join('\n');
}

const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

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
