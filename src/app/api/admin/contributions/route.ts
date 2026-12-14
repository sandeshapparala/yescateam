import {
  listContributions,
  reconcileContribution,
  requireContributionAdmin,
} from '@/lib/contributions/yc27-contributions';
import { yc27Body, yc27Failure, yc27Reply } from '@/lib/registration/yc27-http';

export const runtime = 'nodejs';
export async function GET(request: Request) {
  try {
    await requireContributionAdmin(request);
    return yc27Reply(await listContributions());
  } catch (error) {
    return yc27Failure(error);
  }
}
// Re-check one unsettled contribution with PhonePe.
export async function POST(request: Request) {
  try {
    await requireContributionAdmin(request);
    const body = await yc27Body(request);
    await reconcileContribution(String(body.order_id));
    return yc27Reply(await listContributions());
  } catch (error) {
    return yc27Failure(error);
  }
}
