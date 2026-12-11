import { client } from '@/sanity/lib/client';
import { urlFor } from '@/sanity/lib/image';

export type GalleryPhoto = {
  id: string;
  year: number;
  /** Chip label, e.g. "YC26". */
  album: string;
  kind: 'moment' | 'group';
  caption: string;
  featured: boolean;
  width: number;
  height: number;
  /** Tiny blurred preview shown while the photo loads. */
  lqip: string | null;
  thumb: string;
  full: string;
  /** Original file, for group photos people want to keep. */
  download: string | null;
};

export const albumLabel = (year: number) => `YC${String(year).slice(-2)}`;

type Row = {
  _id: string;
  year: number;
  kind?: 'moment' | 'group';
  caption?: string;
  featured?: boolean;
  image: { asset: { _ref: string }; hotspot?: unknown; crop?: unknown };
  url?: string;
  originalFilename?: string;
  dimensions?: { width: number; height: number };
  lqip?: string;
};

/** All visible gallery photos, newest camp first. Never throws. */
export async function getGalleryPhotos(): Promise<GalleryPhoto[]> {
  try {
    const rows: Row[] = await client.fetch(
      `*[_type == "galleryPhoto" && !hidden && defined(image.asset)]
        | order(year desc, featured desc, order asc, _createdAt asc) {
          _id, year, kind, caption, featured, image,
          "url": image.asset->url,
          "originalFilename": image.asset->originalFilename,
          "dimensions": image.asset->metadata.dimensions,
          "lqip": image.asset->metadata.lqip
        }`,
      {},
      { next: { revalidate: 300, tags: ['galleryPhoto'] } },
    );
    return rows.map((row) => {
      const width = row.dimensions?.width ?? 1600;
      const height = row.dimensions?.height ?? 1067;
      const kind = row.kind === 'group' ? 'group' : 'moment';
      const year = Number(row.year);
      return {
        id: row._id,
        year,
        album: albumLabel(year),
        kind,
        caption: (row.caption || '').slice(0, 120),
        featured: Boolean(row.featured),
        width,
        height,
        lqip: row.lqip ?? null,
        // Wide group photos are shown in full, never cropped.
        thumb: urlFor(row.image).width(kind === 'group' ? 1400 : 960).quality(72).auto('format').url(),
        full: urlFor(row.image).width(2200).quality(82).auto('format').url(),
        download:
          kind === 'group' && row.url
            ? `${row.url}?dl=${encodeURIComponent(row.originalFilename || `yesca-${year}-group-photo.jpg`)}`
            : null,
      };
    });
  } catch {
    return [];
  }
}
