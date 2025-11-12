/**
 * Tag normalization and display utilities
 * Tags are stored in normalized format: lowercase with hyphens for spaces
 */

/**
 * Normalize a tag string to the standard format
 * - Convert to lowercase
 * - Replace spaces with hyphens
 * - Trim whitespace
 * 
 * @param tag - Raw tag string (e.g., "Sans Serif", "Display Font")
 * @returns Normalized tag (e.g., "sans-serif", "display-font")
 */
export function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/\s+/g, '-');
}

/**
 * Normalize an array of tags
 * 
 * @param tags - Array of raw tag strings
 * @returns Array of normalized tags
 */
export function normalizeTags(tags: string[]): string[] {
  return tags.map(normalizeTag).filter((tag) => tag.length > 0);
}

/**
 * Convert a normalized tag to display format
 * - Replace hyphens with spaces
 * - Capitalize first letter of each word
 * 
 * @param tag - Normalized tag (e.g., "sans-serif", "display-font")
 * @returns Display format tag (e.g., "Sans Serif", "Display Font")
 */
export function displayTag(tag: string): string {
  return tag
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Convert an array of normalized tags to display format
 * 
 * @param tags - Array of normalized tags
 * @returns Array of display format tags
 */
export function displayTags(tags: string[]): string[] {
  return tags.map(displayTag);
}

