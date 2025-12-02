import type { FontFile, FontVariant, BundleFile } from '../types/font';
import { getBestFormatFiles } from './font-utils';
import { createDisplayLabel } from './font-weight-mapper';

/**
 * Convert BundleFile to FontFile (for font files only)
 */
function bundleFileToFontFile(bundleFile: BundleFile): FontFile {
  if (bundleFile.type !== 'font') {
    throw new Error('Cannot convert non-font bundle file to FontFile');
  }

  return {
    weight: bundleFile.weight!,
    style: bundleFile.style!,
    format: bundleFile.format || '',
    uri: bundleFile.uri,
    txId: bundleFile.txId,
    fileName: bundleFile.fileName,
    weightName: bundleFile.weightName,
    styleName: bundleFile.styleName,
    displayName: bundleFile.displayName,
    metadataSource: bundleFile.metadataSource,
  };
}

/**
 * Build font variants from bundle files
 * 
 * Groups bundle files by weight/style combination to create variants.
 * Preserves original font file displayName or derives from fileName for variant names.
 * 
 * @param bundleFiles - Array of bundle files (should include font files)
 * @returns Array of font variants, one per unique weight/style combination
 */
export function buildVariants(bundleFiles: BundleFile[]): FontVariant[] {
  // Filter to only font files
  const fontBundleFiles = bundleFiles.filter((file) => file.type === 'font');

  if (fontBundleFiles.length === 0) {
    return [];
  }

  // Convert to FontFile for processing
  const fontFiles = fontBundleFiles.map(bundleFileToFontFile);

  // Group by weight/style combination
  const variantMap = new Map<string, FontFile[]>();

  for (const file of fontFiles) {
    const key = `${file.weight}-${file.style}`;
    if (!variantMap.has(key)) {
      variantMap.set(key, []);
    }
    variantMap.get(key)!.push(file);
  }

  // Build variants
  const variants: FontVariant[] = [];

  for (const [key, files] of variantMap.entries()) {
    // Get best format file for preferred file
    const bestFiles = getBestFormatFiles(files);
    const preferredFile = bestFiles[0];

    // Determine variant name (preserve original displayName or derive from fileName)
    const firstFile = files[0];
    const variantName =
      firstFile.displayName ||
      createDisplayLabel(firstFile.weight, firstFile.style);

    variants.push({
      name: variantName,
      weight: firstFile.weight,
      style: firstFile.style,
      files: files,
      preferredFile: preferredFile,
    });
  }

  // Sort variants by weight, then style
  return variants.sort((a, b) => {
    if (a.weight !== b.weight) {
      return a.weight - b.weight;
    }
    if (a.style === 'normal' && b.style !== 'normal') return -1;
    if (a.style !== 'normal' && b.style === 'normal') return 1;
    return a.style.localeCompare(b.style);
  });
}

/**
 * Extract unique variant names from bundle files
 * 
 * Groups bundle files by weight/style combination and extracts unique variant names.
 * Uses displayName from BundleFile if available, otherwise generates using createDisplayLabel().
 * 
 * @param bundleFiles - Array of bundle files to extract variants from
 * @returns Array of unique variant names (e.g., ["Regular", "Bold", "Bold Italic"])
 */
export function extractVariants(bundleFiles: BundleFile[]): string[] {
  const variants = buildVariants(bundleFiles);
  return variants.map((variant) => variant.name).sort();
}

/**
 * @deprecated Use buildVariants() or extractVariants() instead
 * Kept for backward compatibility during migration
 */
export function extractStyleVariants(files: FontFile[]): string[] {
  // Get best format file per weight/style combination
  const bestFiles = getBestFormatFiles(files);

  // Extract unique style variant names
  const styleVariants = new Set<string>();

  for (const file of bestFiles) {
    const variantName = file.displayName || createDisplayLabel(file.weight, file.style);
    styleVariants.add(variantName);
  }

  return Array.from(styleVariants).sort();
}

