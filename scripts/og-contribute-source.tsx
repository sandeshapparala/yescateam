// Source used to render the /contribute link-preview image,
// public/art/og-contribute.jpg. To regenerate: save the widow's-offering landscape
// painting as public/art/_og-band.jpg (1200x630), copy this file to
// src/app/(public)/contribute/opengraph-image.tsx, open
// /contribute/opengraph-image in dev, save it as a JPEG with a new name, then
// remove the copy and the temporary band file.

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';

export const alt = 'Contribute to YC27: she gave all she had. Every gift helps a young person come to camp.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';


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
    file('art/_og-band.jpg'),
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
      <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', background: '#f9f8f6', fontFamily: 'Inter' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art} alt="" width={1200} height={630} style={{ position: 'absolute', inset: 0 }} />
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '0 0 0 64px',
            width: 520,
            height: '100%',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt="" width={220} height={135} />
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 22, fontFamily: 'Averia', fontSize: 64, lineHeight: 1.02, color: '#161311' }}>
            <div>Contribute</div>
            <div style={{ display: 'flex' }}>
              to&nbsp;<span style={{ color: '#8b1a1a' }}>YC27</span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 18, fontFamily: 'Averia', fontSize: 25, lineHeight: 1.3, color: '#4a4440' }}>
            <div>She gave all she had,</div>
            <div>and it was more than all the rest.</div>
          </div>
          <div style={{ display: 'flex', marginTop: 26 }}>
            <div
              style={{
                display: 'flex',
                background: '#161311',
                color: '#ffffff',
                fontSize: 26,
                fontWeight: 700,
                padding: '14px 30px',
                borderRadius: 999,
              }}
            >
              Give now →
            </div>
          </div>
          <div style={{ marginTop: 16, fontSize: 21, fontWeight: 500, color: '#8b1a1a' }}>
            yescateam.com/contribute
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: fonts.length ? fonts : undefined },
  );
}
