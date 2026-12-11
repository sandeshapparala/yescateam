// Uploads gallery photos to Sanity with your Sanity CLI login.
//   sanity exec scripts/gallery-upload.mjs --with-user-token -- <manifest.json>
// Manifest: [{ file, year, kind: 'moment'|'group', featured, order, caption? }]
// Safe to re-run: each photo gets a fixed document id from its file name.
import { createReadStream, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import sanityCli from 'sanity/cli';

const { getCliClient } = sanityCli; // 'sanity/cli' is CommonJS in Sanity v3

const manifestPath = process.argv.at(-1);
const items = JSON.parse(readFileSync(manifestPath, 'utf8'));
const client = getCliClient({
  apiVersion: '2025-09-01',
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'nthir4m2',
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
  // Set by `sanity exec --with-user-token` (your own login; never stored).
  token: process.env.SANITY_AUTH_TOKEN,
});

const idFor = (file) => `gallery-${basename(file).replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9-]/g, '-')}`;

let done = 0;
for (const item of items) {
  const _id = idFor(item.file);
  const existing = await client.fetch('*[_id == $id][0]{_id}', { id: _id });
  if (existing) {
    console.log(`skip ${_id} (already uploaded)`);
    continue;
  }
  const asset = await client.assets.upload('image', createReadStream(item.file), {
    filename: basename(item.file),
  });
  await client.createOrReplace({
    _id,
    _type: 'galleryPhoto',
    image: { _type: 'image', asset: { _type: 'reference', _ref: asset._id } },
    year: item.year,
    kind: item.kind,
    featured: Boolean(item.featured),
    hidden: false,
    order: item.order ?? 100,
    ...(item.caption ? { caption: item.caption } : {}),
  });
  done += 1;
  console.log(`${done}/${items.length} ${_id}`);
}
console.log('finished');
