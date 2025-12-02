import type { FontFile, BundleFile } from '../types/font';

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

/**
 * Get font files from bundle array
 * 
 * Filters bundle files to only include font files and converts them to FontFile format.
 * 
 * @param bundleFiles - Array of bundle files
 * @returns Array of font files
 */
export function getFontFilesFromBundle(bundleFiles: BundleFile[]): FontFile[] {
  return bundleFiles
    .filter((file) => file.type === 'font')
    .map((bundleFile) => {
      if (!bundleFile.weight || !bundleFile.style) {
        throw new Error('Font bundle file missing weight or style');
      }
      return {
        weight: bundleFile.weight,
        style: bundleFile.style,
        format: bundleFile.format || '',
        uri: bundleFile.uri,
        txId: bundleFile.txId,
        fileName: bundleFile.fileName,
        weightName: bundleFile.weightName,
        styleName: bundleFile.styleName,
        displayName: bundleFile.displayName,
        metadataSource: bundleFile.metadataSource,
      };
    });
}

/**
 * Get supplemental files from bundle array
 * 
 * Filters bundle files to exclude font files, returning only supplemental files.
 * 
 * @param bundleFiles - Array of bundle files
 * @returns Array of supplemental bundle files
 */
export function getSupplementalFilesFromBundle(bundleFiles: BundleFile[]): BundleFile[] {
  return bundleFiles.filter((file) => file.type !== 'font');
}


