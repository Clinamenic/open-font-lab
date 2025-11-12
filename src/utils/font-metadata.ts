/**
 * Font Metadata Extraction Utilities
 * 
 * Extracts weight, style, and other metadata from font files
 * using OpenType font parsing.
 */

import opentype from 'opentype.js';
import type { FontMetadata, VariableAxis } from '../types/font';
import {
  normalizeWeight,
  normalizeStyle,
  extractWeightFromFilename,
  extractStyleFromFilename,
} from './font-weight-mapper';

/**
 * Extract metadata from a font file
 * 
 * @param fileData - Font file data as ArrayBuffer or Blob
 * @param fileName - Optional filename for fallback parsing
 * @returns Extracted font metadata
 */
export async function extractFontMetadata(
  fileData: ArrayBuffer | Blob,
  fileName?: string
): Promise<FontMetadata> {
  try {
    // Convert Blob to ArrayBuffer if needed
    const buffer =
      fileData instanceof Blob ? await fileData.arrayBuffer() : fileData;

    // Parse font using opentype.js
    const font = opentype.parse(buffer);

    // Extract family name (prefer Typographic Family Name ID 16, fallback to Family Name ID 1)
    const familyName =
      getFontName(font, 16) || getFontName(font, 1) || 'Unknown';

    // Extract subfamily name (prefer Typographic Subfamily Name ID 17, fallback to Subfamily Name ID 2)
    const subfamilyName =
      getFontName(font, 17) || getFontName(font, 2) || 'Regular';

    // Extract numeric weight from OS/2 table
    const numericWeight = font.tables.os2?.usWeightClass;

    // Normalize weight and style
    const weight = normalizeWeight(subfamilyName, numericWeight);
    const style = normalizeStyle(subfamilyName);

    // Extract original weight and style names
    const weightName = extractWeightName(subfamilyName);
    const styleName = extractStyleName(subfamilyName);

    // Check if this is a variable font
    const isVariable = font.tables.fvar !== undefined;
    let variableAxes: VariableAxis[] | undefined;

    if (isVariable && font.tables.fvar) {
      variableAxes = font.tables.fvar.axes.map((axis: any) => ({
        tag: axis.tag,
        min: axis.minValue,
        max: axis.maxValue,
        default: axis.defaultValue,
      }));
    }

    return {
      family: familyName,
      subfamily: subfamilyName,
      weight,
      weightName,
      style,
      styleName,
      isVariable,
      variableAxes,
    };
  } catch (error) {
    // If parsing fails, fallback to filename parsing
    console.warn(
      `Failed to extract metadata from font file: ${error instanceof Error ? error.message : 'Unknown error'}. Falling back to filename parsing.`
    );

    if (fileName) {
      return extractMetadataFromFilename(fileName);
    }

    // Last resort: return defaults
    return {
      family: 'Unknown',
      subfamily: 'Regular',
      weight: 400,
      weightName: 'Regular',
      style: 'normal',
      styleName: 'Normal',
      isVariable: false,
    };
  }
}

/**
 * Extract metadata from filename (fallback method)
 * 
 * @param fileName - Font filename
 * @returns Extracted metadata
 */
export function extractMetadataFromFilename(fileName: string): FontMetadata {
  const baseName = fileName.replace(/\.(woff2|woff|ttf|otf)$/i, '');
  const weight = extractWeightFromFilename(baseName) || 400;
  const style = extractStyleFromFilename(baseName) || 'normal';

  return {
    family: baseName
      .replace(/[-_](bold|italic|regular|normal|black|light|thin|medium|semibold|demibold)/gi, '')
      .replace(/[-_]/g, ' ')
      .trim(),
    subfamily: baseName,
    weight,
    weightName: null,
    style,
    styleName: null,
    isVariable: false,
  };
}

/**
 * Get font name from name table by Name ID
 * 
 * @param font - Parsed opentype font
 * @param nameId - Name ID to retrieve (1=Family, 2=Subfamily, 16=Typographic Family, 17=Typographic Subfamily)
 * @returns Font name string or null
 */
function getFontName(font: opentype.Font, nameId: number): string | null {
  try {
    if (!font.tables.name) {
      return null;
    }

    // Handle different name table structures
    const names = font.tables.name.names || (font.tables.name as any).records || [];
    
    if (!Array.isArray(names)) {
      return null;
    }

    // Try to find name in name table
    // Name table entries have platform, encoding, language, and name ID
    for (const name of names) {
      if (name.nameID === nameId) {
        // Prefer Unicode platform (platform ID 3 or 0)
        if (name.platformID === 3 || name.platformID === 0) {
          return name.string;
        }
      }
    }

    // Fallback: return first match regardless of platform
    for (const name of names) {
      if (name.nameID === nameId) {
        return name.string;
      }
    }

    return null;
  } catch (error) {
    return null;
  }
}

/**
 * Extract weight name from subfamily string
 * 
 * @param subfamily - Subfamily name string
 * @returns Weight name or null
 */
function extractWeightName(subfamily: string | null | undefined): string | null {
  if (!subfamily) {
    return null;
  }

  // Remove style keywords to get weight name
  let weightName = subfamily
    .replace(/\b(italic|oblique|roman|normal|upright)\b/gi, '')
    .trim();

  return weightName || null;
}

/**
 * Extract style name from subfamily string
 * 
 * @param subfamily - Subfamily name string
 * @returns Style name or null
 */
function extractStyleName(subfamily: string | null | undefined): string | null {
  if (!subfamily) {
    return null;
  }

  const normalized = subfamily.toLowerCase();

  if (normalized.includes('italic')) {
    return 'Italic';
  }

  if (normalized.includes('oblique') || normalized.includes('slanted')) {
    return 'Oblique';
  }

  return null;
}

