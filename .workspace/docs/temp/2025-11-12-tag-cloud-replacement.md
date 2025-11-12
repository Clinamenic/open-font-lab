# Tag Cloud Replacement for Tag Selection

**Created:** 2025-11-12T00:04:37Z  
**Status:** Planning  
**Scope:** Replace dropdown tag selector with interactive tag cloud in FilterPanel component

## Overview

This plan replaces the dropdown-based tag selection interface with an interactive tag cloud where users can click tags directly to activate/deactivate them. The implementation will ensure consistent global styling for tags across all components (FilterPanel, FontCard, and any future tag displays).

## Baseline Knowledge

### Current Architecture

**Tag Selection Implementation:**

- `FilterPanel.tsx` (lines 77-119): Contains a dropdown tag selector
  - Button opens/closes dropdown (`tag-selector-button`)
  - Dropdown contains checkbox list (`tag-selector-dropdown`, `tag-selector-list`)
  - Selected tags shown separately below dropdown (lines 121-141)
  - Uses `handleTagToggle` to add/remove tags from selection
  - Uses `handleRemoveTag` to remove selected tags

**Tag Display Locations:**

1. **FilterPanel.tsx** (lines 126-139): Selected tags displayed as removable buttons with `tag--selected` class
2. **FontCard.tsx** (lines 154-162): Tags displayed as non-interactive spans in `tag-list`

**Tag Styling** (`src/styles/components.css`):

- `.tag` (lines 362-375): Base tag styling - inline-flex, padding, border, background
- `.tag--selected` (lines 382-391): Selected state - theme color background, white text
- `.tag-list` (lines 349-356): Container - flex wrap, gap spacing
- `.tag-item` (lines 358-360): Individual tag wrapper
- `.tag-remove` (lines 554-564): Remove button styling for selected tags
- Tag selector dropdown styles (lines 453-552): Dropdown-specific styles (to be removed)

**Tag Utilities** (`src/utils/tag-utils.ts`):

- `normalizeTag(tag: string)`: Converts to lowercase, replaces spaces with hyphens
- `displayTag(tag: string)`: Converts normalized tag to display format (hyphens to spaces, capitalize)
- `normalizeTags(tags: string[])`: Normalizes array of tags
- `displayTags(tags: string[])`: Converts array to display format

**Key Files:**

- `src/components/FilterPanel.tsx` - Tag selection UI (needs redesign)
- `src/components/FontCard.tsx` - Tag display (needs style consistency check)
- `src/components/FontBrowser.tsx` - Uses FilterPanel, passes tags and handlers
- `src/styles/components.css` - Tag styling (needs consolidation)
- `src/utils/tag-utils.ts` - Tag utilities (no changes needed)

**Current Tag Selection Flow:**

1. User clicks "Select tags..." button
2. Dropdown opens with checkbox list
3. User checks/unchecks tags
4. Selected tags appear below dropdown as removable buttons
5. User can remove tags via × button

**Current Tag Display in FontCard:**

- Tags shown as non-interactive spans
- Uses same `.tag` class but without `--selected` modifier
- Displayed in `tag-list` container

## Type Definitions

### No New Types Required

All existing types are sufficient:

- `selectedTags: string[]` - Array of normalized tag strings
- `tags: string[]` - Array of all available normalized tags
- `tagFilterMode: 'any' | 'all'` - Filter mode (unchanged)

### Validation Rules

- Tags must be normalized before comparison
- Selected tags array should only contain valid tags from available tags list
- Tag click should toggle selection state (add if not selected, remove if selected)

## Implementation Order

### Phase 1: Consolidate Tag Styling

1. **Review and Standardize Tag CSS** (`src/styles/components.css`)

   - Ensure `.tag` class provides consistent base styling for all tag uses
   - Ensure `.tag--selected` provides clear visual distinction
   - Ensure `.tag-list` provides consistent container styling
   - Remove dropdown-specific styles (`.tag-selector-*` classes) after replacement
   - Verify hover states work for both interactive and display-only tags
   - Ensure tags are accessible (keyboard navigation, focus states)

### Phase 2: Replace Dropdown with Tag Cloud

2. **Redesign FilterPanel Tag Selection** (`src/components/FilterPanel.tsx`)

   - Remove dropdown button and dropdown container (lines 79-118)
   - Remove `isDropdownOpen` state and `dropdownRef`
   - Remove `useEffect` for click-outside handling
   - Replace with tag cloud display:
     - Show all available tags in a flex-wrap container
     - Each tag is a clickable button
     - Use `.tag` class with conditional `.tag--selected` modifier
     - Tags should be visually distinct when selected vs unselected
     - Maintain same `handleTagToggle` logic (no changes needed)
   - Remove "Selected tags:" section (lines 121-141) - tags in cloud show selection state
   - Keep filter mode toggle (lines 53-75) - unchanged

### Phase 3: Verify FontCard Tag Consistency

3. **Review FontCard Tag Display** (`src/components/FontCard.tsx`)

   - Verify tags use same `.tag` class (already correct - line 158)
   - Verify tags use same `.tag-list` container (already correct - line 155)
   - Ensure non-interactive tags don't have hover/click states that suggest interactivity
   - Tags should be display-only (no pointer cursor, no hover effects that suggest clickability)

### Phase 4: Clean Up Unused Styles

4. **Remove Dropdown Styles** (`src/styles/components.css`)

   - Remove `.tag-selector` (lines 454-458)
   - Remove `.tag-selector-button` (lines 460-485)
   - Remove `.tag-selector-arrow` (lines 487-491)
   - Remove `.tag-selector-dropdown` (lines 493-506)
   - Remove `.tag-selector-list` (lines 508-512)
   - Remove `.tag-selector-item` (lines 514-517)
   - Remove `.tag-selector-checkbox` (lines 519-545)
   - Remove `.tag-selector-empty` (lines 547-552)
   - Keep `.tag-remove` if still needed, otherwise remove (check if used elsewhere)

## Integration Points

### FilterPanel Component Interface

**Props (unchanged):**

```typescript
interface FilterPanelProps {
  tags: string[]; // All available tags (normalized, unique)
  selectedTags: string[]; // Currently selected tags
  tagFilterMode: "any" | "all";
  onTagsChange: (tags: string[]) => void;
  onFilterModeChange: (mode: "any" | "all") => void;
}
```

**State Changes:**

```typescript
// Remove:
const [isDropdownOpen, setIsDropdownOpen] = useState(false);
const dropdownRef = useRef<HTMLDivElement>(null);

// Keep:
// No additional state needed - selection managed via props
```

**Handler Changes:**

```typescript
// Keep existing:
handleTagToggle(tag: string) // Toggle tag selection
handleRemoveTag(tag: string) // Remove tag (may not be needed if cloud handles toggle)

// Remove:
// Click-outside handler (useEffect)
```

**New Tag Cloud Structure:**

```typescript
<div className="form-group">
  <label className="form-label">Tags</label>
  <ul className="tag-list tag-cloud">
    {tags.map((tag) => {
      const isSelected = selectedTags.includes(tag);
      return (
        <li key={tag} className="tag-item">
          <button
            type="button"
            className={`tag ${isSelected ? "tag--selected" : ""}`}
            onClick={() => handleTagToggle(tag)}
          >
            {displayTag(tag)}
          </button>
        </li>
      );
    })}
  </ul>
</div>
```

### FontBrowser Component

**No Changes Required:**

- FilterPanel props remain the same
- Tag filtering logic unchanged
- Tag collection logic unchanged

### Error Handling

- Handle empty tags array gracefully (show "No tags available" message)
- Ensure tag toggle works correctly for both add and remove operations
- Handle rapid clicks (debouncing not needed for simple toggle)

## Success Criteria

### Functionality

- [ ] Users can click tags in cloud to activate/deactivate them
- [ ] Selected tags are visually distinct from unselected tags
- [ ] Tag selection state persists correctly
- [ ] Filter mode toggle still works correctly
- [ ] Tag filtering logic works as before
- [ ] All available tags are visible in cloud (no hidden tags)
- [ ] Tag cloud wraps appropriately on different screen sizes

### Styling Consistency

- [ ] Tags in FilterPanel use same `.tag` class as FontCard
- [ ] Tags in FilterPanel use same `.tag-list` container as FontCard
- [ ] Selected state styling is consistent everywhere
- [ ] Hover states are appropriate (interactive in FilterPanel, subtle in FontCard)
- [ ] Tag spacing and sizing is consistent
- [ ] Tag text formatting (displayTag) is consistent

### UI/UX

- [ ] Tag cloud is intuitive - users understand tags are clickable
- [ ] Selected tags are clearly indicated
- [ ] Tag cloud layout is clean and organized
- [ ] No dropdown interaction needed
- [ ] Tags wrap naturally in available space
- [ ] Filter mode toggle remains accessible and clear

### Code Quality

- [ ] Unused dropdown code removed
- [ ] Unused CSS classes removed
- [ ] No console errors or warnings
- [ ] TypeScript types are correct
- [ ] Component is accessible (keyboard navigation, ARIA labels if needed)

## Risk & Rollback

### Risks

1. **User Confusion**: Users may not immediately understand tags are clickable

   - **Mitigation**: Clear visual feedback on hover, selected state is obvious

2. **Tag Cloud Layout**: Many tags could create cluttered layout

   - **Mitigation**: Flex-wrap handles overflow, tags are compact

3. **Accessibility**: Tag cloud may need keyboard navigation improvements

   - **Mitigation**: Use button elements, ensure focus states are visible

4. **Style Inconsistency**: Tags might look different between FilterPanel and FontCard
   - **Mitigation**: Use same CSS classes, test both locations

### Rollback Plan

- Keep dropdown code in git history
- Can restore FilterPanel to previous version if needed
- CSS changes are additive (new classes) so old styles remain available
- No data structure changes, so no data migration needed

## Questions & Assumptions

### Assumptions

- Tag cloud should show all available tags (not just selected ones)
- Selected tags should be visually distinct (using `.tag--selected` class)
- Tags should wrap naturally (flex-wrap)
- FontCard tags remain non-interactive (display only)
- Filter mode toggle remains above tag cloud
- No need for "clear all" button (users can click selected tags to deselect)

### Open Questions

- Should tag cloud have a maximum height with scroll, or always show all tags?
  - **Recommendation**: Show all tags, let them wrap naturally
- Should tags be sorted alphabetically or by frequency/importance?
  - **Current**: Sorted alphabetically (from FontBrowser `allTags` useMemo)
  - **Recommendation**: Keep alphabetical sorting for consistency
- Should there be visual indication of tag count (e.g., "X tags selected")?
  - **Recommendation**: Selected tags are visually distinct, count may be redundant but could be added if needed

## Implementation Notes

### Tag Cloud Design Considerations

- Use flex-wrap layout for natural wrapping
- Maintain consistent spacing between tags
- Ensure tags are large enough to click easily (touch-friendly)
- Selected tags should have strong visual distinction
- Hover state should indicate clickability
- Focus state should be visible for keyboard navigation

### CSS Class Structure

**Base Tag (used everywhere):**

```css
.tag {
  /* Base styling - interactive and display */
}
.tag--selected {
  /* Selected state */
}
```

**Container:**

```css
.tag-list {
  /* Container for tags - flex wrap */
}
.tag-cloud {
  /* Optional modifier for tag cloud specific styling if needed */
}
```

### Tag Interaction States

1. **Unselected Tag (FilterPanel)**: Default styling, hover indicates clickability
2. **Selected Tag (FilterPanel)**: Theme color background, white text, hover darkens
3. **Display Tag (FontCard)**: Default styling, no hover effect (or subtle hover)

### Accessibility Considerations

- Use `<button>` elements for clickable tags in FilterPanel
- Use `<span>` elements for display-only tags in FontCard
- Ensure focus states are visible
- Consider ARIA labels if needed: `aria-pressed` for toggle state
- Ensure keyboard navigation works (Tab to focus, Enter/Space to activate)
