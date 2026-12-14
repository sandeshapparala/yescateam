import { authenticateYC27Callback } from '@/lib/payment/yc27-phonepe';
import {
  reconcileYC27Order,
  yc27OrderIdSchema,
} from '@/lib/registration/yc27-store';
import { yc27Failure, yc27Reply } from '@/lib/registration/yc27-http';
import {
  contributionOrderIdSchema,
  reconcileContribution,
} from '@/lib/contributions/yc27-contributions';

export const runtime = 'nodejs';
export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > 32000)
    return yc27Reply({ error: 'Callback too large.' }, 413);
  let orderId: string;
  try {
    orderId = authenticateYC27Callback(raw, request.headers);
    if (
      !yc27OrderIdSchema.safeParse(orderId).success &&
      !contributionOrderIdSchema.safeParse(orderId).success
    )
      throw new Error();
  } catch {
    return yc27Reply({ error: 'Invalid payment callback.' }, 401);
  }
  try {
    // One PhonePe webhook serves both registrations and /contribute orders.
    const checked = orderId.startsWith('YC27C_')
      ? await reconcileContribution(orderId)
      : await reconcileYC27Order(orderId);
    return checked
      ? yc27Reply({ received: true })
      : yc27Reply({ error: 'Verification in progress. Please retry.' }, 503);
  } catch (error) {
    return yc27Failure(error);
  }
}
