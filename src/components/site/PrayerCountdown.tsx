'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarPlus, Share2, Video } from 'lucide-react';
import { InkImage } from '@/components/site/InkLogo';
import { CURRENT_CAMP } from '@/lib/camps/current';
import {
  PRAYER,
  prayerCalendarUrl,
  prayerDateLabel,
  prayerState,
  type PrayerState,
} from '@/lib/camps/prayer';

const camp = CURRENT_CAMP;
const shareUrl = `https://wa.me/?text=${encodeURIComponent(
  `🙏 Pray with us for YESCA ${camp.title}\n${PRAYER.dayLabel} · ${PRAYER.timeLabel} on Google Meet\nhttps://www.yescateam.com/prayer`,
)}`;

const pad = (n: number) => String(n).padStart(2, '0');

/** Ticks every second; `null` until mounted so server and browser agree. */
function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function split(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

function Cell({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-[var(--line)] bg-white/80 px-1 py-[clamp(0.6rem,1.8svh,1rem)] shadow-[0_10px_30px_-22px_rgba(90,50,30,0.45)] backdrop-blur-sm">
      <span className="relative overflow-hidden">
        <span
          key={value}
          suppressHydrationWarning
          className="roll-in block font-display text-[clamp(2rem,9.5vw,3.4rem)] leading-none tabular-nums text-[var(--text-strong)]"
        >
          {value}
        </span>
      </span>
      <span className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--quiet)] sm:text-[11px]">
        {label}
      </span>
    </div>
  );
}

function Countdown({ state, now }: { state: PrayerState | null; now: number | null }) {
  const parts =
    state && state.status === 'upcoming' && now !== null ? split(state.start - now) : null;
  const show = (n: number | undefined) => (n === undefined ? '--' : pad(n));
  return (
    <div className="grid w-full max-w-md grid-cols-4 gap-2 sm:gap-3">
      <Cell value={show(parts?.days)} label="Days" />
      <Cell value={show(parts?.hours)} label="Hours" />
      <Cell value={show(parts?.minutes)} label="Mins" />
      <Cell value={show(parts?.seconds)} label="Secs" />
    </div>
  );
}

export function PrayerCountdown() {
  const now = useNow();
  const state = now === null ? null : prayerState(now);
  const live = state?.status === 'live';
  const finished = state?.status === 'finished';
  // Within 10 minutes of the start, nudge people to join.
  const soon = state?.status === 'upcoming' && now !== null && state.start - now <= 10 * 60 * 1000;
  const left = live && now !== null ? split(state.end - now) : null;

  return (
    <main className="site-paper site-font relative flex h-svh min-h-[560px] flex-col overflow-hidden">
      <header className="relative z-10 mx-auto flex h-16 w-full max-w-5xl shrink-0 items-center justify-between px-5 sm:px-8">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ink)]"
        >
          <InkImage src="/images/logo.png" label="" className="size-8" />
          <span className="text-[13px] font-bold tracking-[0.14em] text-[var(--text-strong)]">
            YESCA TEAM
          </span>
        </Link>
        <Link href="/register" className="link-quiet text-sm font-medium">
          {camp.title}
        </Link>
      </header>

      <section
        aria-labelledby="prayer-title"
        className="relative z-10 mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-5 pt-[clamp(0.5rem,4svh,3rem)] text-center sm:px-8"
      >
        <p className="rise inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-white/70 px-3.5 py-1.5 text-xs font-semibold text-[var(--text)] sm:text-sm">
          <span
            aria-hidden
            className={`size-2 rounded-full ${live ? 'animate-pulse bg-red-600' : 'bg-[var(--ink)]'}`}
          />
          {live ? 'Praying now' : `${PRAYER.dayLabel} · ${PRAYER.timeLabel}`}
        </p>

        <h1 id="prayer-title" className="rise rise-1 mt-[clamp(0.75rem,2.5svh,1.5rem)]">
          <span className="font-telugu block text-[clamp(2.1rem,10vw,3.6rem)] leading-[1.25] text-[var(--ink)]">
            ప్రత్యేక ప్రార్థన
          </span>
          <span className="mt-1 block font-display text-[clamp(1.05rem,4.4vw,1.5rem)] text-[var(--text-strong)]">
            Prayer for Youth Camp {camp.year}
          </span>
        </h1>

        <div className="rise rise-2 mt-[clamp(1rem,3.5svh,2.25rem)] flex w-full flex-col items-center">
          {finished ? (
            <div className="max-w-sm">
              <p className="font-display text-2xl text-[var(--text-strong)]">
                Thank you for praying with us.
              </p>
              <p className="mt-2 text-[var(--quiet)]">
                See you at camp, {camp.shortDateLabel}.
              </p>
            </div>
          ) : live ? (
            <div className="flex flex-col items-center">
              <p className="font-display text-[clamp(2.4rem,11vw,3.8rem)] leading-none text-[var(--text-strong)]">
                We&rsquo;re praying now
              </p>
              <p className="mt-3 text-sm text-[var(--quiet)] sm:text-base" suppressHydrationWarning>
                Ends at 9:30 PM · {left ? `${pad(left.minutes)}:${pad(left.seconds)} left` : ''}
              </p>
            </div>
          ) : (
            <>
              <Countdown state={state} now={now} />
              <p className="mt-3 text-sm text-[var(--quiet)] sm:text-base" suppressHydrationWarning>
                {state && state.status === 'upcoming'
                  ? `until ${prayerDateLabel(state.start)} · 9:00 PM`
                  : ' '}
              </p>
            </>
          )}
        </div>

        {!finished && (
          <div className="rise rise-3 mt-[clamp(1rem,3.5svh,2rem)] flex w-full max-w-md flex-col items-center gap-3">
            <a
              href={PRAYER.meetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`btn-dark relative w-full justify-center gap-2.5 py-4 text-base ${
                live || soon ? 'prayer-glow' : ''
              }`}
            >
              <Video aria-hidden className="size-5" />
              {live ? 'Join now on Google Meet' : 'Join on Google Meet'}
            </a>
            <div className="flex items-center gap-5 text-sm">
              {state && 'start' in state && (
                <a
                  href={prayerCalendarUrl(state.start, state.end)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-quiet inline-flex min-h-11 items-center gap-1.5"
                >
                  <CalendarPlus aria-hidden className="size-4" />
                  Add to calendar
                </a>
              )}
              <a
                href={shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="link-quiet inline-flex min-h-11 items-center gap-1.5"
              >
                <Share2 aria-hidden className="size-4" />
                Invite others
              </a>
            </div>
          </div>
        )}
        {finished && (
          <Link href="/register" className="btn-dark rise rise-3 mt-8 justify-center px-8">
            Register for {camp.title}
          </Link>
        )}
      </section>

      {/* Painting along the bottom edge, fading into the page above. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[34svh] md:h-[min(30vw,38svh)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/art/prayer-evening.webp"
          alt=""
          className="size-full object-cover object-[50%_80%]"
        />
        <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-[var(--paper)] to-transparent" />
      </div>
    </main>
  );
}
