# Font Style Variant Consolidation

**Created:** 2025-11-05T02:09:43Z  
**Status:** Planning  
**Scope:** Font indexing and UI presentation simplification

## Overview

This plan consolidates font weight and style handling into unified "style variants" for indexing and UI purposes. The `weights` and `styles` arrays are replaced with a single `styles` array containing unified style variant names (e.g., "Regular", "Bold", "Bold Italic"). Original font weight values are preserved in `FontFile` records for CSS generation, but are not displayed in the UI or used for indexing.

## Baseline Knowledge

### Current Architecture

**Data Structures:**

- `FontFile`: Contains separate `weight: number`, `style: string`, and optional `displayName: string` properties
- `FontRecord`: Contains separate `weights: number[]` and `styles: string[]` arrays
- `FontManifestEntry`: Contains separate `weights: number[]` and `styles: string[]` arrays
- Font files stored in `src/data/fonts/*.json` with full font records
- Font manifest in `src/data/font-manifest.json` with lightweight entries

**Key Files:**

- `src/types/font.ts` - Type definitions for FontRecord, FontManifestEntry, FontFile
- `src/utils/font-weight-mapper.ts` - Weight/style normalization utilities
- `src/utils/font-metadata.ts` - Font metadata extraction
- `src/services/css-generator.ts` - CSS @font-face generation
- `src/components/FilterPanel.tsx` - Separate weight/style filters
- `src/components/FontBrowser.tsx` - Uses weights/styles arrays for filtering
- `src/components/FontPreview.tsx` - Displays weights/styles separately
- `src/components/FontCard.tsx` - Uses weight/style for file selection
- `.workspace/scripts/upload-font-to-arweave.ts` - Font upload and indexing script

**Current Weight Assignment:**

- Weights extracted from font OS/2 table or name parsing
- Normalized to standard CSS weights (100-900) using `normalizeWeight()`
- Weights stored as-is from extraction (e.g., 300, 500, 700 for Patriot font)
- Original weights preserved in `FontFile.weight` for CSS generation

**Current Style Handling:**

- Styles extracted as "normal", "italic", or "oblique"
- Stored separately from weights in arrays
- `displayName` field on `FontFile` may contain unified style variant names (e.g., "Regular", "Bold Italic")
- UI displays weights and styles in separate dropdowns/filters

### Dependencies

**External:**

- opentype.js for font metadata extraction
- CSS @font-face declarations require separate weight/style properties

**Internal:**

- Font upload script must extract and store original weights
- CSS generator uses original weights from `FontFile.weight`
- UI components must handle unified style variants
- Style variants derived from `FontFile.displayName` values

## Type Definitions

### Updated Types

**FontRecord:**

```typescript
export interface FontRecord {
  // ... existing fields (id, name, family, files, etc.) ...

  // REPLACED: Unified style variant names (replaces weights + styles arrays)
  styles: string[]; // Array of unified style variant names (e.g., ["Regular", "Bold", "Bold Italic"])

  // REMOVED: weights: number[] - no longer needed
  // REMOVED: styles: string[] - replaced with unified styles array above
}
```

**FontManifestEntry:**

```typescript
export interface FontManifestEntry {
  // ... existing fields (id, name, family, uploadedAt, indexedAt) ...

  // REPLACED: Unified style variant names (replaces weights + styles arrays)
  styles: string[]; // Array of unified style variant names (e.g., ["Regular", "Bold", "Bold Italic"])

  // REMOVED: weights: number[] - no longer needed
  // REMOVED: styles: string[] - replaced with unified styles array above
}
```

**FontFile:**

```typescript
export interface FontFile {
  // ... existing fields (format, uri, txId, fileName, etc.) ...

  // EXISTING: Original weight preserved for CSS generation
  weight: number; // Original CSS weight (100-900) from font metadata

  // EXISTING: Original style preserved for CSS generation
  style: string; // CSS style ("normal", "italic", "oblique")

  // EXISTING: Unified style variant name (used to populate styles array)
  displayName?: string; // Human-readable style variant name (e.g., "Regular", "Bold Italic")

  // EXISTING: Optional metadata fields
  weightName?: string;
  styleName?: string;
  metadataSource?: "file" | "filename" | "default";
}
```

## Design Decisions

### 1. Backward Compatibility

**Decision:** No backward compatibility needed. We are early in development and can directly replace the existing structure.

### 2. Display Format

**Decision:** Combined labels without weight numbers (e.g., "Regular", "Bold", "Bold Italic", "Light Italic"). Weight values are not displayed in UI labels.

### 3. Weight Preservation

**Decision:** Original font weight values and metadata are preserved in `FontFile.weight`. No weight remapping is performed. CSS generation uses original weights.

### 4. Style Variant Derivation

**Decision:** Style variants are derived from `FontFile.displayName` values:

- Collect unique `displayName` values from all files (one per weight/style combination)
- If `displayName` is missing, generate it using `createDisplayLabel(weight, style)`
- Files with the same weight/style but different formats map to the same style variant
- The `styles` array in `FontRecord` and `FontManifestEntry` contains these unique style variant names

### 5. Manifest Generation

**Decision:** Upload script automatically derives the `styles` array from `FontFile.displayName` values. Users can manually edit the JSON files to override or refine style variant names if needed.

## Implementation Order

### Phase 1: Style Variant Utility

1. **Create style variant extractor** (`src/utils/font-style-variant.ts`)
   - Function to extract unique style variants from files: `extractStyleVariants(files: FontFile[]): string[]`
   - Collects unique `displayName` values from files
   - If `displayName` is missing, generates it using `createDisplayLabel(weight, style)`
   - Groups files by weight/style combination (using `getBestFormatFiles()` logic)
   - Returns array of unique style variant names (e.g., ["Regular", "Bold", "Bold Italic"])

### Phase 2: Type System Updates

2. **Update `src/types/font.ts`**

   - Remove `weights: number[]` from `FontRecord` interface
   - Change `styles: string[]` in `FontRecord` to contain unified style variant names
   - Remove `weights: number[]` from `FontManifestEntry` interface
   - Change `styles: string[]` in `FontManifestEntry` to contain unified style variant names
   - Keep `FontFile` unchanged (weight, style, displayName remain as-is)

3. **Update type conversion utilities**
   - Update `fontRecordToManifestEntry()` to use `extractStyleVariants()` to generate `styles` array
   - Remove any references to `weights` array

### Phase 3: Upload Script Updates

4. **Update upload script** (`.workspace/scripts/upload-font-to-arweave.ts`)
   - Ensure all `FontFile` entries have `displayName` set (use `createDisplayLabel()` if missing)
   - Use `extractStyleVariants()` to generate `styles` array for `FontRecord`
   - Remove `weights` array generation
   - Update manifest entry generation to use unified `styles` array

### Phase 4: Data Migration

5. **Create migration script** (`.workspace/scripts/migrate-font-style-variants.ts`)
   - Read all existing font JSON files in `src/data/fonts/`
   - For each font:
     - Ensure all `FontFile` entries have `displayName` (generate if missing)
     - Use `extractStyleVariants()` to generate new `styles` array
     - Remove `weights` array
     - Write updated font JSON file
   - Update `font-manifest.json`:
     - For each entry, generate `styles` array from corresponding font file
     - Remove `weights` array from all entries

### Phase 5: UI Component Updates

6. **Update `src/components/FilterPanel.tsx`**

   - Replace separate weight/style filters with unified style variant filter
   - Filter by `styles` array (unified style variant names)
   - Display style variant names (e.g., "Regular", "Bold Italic")

7. **Update `src/components/FontBrowser.tsx`**

   - Use unified `styles` array instead of separate `weights`/`styles`
   - Collect all unique style variants across fonts for filter dropdown
   - Filter fonts by selected style variant

8. **Update `src/components/FontPreview.tsx`**

   - Replace style dropdown with style variant selector using `styles` array
   - Use `FontFile.displayName` for display (or generate from weight/style)
   - Keep CSS generation using original `FontFile.weight` values

9. **Update `src/components/FontCard.tsx`**
   - Use `FontFile.displayName` for style variant selection
   - Display style variant names from `displayName` field

### Phase 6: CSS Generation (No Changes Needed)

10. **Verify `src/services/css-generator.ts`**
    - CSS generation already uses `FontFile.weight` and `FontFile.style`
    - No changes needed - original weights are preserved and used

## Integration Points

### CSS Generation

- **Input:** FontFile with `weight` (original) and `style` (original)
- **Output:** CSS @font-face with original weight and style
- **Example:**
  ```css
  @font-face {
    font-family: "Patriot";
    src: url("...") format("woff2");
    font-weight: 300; /* Original weight preserved */
    font-style: normal;
  }
  ```
- **No Changes Required:** CSS generator already uses `FontFile.weight` and `FontFile.style`

### UI Filtering

- **Before:** Filter by weight (400, 700) AND style (normal, italic) separately
- **After:** Filter by unified style variant ("Regular", "Bold", "Bold Italic")
- **Implementation:** Single dropdown with style variant names from `styles` array

### Style Variant Extraction

- **Input:** Array of `FontFile` objects
- **Process:**
  1. Group files by weight/style combination (using `getBestFormatFiles()` logic)
  2. For each unique weight/style combination:
     - Use `displayName` if available
     - Otherwise generate using `createDisplayLabel(weight, style)`
  3. Return array of unique style variant names
- **Output:** Array of unique style variant names (e.g., ["Regular", "Bold", "Bold Italic"])

### Upload Script

- **Weight Extraction:** Extract original weights from font metadata (unchanged)
- **Display Name Generation:** Ensure all files have `displayName` set (generate if missing)
- **Style Variant Extraction:** Use `extractStyleVariants()` to generate `styles` array
- **Storage:** Store `styles` array in `FontRecord`, remove `weights` array

## Success Criteria

### Functionality

- [ ] All fonts display with unified style variant selection
- [ ] CSS snippets use original font weights (no remapping)
- [ ] Style variants correctly combine weight and style (e.g., "Bold Italic")
- [ ] `weights` array removed from all font data files
- [ ] `styles` array contains unified style variant names
- [ ] All `FontFile` entries have `displayName` set

### UI/UX

- [ ] Filter panel shows unified style variant dropdown (no separate weight/style filters)
- [ ] Font cards show style variant names (no weight numbers in labels)
- [ ] Font preview uses style variant selector
- [ ] CSS snippet preview shows original font weights
- [ ] Display names are clear and consistent

### Data Integrity

- [ ] Original weights preserved in `FontFile.weight` (used for CSS)
- [ ] Style variants extracted correctly from `FontFile.displayName` values
- [ ] `styles` array contains unique style variant names
- [ ] Manifest updated with unified `styles` array (no `weights`)
- [ ] All existing font files migrated to new structure

### Performance

- [ ] Style variant extraction is efficient
- [ ] No significant performance degradation in font loading
- [ ] UI updates remain responsive

## Risk & Rollback

### Risks

1. **Data Migration:** Migrating existing fonts could introduce errors

   - **Mitigation:** Create migration script with dry-run mode, test on one font first

2. **Missing Display Names:** Some fonts may not have `displayName` set

   - **Mitigation:** Generate `displayName` using `createDisplayLabel()` if missing

3. **Style Variant Uniqueness:** Multiple files with same weight/style might have different `displayName` values

   - **Mitigation:** Use `getBestFormatFiles()` to get one file per weight/style combo before extracting variants

4. **UI Consistency:** Style variant names might be inconsistent across fonts
   - **Mitigation:** Use existing `displayName` when available, generate consistently otherwise. Users can manually edit JSON files to refine names.

### Rollback Plan

1. Git history preserves old data structure
2. Can revert type changes if issues arise
3. CSS generation unchanged, so no breaking changes there
4. Migration script can be re-run if needed

## Implementation Notes

### Style Variant Extraction Logic

```typescript
function extractStyleVariants(files: FontFile[]): string[] {
  // Get best format file per weight/style combination
  const bestFiles = getBestFormatFiles(files);

  // Extract unique style variant names
  const styleVariants = new Set<string>();

  for (const file of bestFiles) {
    const variantName =
      file.displayName || createDisplayLabel(file.weight, file.style);
    styleVariants.add(variantName);
  }

  return Array.from(styleVariants).sort();
}
```

### Example Transformation

**Before:**

```json
{
  "weights": [400, 700],
  "styles": ["normal", "italic"]
}
```

**After:**

```json
{
  "styles": ["Regular", "Bold", "Bold Italic", "Regular Italic"]
}
```

Note: The order and exact names depend on the `displayName` values in the `FontFile` entries.
