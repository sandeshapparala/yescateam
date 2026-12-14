'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Check, Loader2, Share2, X } from 'lucide-react';
import { ContributeShell } from '@/components/site/ContributeShell';
import { CONTRIBUTE, rupees } from '@/lib/contributions/shared';
import { CURRENT_CAMP } from '@/lib/camps/current';

interface View {
  state: 'success' | 'failed' | 'pending' | 'review';
  first_name: string;
  amount: number;
  transaction_id: string | null;
  paid_at: string | null;
  created_at: string;
}

const shareUrl = `https://wa.me/?text=${encodeURIComponent(
  `I just contributed to YESCA ${CURRENT_CAMP.title} 🙏 Every gift helps a young person come to camp:\nhttps://www.yescateam.com/contribute`,
)}`;

const dateLabel = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata',
      })
    : '';

function Badge({ tone }: { tone: 'ok' | 'wait' | 'fail' }) {
  const styles = {
    ok: 'bg-[var(--ink)] text-white shadow-[0_14px_30px_-14px_rgba(139,26,26,0.9)]',
    wait: 'border border-[var(--line-strong)] bg-white text-[var(--quiet)]',
    fail: 'border border-[var(--line-strong)] bg-white text-[var(--ink)]',
  }[tone];
  return (
    <span className={`rise grid size-16 place-items-center rounded-full ${styles}`}>
      {tone === 'ok' ? (
        <Check className="size-8" strokeWidth={2.5} aria-hidden />
      ) : tone === 'wait' ? (
        <Loader2 className="size-7 animate-spin" aria-hidden />
      ) : (
        <X className="size-7" aria-hidden />
      )}
    </span>
  );
}

const heading =
  'rise rise-1 mt-5 font-display text-[clamp(2rem,9vw,3.4rem)] leading-[1.08] text-[var(--text-strong)]';
const lead =
  'rise rise-2 mx-auto mt-3 max-w-md text-[0.98rem] leading-relaxed text-[var(--text)] md:text-base';

export function ContributeThanks() {
  const order = useSearchParams().get('order');
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState('');
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!order) {
      setError('We could not find this contribution.');
      return;
    }
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    let attempt = 0;
    const check = async () => {
      attempt += 1;
      setTries(attempt);
      try {
        const response = await fetch('/api/contribute/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ order_id: order }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || 'Please refresh.');
        if (stop) return;
        setView(data);
        if (data.state === 'success') sessionStorage.removeItem(CONTRIBUTE.storageKey);
        if (data.state === 'pending' && attempt < 40) timer = setTimeout(check, 3000);
      } catch (err) {
        if (stop) return;
        if (attempt < 5) timer = setTimeout(check, 3000);
        else setError(err instanceof Error ? err.message : 'Please refresh.');
      }
    };
    check();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [order]);

  let body: React.ReactNode;
  if (error) {
    body = (
      <>
        <Badge tone="fail" />
        <h1 id="thanks-title" className={heading}>
          Something went wrong
        </h1>
        <p className={lead}>{error}</p>
        <Link href="/contribute" className="btn-dark rise rise-3 mt-7 justify-center px-8">
          Back to contribute
        </Link>
      </>
    );
  } else if (!view || view.state === 'pending' || view.state === 'review') {
    const slow = tries >= 40 || view?.state === 'review';
    body = (
      <>
        <Badge tone="wait" />
        <h1 id="thanks-title" className={heading}>
          Confirming your gift
        </h1>
        <p className={lead}>
          {slow
            ? 'Your bank is taking longer than usual. If money was debited, it will be confirmed automatically. Please don’t pay again; call us if you need help.'
            : 'We’re checking with PhonePe. Please keep this page open and don’t pay again.'}
        </p>
      </>
    );
  } else if (view.state === 'failed') {
    body = (
      <>
        <Badge tone="fail" />
        <h1 id="thanks-title" className={heading}>
          Payment didn&rsquo;t go through
        </h1>
        <p className={lead}>
          No money was taken for this attempt. If anything was debited, your
          bank will return it in a few days.
        </p>
        <Link
          href="/contribute?retry=1"
          className="btn-dark rise rise-3 mt-7 w-full max-w-sm justify-center py-4 text-base"
        >
          Try again
        </Link>
      </>
    );
  } else {
    body = (
      <>
        <Badge tone="ok" />
        <p className="rise rise-1 mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)]">
          Payment successful
        </p>
        <h1 id="thanks-title" className={`${heading} mt-2`}>
          Thank you, {view.first_name}!
        </h1>
        <p className={lead}>
          Like the widow&rsquo;s two coins, your gift is seen and treasured.
          Thank you for helping a young person come to {CURRENT_CAMP.title}.
        </p>

        <dl className="rise rise-3 mx-auto mt-6 w-full max-w-sm divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)] bg-white/85 text-left text-sm backdrop-blur-sm">
          <div className="flex items-center justify-between px-4 py-3">
            <dt className="text-[var(--quiet)]">Amount</dt>
            <dd className="font-display text-xl tabular-nums text-[var(--text-strong)]">
              {rupees(view.amount)}
            </dd>
          </div>
          {view.transaction_id && (
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <dt className="shrink-0 text-[var(--quiet)]">Transaction ID</dt>
              <dd className="truncate font-mono text-xs text-[var(--text-strong)]">
                {view.transaction_id}
              </dd>
            </div>
          )}
          <div className="flex items-center justify-between px-4 py-3">
            <dt className="text-[var(--quiet)]">Date</dt>
            <dd className="text-[var(--text-strong)]">{dateLabel(view.paid_at || view.created_at)}</dd>
          </div>
        </dl>

        <div className="rise rise-4 mt-6 flex w-full max-w-sm flex-col items-center gap-2">
          <a
            href={shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-dark w-full justify-center gap-2 py-4 text-base"
          >
            <Share2 className="size-4" aria-hidden />
            Invite friends to give
          </a>
          <Link href="/" className="link-quiet inline-flex min-h-11 items-center text-sm font-medium">
            Back to home
          </Link>
        </div>
      </>
    );
  }

  return (
    <ContributeShell labelledBy="thanks-title">
      <div className="flex w-full flex-col items-center" aria-live="polite">
        {body}
      </div>
    </ContributeShell>
  );
}
