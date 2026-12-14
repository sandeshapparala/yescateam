import { getContributionView } from '@/lib/contributions/yc27-contributions';
import { yc27Body, yc27Failure, yc27Reply } from '@/lib/registration/yc27-http';

export const runtime = 'nodejs';
export async function POST(request: Request) {
  try {
    const body = await yc27Body(request);
    return yc27Reply(await getContributionView(body.order_id));
  } catch (error) {
    return yc27Failure(error);
  }
}
