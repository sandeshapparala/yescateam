import { NextResponse } from 'next/server';
import { contributionOrderIdSchema } from '@/lib/contributions/yc27-contributions';

// PhonePe sends the browser back here with GET or POST. Its browser-supplied
// status is ignored; the thank-you page asks the server, which asks PhonePe.
function redirect(request: Request) {
  const order = new URL(request.url).searchParams.get('order');
  const url = new URL('/contribute/thank-you', request.url);
  if (contributionOrderIdSchema.safeParse(order).success)
    url.searchParams.set('order', order!);
  return NextResponse.redirect(url, 303);
}
export const GET = redirect;
export const POST = redirect;
