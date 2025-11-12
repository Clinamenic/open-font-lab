# UI Size Multiplier for Font Previews

**Created:** 2025-11-11T20:30:08Z  
**Feature:** Font preview size adjustment via per-font multiplier

## Overview

Add a UI-level size multiplier (`uiSizeMult`) to each font family's JSON file to normalize font preview sizes across different font families. This multiplier will be applied only to the visual display of font samples in the card-body element, allowing manual fine-tuning to achieve consistent visual sizing across fonts with different inherent scales.

## Baseline Knowledge

### Current Architecture

1. **Font Data Structure**

   - Font JSON files stored in `src/data/fonts/` (e.g., `barber-v2-0-1.json`, `avara.json`)
   - Loaded dynamically via `font-loader-service.ts` using `loadFont(fontId)`
   - Font data cached in memory after first load

2. **Font Type Definitions**

   - `FontRecord` interface in `src/types/font.ts` defines the structure
   - Current fields: `id`, `name`, `family`, `files[]`, `weights[]`, `styles[]`, `bundleUri`, `bundleTxId`, `license`, `tags[]`, `uploadedAt`, `indexedAt`
   - Optional metadata fields: `description`, `designer`, `source`, `licenseUri`, `readmeUri`

3. **Font Preview Rendering**

   - `FontCard` component (`src/components/FontCard.tsx`) renders font previews
   - Receives `fontSize` prop (default: 16px) from `FontBrowser` component
   - Preview text rendered in `card-body` element with inline style: `fontSize: ${fontSize}px`
   - Applied at lines 93 and 143 in `FontCard.tsx`

4. **Font Size Control**
   - `FontBrowser` component (`src/components/FontBrowser.tsx`) manages font size state
   - Range input: 12-48px (default: 16px)
   - Font size passed to each `FontCard` via `fontSize` prop

### Required File Modifications

1. **Type Definitions** (`src/types/font.ts`)

   - Add optional `uiSizeMult?: number` field to `FontRecord` interface
   - Add optional `uiSizeMult?: number` field to `FontManifestEntry` interface (for consistency, though manifest may not need it)

2. **Font Card Component** (`src/components/FontCard.tsx`)

   - Extract `uiSizeMult` from font data (with default fallback to 1.0)
   - Calculate adjusted font size: `adjustedSize = fontSize * (uiSizeMult || 1.0)`
   - Apply adjusted size to both preview locations (lines 93 and 143)

3. **Font JSON Files** (`src/data/fonts/*.json`)
   - Add `uiSizeMult` field to each font JSON file
   - Default value: 1.0 (no adjustment)
   - Values will be manually tuned per font family

## Type Definitions

### New Fields

```typescript
// In FontRecord interface
uiSizeMult?: number; // UI-only size multiplier (default: 1.0)

// In FontManifestEntry interface (optional, for consistency)
uiSizeMult?: number; // UI-only size multiplier (default: 1.0)
```

### Validation

- `uiSizeMult` must be a positive number (typically between 0.5 and 2.0)
- If missing or invalid, default to 1.0 (no adjustment)
- Type: `number` (not string)

## Implementation Order

### Step 1: Update Type Definitions

**File:** `src/types/font.ts`

- Add `uiSizeMult?: number` to `FontRecord` interface
- Add `uiSizeMult?: number` to `FontManifestEntry` interface
- **Dependencies:** None
- **Risk:** Low - optional field, backward compatible

### Step 2: Update FontCard Component

**File:** `src/components/FontCard.tsx`

- Extract `uiSizeMult` from font data (handle both `FontRecord` and `FontManifestEntry`)
- Calculate adjusted font size: `const adjustedSize = fontSize * (font.uiSizeMult ?? 1.0)`
- Apply adjusted size to both preview text locations:
  - Line 93: Loading state preview
  - Line 143: Full font preview
- **Dependencies:** Step 1 (type definitions)
- **Risk:** Low - simple calculation, fallback to 1.0 ensures backward compatibility

### Step 3: Add uiSizeMult to Font JSON Files

**Files:** All files in `src/data/fonts/`

- Add `"uiSizeMult": 1.0` to each font JSON file as initial value
- Files to update:
  - `avara.json`
  - `barber-v2-0-1.json`
  - `danhda-v2-0-1.json`
  - `finesse-v2-0.json`
  - `patriot-v1-0-1.json`
  - `westgate-v2-0-1.json`
- **Dependencies:** Steps 1-2 (types and component logic)
- **Risk:** Low - default value of 1.0 maintains current behavior

## Integration Points

### Font Loading

- No changes required to `font-loader-service.ts`
- JSON files loaded as-is, TypeScript types will validate structure
- Optional field ensures backward compatibility

### Font Preview Display

- `FontCard` component applies multiplier at render time
- Calculation: `adjustedSize = fontSize * (uiSizeMult ?? 1.0)`
- Applied via inline styles (no CSS changes needed)

### Error Handling

- If `uiSizeMult` is missing: default to 1.0
- If `uiSizeMult` is invalid (non-number, negative, zero): default to 1.0
- No error logging needed for missing field (expected for backward compatibility)

## Success Criteria

### Functionality

1. ✅ Font previews respect `uiSizeMult` multiplier when present
2. ✅ Font previews maintain current size when `uiSizeMult` is missing (backward compatible)
3. ✅ Multiplier applies to both loading state and full font preview
4. ✅ User-selected font size setting remains unchanged (only display is adjusted)

### Performance

- No performance impact (simple multiplication at render time)
- No additional network requests
- No impact on font loading or caching

### Reliability

- Backward compatible with existing font JSON files (missing field = no change)
- Graceful handling of invalid multiplier values (fallback to 1.0)
- Type-safe implementation with TypeScript

## Risk & Rollback

### Risks

1. **Low Risk:** Optional field with sensible defaults
2. **Type Safety:** TypeScript ensures type correctness
3. **Backward Compatibility:** Missing field defaults to 1.0 (no visual change)

### Rollback Plan

1. Remove `uiSizeMult` field from type definitions
2. Revert `FontCard` component changes
3. Remove `uiSizeMult` from font JSON files (or leave as-is, will be ignored)

### Testing Considerations

- Test with `uiSizeMult` values: 0.5, 1.0, 1.5, 2.0
- Test with missing `uiSizeMult` field (should default to 1.0)
- Test with invalid values (should default to 1.0)
- Verify both loading state and full preview apply multiplier correctly

## Notes

- The multiplier is UI-only and does not affect the actual font size setting
- Manual tuning of `uiSizeMult` values per font will be done post-implementation
- Default value of 1.0 ensures no visual changes until values are manually adjusted
- Field name uses camelCase (`uiSizeMult`) to match TypeScript conventions
