import type { Metadata } from 'next';
import { Gallery } from '@/components/site/Gallery';
import { getGalleryPhotos } from '@/lib/gallery';

const title = 'Gallery | YESCA Team';
const description =
  'Photos from YESCA youth camps: worship, Bible study, fellowship and fun, year by year.';

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description },
  twitter: { title, description },
};

export const revalidate = 300;

export default async function GalleryPage() {
  const photos = await getGalleryPhotos();
  return <Gallery photos={photos} />;
}
