import type { FontRecord, FontManifest, FontManifestEntry } from '../types/font';

// Cache for loaded fonts to avoid redundant imports
const fontCache = new Map<string, FontRecord>();

/**
 * Load the font manifest (lightweight metadata for browsing)
 */
export async function loadManifest(): Promise<FontManifest> {
  try {
    const module = await import('../data/font-manifest.json');
    return module.default as FontManifest;
  } catch (error) {
    console.error('Failed to load font manifest:', error);
    throw new Error('Failed to load font manifest');
  }
}

/**
 * Load a single font by ID (lazy loading with caching)
 */
export async function loadFont(fontId: string): Promise<FontRecord> {
  // Check cache first
  if (fontCache.has(fontId)) {
    return fontCache.get(fontId)!;
  }

  try {
    // Dynamic import of individual font file
    // Note: Vite needs to be able to resolve this path at build time
    // We use a template string which Vite should handle
    const module = await import(`../data/fonts/${fontId}.json`);
    const font = module.default as FontRecord;

    // Validate font structure
    if (!font.id || !font.name || !font.variants || !font.bundle) {
      throw new Error(`Invalid font structure for ${fontId}`);
    }

    // Cache the font
    fontCache.set(fontId, font);
    return font;
  } catch (error) {
    console.error(`Failed to load font ${fontId}:`, error);
    throw new Error(`Failed to load font: ${fontId}`);
  }
}

/**
 * Load multiple fonts in parallel
 */
export async function loadFonts(fontIds: string[]): Promise<FontRecord[]> {
  const promises = fontIds.map((id) => loadFont(id));
  return Promise.all(promises);
}

/**
 * Get font from cache if available, otherwise return null
 */
export function getCachedFont(fontId: string): FontRecord | null {
  return fontCache.get(fontId) || null;
}

/**
 * Clear the font cache (useful for testing or memory management)
 */
export function clearFontCache(): void {
  fontCache.clear();
}

/**
 * Get cache size (useful for debugging)
 */
export function getCacheSize(): number {
  return fontCache.size;
}

