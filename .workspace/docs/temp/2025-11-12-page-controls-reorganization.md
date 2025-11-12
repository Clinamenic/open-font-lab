# Page Controls Reorganization

**Created:** 2025-11-12T00:29:33Z  
**Status:** Planning

## Overview

Reorganize the `page-controls` section in the FontBrowser component into two distinct subsections:

1. **Sticky Toolbar**: Contains the text preview input (textarea) and font size slider, displayed side by side
2. **Filter Settings Section**: Contains the search bar, filter mode toggle, filter tags, and the results count label

## Baseline Knowledge

### Current Structure

The `page-controls` div in `FontBrowser.tsx` currently contains all controls in a single vertical stack:

- Search input (separate div with inline margin-bottom)
- Textarea for sample text (separate div with inline margin-bottom)
- Font size slider (separate div with inline margin-bottom)
- FilterPanel component (contains filter mode toggle and tag list)
- Results count paragraph (with inline margin styles)

### Files to Modify

1. **`src/components/FontBrowser.tsx`** (lines 103-159)

   - Restructure the `page-controls` div to contain two subsections
   - Move textarea and font size slider into a new sticky toolbar section
   - Move search input, FilterPanel, and results count into a filter settings section

2. **`src/styles/components.css`** (potentially)

   - May need new classes for the toolbar and filter settings sections
   - Ensure sticky positioning works correctly

3. **`src/styles/layout.css`** (lines 62-66)
   - May need to adjust `.page-controls` styles or add new layout classes

### Existing Interfaces and Dependencies

- `FilterPanel` component (already exists, no changes needed)
- All state management remains the same (searchQuery, selectedTags, tagFilterMode, sampleText, fontSize)
- All event handlers remain unchanged
- CSS variables from `variables.css` available for spacing, colors, z-index

## Type Definitions

No new TypeScript types required. All existing types remain valid:

- `FontBrowserProps` interface unchanged
- `FilterPanelProps` interface unchanged
- All state types remain the same

## Implementation Order

### Step 1: Update FontBrowser Component Structure

- Wrap textarea and font size slider in a new `page-controls-toolbar` div
- Wrap search input, FilterPanel, and results count in a new `page-controls-filters` div
- Remove inline margin styles in favor of CSS classes
- Ensure proper semantic HTML structure

### Step 2: Add CSS for Toolbar Section

- Create `.page-controls-toolbar` class with:
  - `display: flex` for side-by-side layout
  - `gap` for spacing between textarea and slider
  - `position: sticky` with appropriate `top` value
  - `z-index` using `--z-sticky` variable
  - Background color and border styling
  - Padding for visual spacing
- Ensure responsive behavior (stack vertically on small screens if needed)

### Step 3: Add CSS for Filter Settings Section

- Create `.page-controls-filters` class with:
  - Vertical flex layout
  - Appropriate spacing between elements
  - No sticky positioning (normal flow)

### Step 4: Adjust Layout CSS

- Review `.page-controls` styles to ensure proper container behavior
- Ensure toolbar sticky positioning works within the page-controls container
- Test that content flows correctly when toolbar is sticky

### Step 5: Responsive Considerations

- Ensure toolbar stacks vertically on mobile if needed
- Maintain proper spacing and alignment at all breakpoints

## Integration Points

### Component Integration

- No changes to FilterPanel component interface
- No changes to FontCard component
- No changes to font loading service
- All existing props and callbacks remain unchanged

### CSS Integration

- Use existing design tokens from `variables.css`:
  - Spacing: `--space-xs`, `--space-sm`, `--space-md`, `--space-lg`
  - Colors: `--surface-color`, `--color-border`, `--color-background`
  - Z-index: `--z-sticky` (1100)
  - Transitions: `--transition-base`
- Maintain consistency with existing form control styles
- Ensure toolbar background matches page-controls background

### Sticky Positioning Behavior

- Toolbar should stick to top of viewport when scrolling
- Consider adding a subtle shadow or border when sticky to indicate separation
- Ensure toolbar doesn't overlap with page header
- Test sticky behavior with different content heights

## Success Criteria

### Functionality

- [ ] Textarea and font size slider are displayed side by side in a sticky toolbar
- [ ] Search bar, filter mode, filter tags, and results count are in a separate filter settings section
- [ ] Toolbar remains sticky at top of viewport when scrolling
- [ ] All existing functionality (search, filtering, text preview, font size) works unchanged
- [ ] Results count updates correctly based on filters

### Visual Design

- [ ] Toolbar has appropriate visual separation (background, border, or shadow)
- [ ] Side-by-side layout is visually balanced and responsive
- [ ] Spacing is consistent with existing design system
- [ ] Toolbar appears above content when sticky (proper z-index)

### Responsive Behavior

- [ ] Layout works on desktop (side-by-side toolbar)
- [ ] Layout adapts appropriately on mobile/tablet
- [ ] Sticky behavior works correctly at all viewport sizes

### Code Quality

- [ ] No inline styles (use CSS classes)
- [ ] Semantic HTML structure
- [ ] CSS follows existing patterns and conventions
- [ ] No breaking changes to component interfaces

## Risk & Rollback

### Risks

1. **Sticky positioning conflicts**: Toolbar might conflict with page header or other sticky elements

   - _Mitigation_: Use appropriate z-index values and test thoroughly
   - _Rollback_: Remove sticky positioning, keep layout changes

2. **Responsive layout issues**: Side-by-side layout might not work well on small screens

   - _Mitigation_: Use flexbox with wrap or media queries to stack vertically on mobile
   - _Rollback_: Keep vertical stack on all screen sizes

3. **Visual hierarchy disruption**: Separating controls might make the interface less intuitive
   - _Mitigation_: Use clear visual separation and maintain logical grouping
   - _Rollback_: Revert to original single-section layout

### Rollback Plan

- Git revert the changes to `FontBrowser.tsx` and CSS files
- All functionality will remain intact as no logic changes are made
- Original layout can be restored immediately
