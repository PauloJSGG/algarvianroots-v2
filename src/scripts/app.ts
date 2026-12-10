// All client-side behaviour of the site. Clicks are delegated on `document`, so
// they keep working across View Transition page swaps; per-page setup (observers,
// scroll state) re-runs on `astro:page-load`.

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- dialogs (booking, category pickers, mobile menu, lightbox) ----------

function openDialog(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return;
  dialog.showModal();
  document.documentElement.style.overflow = 'hidden';
}

function closeDialog(dialog: HTMLDialogElement | null) {
  if (!dialog?.open) return;
  dialog.close();
}

document.addEventListener(
  'close',
  event => {
    if (event.target instanceof HTMLDialogElement && !$$('dialog[open]').length) {
      document.documentElement.style.overflow = '';
    }
  },
  true
);

// ---------- booking ----------

function openBooking(guid?: string) {
  const dialog = $<HTMLDialogElement>('#booking-dialog');
  const frame = dialog && $<HTMLIFrameElement>('iframe', dialog);
  if (!dialog || !frame) return;
  // The Pluralo widget is only loaded when someone actually wants to book.
  const url = new URL(dialog.dataset.base!);
  url.searchParams.set('guid', guid || dialog.dataset.defaultGuid!);
  if (frame.dataset.src !== url.href) {
    frame.dataset.src = url.href;
    frame.src = url.href;
  }
  openDialog(dialog);
  track('begin_checkout', { guid: guid || 'default' });
}

// ---------- lightbox ----------

let lightboxItems: { src: string; alt: string }[] = [];
let lightboxIndex = 0;

function showLightbox(index: number) {
  const dialog = $<HTMLDialogElement>('#lightbox');
  const img = dialog && $<HTMLImageElement>('img', dialog);
  if (!dialog || !img || !lightboxItems.length) return;
  lightboxIndex = (index + lightboxItems.length) % lightboxItems.length;
  const item = lightboxItems[lightboxIndex];
  img.src = item.src;
  img.alt = item.alt;
  const counter = $('[data-lightbox-count]', dialog);
  if (counter) counter.textContent = `${lightboxIndex + 1} / ${lightboxItems.length}`;
  openDialog(dialog);
}

// ---------- rails (scroll-snap carousels) ----------

function scrollRail(rail: HTMLElement, direction: 1 | -1) {
  const item = rail.firstElementChild as HTMLElement | null;
  const step = item ? item.getBoundingClientRect().width + parseFloat(getComputedStyle(rail).columnGap || '16') : rail.clientWidth;
  rail.scrollBy({ left: direction * step * Math.max(1, Math.floor(rail.clientWidth / step)), behavior: reducedMotion() ? 'auto' : 'smooth' });
}

function updateRailButtons(rail: HTMLElement) {
  const id = rail.id;
  if (!id) return;
  const atStart = rail.scrollLeft <= 4;
  const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
  $$<HTMLButtonElement>(`[data-rail="${id}"]`).forEach(btn => {
    btn.disabled = btn.dataset.dir === '-1' ? atStart : atEnd;
  });
}

// ---------- delegated clicks ----------

// ---------- photo protection ----------
// No browser menu ("Save image as…") or drag-to-desktop on photos and videos. This only
// removes the easy routes; the lightbox also shows resized copies, never the originals.
const PROTECTED = 'img, picture, video, [data-lightbox], #lightbox';
document.addEventListener('contextmenu', event => {
  if ((event.target as Element | null)?.closest?.(PROTECTED)) event.preventDefault();
});
document.addEventListener('dragstart', event => {
  if ((event.target as Element | null)?.closest?.('img, picture, video')) event.preventDefault();
});

document.addEventListener('click', event => {
  const target = event.target as HTMLElement;

  const book = target.closest<HTMLElement>('[data-book]');
  if (book) {
    event.preventDefault();
    closeDialog(book.closest('dialog'));
    openBooking(book.dataset.book || undefined);
    return;
  }

  const opener = target.closest<HTMLElement>('[data-dialog-open]');
  if (opener) {
    event.preventDefault();
    openDialog(document.getElementById(opener.dataset.dialogOpen!) as HTMLDialogElement | null);
    return;
  }

  if (target.hasAttribute('data-close-self')) {
    closeDialog(target.closest('dialog'));
    return;
  }

  if (target.closest('[data-dialog-close]')) {
    closeDialog(target.closest('dialog'));
    return;
  }

  // Click on a dialog's backdrop closes it.
  if (target instanceof HTMLDialogElement && target.open) {
    const r = target.getBoundingClientRect();
    const e = event as MouseEvent;
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
      closeDialog(target);
    }
    return;
  }

  const thumb = target.closest<HTMLElement>('[data-lightbox]');
  if (thumb) {
    const group = thumb.closest('[data-gallery]') ?? document;
    const thumbs = $$<HTMLElement>('[data-lightbox]', group);
    lightboxItems = thumbs.map(t => ({ src: t.dataset.lightbox!, alt: t.dataset.alt ?? '' }));
    showLightbox(thumbs.indexOf(thumb));
    return;
  }

  const step = target.closest<HTMLElement>('[data-lightbox-step]');
  if (step) {
    showLightbox(lightboxIndex + Number(step.dataset.lightboxStep));
    return;
  }

  const railBtn = target.closest<HTMLElement>('[data-rail]');
  if (railBtn) {
    const rail = document.getElementById(railBtn.dataset.rail!);
    if (rail) scrollRail(rail, Number(railBtn.dataset.dir) as 1 | -1);
    return;
  }

  const tab = target.closest<HTMLElement>('[role="tab"][aria-controls]');
  if (tab) {
    selectTab(tab);
    return;
  }

  const filter = target.closest<HTMLElement>('[data-filter]');
  if (filter) {
    applyFilter(filter);
    return;
  }

  const expander = target.closest<HTMLElement>('[data-expand]');
  if (expander) {
    const text = document.getElementById(expander.dataset.expand!);
    const expanded = !text?.hasAttribute('data-expanded');
    text?.toggleAttribute('data-expanded', expanded);
    expander.setAttribute('aria-expanded', String(expanded));
    // Swap the label, remembering the original in data-more.
    expander.dataset.more ??= expander.textContent!.trim();
    expander.textContent = expanded ? expander.dataset.less! : expander.dataset.more;
    return;
  }

  const contact = target.closest<HTMLAnchorElement>('a[href^="https://wa.me/"], a[href^="mailto:"]');
  if (contact) {
    track('contact', {
      method: contact.href.startsWith('mailto:') ? 'email' : 'whatsapp',
      ...(contact.closest('[data-voucher]') ? { context: 'voucher' } : {}),
    });
  }
});

document.addEventListener('keydown', event => {
  const lightbox = $<HTMLDialogElement>('#lightbox');
  if (lightbox?.open && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
    showLightbox(lightboxIndex + (event.key === 'ArrowRight' ? 1 : -1));
  }
  const tab = (event.target as HTMLElement).closest?.<HTMLElement>('[role="tab"]');
  if (tab && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
    const tabs = $$<HTMLElement>('[role="tab"]', tab.parentElement!);
    const next = tabs[(tabs.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    selectTab(next);
    next.focus();
  }
});

// ---------- tabs ----------

function selectTab(tab: HTMLElement) {
  const list = tab.closest('[role="tablist"]');
  if (!list) return;
  $$<HTMLElement>('[role="tab"]', list).forEach(t => {
    const selected = t === tab;
    t.setAttribute('aria-selected', String(selected));
    t.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(t.getAttribute('aria-controls')!);
    if (panel) panel.hidden = !selected;
  });
}

// ---------- filter chips (experiences, blog) ----------

function applyFilter(chip: HTMLElement) {
  const group = chip.closest<HTMLElement>('[data-filter-group]');
  if (!group) return;
  const value = chip.dataset.filter!;
  $$<HTMLElement>('[data-filter]', group).forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
  const items = $$<HTMLElement>(`[data-filter-item="${group.dataset.filterGroup}"]`);
  const run = () =>
    items.forEach(item => {
      item.hidden = value !== 'all' && !item.dataset.tags!.split(' ').includes(value);
    });
  // Smoothly morph the grid where supported.
  if ('startViewTransition' in document && !reducedMotion()) {
    (document as Document & { startViewTransition: (cb: () => void) => void }).startViewTransition(run);
  } else run();
}

// ---------- analytics ----------

function track(event: string, params: Record<string, unknown> = {}) {
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  gtag?.('event', event, params);
}

// ---------- recently viewed (localStorage, best effort) ----------

const RECENT_KEY = 'ar:recent';

function readRecent(): { id: string; title: string; image: string; href: string }[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
  } catch {
    return [];
  }
}

function rememberCourse(el: HTMLElement) {
  try {
    const item = JSON.parse(el.dataset.recentItem!);
    const list = [item, ...readRecent().filter(r => r.id !== item.id)].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable */
  }
}

function renderRecent(container: HTMLElement) {
  const exclude = container.dataset.exclude;
  // Only show items whose link belongs to the current locale (English has no prefix).
  const prefix = /^\/(pt|de)(?=\/|$)/;
  const current = location.pathname.match(prefix)?.[1] ?? '';
  const items = readRecent().filter(r => r.id !== exclude && (r.href.match(prefix)?.[1] ?? '') === current);
  const list = $('[data-recent-list]', container);
  const template = $<HTMLTemplateElement>('template', container);
  if (!items.length || !list || !template) return;
  list.replaceChildren(
    ...items.slice(0, 4).map(item => {
      const node = template.content.firstElementChild!.cloneNode(true) as HTMLAnchorElement;
      node.href = item.href;
      const img = $<HTMLImageElement>('img', node)!;
      img.src = item.image;
      $('[data-title]', node)!.textContent = item.title;
      return node;
    })
  );
  container.hidden = false;
}

// ---------- per page ----------

let revealObserver: IntersectionObserver | undefined;

function setupPage() {
  // Header: transparent over heroes, solid once scrolled.
  const header = $('#site-header');
  if (header) {
    const onScroll = () => header.toggleAttribute('data-scrolled', scrollY > 24);
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('astro:before-swap', () => removeEventListener('scroll', onScroll), { once: true });
  }

  // Sticky mobile booking bar appears after the hero.
  const sticky = $('[data-sticky-book]');
  const heroEnd = $('[data-hero]');
  if (sticky && heroEnd) {
    const io = new IntersectionObserver(([entry]) => sticky.toggleAttribute('data-visible', !entry.isIntersecting));
    io.observe(heroEnd);
    document.addEventListener('astro:before-swap', () => io.disconnect(), { once: true });
  }

  // Scroll reveal.
  revealObserver?.disconnect();
  revealObserver = new IntersectionObserver(
    entries =>
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver!.unobserve(entry.target);
        }
      }),
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
  );
  $$('[data-reveal]').forEach(el => revealObserver!.observe(el));

  // Rails: keep arrow buttons in sync with scroll position.
  $$('.rail[id]').forEach(rail => {
    updateRailButtons(rail);
    rail.addEventListener('scroll', () => updateRailButtons(rail), { passive: true });
  });

  // Play hero videos only when allowed.
  $$<HTMLVideoElement>('video[data-autoplay]').forEach(video => {
    if (reducedMotion()) return;
    video.play().catch(() => {});
  });

  const recentItem = $('[data-recent-item]');
  if (recentItem) rememberCourse(recentItem);
  $$('[data-recent]').forEach(renderRecent);
}

document.addEventListener('astro:page-load', setupPage);
