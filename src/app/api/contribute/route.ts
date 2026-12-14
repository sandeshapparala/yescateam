import { startContribution } from '@/lib/contributions/yc27-contributions';
import { yc27Body, yc27Failure, yc27Reply } from '@/lib/registration/yc27-http';

export const runtime = 'nodejs';
export async function POST(request: Request) {
  try {
    const body = await yc27Body(request);
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';
    return yc27Reply(await startContribution(body, ip));
  } catch (error) {
    return yc27Failure(error);
  }
}
