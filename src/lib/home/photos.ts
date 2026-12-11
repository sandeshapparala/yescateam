import { client } from '@/sanity/lib/client';
import { urlFor } from '@/sanity/lib/image';
import { albumLabel } from '@/lib/gallery';

export type CampPhoto = { src: string; alt: string };

export type PlacedPhoto = {
  id: string;
  src: string;
  alt: string;
  album: string;
  kind: 'moment' | 'group';
  width: number;
  height: number;
  lqip: string | null;
};

type Row = {
  _id: string;
  year: number;
  kind?: 'moment' | 'group';
  caption?: string;
  image: { asset: { _ref: string } };
  dimensions?: { width: number; height: number };
  lqip?: string;
};

/**
 * Gallery photos ticked "Also show on: <page>" in Sanity Studio, in their
 * gallery order. Never throws: pages still render without photos.
 */
export async function getPlacedPhotos(
  page: 'home' | 'about',
  width = 1400,
): Promise<PlacedPhoto[]> {
  try {
    const rows: Row[] = await client.fetch(
      `*[_type == "galleryPhoto" && !hidden && $page in placements && defined(image.asset)]
        | order(order asc, year desc) {
          _id, year, kind, caption, image,
          "dimensions": image.asset->metadata.dimensions,
          "lqip": image.asset->metadata.lqip
        }`,
      { page },
      { next: { revalidate: 300, tags: ['galleryPhoto'] } },
    );
    return rows.map((row) => {
      const album = albumLabel(Number(row.year));
      const kind = row.kind === 'group' ? 'group' : 'moment';
      return {
        id: row._id,
        album,
        kind,
        src: urlFor(row.image).width(kind === 'group' ? 2000 : width).quality(78).auto('format').url(),
        alt: (row.caption || `YESCA ${album} camp photo`).slice(0, 200),
        width: row.dimensions?.width ?? 1600,
        height: row.dimensions?.height ?? 1067,
        lqip: row.lqip ?? null,
      };
    });
  } catch {
    return [];
  }
}

/**
 * Photos for the homepage photo row (cropped portrait). Uses gallery photos
 * marked for the homepage; falls back to the old "3D Carousel" document.
 */
export async function getCampPhotos(): Promise<CampPhoto[]> {
  try {
    const placed: Row[] = await client.fetch(
      `*[_type == "galleryPhoto" && !hidden && "home" in placements && defined(image.asset)]
        | order(order asc, year desc) { _id, year, caption, image }`,
      {},
      { next: { revalidate: 300, tags: ['galleryPhoto'] } },
    );
    if (placed.length > 0) {
      return placed.map((row) => ({
        src: urlFor(row.image).width(960).height(720).fit('crop').quality(78).auto('format').url(),
        alt: (row.caption || `YESCA ${albumLabel(Number(row.year))} camp photo`).slice(0, 200),
      }));
    }

    const fields = Array.from(
      { length: 14 },
      (_, i) => `card${i + 1}{image1,text}`,
    ).join(',');
    const carousel = await client.fetch(
      `*[_type == "carousel3d"][0]{${fields}}`,
      {},
      { next: { revalidate: 300 } },
    );
    const seen = new Set<string>();
    return Array.from({ length: 14 }, (_, i) => {
      const card = carousel?.[`card${i + 1}`];
      const ref = card?.image1?.asset?._ref;
      // The same picture is sometimes used on more than one card.
      if (!ref || seen.has(ref)) return null;
      seen.add(ref);
      return {
        src: urlFor(card.image1)
          .width(640)
          .height(800)
          .fit('crop')
          .quality(78)
          .auto('format')
          .url(),
        alt: String(card.image1.alt || card.text || 'YESCA camp photograph').slice(0, 200),
      };
    }).filter((photo): photo is CampPhoto => photo !== null);
  } catch {
    return [];
  }
}
