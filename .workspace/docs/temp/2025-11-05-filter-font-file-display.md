# Filter Font File Display - Unique Weight/Style Combinations

**Created:** 2025-11-05T00:38:03Z  
**Status:** Planning Phase  
**Project:** Open Font Lab

## Executive Summary

Currently, the FontPreview component displays all font files from a bundle, including multiple formats (OTF, TTF, WOFF, WOFF2) for the same weight/style combination. This creates visual clutter and confusion. This plan outlines how to filter the display to show only unique weight/style combinations, preferring web-optimized formats (WOFF2 > WOFF > TTF > OTF).

## Baseline Knowledge

### Current Implementation

**Component:** `src/components/FontPreview.tsx`

**Current Behavior:**

- Displays all files from `font.files` array
- Each file shows: weight, style, format
- No filtering or grouping by weight/style combination
- User sees duplicate weight/style combinations with different formats

**Example Issue:**

- Font may have: 400-normal (OTF, TTF, WOFF, WOFF2) = 4 buttons
- Font may have: 700-normal (OTF, TTF, WOFF, WOFF2) = 4 buttons
- User sees 8 buttons when they should see 2 (one per unique combination)

**Data Structure:**

```typescript
interface FontFile {
  weight: number;
  style: string;
  format: string; // 'woff2' | 'woff' | 'ttf' | 'otf'
  uri: string;
  txId: string;
  fileName: string;
}

interface FontRecord {
  files: FontFile[];
  // ... other fields
}
```

### Required File Modifications

- `src/components/FontPreview.tsx` - Filter and group font files
- `src/utils/font-utils.ts` - Add utility functions for file filtering (if needed)

### CSS Architecture Requirements

**Semantic Naming Standards:**

- All CSS class names must be semantic and self-descriptive
- Follow existing BEM-like pattern: `component-name__element-name--modifier`
- Examples from existing code:
  - `font-preview__file-button` - clear, descriptive
  - `font-preview__file-button--selected` - modifier pattern
  - `font-card__name` - semantic element naming
- **No utility-oriented class names** - avoid patterns like `text-center`, `flex-row`, `mb-4`
- Classes should describe **what** the element is, not **how** it looks
- Use CSS custom properties from `variables.css` for all styling values

## Type Definitions

### File Format Priority

```typescript
const FORMAT_PRIORITY: Record<string, number> = {
  woff2: 4, // Highest priority for web
  woff: 3,
  ttf: 2,
  otf: 1, // Lowest priority
};

type WeightStyleKey = string; // Format: "{weight}-{style}" e.g., "400-normal"
```

### Filtered File Structure

```typescript
interface FilteredFontFile extends FontFile {
  // Same as FontFile, but guaranteed to be the best format for this weight/style
}

// Grouped structure for display
interface GroupedFontFiles {
  [weightStyleKey: WeightStyleKey]: FontFile; // Best format per combination
}
```

## Implementation Order

### Step 1: Create File Filtering Utility

**Location:** `src/utils/font-utils.ts` (create if doesn't exist)

**Function:** `getBestFormatFile(files: FontFile[]): FontFile[]`

**Logic:**

1. Group files by weight/style combination: `{weight}-{style}`
2. For each group, select file with highest format priority
3. Return array of best-format files (one per weight/style combination)

**Implementation:**

```typescript
export function getBestFormatFiles(files: FontFile[]): FontFile[] {
  const formatPriority: Record<string, number> = {
    woff2: 4,
    woff: 3,
    ttf: 2,
    otf: 1,
  };

  const grouped = new Map<string, FontFile>();

  for (const file of files) {
    const key = `${file.weight}-${file.style}`;
    const existing = grouped.get(key);

    if (
      !existing ||
      formatPriority[file.format] > formatPriority[existing.format]
    ) {
      grouped.set(key, file);
    }
  }

  return Array.from(grouped.values());
}
```

### Step 2: Update FontPreview Component

**Location:** `src/components/FontPreview.tsx`

**Changes:**

1. Import `getBestFormatFiles` utility
2. Create filtered files array using `useMemo`
3. Use filtered array instead of `font.files` in render
4. Update selectedFiles logic to work with filtered files

**Key Changes:**

- Replace `font.files.map(...)` with `filteredFiles.map(...)`
- Ensure `selectedFiles` state works correctly with filtered files
- CSS generation should still work with selected files (they're still FontFile objects)

**CSS Class Naming:**

- No new CSS classes needed - existing classes are sufficient:
  - `font-preview__files-section` - semantic container
  - `font-preview__files-grid` - semantic grid layout
  - `font-preview__file-button` - semantic button element
  - `font-preview__file-button--selected` - semantic modifier
  - `font-preview__file-weight` - semantic weight display
  - `font-preview__file-style` - semantic style display
  - `font-preview__file-format` - semantic format display
- All existing classes follow semantic naming conventions
- No utility classes will be introduced

### Step 3: Preserve User Selection

**Challenge:** When filtering, we need to ensure that if user selects a file, the selection persists even if we show a different format.

**Solution:**

- `selectedFiles` stores by `txId` (unique identifier)
- When filtering, if user selected a file that's not the "best format", we still show it as selected
- But we only display one button per weight/style combination
- If user selects a non-best format, we could show that specific file, or automatically upgrade to best format

**Decision:** Show best format, but if user had selected a different format for that weight/style, keep that selection in `selectedFiles` for CSS generation purposes.

Actually, simpler approach: Only show best format files, and user selects from those. This is cleaner UX.

## Integration Points

### Component State

**Current State:**

```typescript
const [selectedFiles, setSelectedFiles] = useState<FontFile[]>([]);
```

**No Changes Needed:** State management remains the same, just working with filtered array.

### CSS Generation

**Current:** `generateMultiFileCSSSnippet(selectedFiles, font.family)`

**No Changes Needed:** Function accepts any FontFile array, works with filtered files.

### Font Loading

**Current:** `loadFontFile(file, font.family)` loads individual files

**No Changes Needed:** Still loads files individually, just fewer files to choose from.

## Success Criteria

- [ ] FontPreview displays only one file button per unique weight/style combination
- [ ] Format preference: WOFF2 > WOFF > TTF > OTF
- [ ] User can select files from filtered list
- [ ] CSS generation works correctly with selected files
- [ ] Font loading works correctly with selected files
- [ ] No duplicate weight/style combinations visible
- [ ] Visual clarity improved (fewer buttons, less clutter)

## Edge Cases

### Case 1: Font only has OTF files

- **Expected:** OTF files are displayed (best available format)
- **Implementation:** Format priority handles this automatically

### Case 2: Font has mixed formats (some weight/styles have WOFF2, others only TTF)

- **Expected:** Each combination shows its best available format
- **Implementation:** Per-group filtering handles this

### Case 3: User selects a file, then font data updates

- **Expected:** Selection persists if that weight/style combination still exists
- **Implementation:** Selection by txId maintains selection

### Case 4: Font has multiple files with same format for same weight/style

- **Expected:** First file encountered is selected (or could be more sophisticated)
- **Implementation:** Map.set() will use last file encountered - could add tie-breaker logic

## Risk & Rollback

**Risk:** Filtering might hide a file format user specifically wants
**Mitigation:** We're showing the best web format, which is what users typically want. If needed, could add "show all formats" toggle.

**Risk:** User confusion if they expect to see all formats
**Mitigation:** Display format in button (already done), and indicate it's the recommended format.

**Rollback:** Simply revert to using `font.files` directly in the map function.

## Implementation Notes

- Format priority can be adjusted if needed
- Could add UI toggle to "show all formats" if users request it
- Filtering is done client-side, no performance impact
- Maintains existing functionality while improving UX

## CSS Naming Standards Compliance

**Existing Classes (No Changes Needed):**
All existing CSS classes in `FontPreview.css` already follow semantic naming:

- `font-preview__files-section` - clearly describes the section containing font files
- `font-preview__files-grid` - clearly describes the grid layout for files
- `font-preview__file-button` - clearly describes a button representing a font file
- `font-preview__file-weight` - clearly describes the weight value display
- `font-preview__file-style` - clearly describes the style value display
- `font-preview__file-format` - clearly describes the format value display

**Naming Principles Applied:**

- ✅ Component-scoped: All classes prefixed with `font-preview__`
- ✅ Self-descriptive: Class names describe what the element is
- ✅ Semantic: Names reflect purpose, not appearance
- ✅ BEM-like pattern: `block__element--modifier`
- ✅ No utility classes: All styling via custom properties and semantic classes

**No New CSS Classes Required:**
This implementation only changes the data filtering logic, not the UI structure or CSS. All existing semantic class names remain appropriate and unchanged.
