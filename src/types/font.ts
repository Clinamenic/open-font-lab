export interface FontFile {
  weight: number; // Font weight (100-900)
  style: string; // Font style ("normal", "italic", or "oblique")
  format: string; // File format ("woff2", "woff", "ttf", "otf")
  uri: string; // Arweave URI for this specific font file
  txId: string; // Arweave transaction ID
  fileName: string; // Original filename

  // Metadata fields (optional for backward compatibility)
  weightName?: string; // Original weight name from font (e.g., "DemiBold", "Book")
  styleName?: string; // Original style name from font (e.g., "Italic", "Oblique")
  displayName?: string; // Human-readable label (e.g., "Regular", "Bold Italic")
  metadataSource?: "file" | "filename" | "default"; // How metadata was determined
}

/**
 * Bundle file interface for all files in a font family bundle
 * Includes both font files and supplemental files (license, documentation, etc.)
 */
export interface BundleFile {
  type: "font" | "license" | "readme" | "documentation" | "specimen" | "other";
  uri: string; // Arweave URI for this file
  txId: string; // Arweave transaction ID
  fileName: string; // Original filename
  format?: string; // File format/extension (e.g., "pdf", "txt", "woff2")
  mimeType?: string; // MIME type (e.g., "application/pdf", "text/plain")

  // Font-specific fields (only for type: 'font')
  weight?: number; // CSS weight (100-900) - only for font files
  style?: string; // CSS style - only for font files
  weightName?: string; // Original weight name - only for font files
  styleName?: string; // Original style name - only for font files
  displayName?: string; // Human-readable label - only for font files
  metadataSource?: "file" | "filename" | "default"; // only for font files
}

/**
 * Font variant representing a unique weight/style combination
 */
export interface FontVariant {
  name: string; // Variant name (preserved from original font file displayName or fileName)
  weight: number; // CSS weight (100-900)
  style: string; // CSS style ("normal", "italic", "oblique")
  files: FontFile[]; // All format files for this variant (woff2, woff, ttf, otf)
  preferredFile?: FontFile; // Best format file (woff2 preferred) - computed property
}

export interface FontRecord {
  id: string; // Unique identifier (e.g., "roboto", "open-sans")
  name: string; // Display name (e.g., "Roboto")
  family: string; // Font family name for CSS

  // Font variants - one per weight/style combination
  variants: FontVariant[]; // All font variants with their format files

  // Bundle - all files (fonts + supplemental) with individual Arweave uploads
  bundle: BundleFile[]; // All files in the bundle (fonts, license, documentation, etc.)

  // Metadata
  license: "OFL"; // Always OFL for this project
  description?: string; // Font description
  designer?: string; // Font designer/creator
  source?: string; // Original source (e.g., Google Fonts, Font Squirrel)

  // UI Display
  uiSizeMult?: number; // UI-only size multiplier for font preview (default: 1.0)

  // Timestamps
  uploadedAt: string; // ISO timestamp
  indexedAt: string; // ISO timestamp
}

/**
 * @deprecated Use FontManifest and individual font files instead
 * Kept for backward compatibility during migration
 */
export interface FontIndex {
  version: string;
  lastUpdated: string;
  totalFonts: number;
  fonts: FontRecord[];
}

/**
 * Lightweight manifest for font discovery and filtering
 * Contains only metadata needed for browsing/searching
 */
export interface FontManifest {
  version: string;
  lastUpdated: string;
  totalFonts: number;
  fonts: FontManifestEntry[];
}

/**
 * Minimal font entry for manifest (browsing/searching only)
 * Excludes full file arrays and detailed metadata
 */
export interface FontManifestEntry {
  id: string;
  name: string;
  family: string;
  variants: string[]; // Variant names (e.g., ["Regular", "Bold", "Bold Italic"])
  tags?: string[]; // Array of normalized tags (lowercase, hyphens for spaces) - UI-specific, managed in manifest
  uiSizeMult?: number; // UI-only size multiplier for font preview (default: 1.0)
  uploadedAt: string;
  indexedAt: string;
  // Optional: Add preview thumbnail URI if available
  previewUri?: string;
}

/**
 * Utility function to convert FontRecord to FontManifestEntry
 */
export function fontRecordToManifestEntry(font: FontRecord): FontManifestEntry {
  // Extract variant names from variants array
  const variantNames = font.variants.map((variant) => variant.name);

  return {
    id: font.id,
    name: font.name,
    family: font.family,
    variants: variantNames,
    // Tags are not in FontRecord (they're UI-specific, managed in manifest only)
    uiSizeMult: font.uiSizeMult,
    uploadedAt: font.uploadedAt,
    indexedAt: font.indexedAt,
  };
}

/**
 * Font metadata extracted from font file
 */
export interface FontMetadata {
  family: string; // Typographic family name (Name ID 16) or family (Name ID 1)
  subfamily: string; // Typographic subfamily (Name ID 17) or subfamily (Name ID 2)
  weight: number; // Numeric weight from OS/2 table (100-900)
  weightName: string | null; // Original weight name from font
  style: string; // CSS style ("normal", "italic", "oblique")
  styleName: string | null; // Original style name from font
  isVariable?: boolean; // Whether this is a variable font
  variableAxes?: VariableAxis[]; // Variable font axes if applicable
}

/**
 * Variable font axis information
 */
export interface VariableAxis {
  tag: string; // Axis tag (e.g., "wght", "slnt")
  min: number;
  max: number;
  default: number;
}


