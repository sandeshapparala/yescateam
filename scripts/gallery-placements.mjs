// Marks gallery photos to also appear on the homepage / About page.
//   sanity exec scripts/gallery-placements.mjs --with-user-token
// Editable later in Sanity Studio: Gallery photo > "Also show on".
import sanityCli from 'sanity/cli';

const { getCliClient } = sanityCli;
const client = getCliClient({
  apiVersion: '2025-09-01',
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'nthir4m2',
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
  token: process.env.SANITY_AUTH_TOKEN,
});

const id = (name) => `gallery-yesca-${name}`;
// Homepage: speakers and wide shots of the audience (landscape photos, so
// the 4:3 crop keeps the whole stage or hall).
const HOME = [
  '2026-013', '2026-017', '2026-029', '2026-141', '2026-159', '2026-242', '2026-330',
  '2025-368', '2025-403', '2018-435', '2020-453', '2021-457',
].map(id);
const ABOUT = ['2026-group-boys', '2026-group-girls', '2026-330', '2026-159', '2018-435', '2025-403', '2019-442'].map(id);

const wanted = new Map();
for (const doc of HOME) wanted.set(doc, ['home']);
for (const doc of ABOUT) wanted.set(doc, [...(wanted.get(doc) || []), 'about']);

// Clear old marks first so removed photos drop off the pages.
const marked = await client.fetch('*[_type == "galleryPhoto" && count(placements) > 0]._id');

const existing = new Set(await client.fetch('*[_id in $ids]._id', { ids: [...wanted.keys()] }));
const missing = [...wanted.keys()].filter((doc) => !existing.has(doc));
if (missing.length) throw new Error(`Not found: ${missing.join(', ')}`);

const tx = client.transaction();
for (const doc of marked) if (!wanted.has(doc)) tx.patch(doc, (p) => p.set({ placements: [] }));
for (const [doc, placements] of wanted) tx.patch(doc, (p) => p.set({ placements }));
await tx.commit();
console.log(`Marked ${HOME.length} for the homepage and ${ABOUT.length} for the About page.`);
