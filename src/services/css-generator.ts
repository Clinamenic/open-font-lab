import type { FontFile } from '../types/font';

/**
 * Generate CSS @font-face declaration for a single font file
 */
export function generateCSSSnippet(fontFile: FontFile, fontFamily: string): string {
  const formatMap: Record<string, string> = {
    woff2: 'woff2',
    woff: 'woff',
    ttf: 'truetype',
    otf: 'opentype',
  };

  const format = formatMap[fontFile.format] || 'woff2';

  return `@font-face {
  font-family: '${fontFamily}';
  src: url('${fontFile.uri}') format('${format}');
  font-weight: ${fontFile.weight};
  font-style: ${fontFile.style};
  font-display: swap;
}`;
}

/**
 * Generate CSS for multiple selected font files
 */
export function generateMultiFileCSSSnippet(
  fontFiles: FontFile[],
  fontFamily: string
): string {
  return fontFiles
    .map((file) => generateCSSSnippet(file, fontFamily))
    .join('\n\n');
}

/**
 * Copy text to clipboard
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      document.body.removeChild(textArea);
      return true;
    } catch (err) {
      document.body.removeChild(textArea);
      return false;
    }
  }
}


