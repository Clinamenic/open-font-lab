# CSS Consolidation Plan: Component Styles to Global Stylesheets

**Created:** 2025-11-05T01:23:27Z  
**Status:** Planning  
**Scope:** Consolidate component-specific CSS files into global, reusable stylesheets

## Overview

Consolidate CSS files from `src/components/` into global stylesheets in `src/styles/`, creating reusable, semantic component classes that can be used across the application. This will reduce duplication, improve maintainability, and establish a consistent design system.

## Baseline Knowledge

### Current State

**Component CSS Files:**

- `src/components/FontCard.css` (100 lines) - Card component with BEM naming
- `src/components/FontBrowser.css` (93 lines) - Browser layout and controls
- `src/components/FontPreview.css` (307 lines) - Preview component with multiple sections
- `src/components/FilterPanel.css` (35 lines) - Filter panel styles

**Global Stylesheets:**

- `src/styles/variables.css` - Design tokens (colors, spacing, typography, shadows, transitions)
- `src/styles/reset.css` - CSS reset
- `src/styles/base.css` - Base element styles (body, headings, buttons, inputs)
- `src/styles/utilities.css` - Utility classes (layout, spacing, text, surfaces)

**CSS Import Pattern:**

- Global styles imported in `src/index.css` → imported in `src/main.tsx`
- Component CSS imported directly in each component file (e.g., `import './FontCard.css'`)

**Naming Convention:**

- Component CSS uses BEM naming: `component__element--modifier`
- All styles use CSS custom properties from `variables.css`

### Dependencies

- React components in `src/components/` reference CSS classes via `className` props
- No build-time CSS processing (raw CSS with Vite)
- CSS custom properties already established in `variables.css`

### Required File Modifications

**Files to Create:**

- `src/styles/components.css` - Reusable component classes (buttons, cards, forms, etc.)
- `src/styles/layout.css` - Layout patterns (grids, sections, headers, sidebars)

**Files to Modify:**

- `src/styles/utilities.css` - Extend with additional utility classes if needed
- `src/index.css` - Add imports for new stylesheets
- `src/components/FontCard.tsx` - Remove CSS import, update class names
- `src/components/FontBrowser.tsx` - Remove CSS import, update class names
- `src/components/FontPreview.tsx` - Remove CSS import, update class names
- `src/components/FilterPanel.tsx` - Remove CSS import, update class names

**Files to Delete:**

- `src/components/FontCard.css`
- `src/components/FontBrowser.css`
- `src/components/FontPreview.css`
- `src/components/FilterPanel.css`

## Type Definitions

No TypeScript type changes required. CSS classes are strings referenced via `className` props.

## Implementation Order

### Phase 1: Analysis & Pattern Extraction

1. **Identify Common Patterns:**

   - Button variants (primary, secondary, ghost, small, disabled states)
   - Form controls (inputs, selects, labels, control groups)
   - Card components (base card, card header, card body, card footer)
   - Layout components (page header, sidebar, content sections, grids)
   - Interactive elements (hover states, focus states, transitions)
   - Badges and labels

2. **Map Component Styles to Reusable Classes:**
   - Extract button patterns from FontCard, FontBrowser, FontPreview
   - Extract form control patterns from FilterPanel, FontPreview, FontCard
   - Extract card patterns from FontCard
   - Extract layout patterns from FontBrowser, FontPreview
   - Extract preview/interactive area patterns from FontPreview

### Phase 2: Create Global Component Stylesheets

3. **Create `src/styles/components.css`:**

   - Button component classes (`.btn`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-sm`, etc.)
   - Form component classes (`.form-group`, `.form-label`, `.form-input`, `.form-select`, `.form-control`)
   - Card component classes (`.card`, `.card-header`, `.card-body`, `.card-footer`, `.card-meta`)
   - Badge component classes (`.badge`, `.badge-primary`)
   - Interactive area classes (`.preview-area`, `.code-block`)

4. **Create `src/styles/layout.css`:**
   - Page layout classes (`.page`, `.page-header`, `.page-content`, `.page-sidebar`)
   - Grid layout classes (`.grid`, `.grid-auto-fill`, `.grid-responsive`)
   - Section classes (`.section`, `.section-header`, `.section-body`)
   - Container classes (extend utilities if needed)

### Phase 3: Update Global Style Imports

5. **Update `src/index.css`:**
   - Add `@import './styles/components.css';`
   - Add `@import './styles/layout.css';`
   - Maintain import order: variables → reset → base → components → layout → utilities

### Phase 4: Update Components

6. **Update `src/components/FontCard.tsx`:**

   - Remove `import './FontCard.css';`
   - Replace `font-card` classes with semantic component classes
   - Map BEM classes to new global classes:
     - `.font-card` → `.card`
     - `.font-card__name` → `.card-title` or `.text-2xl` + `.font-bold`
     - `.font-card__sample` → `.card-body` or `.text-base`
     - `.font-card__style-select` → `.form-select`
     - `.font-card__license-badge` → `.badge` + `.badge-primary`
     - `.font-card__info` → `.card-footer` or `.card-meta`

7. **Update `src/components/FontBrowser.tsx`:**

   - Remove `import './FontBrowser.css';`
   - Replace classes with semantic component/layout classes:
     - `.font-browser` → `.page`
     - `.font-browser__header` → `.page-header`
     - `.font-browser__title` → `.text-4xl` + `.font-bold`
     - `.font-browser__search-input` → `.form-input`
     - `.font-browser__grid` → `.grid` + `.grid-auto-fill`
     - `.font-browser__reset-filters` → `.btn` + `.btn-primary`

8. **Update `src/components/FontPreview.tsx`:**

   - Remove `import './FontPreview.css';`
   - Replace classes with semantic component/layout classes:
     - `.font-preview` → `.page`
     - `.font-preview__header` → `.page-header`
     - `.font-preview__back-button` → `.btn` + `.btn-ghost`
     - `.font-preview__action-button` → `.btn` + `.btn-primary`
     - `.font-preview__content` → `.page-content`
     - `.font-preview__sidebar` → `.page-sidebar`
     - `.font-preview__preview-section` → `.section` + `.card`
     - `.font-preview__preview-area` → `.preview-area`
     - `.font-preview__style-select` → `.form-select`
     - `.font-preview__files-grid` → `.grid` + `.grid-auto-fill`
     - `.font-preview__file-button` → `.btn` + `.btn-ghost` (with selected state)
     - `.font-preview__css-code` → `.code-block`
     - `.font-preview__info-list` → semantic HTML (`<dl>`, `<dt>`, `<dd>`) with base styles

9. **Update `src/components/FilterPanel.tsx`:**
   - Remove `import './FilterPanel.css';`
   - Replace classes with semantic component classes:
     - `.filter-panel` → `.flex` + `.gap-md` (utilities)
     - `.filter-panel__group` → `.form-group`
     - `.filter-panel__label` → `.form-label`
     - `.filter-panel__select` → `.form-select`

### Phase 5: Cleanup

10. **Delete component CSS files:**
    - Remove `src/components/FontCard.css`
    - Remove `src/components/FontBrowser.css`
    - Remove `src/components/FontPreview.css`
    - Remove `src/components/FilterPanel.css`

## Integration Points

### CSS Architecture

**Semantic Naming Convention:**

- Use semantic, purpose-based class names (e.g., `.btn-primary`, `.card`, `.form-input`)
- Avoid component-specific naming (e.g., `.font-card`, `.font-browser`)
- Maintain consistency with existing utilities (`.btn`, `.card` already exist in `utilities.css`)

**Component Class Structure:**

- Base classes for components (`.btn`, `.card`, `.form-input`)
- Variant classes via modifiers (`.btn-primary`, `.btn-secondary`, `.btn-ghost`)
- Size modifiers (`.btn-sm`, `.btn-lg`)
- State modifiers (`.btn:disabled`, `.btn:hover`, `.btn:focus`)

**Layout Class Structure:**

- Page-level layout (`.page`, `.page-header`, `.page-content`, `.page-sidebar`)
- Section components (`.section`, `.section-header`, `.section-body`)
- Grid systems (`.grid`, `.grid-auto-fill`, `.grid-responsive`)

### Component Integration

**React Component Updates:**

- Replace BEM class names with semantic component classes
- Use utility classes for simple styling needs (spacing, text, layout)
- Combine component classes with utility classes as needed
- Maintain existing functionality and visual appearance

**Example Transformation:**

```tsx
// Before
<article className="font-card">
  <h3 className="font-card__name">Font Name</h3>
  <select className="font-card__style-select">...</select>
</article>

// After
<article className="card">
  <h3 className="card-title">Font Name</h3>
  <select className="form-select">...</select>
</article>
```

### Error Handling

- No runtime errors expected (CSS changes only)
- Visual regression testing recommended
- Ensure all interactive states (hover, focus, disabled) are preserved

## Success Criteria

### Functionality

1. **Visual Consistency:**

   - All components maintain identical visual appearance after consolidation
   - All interactive states (hover, focus, active, disabled) work correctly
   - Responsive breakpoints maintained (FontPreview has mobile breakpoint)

2. **Code Quality:**

   - No component-specific CSS files remain in `src/components/`
   - All styles use semantic, reusable class names
   - CSS classes follow consistent naming convention
   - No duplicate styles across global stylesheets

3. **Maintainability:**

   - New components can reuse existing component classes
   - Design system is clearly established in global stylesheets
   - Easy to extend with new variants (e.g., `.btn-outline`, `.card-elevated`)

4. **Performance:**
   - No increase in CSS bundle size (should decrease due to deduplication)
   - All CSS custom properties from `variables.css` are utilized
   - No inline styles needed (except dynamic font styles)

### Testing Checklist

- [ ] FontCard renders correctly with new classes
- [ ] FontBrowser renders correctly with new classes
- [ ] FontPreview renders correctly with new classes
- [ ] FilterPanel renders correctly with new classes
- [ ] All button interactions work (hover, focus, click)
- [ ] All form controls work (inputs, selects, focus states)
- [ ] All responsive breakpoints work (FontPreview mobile layout)
- [ ] All hover states work (cards, buttons, file buttons)
- [ ] All focus states work (inputs, selects, buttons)
- [ ] Disabled states work (buttons, selects)
- [ ] Selected states work (FontPreview file buttons)
- [ ] Visual appearance matches original design

## Risk & Rollback

### Risks

1. **Visual Regression:**

   - Risk: Slight differences in spacing, colors, or layout after consolidation
   - Mitigation: Careful mapping of all styles, preserving all CSS custom property references
   - Rollback: Revert component CSS imports and class name changes

2. **Missing States:**

   - Risk: Some hover/focus/disabled states may be missed during consolidation
   - Mitigation: Systematic review of all interactive elements in original CSS files
   - Rollback: Add component-specific overrides if needed

3. **Naming Conflicts:**

   - Risk: New global class names might conflict with existing utilities
   - Mitigation: Review `utilities.css` before creating new classes, extend existing utilities where appropriate
   - Rollback: Use more specific class names or namespaces

4. **Component-Specific Edge Cases:**
   - Risk: Some styles may be truly component-specific and not generalizable
   - Mitigation: Keep truly component-specific styles as component-specific classes (but in global file)
   - Rollback: Allow component-specific overrides in global stylesheet with clear naming

### Rollback Plan

1. Restore component CSS files from git history
2. Revert component imports to include component CSS files
3. Revert class name changes in components
4. Remove new global stylesheet imports from `index.css`
5. Delete new global stylesheet files

## Notes

- The existing `.btn` and `.btn-primary` classes in `utilities.css` should be extended or consolidated with new component styles
- The existing `.card` class in `utilities.css` should be extended to support card sections (header, body, footer)
- Media queries in FontPreview.css (mobile breakpoint) should be preserved in layout.css
- Consider creating a `components/` subdirectory in `styles/` if components.css becomes too large (future consideration)
