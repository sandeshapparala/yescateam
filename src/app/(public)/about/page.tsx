import type { Metadata } from 'next';
import { AboutContent } from '@/components/site/AboutContent';
import { getPlacedPhotos } from '@/lib/home/photos';

export const metadata: Metadata = {
  title: 'About Youth Camp 2027 | YESCA Team',
  description:
    'Youth Evangelistic Soldiers of Christian Assemblies: building youth in Christ since 1994 through the annual Youth Camp, retreats, student conferences and follow-up ministry.',
  alternates: { canonical: 'https://www.yescateam.com/about' },
};

export const revalidate = 300;

export default async function AboutPage() {
  // Gallery photos ticked "Also show on: About page" in Sanity Studio.
  const photos = await getPlacedPhotos('about');
  return <AboutContent photos={photos} />;
}
