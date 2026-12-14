import { redirect } from 'next/navigation';

// The old YC26 "Donate a Ticket" page now points to open contributions.
export default function DonatePage() {
  redirect('/contribute');
}
