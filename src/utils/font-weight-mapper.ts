/**
 * Font Weight and Style Mapping Utilities
 * 
 * Provides standardized mapping between font metadata and CSS values,
 * handling diverse naming conventions across different font families.
 */

export interface WeightMapping {
  cssValue: number; // Standard CSS weight (100-900)
  displayName: string; // Standard display name (e.g., "Regular", "Bold")
  aliases: string[]; // Common aliases (e.g., ["Normal", "Book", "Roman"])
}

export interface StyleMapping {
  cssValue: string; // "normal", "italic", "oblique"
  displayName: string; // "Normal", "Italic", "Oblique"
  aliases: string[]; // Common aliases
}

/**
 * Standard weight mappings following CSS Fonts Module Level 3
 * Maps various weight names to CSS numeric values (100-900)
 */
export const WEIGHT_MAPPINGS: WeightMapping[] = [
  {
    cssValue: 100,
    displayName: "Thin",
    aliases: ["Hairline", "Ultra Thin"],
  },
  {
    cssValue: 200,
    displayName: "Extra Light",
    aliases: ["Ultra Light", "Thin"],
  },
  {
    cssValue: 300,
    displayName: "Light",
    aliases: [],
  },
  {
    cssValue: 400,
    displayName: "Regular",
    aliases: ["Normal", "Book", "Roman", "Standard"],
  },
  {
    cssValue: 500,
    displayName: "Medium",
    aliases: [],
  },
  {
    cssValue: 600,
    displayName: "Semi Bold",
    aliases: ["Demi Bold", "Demi", "SemiBold"],
  },
  {
    cssValue: 700,
    displayName: "Bold",
    aliases: [],
  },
  {
    cssValue: 800,
    displayName: "Extra Bold",
    aliases: ["Ultra Bold", "Heavy"],
  },
  {
    cssValue: 900,
    displayName: "Black",
    aliases: ["Heavy", "Ultra Black", "Poster"],
  },
];

/**
 * Standard style mappings for CSS font-style property
 */
export const STYLE_MAPPINGS: StyleMapping[] = [
  {
    cssValue: "normal",
    displayName: "Normal",
    aliases: ["Roman", "Regular", "Upright"],
  },
  {
    cssValue: "italic",
    displayName: "Italic",
    aliases: [],
  },
  {
    cssValue: "oblique",
    displayName: "Oblique",
    aliases: ["Slanted"],
  },
];

/**
 * Normalize a weight name or numeric value to CSS numeric weight (100-900)
 * 
 * @param weightName - Weight name from font (e.g., "DemiBold", "Book")
 * @param numericWeight - Optional numeric weight from OS/2 table (100-900)
 * @returns Normalized CSS weight value (100-900)
 */
export function normalizeWeight(
  weightName: string | null | undefined,
  numericWeight?: number
): number {
  // If we have a numeric weight from OS/2 table, use it (clamped to valid range)
  if (numericWeight !== undefined && numericWeight >= 100 && numericWeight <= 900) {
    // Round to nearest 100 (CSS standard)
    return Math.round(numericWeight / 100) * 100;
  }

  // If no weight name provided, default to Regular
  if (!weightName) {
    return 400;
  }

  const normalizedName = weightName.toLowerCase().trim();

  // Search through mappings for exact match or alias
  for (const mapping of WEIGHT_MAPPINGS) {
    if (normalizedName === mapping.displayName.toLowerCase()) {
      return mapping.cssValue;
    }

    for (const alias of mapping.aliases) {
      if (normalizedName === alias.toLowerCase()) {
        return mapping.cssValue;
      }
    }

    // Also check if weight name contains the display name or alias
    if (normalizedName.includes(mapping.displayName.toLowerCase())) {
      return mapping.cssValue;
    }

    for (const alias of mapping.aliases) {
      if (normalizedName.includes(alias.toLowerCase())) {
        return mapping.cssValue;
      }
    }
  }

  // Check for numeric strings in the name
  const numericMatch = normalizedName.match(/\b(\d{3})\b/);
  if (numericMatch) {
    const num = parseInt(numericMatch[1], 10);
    if (num >= 100 && num <= 900) {
      return Math.round(num / 100) * 100;
    }
  }

  // Default to Regular if no match found
  return 400;
}

/**
 * Normalize a style name to CSS font-style value
 * 
 * @param styleName - Style name from font (e.g., "Italic", "Oblique", "Roman")
 * @returns Normalized CSS style value ("normal", "italic", or "oblique")
 */
export function normalizeStyle(styleName: string | null | undefined): string {
  if (!styleName) {
    return "normal";
  }

  const normalizedName = styleName.toLowerCase().trim();

  // Check for exact matches
  for (const mapping of STYLE_MAPPINGS) {
    if (normalizedName === mapping.cssValue) {
      return mapping.cssValue;
    }

    if (normalizedName === mapping.displayName.toLowerCase()) {
      return mapping.cssValue;
    }

    for (const alias of mapping.aliases) {
      if (normalizedName === alias.toLowerCase()) {
        return mapping.cssValue;
      }
    }
  }

  // Check for keywords in the name
  if (normalizedName.includes("italic")) {
    return "italic";
  }

  if (normalizedName.includes("oblique") || normalizedName.includes("slanted")) {
    return "oblique";
  }

  // Default to normal
  return "normal";
}

/**
 * Get display name for a CSS weight value
 * 
 * @param weight - CSS numeric weight (100-900)
 * @returns Display name (e.g., "Regular", "Bold")
 */
export function getWeightDisplayName(weight: number): string {
  const mapping = WEIGHT_MAPPINGS.find((m) => m.cssValue === weight);
  return mapping?.displayName || weight.toString();
}

/**
 * Get display name for a CSS style value
 * 
 * @param style - CSS style ("normal", "italic", "oblique")
 * @returns Display name (e.g., "Normal", "Italic")
 */
export function getStyleDisplayName(style: string): string {
  const mapping = STYLE_MAPPINGS.find((m) => m.cssValue === style);
  return mapping?.displayName || style;
}

/**
 * Create a human-readable display label for a weight/style combination
 * 
 * @param weight - CSS numeric weight (100-900)
 * @param style - CSS style ("normal", "italic", "oblique")
 * @returns Display label (e.g., "Regular", "Bold Italic")
 */
export function createDisplayLabel(weight: number, style: string): string {
  const weightName = getWeightDisplayName(weight);
  const styleName = getStyleDisplayName(style);

  // If style is normal, just return weight name
  if (style === "normal") {
    return weightName;
  }

  // Combine weight and style (e.g., "Bold Italic")
  return `${weightName} ${styleName}`;
}

/**
 * Extract weight from filename (fallback method)
 * 
 * @param fileName - Font filename (e.g., "Roboto-BoldItalic.ttf")
 * @returns Extracted weight or null
 */
export function extractWeightFromFilename(fileName: string): number | null {
  const name = fileName.toLowerCase();

  // Check for numeric weights in filename
  const numericMatch = name.match(/\b(\d{3})\b/);
  if (numericMatch) {
    const num = parseInt(numericMatch[1], 10);
    if (num >= 100 && num <= 900) {
      return Math.round(num / 100) * 100;
    }
  }

  // Check for weight keywords
  for (const mapping of WEIGHT_MAPPINGS) {
    if (name.includes(mapping.displayName.toLowerCase())) {
      return mapping.cssValue;
    }

    for (const alias of mapping.aliases) {
      if (name.includes(alias.toLowerCase())) {
        return mapping.cssValue;
      }
    }
  }

  return null;
}

/**
 * Extract style from filename (fallback method)
 * 
 * @param fileName - Font filename (e.g., "Roboto-BoldItalic.ttf")
 * @returns Extracted style or null
 */
export function extractStyleFromFilename(fileName: string): string | null {
  const name = fileName.toLowerCase();

  if (name.includes("italic")) {
    return "italic";
  }

  if (name.includes("oblique") || name.includes("slanted")) {
    return "oblique";
  }

  return null;
}

