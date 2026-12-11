'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import type { GalleryPhoto } from '@/lib/gallery';

const GROUP = 'group';

/** Live width of an element (falls back to a phone width before it is measured). */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(360);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    setWidth(element.getBoundingClientRect().width);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

type Row = { photos: GalleryPhoto[]; height: number };

/**
 * Justified rows (like Google Photos): every photo in a row shares one
 * height and rows fill the width exactly, so each photo's width follows its
 * shape. Wide crowd and stage shots get wide; portraits stay narrow.
 */
function justify(photos: GalleryPhoto[], width: number, target: number, gap: number): Row[] {
  const rows: Row[] = [];
  let current: GalleryPhoto[] = [];
  let ratios = 0;
  for (const photo of photos) {
    current.push(photo);
    ratios += photo.width / photo.height;
    const natural = ratios * target + gap * (current.length - 1);
    if (natural >= width) {
      rows.push({ photos: current, height: (width - gap * (current.length - 1)) / ratios });
      current = [];
      ratios = 0;
    }
  }
  // The last, unfilled row keeps the target height instead of stretching.
  if (current.length) {
    rows.push({
      photos: current,
      height: Math.min(target, (width - gap * (current.length - 1)) / ratios),
    });
  }
  return rows;
}

function Tile({
  photo,
  onOpen,
  priority,
  fill = false,
}: {
  photo: GalleryPhoto;
  onOpen: () => void;
  priority: boolean;
  /** Fill the parent box (justified rows) instead of sizing by aspect ratio. */
  fill?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // Photos can finish loading before the page script runs, so onLoad never
  // fires for them: check once on start-up as well.
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth > 0) setLoaded(true);
  }, []);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open photo${photo.caption ? `: ${photo.caption}` : ''} (${photo.album})`}
      className={`group relative block w-full overflow-hidden rounded-[2px] bg-[var(--paper-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] ${fill ? 'h-full' : ''}`}
      style={{
        aspectRatio: fill ? undefined : `${photo.width} / ${photo.height}`,
        backgroundImage: photo.lqip ? `url(${photo.lqip})` : undefined,
        backgroundSize: 'cover',
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={img}
        src={photo.thumb}
        alt={photo.caption || `YESCA ${photo.album} camp photo`}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={`size-full object-cover transition-[opacity,transform] duration-700 group-hover:scale-[1.03] ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <span className="pointer-events-none absolute left-2 top-2 rounded-[2px] bg-black/45 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 sm:text-[11px]">
        {photo.album}
      </span>
    </button>
  );
}

function Viewer({
  photos,
  index,
  onClose,
  onMove,
}: {
  photos: GalleryPhoto[];
  index: number;
  onClose: () => void;
  onMove: (to: number) => void;
}) {
  const photo = photos[index];
  const touch = useRef<number | null>(null);
  const prev = useCallback(() => onMove((index - 1 + photos.length) % photos.length), [index, onMove, photos.length]);
  const next = useCallback(() => onMove((index + 1) % photos.length), [index, onMove, photos.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, prev, next]);

  // Warm the next photo so swiping feels instant.
  useEffect(() => {
    const upcoming = photos[(index + 1) % photos.length];
    if (upcoming) new Image().src = upcoming.full;
  }, [index, photos]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      className="fixed inset-0 z-[60] flex flex-col bg-[#0d0b0a]/95 text-white backdrop-blur-sm"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 50) (dx > 0 ? prev : next)();
        touch.current = null;
      }}
    >
      <div className="flex h-14 shrink-0 items-center justify-between px-3 sm:px-5">
        <p className="text-sm text-white/75">
          <span className="font-semibold text-white">{photo.album}</span>
          <span className="mx-2 text-white/30">·</span>
          {index + 1} / {photos.length}
        </p>
        <div className="flex items-center gap-1">
          {photo.download && (
            <a
              href={photo.download}
              className="inline-flex min-h-11 items-center gap-2 rounded-[2px] bg-white px-4 text-sm font-semibold text-[#161311]"
            >
              <Download aria-hidden className="size-4" />
              <span className="hidden sm:inline">Download full size</span>
              <span className="sm:hidden">Download</span>
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex size-11 items-center justify-center rounded-full hover:bg-white/10"
          >
            <X className="size-6" />
          </button>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16" onClick={onClose}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={photo.id}
          src={photo.full}
          alt={photo.caption || `YESCA ${photo.album} camp photo`}
          onClick={(e) => e.stopPropagation()}
          className="rise max-h-full max-w-full object-contain"
          style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
        />
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => (e.stopPropagation(), prev())}
              aria-label="Previous photo"
              className="absolute left-2 top-1/2 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:inline-flex"
            >
              <ChevronLeft className="size-6" />
            </button>
            <button
              type="button"
              onClick={(e) => (e.stopPropagation(), next())}
              aria-label="Next photo"
              className="absolute right-2 top-1/2 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:inline-flex"
            >
              <ChevronRight className="size-6" />
            </button>
          </>
        )}
      </div>

      <p className="min-h-12 shrink-0 px-5 py-3 text-center text-sm text-white/70">
        {photo.caption || (photos.length > 1 ? <span className="sm:hidden">Swipe for more</span> : null)}
      </p>
    </div>
  );
}

export function Gallery({ photos }: { photos: GalleryPhoto[] }) {
  const [gridRef, width] = useWidth<HTMLDivElement>();
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState<number | null>(null);

  // ?year=YC25 or ?year=group in the address, so a filtered view can be shared.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('year');
    if (wanted) setFilter(wanted);
  }, []);
  const choose = (value: string) => {
    setFilter(value);
    const url = new URL(window.location.href);
    if (value === 'all') url.searchParams.delete('year');
    else url.searchParams.set('year', value);
    window.history.replaceState(null, '', url);
    // Show the new set from its start, just under the sticky filter bar.
    const grid = document.getElementById('gallery-grid');
    if (grid && grid.getBoundingClientRect().top < 0) {
      window.scrollTo({ top: grid.getBoundingClientRect().top + window.scrollY - 140 });
    }
  };

  const albums = useMemo(() => [...new Set(photos.map((p) => p.album))], [photos]);
  const hasGroups = photos.some((p) => p.kind === 'group');
  const chips = [
    { value: 'all', label: 'All', count: photos.length },
    ...(hasGroups
      ? [{ value: GROUP, label: 'Group photos', count: photos.filter((p) => p.kind === 'group').length }]
      : []),
    ...albums.map((album) => ({
      value: album,
      label: album,
      count: photos.filter((p) => p.album === album).length,
    })),
  ];
  const active = chips.some((c) => c.value === filter) ? filter : 'all';

  const shown = useMemo(
    () =>
      photos.filter((p) =>
        active === 'all' ? true : active === GROUP ? p.kind === 'group' : p.album === active,
      ),
    [photos, active],
  );
  // Group photos are wide panoramas: shown full width above the grid.
  const groups = shown.filter((p) => p.kind === 'group');
  const moments = shown.filter((p) => p.kind !== 'group');
  // Viewer order matches the page: group photos first, then the grid.
  const sequence = useMemo(() => [...groups, ...moments], [groups, moments]);
  // Row height and gap scale with the screen: small rows on phones, taller on desktop.
  const target = width < 640 ? 140 : width < 1024 ? 200 : 260;
  const gap = width < 640 ? 5 : 8;
  const rows = useMemo(() => justify(moments, width, target, gap), [moments, width, target, gap]);
  const openPhoto = (photo: GalleryPhoto) => setOpen(sequence.findIndex((p) => p.id === photo.id));

  return (
    <main className="site-paper site-font min-h-svh pb-20">
      <header className="mx-auto max-w-6xl px-5 pb-6 pt-10 text-center sm:px-8 sm:pt-16">
        <p className="eyebrow">Gallery</p>
        <h1 className="heading mt-3 text-[clamp(2rem,6vw,3.25rem)]">Moments from our camps</h1>
        <p className="mx-auto mt-3 max-w-md text-[var(--quiet)]">
          Worship, the Word, fellowship and fun, from {albums.length} camps.
        </p>
      </header>

      <nav
        aria-label="Filter photos by camp"
        className="sticky top-16 z-20 border-y border-[var(--line)] bg-[var(--paper)]/90 backdrop-blur-md"
      >
        {/* Text tabs: the active camp is dark with an ink underline; the
            count says how many photos each holds. Scrolls sideways on phones. */}
        <div className="mx-auto flex max-w-6xl gap-6 overflow-x-auto px-5 [scrollbar-width:none] sm:justify-center sm:gap-8 sm:px-8 [&::-webkit-scrollbar]:hidden">
          {chips.map((chip) => {
            const on = active === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() => choose(chip.value)}
                aria-pressed={on}
                className={`relative flex min-h-12 shrink-0 items-baseline gap-1.5 whitespace-nowrap pt-3.5 pb-3 text-[13px] font-semibold uppercase tracking-[0.14em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] ${
                  on ? 'text-[var(--text-strong)]' : 'text-[var(--quiet)] hover:text-[var(--text-strong)]'
                }`}
              >
                {chip.label}
                <span
                  className={`text-[11px] font-medium tracking-normal tabular-nums ${
                    on ? 'text-[var(--ink)]' : 'text-[var(--line-strong)]'
                  }`}
                >
                  {chip.count}
                </span>
                <span
                  aria-hidden
                  className={`absolute inset-x-0 bottom-0 h-0.5 bg-[var(--ink)] transition-transform duration-300 ${
                    on ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </nav>

      <div id="gallery-grid" className="mx-auto mt-5 max-w-6xl px-2 sm:mt-8 sm:px-6">
        {photos.length === 0 && (
          <p className="py-24 text-center text-[var(--quiet)]">Photos are on their way.</p>
        )}

        {groups.length > 0 && (
          <section aria-label="Group photos" className="mb-1.5 space-y-1.5 sm:mb-2 sm:space-y-2">
            {groups.map((photo) => (
              <figure key={photo.id} className="overflow-hidden rounded-[2px] border border-[var(--line)] bg-white">
                <Tile photo={photo} onOpen={() => openPhoto(photo)} priority />
                <figcaption className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-sm text-[var(--text)]">
                    <span className="font-semibold text-[var(--text-strong)]">{photo.album}</span>
                    {' · '}
                    {photo.caption || 'Group photo'}
                  </span>
                  {photo.download && (
                    <a
                      href={photo.download}
                      className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-[2px] bg-[#161311] px-4 text-sm font-semibold text-white"
                    >
                      <Download aria-hidden className="size-4" />
                      Download
                    </a>
                  )}
                </figcaption>
              </figure>
            ))}
          </section>
        )}

        <div ref={gridRef} className="flex flex-col" style={{ gap }}>
          {rows.map((row, r) => {
            const filled = r < rows.length - 1 || row.height < target;
            return (
              <div key={row.photos[0].id} className="flex" style={{ gap, height: row.height }}>
                {row.photos.map((photo) => {
                  const ratio = photo.width / photo.height;
                  return (
                    <div
                      key={photo.id}
                      className="min-w-0"
                      // Full rows share the width by shape; the last row keeps natural widths.
                      style={filled ? { flex: `${ratio} 1 0%` } : { width: ratio * row.height, flex: 'none' }}
                    >
                      <Tile photo={photo} fill priority={r < 3} onOpen={() => openPhoto(photo)} />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {open !== null && sequence[open] && (
        <Viewer photos={sequence} index={open} onClose={() => setOpen(null)} onMove={setOpen} />
      )}
    </main>
  );
}
