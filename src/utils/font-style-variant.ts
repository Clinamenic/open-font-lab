import type { FontFile } from '../types/font';
import { getBestFormatFiles } from './font-utils';
import { createDisplayLabel } from './font-weight-mapper';

/**
 * Extract unique style variant names from font files
 * 
 * Groups files by weight/style combination and extracts unique style variant names.
 * Uses displayName from FontFile if available, otherwise generates using createDisplayLabel().
 * 
 * @param files - Array of font files to extract style variants from
 * @returns Array of unique style variant names (e.g., ["Regular", "Bold", "Bold Italic"])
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

