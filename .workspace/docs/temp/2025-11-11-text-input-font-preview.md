# Text Input Font Preview Feature

**Created:** 2025-11-11T17:07:26Z  
**Status:** Implemented  
**Scope:** Add text input to page-controls section and update font cards to display custom text preview

## Overview

Implement a text input feature that allows users to type custom text in the page-controls section. Font cards will update in real-time to display this text using their respective fonts. Additionally, update the font card format to display the font name in the system font (not the preview font) in the card title, and use the font name as default placeholder text in the card body (which gets replaced when user types custom text).

## Baseline Knowledge

### Current Implementation

**FontBrowser Component** (`src/components/FontBrowser.tsx`):

- Contains `page-controls` section with search input and FilterPanel
- Manages font filtering state (searchQuery, selectedTags, tagFilterMode)
- Renders FontCard components in a grid layout
- Currently no text input for sample text

**FontCard Component** (`src/components/FontCard.tsx`):

- Displays font name in `card-title` using the font's own family (line 107-116)
- Displays hardcoded sample text "The quick brown fox jumps over the lazy dog" in `card-body` (line 117-127)
- Card title currently uses `fontFamily: fullFont.family` (line 110)
- Card body uses `fontFamily: fullFont.family` with selected weight/style (line 120-122)
- Receives `font` prop (FontRecord | FontManifestEntry) and optional `onClick` handler

**CSS Variables** (`src/styles/variables.css`):

- System font variable: `--font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif` (line 41)
- Card styles defined in `src/styles/components.css`

**Layout Structure** (`src/styles/layout.css`):

- `.page-controls` section with padding and background (line 62-66)
- Currently contains search input and FilterPanel

### Key Dependencies

**React State Management:**

- FontBrowser uses `useState` for search and filter state
- FontCard receives props but doesn't manage sample text state
- Need to lift sample text state to FontBrowser level

**Component Props:**

- FontCard needs new prop: `sampleText?: string`
- When `sampleText` is empty/undefined, display font name as placeholder
- When `sampleText` has value, display that text

**CSS Styling:**

- Card title should use `fontFamily: var(--font-sans)` instead of font's family
- Card body continues using font's family for preview
- Need to ensure proper fallback if system font variable not available

## Type Definitions

### No New Types Required

No new TypeScript interfaces needed. Existing types are sufficient:

- `FontCardProps` interface will be extended with optional `sampleText?: string` prop
- FontBrowser state will use `string` type for sample text

### Props Interface Updates

**FontCardProps** (in `src/components/FontCard.tsx`):

```typescript
interface FontCardProps {
  font: FontRecord | FontManifestEntry;
  onClick?: () => void;
  sampleText?: string; // NEW: Optional sample text to display
}
```

## Implementation Order

### Step 1: Add Sample Text State to FontBrowser

**File:** `src/components/FontBrowser.tsx`

- Add `const [sampleText, setSampleText] = useState<string>('');` to component state
- This state will be shared across all FontCard instances

### Step 2: Add Textarea to Page Controls

**File:** `src/components/FontBrowser.tsx`

- Add new `<textarea>` field in `page-controls` section
- Place after search input, before FilterPanel (layout fine-tuning later)
- Use appropriate form classes for consistency
- Bind to `sampleText` state with `onChange` handler
- Add appropriate label and placeholder text

### Step 3: Update FontCard Props Interface

**File:** `src/components/FontCard.tsx`

- Add `sampleText?: string` to `FontCardProps` interface
- Make it optional to support backward compatibility

### Step 4: Update FontCard Title Styling

**File:** `src/components/FontCard.tsx`

- Change `card-title` inline style to use `fontFamily: 'var(--font-sans)'` instead of `fullFont.family`
- Remove `fontWeight` and `fontStyle` from title (use system font defaults)
- Keep font name text content unchanged: `{fullFont.name}`

### Step 5: Update FontCard Body Logic

**File:** `src/components/FontCard.tsx`

- Remove hardcoded "The quick brown fox jumps over the lazy dog" text
- Implement conditional rendering:
  - If `sampleText` is provided and non-empty: display `sampleText`
  - If `sampleText` is empty/undefined: display `fullFont.name` (each card shows its own font name)
- Keep existing font styling (family, weight, style) for card body

### Step 6: Pass Sample Text to FontCard

**File:** `src/components/FontBrowser.tsx`

- Update FontCard rendering in grid to pass `sampleText={sampleText}` prop
- Ensure all FontCard instances receive the same sample text value

### Step 7: Update Loading State FontCard

**File:** `src/components/FontCard.tsx`

- Update loading state card (lines 78-98) to also use system font for title
- Update loading state card body to show font name or sample text if provided
- Ensure consistency with loaded state styling

## Integration Points

### State Management

- Sample text state lives in FontBrowser component
- All FontCard instances receive the same sample text value
- State persists during font filtering/search operations
- State resets when component unmounts (expected React behavior)

### User Experience Flow

1. User sees font cards with font names displayed in card body (using each font)
2. User types text in page-controls input
3. All visible font cards update in real-time to show user's text
4. User can clear input to return to font name display
5. Font name in card title always uses system font for readability

### Error Handling

- If `sampleText` prop is undefined, default to font name (graceful fallback)
- If font name is missing, fallback to empty string (shouldn't happen in practice)
- System font variable fallback handled by CSS (browser defaults)

### Performance Considerations

- Text input updates trigger re-render of all visible FontCard components
- React's reconciliation should handle this efficiently
- No additional memoization needed for initial implementation
- Consider `React.memo` on FontCard if performance issues arise (future optimization)

## Success Criteria

### Functionality

- [ ] Textarea appears in page-controls section with appropriate styling
- [ ] Typing in textarea updates all font cards in real-time
- [ ] Font card titles display font name using system font (`var(--font-sans)`)
- [ ] Font card bodies display custom text when provided
- [ ] Font card bodies display their own font name when textarea is empty
- [ ] Hardcoded "The quick brown fox jumps over the lazy dog" text is removed
- [ ] Loading state cards also use system font for title
- [ ] Sample text works correctly during filtering/search operations (no persistence needed)

### Visual Design

- [ ] Card title uses system font and is clearly readable
- [ ] Card body uses preview font and displays text correctly
- [ ] Textarea is properly positioned in page-controls
- [ ] Textarea styling matches existing form controls
- [ ] Layout remains responsive and accessible

### Code Quality

- [ ] TypeScript types are properly defined
- [ ] No console errors or warnings
- [ ] Code follows existing patterns and conventions
- [ ] Props are properly typed and documented
- [ ] Component remains backward compatible (optional props)

## Risk & Rollback

### Risks

1. **Performance**: Updating all cards on every keystroke could cause lag with many fonts

   - **Mitigation**: React's reconciliation is efficient; monitor performance
   - **Future**: Consider debouncing if needed

2. **State Management**: Sample text state might need to be lifted higher if used elsewhere

   - **Mitigation**: Current approach (FontBrowser state) is appropriate for current scope
   - **Future**: Consider Context API if needed across components

3. **Accessibility**: Text input needs proper labeling

   - **Mitigation**: Add appropriate label and aria-label attributes

4. **CSS Variable Fallback**: System font variable might not be available in all contexts
   - **Mitigation**: CSS provides fallback chain; test across browsers

### Rollback Plan

- Revert FontCard changes to previous version (restore hardcoded sample text)
- Remove sample text state and textarea from FontBrowser
- Restore original card title styling (using font's family)
- All changes are isolated to two component files, making rollback straightforward

## Clarifications Received

### User Requirements

1. **Input Type**: Multi-line `<textarea>` (not single-line input)
2. **Default Text**: Each font card's dynamic text defaults to that specific font's name (not uniform default)
3. **Card Structure**: Card title uses system font and is positioned above card-body (already the case)
4. **Layout**: Page-controls layout will be fine-tuned later (reasonable placement acceptable for now)
5. **Persistence**: No persistence needed - state can be local to FontBrowser component

### Implementation Notes

- Textarea will be added to page-controls section
- When `sampleText` is empty, each FontCard displays its own `fullFont.name` in the card body
- When `sampleText` has value, all FontCard instances display that same text
- Card title always uses system font (`var(--font-sans)`) for readability
- State management is simple - no persistence or cross-component sharing needed
