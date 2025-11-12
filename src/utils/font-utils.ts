import type { FontFile } from '../types/font';

/**
 * Format priority for web fonts (higher number = better for web)
 */
const FORMAT_PRIORITY: Record<string, number> = {
  woff2: 4, // Highest priority for web (best compression)
  woff: 3,  // Good compression, wide support
  ttf: 2,   // Fallback format
  otf: 1,   // Lowest priority for web
};

/**
 * Get the best format file for each unique weight/style combination
 * 
 * Filters font files to show only one file per weight/style combination,
 * preferring web-optimized formats (WOFF2 > WOFF > TTF > OTF)
 * 
 * @param files - Array of font files to filter
 * @returns Array of best-format files, one per unique weight/style combination
 */
export function getBestFormatFiles(files: FontFile[]): FontFile[] {
  const grouped = new Map<string, FontFile>();

  for (const file of files) {
    const key = `${file.weight}-${file.style}`;
    const existing = grouped.get(key);

    if (
      !existing ||
      (FORMAT_PRIORITY[file.format] || 0) > (FORMAT_PRIORITY[existing.format] || 0)
    ) {
      grouped.set(key, file);
    }
  }

  return Array.from(grouped.values());
}

