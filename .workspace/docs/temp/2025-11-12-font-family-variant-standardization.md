# Font Family and Variant Terminology Standardization

**Created:** 2025-11-12T19:47:53Z  
**Status:** Planning  
**Scope:** Terminology standardization, JSON schema refinement, type system updates

## Overview

Systematically evaluate and refine how Open Font Lab structures font families and standardize terminology throughout the codebase. Each font family should have a JSON file, and each JSON should list "variants" (not "styles") representing unique weight/style combinations. The UI should consistently use "Font Family" and "Variants" terminology.

**Key Design Decisions:**

- **Variants and Formats are Separate Dimensions:** A font family contains variants (weight/style combinations), and each variant can have multiple format files (woff2, woff, ttf, otf)
- **Lightweight Manifest:** Font manifest entries contain only variant names (strings), not full variant objects
- **No Backward Compatibility:** Deprecate `styles` field immediately, no migration period needed
- **Preserve Original Names:** Variant names preserve original font file names/display names, no standardization
- **All-at-Once Migration:** Migrate all files simultaneously since app is early-stage with no users

## Baseline Knowledge

### Current Architecture

**File Structure:**

- Font manifest: `src/data/font-manifest.json` (lightweight metadata for browsing)
- Individual font files: `src/data/fonts/{fontId}.json` (full font data)
- Type definitions: `src/types/font.ts`
- Components: `FontCard.tsx`, `FontBrowser.tsx`, `FontPreview.tsx`
- Utilities: `font-utils.ts`, `font-style-variant.ts`, `font-weight-mapper.ts`
- Services: `font-loader-service.ts`, `font-loader.ts`

**Current JSON Schema (per font family):**

```json
{
  "id": "avara",
  "name": "Avara",
  "family": "Avara",
  "files": [
    {
      "weight": 400,
      "style": "normal",
      "format": "woff2",
      "uri": "...",
      "txId": "...",
      "fileName": "...",
      "displayName": "Regular"
    }
  ],
  "weights": [400, 700, 900],
  "styles": ["normal", "italic"], // ← Currently called "styles"
  "tags": [],
  "bundleUri": "...",
  "license": "OFL",
  "uiSizeMult": 1.0,
  "uploadedAt": "...",
  "indexedAt": "..."
}
```

**Current Type Definitions:**

- `FontRecord`: Main font family interface with `styles: string[]` field
- `FontManifestEntry`: Lightweight entry with `styles: string[]` field
- `FontFile`: Individual font file with weight, style, format, uri, etc.
- `styles` field contains unified variant names (e.g., ["Regular", "Bold", "Bold Italic"])

**Current Terminology Issues:**

1. Uses "styles" instead of "variants" throughout codebase
2. `styles` field contains variant display names, not CSS style values
3. No explicit `variants` array structure in JSON schema
4. Terminology inconsistent with industry standards (Adobe Typekit, CSS spec)

### Industry Standards (from web search)

**Terminology:**

- **Font Family**: Collection of fonts sharing a common design
- **Variant**: Specific combination of weight and style within a font family
- Aligns with Adobe Typekit API and CSS Fonts Module specifications

**Recommended JSON Schema:**

```json
{
  "id": "font-id",
  "name": "Font Family Name",
  "family": "Font Family Name",
  "variants": [
    {
      "name": "VariantName",
      "weight": 400,
      "style": "normal",
      "files": [
        {
          "format": "woff2",
          "uri": "https://arweave.net/...",
          "txId": "...",
          "fileName": "..."
        },
        {
          "format": "woff",
          "uri": "https://arweave.net/...",
          "txId": "...",
          "fileName": "..."
        }
      ]
    }
  ],
  "bundle": [
    {
      "type": "font",
      "uri": "https://arweave.net/...",
      "txId": "...",
      "fileName": "font-regular.woff2",
      "format": "woff2",
      "mimeType": "font/woff2",
      "weight": 400,
      "style": "normal",
      "displayName": "Regular"
    },
    {
      "type": "license",
      "uri": "https://arweave.net/...",
      "txId": "...",
      "fileName": "OFL.txt",
      "format": "txt",
      "mimeType": "text/plain"
    },
    {
      "type": "documentation",
      "uri": "https://arweave.net/...",
      "txId": "...",
      "fileName": "specimen.pdf",
      "format": "pdf",
      "mimeType": "application/pdf"
    }
  ],
  "license": "OFL",
  "uiSizeMult": 1.0,
  "uploadedAt": "...",
  "indexedAt": "..."
}
```

**Note:**

- Variants and file formats are separate dimensions. Each variant represents a unique weight/style combination and contains multiple format files for that combination.
- The `bundle` array contains ALL files (fonts + supplemental) with individual Arweave uploads
- Variants are derived from bundle files (filter `type: 'font'`, group by weight/style)
- Supplemental files (license, PDFs, etc.) are in the bundle array with appropriate type

## Type Definitions

### New Types

**FontVariant Interface:**

```typescript
export interface FontVariant {
  name: string; // Variant name (preserved from original font file displayName or fileName)
  weight: number; // CSS weight (100-900)
  style: string; // CSS style ("normal", "italic", "oblique")
  files: FontFile[]; // All format files for this variant (woff2, woff, ttf, otf)
  preferredFile?: FontFile; // Best format file (woff2 preferred) - computed property
}
```

**BundleFile Interface (new):**

```typescript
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
```

**Important:**

- Variants and file formats are separate dimensions
- Each variant represents one weight/style combination
- Each variant contains multiple format files (woff2, woff, ttf, otf) for that combination
- Variant names preserve original font file names/display names (no standardization)
- Each file in the bundle gets its own Arweave upload (individual txId/uri)
- Bundle contains both font files and supplemental files (license, PDFs, etc.)
- Font files are identified by `type: 'font'` and include weight/style metadata
- Supplemental files are identified by their type (license, readme, documentation, etc.)

### Extended Types

**FontRecord (updated):**

- Replace `styles: string[]` with `variants: FontVariant[]`
- Replace `files: FontFile[]` with `bundle: BundleFile[]` (contains all files: fonts + supplemental)
- Remove `bundleUri` and `bundleTxId` fields (replaced by bundle array)
- Remove `licenseUri` and `readmeUri` fields (now in bundle array)
- Remove `styles: string[]` field (no backward compatibility needed)
- Remove `tags?: string[]` field (tags are UI-specific, belong in manifest only)
- Keep `weights: number[]` as computed/derived field (optional, for convenience)
- Variants are derived from bundle files (filter by `type: 'font'`, group by weight/style)

**FontManifestEntry (updated):**

- Replace `styles: string[]` with `variants: string[]` (just variant names for lightweight manifest)
- Keep `tags?: string[]` field (tags are UI-specific metadata, managed in manifest)
- No full variant objects in manifest to keep it lightweight

**FontManifest (updated):**

- Update to reference variants instead of styles

### Validation

- Ensure each variant has unique weight/style combination
- Validate variant names are non-empty strings
- Ensure each variant has at least one file
- Validate weight is 100-900 (multiples of 100)
- Validate style is "normal", "italic", or "oblique"

## Implementation Order

### Phase 1: Type System Updates

1. **Update `src/types/font.ts`**
   - Add `FontVariant` interface
   - Add `BundleFile` interface (for bundle array with fonts + supplemental files)
   - Update `FontRecord` to use `variants: FontVariant[]`
   - Replace `files: FontFile[]` with `bundle: BundleFile[]` in `FontRecord`
   - Remove `bundleUri` and `bundleTxId` fields (replaced by bundle array)
   - Remove `licenseUri` and `readmeUri` fields (now in bundle array)
   - Remove `styles: string[]` field from `FontRecord` (no backward compatibility)
   - Remove `tags?: string[]` field from `FontRecord` (tags are UI-specific, belong in manifest)
   - Update `FontManifestEntry` to use `variants: string[]` (just variant names)
   - Remove `styles: string[]` field from `FontManifestEntry`
   - Keep `tags?: string[]` field in `FontManifestEntry` (tags managed in manifest)

### Phase 2: Utility Functions

2. **Update `src/utils/font-style-variant.ts`**

   - Rename to `font-variant.ts` (or keep name, update function names)
   - Update `extractStyleVariants()` → `buildVariants()` or `extractVariants()`
   - Create function to build `FontVariant[]` from `BundleFile[]`
   - Filter bundle files by `type: 'font'`
   - Group font files by weight/style combination to create variants
   - Preserve original font file `displayName` or derive from `fileName` for variant names
   - Update to use "variant" terminology in comments

3. **Update `src/utils/font-utils.ts`**

   - Ensure compatibility with new variant structure
   - Update `getBestFormatFiles()` to work with `BundleFile[]` (filter by `type: 'font'`)
   - Update any functions that reference `styles` field
   - Update any functions that reference `files` to use `bundle` instead

4. **Update `src/utils/font-weight-mapper.ts`**
   - Note: We're preserving original font names, so `createDisplayLabel()` may not be used for variant names
   - Keep utility available for other use cases (e.g., fallback display)
   - No major changes expected

### Phase 3: Service Layer

5. **Update `src/services/font-loader-service.ts`**

   - Remove any references to `styles` field
   - Ensure loading works with new `variants` structure
   - No backward compatibility logic needed

6. **Update `src/services/font-loader.ts`**
   - Update any references to `styles` field
   - Update any references to `files` to use `bundle` instead
   - Ensure variant loading works correctly
   - Update to work with variant structure (multiple files per variant)
   - Update to work with bundle structure (fonts + supplemental files)

### Phase 4: Component Updates

7. **Update `src/components/FontCard.tsx`**

   - Replace `styles` references with `variants`
   - Update dropdown to use variant structure
   - Update `getFontStyleLabel()` to use variant name
   - Update references from `files` to `bundle` (filter for font files)
   - Update comments to use "variant" terminology

8. **Update `src/components/FontBrowser.tsx`**

   - Update any references to font styles/variants
   - Ensure filtering/search still works

9. **Update `src/components/FontPreview.tsx`**
   - Update display of variants (replace styles display)
   - Update terminology in UI text
   - Remove tags display (tags are not in FontRecord, only in manifest)
   - Update bundle download to use bundle array (or provide links to individual files)
   - Update license/readme links to use bundle array (filter by type)
   - Or: If tags are needed, pass them separately from manifest entry

### Phase 5: JSON Schema Migration

10. **Create migration script**

    - Script to convert existing JSON files to new schema
    - Build `bundle` array from existing `files` array + supplemental files
    - Convert each `FontFile` to `BundleFile` with `type: 'font'`
    - If `licenseUri` or `readmeUri` exist, create bundle entries for them (may need to extract from old bundle zip)
    - Build `variants` array from bundle files (filter `type: 'font'`, group by weight/style)
    - Preserve original font file `displayName` or derive from `fileName` for variant names
    - Each variant contains all format files for that weight/style combination
    - Remove `styles` field from individual font JSON files
    - Remove `tags` field from individual font JSON files (tags belong in manifest only)
    - Remove `bundleUri`, `bundleTxId`, `licenseUri`, `readmeUri` fields (replaced by bundle array)
    - Preserve all other existing data (license, uiSizeMult, timestamps, etc.)

11. **Migrate existing font JSON files**

    - `src/data/fonts/avara.json`
    - `src/data/fonts/barber-v2-0-1.json`
    - `src/data/fonts/danhda-v2-0-1.json`
    - `src/data/fonts/finesse-v2-0.json`
    - `src/data/fonts/patriot-v1-0-1.json`
    - `src/data/fonts/westgate-v2-0-1.json`

12. **Update `src/data/font-manifest.json`**
    - Convert `styles: string[]` to `variants: string[]` (just variant names)
    - Extract variant names from full font records
    - Keep `tags: string[]` in manifest entries (tags are UI-specific, managed here)
    - Ensure tags are properly migrated from individual font files to manifest
    - Update manifest generation logic if automated

### Phase 6: Documentation & Cleanup

13. **Update code comments**

    - Replace "style" with "variant" where appropriate
    - Update JSDoc comments
    - Ensure terminology consistency

14. **Cleanup**
    - Remove all references to `styles` field
    - Ensure no deprecated code remains
    - Update all comments and documentation

## Integration Points

### Data Flow

1. **Font Loading:**

   - `font-loader-service.ts` loads JSON → `FontRecord` with `variants[]` and `bundle[]`
   - Components consume `FontRecord` or `FontManifestEntry` with variants
   - Variants are derived from bundle files (filter `type: 'font'`, group by weight/style)

2. **Variant Selection:**

   - `FontCard` dropdown shows variant names
   - Selection updates `selectedFile` from variant's `preferredFile` or `files[0]`

3. **Tag Filtering:**

   - Tags are stored only in `FontManifestEntry` (manifest)
   - `FontBrowser` collects tags from manifest entries for filtering
   - Filtering works on manifest entries (which have tags)
   - Individual font files (FontRecord) do not contain tags

4. **Font Display:**

   - Components use variant's weight/style for CSS
   - Use variant's preferred file for font loading

5. **Bundle Management:**
   - Bundle array contains all files (fonts + supplemental) with individual Arweave uploads
   - Font files are identified by `type: 'font'` in bundle
   - Supplemental files (license, PDFs, etc.) are identified by their type
   - Each file has its own `uri` and `txId` for direct Arweave access

### API Compatibility

- No backward compatibility needed (early-stage app, no users)
- Remove `styles` field immediately
- All code must use `variants` structure

### Error Handling

- Handle missing variants gracefully
- Validate variant structure on load
- Ensure each variant has at least one file
- Validate variant names are non-empty
- Handle missing tags gracefully (tags are optional in manifest)
- Ensure tags are only accessed from manifest entries, not FontRecord

## Success Criteria

### Functionality

- [ ] All font JSON files use `variants` array structure
- [ ] Font cards display variants in dropdown selector
- [ ] Variant selection correctly loads and displays font
- [ ] All existing functionality preserved (search, filter, preview)
- [ ] No breaking changes to user experience

### Code Quality

- [ ] Type definitions use "variant" terminology consistently
- [ ] All components updated to use variants
- [ ] Utility functions work with variant structure
- [ ] Code comments use correct terminology
- [ ] No references to `styles` field (completely removed)
- [ ] No references to `tags` field in FontRecord (tags only in manifest)
- [ ] Variant names preserve original font file names

### Schema Compliance

- [ ] JSON schema matches standardized structure
- [ ] Each variant has required fields (name, weight, style, files)
- [ ] Each variant contains multiple format files (woff2, woff, ttf, otf)
- [ ] Variant names preserve original font file names/display names
- [ ] Manifest contains only variant names (strings), not full objects
- [ ] Tags are only in manifest entries, not in individual font files
- [ ] Bundle array contains all files (fonts + supplemental) with individual Arweave uploads
- [ ] Each bundle file has its own `uri` and `txId`
- [ ] Font files in bundle have `type: 'font'` with weight/style metadata
- [ ] Supplemental files in bundle have appropriate type (license, readme, documentation, etc.)
- [ ] Schema is generalizable for future font families

### Testing

- [ ] All font families load correctly
- [ ] Variant dropdown works for all fonts
- [ ] Font preview updates when variant changes
- [ ] Search and filtering still functional
- [ ] No console errors or warnings

## Risk & Rollback

### Risks

1. **Breaking Changes:** Migration might break existing functionality

   - **Mitigation:** Test thoroughly, use git for easy rollback

2. **Data Loss:** Migration script might lose data

   - **Mitigation:** Backup all JSON files, test migration on copies first, use git

3. **Performance:** Variant structure might impact load times

   - **Mitigation:** Variants are derived from existing files, minimal overhead. Manifest remains lightweight with just variant names.

4. **Inconsistency:** Some fonts might have incomplete variant data

   - **Mitigation:** Validation logic, ensure each variant has at least one file

5. **Variant Name Inconsistency:** Original font names might vary in format

   - **Mitigation:** Preserve as-is per requirement, document naming patterns

6. **Tag Migration:** Tags need to be moved from individual files to manifest

   - **Mitigation:** Migration script must extract tags from individual files and ensure they're in manifest
   - Ensure no tags are lost during migration

7. **Bundle Structure Migration:** Need to convert from `files` + `bundleUri` to `bundle` array
   - **Mitigation:** Migration script must convert existing files to bundle array
   - Supplemental files (license, readme) may need to be extracted from old bundle zip
   - Each file needs individual Arweave upload (may need to re-upload if not already separate)
   - Ensure all files have proper `type` classification in bundle

### Rollback Plan

1. Keep original JSON files backed up
2. Maintain git history for easy revert
3. Can revert all changes if issues arise (no backward compatibility layer to maintain)

## Decisions Made

1. **Variant Structure:** Each variant includes all format files (woff2, woff, ttf, otf) for that weight/style combination. Variants and formats are separate dimensions.

2. **Manifest Structure:** `FontManifestEntry` includes only variant names (`variants: string[]`), not full variant objects, to keep the manifest lightweight.

3. **Backward Compatibility:** No backward compatibility needed. Deprecate `styles` field immediately and remove it completely.

4. **Variant Naming:** Preserve original font file names/display names. Do not impose standardized name mapping.

5. **Migration Timing:** Migrate all at once since the app is early-stage with no users.

6. **Tags Management:** Tags are UI-specific metadata and should only exist in the manifest file, not in individual font family JSON files. This keeps font family files focused on core font data, while UI metadata (tags) is managed centrally in the manifest.

7. **Bundle Structure:** Each font family JSON contains a `bundle` array that includes all files (font variants + supplemental files like license, PDFs, etc.). Each file in the bundle gets its own Arweave upload with individual `uri` and `txId`. Font files are identified by `type: 'font'` and include weight/style metadata. Supplemental files are identified by their type (license, readme, documentation, specimen, etc.). This replaces the old `bundleUri`/`bundleTxId` approach and allows for granular file management.
