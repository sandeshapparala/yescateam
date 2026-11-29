// Source used to render the link-preview image, public/art/og-yc27-v2.jpg.
// To regenerate: copy this file to src/app/opengraph-image.tsx, open
// /opengraph-image in dev, save the PNG as a JPEG in public/art/ with the next
// version suffix (-v3, -v4…), point layout.tsx metadata at it, then remove the
// copy. A new file name makes WhatsApp/Facebook fetch the new image.

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { CURRENT_CAMP, ORGANISATION } from '@/lib/camps/current';

// The link preview shown when the site is shared (WhatsApp, Facebook, X…).
// Painting + YC27 logo + "Register now", built from the camp settings so the
// text is always sharp and correct. Generated once at build time.
export const alt = `YESCA ${CURRENT_CAMP.title} – ${CURRENT_CAMP.theme} Register now.`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const camp = CURRENT_CAMP;
const town = camp.location.split(',')[0];

async function file(relative: string) {
  const data = await readFile(path.join(process.cwd(), 'public', relative));
  return `data:image/${relative.endsWith('.png') ? 'png' : 'jpeg'};base64,${data.toString('base64')}`;
}

/** Fetches a Google font as TTF (Satori cannot read woff2). Falls back silently. */
async function googleFont(family: string, weight: number) {
  try {
    const css = await (
      await fetch(
        `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}:wght@${weight}`,
        // An old user agent makes Google serve TTF instead of woff2.
        { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 6.1) AppleWebKit/534.30 (KHTML, like Gecko) Safari/534.30' } },
      )
    ).text();
    // Google splits fonts by script; use the Latin block (last one if unlabelled).
    const blocks = css.split('/* ').map((block) => block.trim()).filter(Boolean);
    const latin = blocks.find((block) => block.startsWith('latin */')) ?? blocks.at(-1) ?? css;
    const url = latin.match(/src: url\((.+?)\) format\('(?:truetype|opentype|woff)'\)/)?.[1];
    if (!url) return null;
    return await (await fetch(url)).arrayBuffer();
  } catch {
    return null;
  }
}

export default async function OpenGraphImage() {
  const [art, logo, serif, sans, sansBold] = await Promise.all([
    file('art/og-register.jpg'),
    file('art/yc27-logo-red.png'),
    googleFont('Averia Serif Libre', 400),
    googleFont('Inter', 500),
    googleFont('Inter', 700),
  ]);
  const fonts = [
    serif && { name: 'Averia', data: serif, weight: 400 as const, style: 'normal' as const },
    sans && { name: 'Inter', data: sans, weight: 500 as const, style: 'normal' as const },
    sansBold && { name: 'Inter', data: sansBold, weight: 700 as const, style: 'normal' as const },
  ].filter(Boolean) as { name: string; data: ArrayBuffer; weight: 400 | 500 | 700; style: 'normal' }[];

  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', fontFamily: 'Inter' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art} alt="" width={1200} height={630} style={{ position: 'absolute', inset: 0 }} />
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '0 0 0 72px',
            width: 600,
            height: '100%',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt="" width={290} height={179} />
          {/* "30 years of building / Youth in faith and Christianity" */}
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 26 }}>
            <div style={{ fontFamily: 'Averia', fontSize: 31, lineHeight: 1.16, color: '#161311' }}>
              {ORGANISATION.tagline[0]}
            </div>
            <div style={{ fontFamily: 'Averia', fontSize: 31, lineHeight: 1.16, color: '#8b1a1a' }}>
              {ORGANISATION.tagline[1]}
            </div>
          </div>
          <div
            style={{
              marginTop: 14,
              fontSize: 17,
              fontWeight: 700,
              letterSpacing: 3,
              textTransform: 'uppercase',
              color: '#77706a',
            }}
          >
            {`${camp.id} · ${camp.theme.replace(/\.$/, '')}`}
          </div>
          <div style={{ display: 'flex', marginTop: 26 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                background: '#161311',
                color: '#ffffff',
                fontSize: 28,
                fontWeight: 700,
                padding: '15px 32px',
                borderRadius: 999,
              }}
            >
              Register now →
            </div>
          </div>
          <div style={{ marginTop: 20, fontSize: 23, fontWeight: 500, color: '#4a4440' }}>
            {`${camp.shortDateLabel} · ${town}`}
          </div>
          <div style={{ marginTop: 6, fontSize: 20, fontWeight: 500, color: '#8b1a1a' }}>
            yescateam.com/register
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: fonts.length ? fonts : undefined },
  );
}
