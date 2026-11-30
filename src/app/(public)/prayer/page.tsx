import type { Metadata } from 'next';
import { PrayerCountdown } from '@/components/site/PrayerCountdown';
import { CURRENT_CAMP } from '@/lib/camps/current';
import { PRAYER } from '@/lib/camps/prayer';

const title = `Prayer for ${CURRENT_CAMP.title} | YESCA`;
const description = `${PRAYER.dayLabel}, ${PRAYER.timeLabel} on Google Meet. Pray with us for YESCA ${CURRENT_CAMP.title}, from home, alone or with family.`;

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description },
  twitter: { title, description },
};

export default function PrayerPage() {
  return <PrayerCountdown />;
}
