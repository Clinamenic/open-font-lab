# Tag-Based Filtering System

**Created:** 2025-11-11T16:36:16Z  
**Status:** Planning  
**Scope:** Replace weight/style filters with tag-based filtering system

## Overview

This plan transitions the font filtering system from weight and style dropdowns to a flexible tag-based filtering system. Users can select multiple tags and toggle between "any" (OR) and "all" (AND) matching logic. Tags are manually curated and stored in font JSON files, displayed on font cards and preview pages, and shown in a tag cloud/list in the filter area.

## Baseline Knowledge

### Current Architecture

**Data Structures:**

- `FontRecord`: Contains `weights: number[]` and `styles: string[]` arrays
- `FontManifestEntry`: Contains `weights: number[]` and `styles: string[]` arrays (deprecated but still present)
- Font files stored in `src/data/fonts/*.json` with full font records
- Font manifest in `src/data/font-manifest.json` with lightweight entries

**Key Files:**

- `src/types/font.ts` - Type definitions for FontRecord, FontManifestEntry, FontFile
- `src/components/FilterPanel.tsx` - Weight/style dropdown filters
- `src/components/FontBrowser.tsx` - Uses weights/styles arrays for filtering
- `src/components/FontCard.tsx` - Displays font cards in grid
- `src/components/FontPreview.tsx` - Full font preview page
- `src/data/fonts/*.json` - Individual font JSON files (6 fonts)
- `src/data/font-manifest.json` - Lightweight manifest for browsing
- `.workspace/scripts/upload-font-to-arweave.ts` - Font upload script that generates manifest

**Current Filtering:**

- Two separate dropdowns: Weight and Style
- Filter logic: Font must match selected weight AND selected style (if not "all")
- Filter state: `selectedWeight: string`, `selectedStyle: string`
- Filter computation: `useMemo` hook filters fonts based on weight/style inclusion

**Current Font Data:**

- 6 fonts in `src/data/fonts/` directory
- Each font has `weights` and `styles` arrays
- Manifest entries also contain `weights` and `styles` arrays

## Type Definitions

### New Types

```typescript
// Tag normalization utility type
type NormalizedTag = string; // lowercase, hyphens for spaces

// Tag filter mode
type TagFilterMode = "any" | "all";
```

### Extended Types

**FontRecord** (in `src/types/font.ts`):

```typescript
export interface FontRecord {
  // ... existing fields ...
  tags?: string[]; // Array of normalized tags (lowercase, hyphens)
}
```

**FontManifestEntry** (in `src/types/font.ts`):

```typescript
export interface FontManifestEntry {
  // ... existing fields ...
  tags?: string[]; // Array of normalized tags (lowercase, hyphens)
}
```

### Validation Rules

- Tags must be normalized: lowercase, spaces replaced with hyphens
- Tags are case-insensitive for matching
- Empty tag arrays are valid (show all fonts when no tags selected)
- Tags should be unique within a font's tag array
- Tags should be trimmed of whitespace before normalization

## Implementation Order

### Phase 1: Data Structure Updates

1. **Update Type Definitions** (`src/types/font.ts`)

   - Add `tags?: string[]` to `FontRecord`
   - Add `tags?: string[]` to `FontManifestEntry`
   - Add tag normalization utility function

2. **Add Tags Field to Font JSON Files** (`src/data/fonts/*.json`)

   - Add `"tags": []` to all 6 existing font files:
     - `avara.json`
     - `barber-v2-0-1.json`
     - `danhda-v2-0-1.json`
     - `finesse-v2-0.json`
     - `patriot-v1-0-1.json`
     - `westgate-v2-0-1.json`

3. **Update Font Manifest** (`src/data/font-manifest.json`)
   - Add `"tags": []` to all manifest entries

### Phase 2: Tag Utilities

4. **Create Tag Utility Functions** (`src/utils/tag-utils.ts`)
   - `normalizeTag(tag: string): string` - Convert to lowercase, replace spaces with hyphens
   - `normalizeTags(tags: string[]): string[]` - Normalize array of tags
   - `displayTag(tag: string): string` - Convert normalized tag to display format (hyphens to spaces, capitalize)

### Phase 3: Filter Panel Redesign

5. **Redesign FilterPanel Component** (`src/components/FilterPanel.tsx`)
   - Remove weight/style dropdowns
   - Add tag selection UI (multi-select with checkboxes or clickable tag chips)
   - Add "any/all" toggle control
   - Display selected tags in tag cloud/list format
   - Use semantic CSS classes (no utility framework)

### Phase 4: Filtering Logic

6. **Update FontBrowser Filtering** (`src/components/FontBrowser.tsx`)
   - Remove `selectedWeight` and `selectedStyle` state
   - Add `selectedTags: string[]` state
   - Add `tagFilterMode: 'any' | 'all'` state
   - Update `filteredFonts` useMemo to use tag-based filtering
   - Remove weight/style computation logic
   - Update FilterPanel props

### Phase 5: Tag Display

7. **Add Tags to FontCard** (`src/components/FontCard.tsx`)

   - Display tags as small badges/chips below font name or in card footer
   - Use normalized tags for display (convert hyphens back to spaces for readability)
   - Style with semantic CSS classes

8. **Add Tags to FontPreview** (`src/components/FontPreview.tsx`)
   - Display tags in font information section
   - Use same styling as FontCard tags

### Phase 6: Manifest Generation

9. **Update Upload Script** (`.workspace/scripts/upload-font-to-arweave.ts`)
   - Include `tags` field when creating manifest entries
   - Ensure tags are normalized before adding to manifest

## Integration Points

### FilterPanel Component Interface

**New Props:**

```typescript
interface FilterPanelProps {
  tags: string[]; // All available tags (normalized, unique)
  selectedTags: string[];
  tagFilterMode: "any" | "all";
  onTagsChange: (tags: string[]) => void;
  onFilterModeChange: (mode: "any" | "all") => void;
}
```

**Removed Props:**

- `weights: number[]`
- `styles: string[]`
- `selectedWeight: string`
- `selectedStyle: string`
- `onWeightChange: (weight: string) => void`
- `onStyleChange: (style: string) => void`

### FontBrowser Component Changes

**State Updates:**

```typescript
// Remove:
const [selectedWeight, setSelectedWeight] = useState<string>("all");
const [selectedStyle, setSelectedStyle] = useState<string>("all");

// Add:
const [selectedTags, setSelectedTags] = useState<string[]>([]);
const [tagFilterMode, setTagFilterMode] = useState<"any" | "all">("any");
```

**Filtering Logic:**

```typescript
const filteredFonts = useMemo(() => {
  return fonts.filter((font) => {
    // Search filter (unchanged)
    if (searchQuery && !matchesSearch(font, searchQuery)) {
      return false;
    }

    // Tag filter
    if (selectedTags.length === 0) {
      return true; // Show all when no tags selected
    }

    const fontTags = font.tags || [];
    if (tagFilterMode === "all") {
      // Font must have ALL selected tags
      return selectedTags.every((tag) => fontTags.includes(tag));
    } else {
      // Font must have ANY selected tag
      return selectedTags.some((tag) => fontTags.includes(tag));
    }
  });
}, [fonts, searchQuery, selectedTags, tagFilterMode]);
```

**Tag Collection:**

```typescript
const allTags = useMemo(() => {
  const tagSet = new Set<string>();
  fonts.forEach((font) => {
    (font.tags || []).forEach((tag) => tagSet.add(tag));
  });
  return Array.from(tagSet).sort();
}, [fonts]);
```

### Error Handling

- Handle missing `tags` field gracefully (treat as empty array)
- Validate tag normalization on load
- Handle invalid tag filter mode (default to 'any')

## Success Criteria

### Functionality

- [ ] Users can select multiple tags from available tag list
- [ ] Users can toggle between "any" and "all" filter modes
- [ ] When no tags selected, all fonts are displayed
- [ ] Filtering works correctly for both "any" and "all" modes
- [ ] Tags are displayed on font cards
- [ ] Tags are displayed on font preview page
- [ ] Selected tags are visible in filter area
- [ ] Search still works independently of tag filtering

### Data Integrity

- [ ] All existing fonts have `tags` field (empty arrays)
- [ ] Manifest includes `tags` field for all entries
- [ ] Tags are normalized (lowercase, hyphens for spaces)
- [ ] Type definitions updated correctly

### UI/UX

- [ ] Tag selection UI is intuitive and accessible
- [ ] Tag display is compact and minimal
- [ ] Uses semantic CSS styling (no utility classes)
- [ ] Filter mode toggle is clear and visible
- [ ] Selected tags are clearly indicated

### Performance

- [ ] Tag filtering is efficient (useMemo optimization)
- [ ] No performance regression from previous filtering system

## Risk & Rollback

### Risks

1. **Breaking Changes**: Removing weight/style filters may confuse users initially
   - **Mitigation**: Clear UI labels and documentation
2. **Tag Data Migration**: Need to ensure all fonts have tags field

   - **Mitigation**: Script to add empty arrays to all fonts

3. **Tag Normalization**: Inconsistent tag formats could break filtering

   - **Mitigation**: Normalize on load and validate

4. **Manifest Sync**: Manifest must be updated when fonts are updated
   - **Mitigation**: Update upload script to include tags

### Rollback Plan

- Keep weight/style filtering code in git history
- Can restore FilterPanel to previous version if needed
- Font JSON files can be reverted (tags field is optional)

## Questions & Assumptions

### Assumptions

- Tags will be manually curated (no user input)
- Tag normalization: lowercase, spaces → hyphens
- Display format: hyphens → spaces, capitalize first letter
- Empty tag arrays show all fonts (no filtering)
- Tag matching is case-insensitive

### Open Questions

- None (all clarified in user requirements)

## Implementation Notes

### Tag UI Design Considerations

- Use compact, minimal styling consistent with existing design system
- Tag chips/buttons should be clearly clickable
- Selected state should be visually distinct
- Filter mode toggle should be prominent (radio buttons or toggle switch)
- Tag cloud/list should show all available tags, with selected ones highlighted

### Tag Normalization Examples

- "Sans Serif" → "sans-serif"
- "Display Font" → "display-font"
- "BODY TEXT" → "body-text"
- "serif" → "serif" (already normalized)

### Display Format Examples

- "sans-serif" → "Sans Serif"
- "display-font" → "Display Font"
- "body-text" → "Body Text"
- "serif" → "Serif"
