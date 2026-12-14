'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { HeartHandshake, Loader2, Lock, X } from 'lucide-react';
import { ContributeShell } from '@/components/site/ContributeShell';
import { CONTRIBUTE, rupees } from '@/lib/contributions/shared';
import { CURRENT_CAMP } from '@/lib/camps/current';

const camp = CURRENT_CAMP;

interface FormState {
  /** Digits only; the chips fill it, and it can always be edited. */
  amount: string;
  name: string;
  phone: string;
  place: string;
  note: string;
}
const empty: FormState = {
  amount: String(CONTRIBUTE.defaultAmount),
  name: '',
  phone: '',
  place: '',
  note: '',
};

const field =
  'w-full rounded-xl border border-[var(--line-strong)] bg-white px-3.5 py-3 text-base text-[var(--text-strong)] outline-none transition placeholder:text-[#a49d97] focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/15';
const label = 'mb-1.5 block text-left text-sm font-medium text-[var(--text-strong)]';

/** Step 1: why give. Step 2 (the sheet) only opens after "Contribute". */
export function ContributeForm() {
  const retry = useSearchParams().get('retry') === '1';
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (retry) setOpen(true);
  }, [retry]);

  return (
    <ContributeShell labelledBy="contribute-title">
      <Image
        src="/art/yc27-logo-red.png"
        alt={`${camp.title} logo`}
        width={900}
        height={554}
        priority
        className="rise h-auto w-[clamp(8.5rem,38vw,13rem)] md:w-[clamp(11rem,16vw,15rem)]"
      />
      <h1
        id="contribute-title"
        className="rise rise-1 mt-[clamp(1rem,3svh,2rem)] font-display text-[clamp(2.2rem,10vw,4rem)] leading-[1.05] text-[var(--text-strong)]"
      >
        Contribute to <span className="text-[var(--ink)]">YC27</span>
      </h1>
      <p className="rise rise-2 mt-[clamp(0.75rem,2.5svh,1.5rem)] max-w-md font-display text-[clamp(1.1rem,4.6vw,1.45rem)] italic leading-snug text-[var(--text)]">
        She gave all she had, two small coins,
        <br className="hidden sm:block" /> and Jesus said it was more than all the rest.
      </p>
      <p className="rise rise-2 mt-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)]">
        Mark 12:41&ndash;44
      </p>
      <p className="rise rise-3 mt-[clamp(0.75rem,2.5svh,1.5rem)] max-w-sm text-[0.98rem] leading-relaxed text-[var(--text)] md:max-w-md md:text-base">
        Every gift, big or small, helps a young person come to camp and meet
        Jesus.
      </p>

      <div className="rise rise-4 mt-[clamp(1.25rem,4svh,2.5rem)] flex w-full max-w-sm flex-col items-center gap-2.5">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn-dark w-full justify-center gap-2.5 py-4 text-base"
        >
          <HeartHandshake aria-hidden className="size-5" />
          Contribute
        </button>
        <p className="flex items-center gap-1.5 text-xs text-[var(--quiet)]">
          <Lock aria-hidden className="size-3.5" />
          Secure payment · UPI, cards, net banking
        </p>
      </div>

      {open && <ContributeSheet onClose={() => setOpen(false)} />}
    </ContributeShell>
  );
}

function ContributeSheet({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState<FormState>(empty);
  const [noteOpen, setNoteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const first = useRef<HTMLButtonElement>(null);

  // Refill after "Try again", lock page scroll, close on Escape.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(CONTRIBUTE.storageKey);
      if (saved) {
        const data = JSON.parse(saved) as Partial<FormState>;
        setForm((f) => ({
          ...f,
          ...data,
          amount: String(data.amount ?? f.amount).replace(/\D/g, '') || f.amount,
        }));
        if (data.note) setNoteOpen(true);
      }
    } catch {}
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const amount = Number(form.amount || 0);
  const amountInput = useRef<HTMLInputElement>(null);
  const amountOk =
    Number.isInteger(amount) &&
    amount >= CONTRIBUTE.minimum &&
    amount <= CONTRIBUTE.maximum;
  const phone = form.phone.replace(/\D/g, '');
  const presetChosen = (CONTRIBUTE.presets as readonly number[]).includes(amount);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    if (!amountOk)
      return setError(
        `Please enter an amount between ${rupees(CONTRIBUTE.minimum)} and ${rupees(CONTRIBUTE.maximum)}.`,
      );
    if (form.name.trim().length < 2) return setError('Please enter your name.');
    if (!/^[6-9]\d{9}$/.test(phone))
      return setError('Please enter a valid 10-digit mobile number.');
    setBusy(true);
    try {
      sessionStorage.setItem(CONTRIBUTE.storageKey, JSON.stringify(form));
      const response = await fetch('/api/contribute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount,
          name: form.name,
          phone,
          place: form.place,
          note: form.note,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.redirect_url !== 'string')
        throw new Error(data.error || 'Something went wrong. Please try again.');
      window.location.assign(data.redirect_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.');
      setBusy(false);
    }
  }

  const chip = (active: boolean) =>
    `min-h-12 rounded-xl border text-[0.95rem] font-semibold tabular-nums transition ${
      active
        ? 'border-[var(--ink)] bg-[var(--ink)] text-white shadow-[0_8px_20px_-12px_rgba(139,26,26,0.8)]'
        : 'border-[var(--line-strong)] bg-white text-[var(--text-strong)] hover:border-[var(--ink)]/60'
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className="sheet-fade absolute inset-0 bg-[#1b1410]/45 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        className="sheet-up relative flex max-h-[92svh] w-full flex-col rounded-t-[1.75rem] bg-[var(--paper)] text-left shadow-[0_-20px_60px_-30px_rgba(0,0,0,0.5)] md:max-h-[90svh] md:max-w-[560px] md:rounded-[1.75rem]"
      >
        <div className="flex items-center justify-between gap-4 px-5 pb-2 pt-4 sm:px-7 sm:pt-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
              {camp.title}
            </p>
            <h2 id="sheet-title" className="font-display text-2xl text-[var(--text-strong)]">
              Your contribution
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-11 shrink-0 place-items-center rounded-full text-[var(--text)] hover:bg-black/5"
          >
            <X className="size-5" />
          </button>
        </div>

        <form
          onSubmit={submit}
          noValidate
          className="overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2 sm:px-7 sm:pb-7"
        >
          <fieldset>
            <legend className={label}>Choose an amount</legend>
            <div className="grid grid-cols-3 gap-2">
              {CONTRIBUTE.presets.map((value, i) => (
                <button
                  key={value}
                  ref={i === 0 ? first : undefined}
                  type="button"
                  aria-pressed={amount === value}
                  onClick={() => set('amount', String(value))}
                  className={chip(amount === value)}
                >
                  {rupees(value)}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={!presetChosen}
                onClick={() => {
                  set('amount', '');
                  amountInput.current?.focus();
                }}
                className={chip(!presetChosen)}
              >
                Other
              </button>
            </div>
            <div className="mt-3">
              <label htmlFor="c-amount" className="sr-only">
                Amount in rupees
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-semibold text-[var(--quiet)]">
                  ₹
                </span>
                <input
                  id="c-amount"
                  ref={amountInput}
                  inputMode="numeric"
                  placeholder="Enter amount"
                  value={form.amount ? Number(form.amount).toLocaleString('en-IN') : ''}
                  onChange={(e) =>
                    set('amount', e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 6))
                  }
                  className={`${field} pl-8 text-lg font-semibold tabular-nums`}
                />
              </div>
              <p className="mt-1.5 text-xs text-[var(--quiet)]">
                Any amount from {rupees(CONTRIBUTE.minimum)} to {rupees(CONTRIBUTE.maximum)}
              </p>
            </div>
          </fieldset>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="c-name" className={label}>
                Your name
              </label>
              <input
                id="c-name"
                autoComplete="name"
                maxLength={60}
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                className={field}
              />
            </div>
            <div>
              <label htmlFor="c-phone" className={label}>
                Mobile number
              </label>
              <div className="flex">
                <span className="inline-flex items-center rounded-l-xl border border-r-0 border-[var(--line-strong)] bg-[var(--paper-deep)] px-3 text-[var(--quiet)]">
                  +91
                </span>
                <input
                  id="c-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={form.phone}
                  onChange={(e) =>
                    set(
                      'phone',
                      e.target.value.replace(/\D/g, '').replace(/^(?:91(?=\d{10})|0+)/, '').slice(0, 10),
                    )
                  }
                  className={`${field} rounded-l-none tabular-nums`}
                />
              </div>
            </div>
            <div>
              <label htmlFor="c-place" className={label}>
                Place <span className="font-normal text-[var(--quiet)]">(optional)</span>
              </label>
              <input
                id="c-place"
                autoComplete="address-level2"
                maxLength={60}
                placeholder="Town or church"
                value={form.place}
                onChange={(e) => set('place', e.target.value)}
                className={field}
              />
            </div>
            {noteOpen ? (
              <div className="sm:col-span-2">
                <label htmlFor="c-note" className={label}>
                  Prayer or note <span className="font-normal text-[var(--quiet)]">(optional)</span>
                </label>
                <textarea
                  id="c-note"
                  rows={3}
                  maxLength={280}
                  value={form.note}
                  onChange={(e) => set('note', e.target.value)}
                  className={`${field} resize-none`}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setNoteOpen(true)}
                className="link-quiet justify-self-start text-sm font-medium sm:col-span-2"
              >
                + Add a prayer or note
              </button>
            )}
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="btn-dark mt-5 w-full justify-center gap-2 py-4 text-base disabled:opacity-70"
          >
            {busy ? (
              <>
                <Loader2 className="size-5 animate-spin" aria-hidden />
                Opening payment…
              </>
            ) : (
              <>Contribute {amountOk ? rupees(amount) : ''}</>
            )}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-[var(--quiet)]">
            <Lock className="size-3.5" aria-hidden />
            Secure payment by PhonePe
          </p>
        </form>
      </div>
    </div>
  );
}
