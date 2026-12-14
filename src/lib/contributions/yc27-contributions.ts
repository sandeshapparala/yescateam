import { createHash, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { YC27Error } from '@/lib/registration/yc27-access';
import {
  createYC27PhonePeOrder,
  getYC27PhonePeStatus,
  phonePeReady,
  phonePeVersion,
  type PhonePeVersion,
  type VerifiedPhonePeStatus,
} from '@/lib/payment/yc27-phonepe';
import { CONTRIBUTE } from './shared';

// Open contributions to YC27 ("/contribute"). They reuse the YC27 PhonePe
// merchant but live in their own collection with their own order prefix, so
// they never touch registrations, drafts or counters.
const CONTRIBUTION = CONTRIBUTE;

const base = 'camps/YC27';
const collection = (name: string) => adminDb.collection(`${base}/${name}`);
const hash = (value: string) =>
  createHash('sha256').update(value).digest('hex');
const timestamp = () => new Date().toISOString();

export const contributionOrderIdSchema = z
  .string()
  .regex(/^YC27C_[a-f0-9]{32}$/);

const clean = (value: string) => value.replace(/\s+/g, ' ').trim();
export const contributionInputSchema = z.object({
  name: z
    .string()
    .transform(clean)
    .pipe(z.string().min(2).max(60)),
  phone: z
    .string()
    .transform((value) => value.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, ''))
    .pipe(z.string().regex(/^[6-9]\d{9}$/)),
  place: z
    .string()
    .transform(clean)
    .pipe(z.string().max(60))
    .optional()
    .default(''),
  note: z
    .string()
    .transform((value) => value.trim())
    .pipe(z.string().max(280))
    .optional()
    .default(''),
  amount: z
    .number()
    .int()
    .min(CONTRIBUTION.minimum)
    .max(CONTRIBUTION.maximum),
});

type Status =
  | 'initiating'
  | 'pending'
  | 'unknown'
  | 'failed'
  | 'completed'
  | 'review_required';
interface Contribution {
  merchant_order_id: string;
  name: string;
  phone_number: string;
  place: string;
  note: string;
  amount_paise: number;
  status: Status;
  gateway_version: PhonePeVersion;
  gateway_merchant: string;
  provider_order_id: string | null;
  redirect_url: string | null;
  transaction_id?: string | null;
  paid_at?: string | null;
  created_at: string;
  updated_at: string;
  last_checked_at?: number;
  check_lease_until?: number;
}

export function contributionsOpen() {
  return process.env.YC27_CONTRIBUTIONS_OPEN !== 'false' && phonePeReady();
}

// At most 8 payment attempts per network address per 15 minutes, so the form
// cannot be used to flood PhonePe with orders.
async function throttle(ip: string) {
  const ref = collection('contribution_limits').doc(hash(`ip:${ip}`));
  const windowMs = 15 * 60 * 1000;
  await adminDb.runTransaction(async (tx) => {
    const data = (await tx.get(ref)).data();
    const now = Date.now();
    const fresh = !data || now - Number(data.window_start || 0) > windowMs;
    const count = fresh ? 0 : Number(data.count || 0);
    if (count >= 8)
      throw new YC27Error(
        'Too many attempts. Please wait a few minutes and try again.',
        429,
      );
    tx.set(ref, {
      window_start: fresh ? now : data!.window_start,
      count: count + 1,
    });
  });
}

export async function startContribution(input: unknown, ip: string) {
  if (!contributionsOpen())
    throw new YC27Error(
      'Online contributions are paused right now. Please try again later.',
      503,
    );
  const parsed = contributionInputSchema.safeParse(input);
  if (!parsed.success)
    throw new YC27Error('Please check your name, phone number and amount.');
  await throttle(ip);
  const data = parsed.data;
  const orderId = `YC27C_${randomUUID().replaceAll('-', '')}`;
  const version = phonePeVersion();
  const now = timestamp();
  const record: Contribution = {
    merchant_order_id: orderId,
    name: data.name,
    phone_number: data.phone,
    place: data.place,
    note: data.note,
    amount_paise: data.amount * 100,
    status: 'initiating',
    gateway_version: version,
    gateway_merchant: process.env[
      version === 'v1' ? 'PHONEPE_MERCHANT_ID' : 'PHONEPE_CLIENT_ID'
    ]!.trim(),
    provider_order_id: null,
    redirect_url: null,
    created_at: now,
    updated_at: now,
  };
  const ref = collection('contributions').doc(orderId);
  await ref.create({ ...record, camp_id: 'YC27' });
  try {
    const created = await createYC27PhonePeOrder({
      orderId,
      amount: record.amount_paise,
      phone: data.phone,
      version,
      returnPath: '/api/contribute/return',
      purpose: 'YC27_CONTRIBUTION',
    });
    await ref.update({
      status: 'pending',
      redirect_url: created.redirectUrl,
      provider_order_id: created.providerOrderId,
      updated_at: timestamp(),
    });
    return { order_id: orderId, redirect_url: created.redirectUrl };
  } catch {
    // PhonePe may still have accepted it; the status check settles it later.
    await ref.update({ status: 'unknown', updated_at: timestamp() });
    throw new YC27Error(
      'We could not open the payment page. Please try again in a moment.',
      503,
    );
  }
}

// Only verified status-API output reaches this. The browser redirect and the
// callback body are never trusted as proof of payment.
async function finalizeContribution(
  orderId: string,
  verified: VerifiedPhonePeStatus,
) {
  await adminDb.runTransaction(async (tx) => {
    const ref = collection('contributions').doc(orderId);
    const order = (await tx.get(ref)).data() as Contribution | undefined;
    if (!order) throw new YC27Error('Contribution not found.', 404);
    if (order.status === 'completed' || order.status === 'review_required')
      return;
    const now = timestamp();
    if (
      verified.merchantOrderId !== orderId ||
      (verified.state === 'completed' && verified.amount !== order.amount_paise)
    ) {
      tx.update(ref, {
        status: 'review_required',
        verified_amount_paise: verified.amount,
        transaction_id: verified.transactionId,
        updated_at: now,
      });
      return;
    }
    if (verified.state === 'pending') {
      if (order.status !== 'failed')
        tx.update(ref, { status: 'pending', updated_at: now });
      return;
    }
    if (verified.state === 'failed') {
      tx.update(ref, { status: 'failed', updated_at: now });
      return;
    }
    if (!verified.transactionId)
      throw new Error('Missing verified payment transaction');
    const transactionRef = collection('provider_transactions').doc(
      hash(`${order.gateway_merchant}:${verified.transactionId}`),
    );
    const transaction = await tx.get(transactionRef);
    if (transaction.exists && transaction.data()?.order_id !== orderId)
      throw new Error('Payment transaction already allocated');
    tx.update(ref, {
      status: 'completed',
      transaction_id: verified.transactionId,
      provider_order_id: verified.providerOrderId,
      paid_at: now,
      updated_at: now,
    });
    tx.set(transactionRef, { order_id: orderId, kind: 'contribution' });
    tx.create(adminDb.collection('audit_logs').doc(orderId), {
      action: 'yc27_contribution_paid',
      actor_type: 'system',
      actor_id: 'phonepe_status_verification',
      camp_id: 'YC27',
      order_id: orderId,
      amount_paise: order.amount_paise,
      timestamp: now,
    });
  });
}

export async function reconcileContribution(id: string) {
  if (!contributionOrderIdSchema.safeParse(id).success)
    throw new YC27Error('Invalid contribution reference.');
  const ref = collection('contributions').doc(id);
  const order = await adminDb.runTransaction(async (tx) => {
    const data = (await tx.get(ref)).data() as Contribution | undefined;
    if (!data) throw new YC27Error('Contribution not found.', 404);
    if (data.status === 'completed' || data.status === 'review_required')
      return { done: true as const };
    if (
      (data.check_lease_until || 0) > Date.now() ||
      (data.last_checked_at || 0) > Date.now() - 5000
    )
      return { done: false as const };
    tx.update(ref, { check_lease_until: Date.now() + 20000 });
    return data;
  });
  if ('done' in order) return order.done;
  try {
    await finalizeContribution(id, await getYC27PhonePeStatus(order));
    await ref.update({ check_lease_until: 0, last_checked_at: Date.now() });
    return true;
  } catch {
    await ref.update({ check_lease_until: 0, last_checked_at: Date.now() });
    return false;
  }
}

// What the thank-you page may show. The order id is a 128-bit random value,
// so holding it is the proof of ownership; no phone number is ever returned.
export async function getContributionView(id: unknown) {
  if (!contributionOrderIdSchema.safeParse(id).success)
    throw new YC27Error('Invalid contribution reference.');
  const ref = collection('contributions').doc(id as string);
  let order = (await ref.get()).data() as Contribution | undefined;
  if (!order) throw new YC27Error('Contribution not found.', 404);
  if (order.status !== 'completed' && order.status !== 'failed') {
    await reconcileContribution(id as string).catch(() => false);
    order = (await ref.get()).data() as Contribution;
  }
  const state =
    order.status === 'completed'
      ? 'success'
      : order.status === 'failed'
        ? 'failed'
        : order.status === 'review_required'
          ? 'review'
          : 'pending';
  return {
    state,
    first_name: order.name.split(' ')[0],
    amount: order.amount_paise / 100,
    transaction_id: state === 'success' ? order.transaction_id || null : null,
    paid_at: order.paid_at || null,
    created_at: order.created_at,
  };
}

export async function requireContributionAdmin(request: Request) {
  const header = request.headers.get('authorization');
  if (!header?.startsWith('Bearer '))
    throw new YC27Error('Please sign in.', 401);
  let uid: string;
  try {
    uid = (await adminAuth.verifyIdToken(header.slice(7), true)).uid;
  } catch {
    throw new YC27Error('Please sign in again.', 401);
  }
  const role = (await adminDb.collection('roles').doc(uid).get()).data()?.role;
  if (role !== 'admin' && role !== 'super_admin')
    throw new YC27Error('Admins only.', 403);
}

export async function listContributions() {
  const snapshot = await collection('contributions')
    .orderBy('created_at', 'desc')
    .limit(2000)
    .get();
  const rows = snapshot.docs.map((doc) => {
    const d = doc.data() as Contribution;
    return {
      order_id: d.merchant_order_id,
      name: d.name,
      phone_number: d.phone_number,
      place: d.place,
      note: d.note,
      amount: d.amount_paise / 100,
      status: d.status,
      transaction_id: d.transaction_id || null,
      paid_at: d.paid_at || null,
      created_at: d.created_at,
    };
  });
  const paid = rows.filter((row) => row.status === 'completed');
  return {
    rows,
    total: paid.reduce((sum, row) => sum + row.amount, 0),
    count: paid.length,
  };
}
