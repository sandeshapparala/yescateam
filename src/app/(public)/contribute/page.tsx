import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ContributeForm } from '@/components/site/ContributeForm';
import { CURRENT_CAMP } from '@/lib/camps/current';

const title = `Contribute to YC27 | YESCA Team`;
const description = `She gave all she had. Every gift, big or small, helps a young person come to ${CURRENT_CAMP.title}.`;

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    images: [{ url: '/art/og-contribute.jpg', width: 1200, height: 630, alt: 'Contribute to YC27' }],
  },
  twitter: { card: 'summary_large_image', title, description, images: ['/art/og-contribute.jpg'] },
};

export default function ContributePage() {
  return (
    <Suspense>
      <ContributeForm />
    </Suspense>
  );
}
