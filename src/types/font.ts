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

export interface FontRecord {
  id: string; // Unique identifier (e.g., "roboto", "open-sans")
  name: string; // Display name (e.g., "Roboto")
  family: string; // Font family name for CSS
  
  // Font files - one per weight/style combination
  files: FontFile[]; // All available font file variants
  
  // Unified style variants (e.g., ["Regular", "Bold", "Bold Italic"])
  styles: string[]; // Array of unified style variant names

  // Arweave Storage
  bundleUri: string; // Arweave URI for original zip bundle
  bundleTxId: string; // Arweave transaction ID for bundle
  
  // Metadata
  license: "OFL"; // Always OFL for this project
  licenseUri?: string; // URI to license file within bundle (for download)
  readmeUri?: string; // URI to readme file within bundle (for download)
  description?: string; // Font description
  designer?: string; // Font designer/creator
  source?: string; // Original source (e.g., Google Fonts, Font Squirrel)
  tags?: string[]; // Array of normalized tags (lowercase, hyphens for spaces)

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
  styles: string[]; // Unified style variant names (e.g., ["Regular", "Bold", "Bold Italic"])
  tags?: string[]; // Array of normalized tags (lowercase, hyphens for spaces)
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
  return {
    id: font.id,
    name: font.name,
    family: font.family,
    styles: font.styles,
    tags: font.tags,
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

