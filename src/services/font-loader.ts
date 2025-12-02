import type { FontFile, FontRecord } from '../types/font';

/**
 * Load a specific font file (weight/style) from Arweave URI
 */
export async function loadFontFile(
  fontFile: FontFile,
  fontFamily: string
): Promise<void> {
  const formatMap: Record<string, string> = {
    woff2: 'woff2',
    woff: 'woff',
    ttf: 'truetype',
    otf: 'opentype',
  };

  const format = formatMap[fontFile.format] || 'woff2';

  const fontFace = new FontFace(
    fontFamily,
    `url(${fontFile.uri}) format('${format}')`,
    {
      weight: fontFile.weight.toString(),
      style: fontFile.style,
    }
  );

  await fontFace.load();
  document.fonts.add(fontFace);
}

/**
 * Load all variants for a font family
 */
export async function loadFontFamily(font: FontRecord): Promise<void> {
  // Load all font files from all variants
  const allFiles: FontFile[] = [];
  for (const variant of font.variants) {
    allFiles.push(...variant.files);
  }

  await Promise.all(
    allFiles.map((file) => loadFontFile(file, font.family))
  );
}

/**
 * Check if a font family is already loaded
 */
export function isFontLoaded(fontFamily: string): boolean {
  return Array.from(document.fonts).some(
    (font) => font.family === fontFamily && font.status === 'loaded'
  );
}


