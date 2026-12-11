import { redirect } from 'next/navigation';

// The old YC26 group-photo page now lives in the gallery.
export default function PhotoPage() {
  redirect('/gallery?year=group');
}
