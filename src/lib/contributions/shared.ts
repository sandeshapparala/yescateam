// Client-safe constants and helpers for /contribute (no server imports).
export const CONTRIBUTE = {
  minimum: 10,
  maximum: 100000,
  presets: [500, 1000, 2500, 5000, 10000],
  defaultAmount: 1000,
  /** Saved so "Try again" can refill the form after a failed payment. */
  storageKey: 'yesca-contribute-form',
} as const;

export const rupees = (amount: number) =>
  `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
