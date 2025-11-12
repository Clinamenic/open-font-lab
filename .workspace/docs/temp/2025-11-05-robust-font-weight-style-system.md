# Robust Font Weight and Style Expression System

**Created:** 2025-11-05T00:48:37Z  
**Status:** Planning  
**Scope:** Font metadata extraction, weight/style standardization, and flexible UI components

## Overview

Implement a robust system for expressing font weights and styles that accommodates diverse font families—from single-style fonts to complex families with multiple weights (100-900) and styles (normal, italic, oblique). The system will extract metadata directly from font files, standardize naming conventions, and provide a flexible user interface that adapts to each font's available options.

## Baseline Knowledge

### Current Implementation

**Font File Structure:**

- `FontFile` interface in `src/types/font.ts`:
  - `weight: number` (100-900, CSS numeric scale)
  - `style: string` ("normal" or "italic")
  - `format: string` (woff2, woff, ttf, otf)
  - `uri: string` (Arweave URI)
  - `txId: string` (Arweave transaction ID)
  - `fileName: string` (original filename)

**Current Parsing Method:**

- `parseFontFile()` in `.workspace/scripts/upload-font-to-arweave.ts` (lines 162-181)
- Basic filename-based parsing with hardcoded weight/style mapping
- TODO comment indicates need for proper font metadata extraction (fontkit/opentype.js)

**UI Components:**

- `FontPreview.tsx` includes style dropdown with `getFontStyleLabel()` function
- Currently uses simple weight/style mapping (Regular=400, Bold=700)
- Limited to "normal" and "italic" styles

### Key Dependencies

**Font Metadata Standards:**

- **OpenType Specification**: `name` table (Name IDs 1, 2, 16, 17) contains family/subfamily names
- **OS/2 Table**: `usWeightClass` field provides numeric weight (100-900)
- **CSS Fonts Module Level 3**: Standardizes weight values 100-900 and styles (normal, italic, oblique)
- **PANOSE Classification**: Alternative visual classification system for fonts lacking metadata

**Industry Standards:**

- CSS numeric weights: 100 (Thin) to 900 (Black) in increments of 100
- CSS font styles: `normal`, `italic`, `oblique`
- OpenType `fvar` table for variable fonts (axes: weight, width, slant)

### Required File Modifications

1. **`src/types/font.ts`**: Extend `FontFile` interface with metadata fields
2. **`src/utils/font-metadata.ts`**: New utility for extracting and normalizing font metadata
3. **`src/utils/font-weight-mapper.ts`**: New utility for mapping weight names to standard values
4. **`src/services/font-loader.ts`**: Enhance to support metadata-based font loading
5. **`src/components/FontPreview.tsx`**: Update style dropdown and preview logic
6. **`.workspace/scripts/upload-font-to-arweave.ts`**: Replace filename parsing with proper metadata extraction
7. **`package.json`**: Add font parsing library (opentype.js or fontkit)

## Type Definitions

### Extended FontFile Interface

```typescript
export interface FontFile {
  // Existing fields
  weight: number; // CSS numeric weight (100-900)
  style: string; // CSS font-style ("normal", "italic", "oblique")
  format: string;
  uri: string;
  txId: string;
  fileName: string;

  // New metadata fields
  weightName?: string; // Original weight name from font (e.g., "DemiBold", "Book")
  styleName?: string; // Original style name from font (e.g., "Italic", "Oblique")
  displayName?: string; // Human-readable label (e.g., "Regular", "Bold Italic")
  metadataSource: "file" | "filename" | "default"; // How metadata was determined
}
```

### Font Metadata Types

```typescript
export interface FontMetadata {
  family: string; // Typographic family name (Name ID 16) or family (Name ID 1)
  subfamily: string; // Typographic subfamily (Name ID 17) or subfamily (Name ID 2)
  weight: number; // Numeric weight from OS/2 table (100-900)
  weightName: string; // Original weight name from font
  style: string; // CSS style ("normal", "italic", "oblique")
  styleName: string; // Original style name from font
  isVariable?: boolean; // Whether this is a variable font
  variableAxes?: VariableAxis[]; // Variable font axes if applicable
}

export interface VariableAxis {
  tag: string; // Axis tag (e.g., "wght", "slnt")
  min: number;
  max: number;
  default: number;
}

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
```

### Weight Mapping Configuration

```typescript
export const WEIGHT_MAPPINGS: WeightMapping[] = [
  { cssValue: 100, displayName: "Thin", aliases: ["Hairline", "Ultra Thin"] },
  {
    cssValue: 200,
    displayName: "Extra Light",
    aliases: ["Ultra Light", "Thin"],
  },
  { cssValue: 300, displayName: "Light", aliases: [] },
  {
    cssValue: 400,
    displayName: "Regular",
    aliases: ["Normal", "Book", "Roman", "Standard"],
  },
  { cssValue: 500, displayName: "Medium", aliases: [] },
  {
    cssValue: 600,
    displayName: "Semi Bold",
    aliases: ["Demi Bold", "Demi", "SemiBold"],
  },
  { cssValue: 700, displayName: "Bold", aliases: [] },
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

export const STYLE_MAPPINGS: StyleMapping[] = [
  {
    cssValue: "normal",
    displayName: "Normal",
    aliases: ["Roman", "Regular", "Upright"],
  },
  { cssValue: "italic", displayName: "Italic", aliases: [] },
  { cssValue: "oblique", displayName: "Oblique", aliases: ["Slanted"] },
];
```

## Implementation Order

### Phase 1: Font Metadata Extraction Library Setup

**Dependencies:** None  
**Critical Path:** Yes

1. **Install font parsing library**

   - Add `opentype.js` or `fontkit` to `package.json`
   - `opentype.js` recommended: browser-compatible, no Node.js dependencies
   - Research: opentype.js supports browser, fontkit requires Node.js

2. **Create metadata extraction utility** (`src/utils/font-metadata.ts`)

   - Function: `extractFontMetadata(file: ArrayBuffer | Blob): Promise<FontMetadata>`
   - Parse OpenType `name` table (Name IDs 1, 2, 16, 17)
   - Parse OS/2 table for `usWeightClass`
   - Extract style information from subfamily name
   - Handle variable fonts (parse `fvar` table if present)
   - Fallback to filename parsing if metadata unavailable

3. **Create weight/style mapping utilities** (`src/utils/font-weight-mapper.ts`)
   - Function: `normalizeWeight(weightName: string, numericWeight?: number): number`
   - Function: `normalizeStyle(styleName: string): string`
   - Function: `getWeightDisplayName(weight: number): string`
   - Function: `getStyleDisplayName(style: string): string`
   - Function: `createDisplayLabel(weight: number, style: string): string`
   - Use `WEIGHT_MAPPINGS` and `STYLE_MAPPINGS` for normalization

### Phase 2: Update Upload Script

**Dependencies:** Phase 1  
**Critical Path:** Yes

1. **Enhance `parseFontFile()` in upload script**

   - Replace filename-based parsing with metadata extraction
   - Load font file from filesystem
   - Call `extractFontMetadata()` (Node.js version or use fontkit)
   - Store original weight/style names in FontFile
   - Generate display names for UI
   - Fallback to filename parsing if extraction fails

2. **Update FontFile creation**
   - Include `weightName`, `styleName`, `displayName`, `metadataSource`
   - Preserve backward compatibility with existing font index

### Phase 3: Extend Type System

**Dependencies:** Phase 1  
**Critical Path:** Yes

1. **Update `src/types/font.ts`**
   - Extend `FontFile` interface with new metadata fields (all optional for backward compatibility)
   - Add `FontMetadata`, `WeightMapping`, `StyleMapping` types
   - Export weight/style mapping constants

### Phase 4: Update Font Preview Component

**Dependencies:** Phase 1, Phase 3  
**Critical Path:** Yes

1. **Enhance style dropdown** (`FontPreview.tsx`)

   - Replace `getFontStyleLabel()` with `createDisplayLabel()` from mapper
   - Use `displayName` from FontFile if available, otherwise generate
   - Sort options: Regular first, then by weight, then by style
   - Group or separate weights/styles based on font complexity

2. **Update preview area**

   - Apply correct weight and style from selected font file
   - Handle variable fonts if applicable

3. **Add weight/style display helpers**
   - Show both numeric weight and display name where helpful
   - Tooltips or helper text for uncommon weight names

### Phase 5: Runtime Metadata Extraction (Optional Enhancement)

**Dependencies:** Phase 1, Phase 3  
**Critical Path:** No

1. **Client-side metadata extraction**

   - Add utility to extract metadata from loaded font files in browser
   - Use FontFace API to access font metrics
   - Validate/extend metadata from index
   - Useful for fonts uploaded before metadata extraction was implemented

2. **Metadata validation**
   - Compare index metadata with runtime-extracted metadata
   - Log discrepancies for debugging
   - Option to update index with corrected metadata

## Integration Points

### Font Index System

**Current:** `src/data/font-index.json` stores font records with `files[]` array  
**Impact:** Must maintain backward compatibility with existing index format  
**Migration:** Optional metadata fields, existing fonts work without new fields

### Font Loading Service

**File:** `src/services/font-loader.ts`  
**Integration:**

- Continue using `FontFile.weight` and `FontFile.style` for CSS `font-weight` and `font-style`
- No changes required to `loadFontFile()` function signature
- New metadata fields available for UI display only

### Upload Script

**File:** `.workspace/scripts/upload-font-to-arweave.ts`  
**Integration:**

- Replace `parseFontFile()` function (lines 162-181)
- Add metadata extraction step before uploading files
- Store metadata in FontFile objects before index update
- Maintain existing upload workflow and Arweave tags

### UI Components

**Files:** `src/components/FontPreview.tsx`, `src/components/FontBrowser.tsx`  
**Integration:**

- `FontPreview`: Use `displayName` for dropdown labels, fallback to generated labels
- `FontBrowser`: No changes required (displays font family names only)
- Maintain existing component APIs, extend internal logic only

### Error Handling

**Scenarios:**

1. **Metadata extraction fails**: Fallback to filename parsing, log warning
2. **Invalid weight/style**: Default to Regular (400) / Normal, log error
3. **Missing font file**: Skip metadata extraction, mark `metadataSource: 'default'`
4. **Unsupported font format**: Attempt parsing, fallback to filename
5. **Variable font encountered**: Extract variable axes, store in metadata

**Logging:**

- Use console.warn for fallback scenarios
- Use console.error for extraction failures
- Consider adding debug mode flag for verbose metadata logging

## Success Criteria

### Functionality

1. **Metadata Extraction**

   - ✅ Successfully extracts weight/style from OpenType font files (TTF, OTF, WOFF, WOFF2)
   - ✅ Handles fonts with 1 style (Regular only) correctly
   - ✅ Handles fonts with 18 styles (9 weights × 2 styles) correctly
   - ✅ Extracts original weight/style names from font metadata
   - ✅ Falls back to filename parsing when metadata unavailable
   - ✅ Generates user-friendly display names for all weight/style combinations

2. **Weight Normalization**

   - ✅ Maps diverse weight names (Thin, Light, Regular, Bold, Black, etc.) to CSS numeric values (100-900)
   - ✅ Handles non-standard weight names (e.g., "Book", "Demi", "Heavy")
   - ✅ Preserves original weight names for reference
   - ✅ Supports intermediate weights (e.g., 350, 450) if present in font

3. **Style Normalization**

   - ✅ Correctly identifies "normal", "italic", "oblique" styles
   - ✅ Handles style variations (e.g., "Roman" → "normal", "Slanted" → "oblique")
   - ✅ Distinguishes between italic and oblique styles

4. **User Interface**

   - ✅ Style dropdown shows appropriate labels (e.g., "Regular", "Bold Italic")
   - ✅ Dropdown adapts to available options per font (hides unavailable weights/styles)
   - ✅ Preview correctly applies selected weight and style
   - ✅ Works for fonts with single style and fonts with many styles

5. **Backward Compatibility**
   - ✅ Existing font index files continue to work
   - ✅ Fonts without new metadata fields display correctly
   - ✅ No breaking changes to existing APIs

### Performance

- ✅ Metadata extraction completes in < 500ms per font file (upload script)
- ✅ UI updates responsively when changing font style (< 100ms)
- ✅ No noticeable performance degradation in font preview

### Reliability

- ✅ Handles edge cases: missing metadata, invalid formats, corrupted files
- ✅ Graceful degradation when extraction fails
- ✅ No console errors in normal operation
- ✅ Works across modern browsers (Chrome, Firefox, Safari, Edge)

## Risk & Rollback

### Risks

1. **Library Selection Risk**

   - **Risk:** opentype.js may not support all font formats or have browser compatibility issues
   - **Mitigation:** Test with sample fonts, verify browser support, have fontkit fallback for Node.js scripts
   - **Rollback:** Revert to filename parsing, keep new type definitions

2. **Metadata Accuracy Risk**

   - **Risk:** Extracted metadata may not match expected values for some fonts
   - **Mitigation:** Extensive testing with diverse font families, fallback to filename parsing
   - **Rollback:** Use filename parsing as primary method, metadata as enhancement

3. **Performance Risk**

   - **Risk:** Metadata extraction adds latency to upload process
   - **Mitigation:** Cache extraction results, optimize parsing logic, run extraction in background
   - **Rollback:** Make extraction optional, enable via flag

4. **Backward Compatibility Risk**

   - **Risk:** Changes break existing font index or UI components
   - **Mitigation:** All new fields optional, maintain existing APIs, thorough testing
   - **Rollback:** Revert type changes, keep only UI improvements

5. **Variable Font Complexity Risk**
   - **Risk:** Variable fonts have complex metadata that may not map cleanly to discrete weights/styles
   - **Mitigation:** Initial implementation focuses on static fonts, variable font support as enhancement
   - **Rollback:** Treat variable fonts as single style, disable style selection

### Rollback Plan

**Immediate Rollback (if critical issues):**

1. Revert `src/types/font.ts` to original `FontFile` interface
2. Revert `FontPreview.tsx` style dropdown to simple implementation
3. Revert upload script to filename parsing
4. Remove metadata extraction utilities

**Partial Rollback (if specific issues):**

1. Disable metadata extraction, use filename parsing only
2. Keep type definitions for future use
3. Keep UI improvements that don't depend on metadata

**Data Migration (if needed):**

- Existing font index remains valid (new fields optional)
- No migration script required
- Can regenerate index with metadata if desired

## Open Questions

1. **Library Selection:** Should we use opentype.js (browser-compatible) or fontkit (Node.js only, more features)? Recommendation: opentype.js for browser, consider fontkit for upload script if opentype.js doesn't work well in Node.js.

2. **Variable Font Support:** Should we implement variable font support in initial release or defer? Recommendation: Defer to Phase 2, focus on static fonts first.

3. **Display Label Format:** Should labels be "Regular", "Bold Italic" or "400 Normal", "700 Italic"? Recommendation: Use display names ("Regular", "Bold Italic") for better UX, show numeric values in tooltips if needed.

4. **Weight Sorting:** Should weights be sorted numerically (100, 200, 300...) or by display name alphabetically? Recommendation: Numerically for consistency with CSS standard.

5. **Metadata Caching:** Should extracted metadata be cached in font index or extracted on-demand? Recommendation: Cache in index for performance, extract on-demand for validation.

## Next Steps

1. **Research library options:** Evaluate opentype.js vs fontkit for font metadata extraction
2. **Prototype extraction:** Create proof-of-concept metadata extraction with sample fonts
3. **User confirmation:** Await approval of this plan before proceeding to implementation



