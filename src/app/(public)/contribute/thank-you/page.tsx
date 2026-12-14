import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ContributeThanks } from '@/components/site/ContributeThanks';

export const metadata: Metadata = {
  title: 'Thank you | YESCA Team',
  robots: { index: false, follow: false },
};

export default function ContributeThanksPage() {
  return (
    <Suspense>
      <ContributeThanks />
    </Suspense>
  );
}
