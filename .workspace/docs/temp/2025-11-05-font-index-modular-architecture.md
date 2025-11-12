---
title: Font Index Modular Architecture Migration
created: 2025-11-05T01:10:59Z
description: Analysis and implementation plan for migrating from monolithic font-index.json to individual JSON files per font family for improved performance and scalability
---

## Executive Summary

**Decision**: Migrate from a single `font-index.json` file to individual JSON files per font family (`src/data/fonts/{font-id}.json`), with a lightweight manifest file (`font-manifest.json`) for discovery and filtering.

**Rationale**:

- Performance: Smaller files load and parse faster, reducing initial bundle size and memory consumption
- Scalability: Supports hundreds/thousands of fonts without performance degradation
- Maintainability: Easier to update individual fonts without affecting others
- Developer Experience: Faster iteration during font upload/indexing

**Current State**: Single `font-index.json` (992 lines, 6 fonts) loaded synchronously via dynamic import
**Target State**: Modular structure with individual font files + lightweight manifest

## Baseline Knowledge

### Current Architecture

**File Structure**:

- `src/data/font-index.json` - Single monolithic file containing all font records
- `src/types/font.ts` - Type definitions for `FontRecord`, `FontFile`, `FontIndex`

**Usage Patterns**:

- `src/components/FontBrowser.tsx` (line 22-31): Synchronously imports entire index via dynamic import
- `.workspace/scripts/upload-font-to-arweave.ts` (line 509-537): Writes/updates single JSON file during font upload
- All fonts loaded into memory at once for filtering/searching

**Current Data Structure**:

```typescript
interface FontIndex {
  version: string;
  lastUpdated: string;
  totalFonts: number;
  fonts: FontRecord[]; // All fonts in single array
}
```

**Performance Characteristics** (at 6 fonts):

- File size: ~50KB (estimated at 992 lines)
- Parse time: <10ms (negligible)
- Memory footprint: Minimal

**Projected at Scale** (at 500 fonts):

- Estimated file size: ~4MB+ (assuming ~150 lines per font)
- Parse time: 50-200ms (blocking)
- Memory footprint: Significant (all fonts in memory simultaneously)
- Bundle size: Increases with every font addition

### Web Research Findings

**Best Practices for Large JSON Data**:

1. **Modular Architecture**: Individual files per entity enable lazy loading and reduce initial parse time
2. **Async Loading**: Load data asynchronously only when needed
3. **Compression**: Smaller files compress better (Gzip/Brotli)
4. **Streaming/Pagination**: For very large datasets, process in chunks

**Performance Benefits**:

- Faster initial load: Only manifest loaded initially
- Reduced memory: Font data loaded on-demand
- Better caching: Individual files cached separately
- Parallel loading: Multiple fonts can load simultaneously

**Maintainability Benefits**:

- Isolated updates: Changes to one font don't affect others
- Easier debugging: Smaller files easier to inspect
- Version control: Smaller diffs for individual font changes

## Type Definitions

### New Types

```typescript
// src/types/font.ts

/**
 * Lightweight manifest for font discovery and filtering
 * Contains only metadata needed for browsing/searching
 */
export interface FontManifest {
  version: string;
  lastUpdated: string;
  totalFonts: number;
  fonts: FontManifestEntry[]; // Minimal font metadata
}

/**
 * Minimal font entry for manifest (browsing/searching only)
 * Excludes full file arrays and detailed metadata
 */
export interface FontManifestEntry {
  id: string;
  name: string;
  family: string;
  category: string;
  weights: number[]; // Available weights
  styles: string[]; // Available styles
  uploadedAt: string;
  indexedAt: string;
  // Optional: Add preview thumbnail URI if available
  previewUri?: string;
}

// Existing FontRecord remains unchanged - used for individual font files
// Existing FontIndex interface deprecated (backward compatibility maintained)
```

### File Structure

```
src/data/
├── font-manifest.json          # Lightweight manifest (all fonts, minimal data)
└── fonts/
    ├── avara.json              # Full FontRecord for Avara
    ├── barber-v2-0-1.json     # Full FontRecord for Barber Complete
    ├── danhda-v2-0-1.json     # Full FontRecord for DanhDa
    └── ...                     # One file per font family
```

### Manifest Structure

```json
{
  "version": "1.0.0",
  "lastUpdated": "2025-11-05T01:08:28.592Z",
  "totalFonts": 6,
  "fonts": [
    {
      "id": "avara",
      "name": "Avara",
      "family": "Avara",
      "category": "sans-serif",
      "weights": [400, 700, 900],
      "styles": ["normal", "italic"],
      "uploadedAt": "2025-11-05T00:35:01.075Z",
      "indexedAt": "2025-11-05T00:35:01.076Z"
    }
    // ... other minimal entries
  ]
}
```

### Individual Font File Structure

```json
{
  "id": "avara",
  "name": "Avara",
  "family": "Avara",
  "category": "sans-serif",
  "files": [
    /* full file array */
  ],
  "weights": [400, 700, 900],
  "styles": ["normal", "italic"],
  "bundleUri": "...",
  "bundleTxId": "...",
  "license": "OFL",
  "uploadedAt": "...",
  "indexedAt": "..."
}
```

## Implementation Order

### Phase 1: Type System Updates (Dependencies: None)

**Files to Modify**:

- `src/types/font.ts`

**Changes**:

1. Add `FontManifest` interface
2. Add `FontManifestEntry` interface
3. Mark `FontIndex` as deprecated (maintain for backward compatibility)
4. Add utility type for converting `FontRecord` to `FontManifestEntry`

**Validation**:

- TypeScript compiles without errors
- All existing types remain compatible

### Phase 2: Data Migration Script (Dependencies: Phase 1)

**New File**: `.workspace/scripts/migrate-font-index.ts`

**Functionality**:

1. Read existing `font-index.json`
2. Create `src/data/fonts/` directory
3. Extract each font record to individual JSON file (`{font-id}.json`)
4. Generate `font-manifest.json` with minimal entries
5. Validate all files are created correctly
6. Backup original `font-index.json` to `.workspace/backups/`

**Features**:

- Dry-run mode (preview changes without writing)
- Rollback capability (restore from backup)
- Validation: Ensure all fonts migrated, no data loss
- Progress reporting

**Error Handling**:

- Handle missing directory creation
- Validate JSON structure before writing
- Verify file system permissions

### Phase 3: Update Upload Script (Dependencies: Phase 2)

**File to Modify**: `.workspace/scripts/upload-font-to-arweave.ts`

**Changes**:

1. Update Step 8 (line 509-537): Write individual font file instead of appending to index
2. Update manifest generation: Read existing manifest, append new entry, write updated manifest
3. Maintain backward compatibility: Option to write to old format if needed

**New Logic**:

```typescript
// Write individual font file
const fontFilePath = path.join(FONTS_DIR, `${fontId}.json`);
fs.writeFileSync(fontFilePath, JSON.stringify(fontRecord, null, 2));

// Update manifest
const manifest = loadManifest();
const manifestEntry = {
  id: fontRecord.id,
  name: fontRecord.name,
  family: fontRecord.family,
  category: fontRecord.category,
  weights: fontRecord.weights,
  styles: fontRecord.styles,
  uploadedAt: fontRecord.uploadedAt,
  indexedAt: fontRecord.indexedAt,
};
// Add or update entry
const existingIndex = manifest.fonts.findIndex((f) => f.id === fontId);
if (existingIndex >= 0) {
  manifest.fonts[existingIndex] = manifestEntry;
} else {
  manifest.fonts.push(manifestEntry);
}
manifest.totalFonts = manifest.fonts.length;
manifest.lastUpdated = new Date().toISOString();
fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
```

**Validation**:

- Upload script creates individual font file
- Manifest updated correctly
- Existing fonts remain accessible

### Phase 4: Font Loading Service (Dependencies: Phase 1, Phase 2)

**New File**: `src/services/font-loader-service.ts`

**Functionality**:

1. `loadManifest()`: Load `font-manifest.json` for browsing
2. `loadFont(fontId: string)`: Dynamically load individual font file
3. `loadFonts(fontIds: string[])`: Load multiple fonts in parallel
4. `getFontById(fontId: string)`: Get font from cache or load

**Implementation**:

```typescript
// Lazy loading with caching
const fontCache = new Map<string, FontRecord>();

export async function loadFont(fontId: string): Promise<FontRecord> {
  if (fontCache.has(fontId)) {
    return fontCache.get(fontId)!;
  }

  const module = await import(`../data/fonts/${fontId}.json`);
  const font = module.default as FontRecord;
  fontCache.set(fontId, font);
  return font;
}

export async function loadManifest(): Promise<FontManifest> {
  const module = await import("../data/font-manifest.json");
  return module.default as FontManifest;
}
```

**Error Handling**:

- Handle missing font files gracefully
- Cache failures to prevent repeated failed imports
- Provide fallback to old format if needed

### Phase 5: Update FontBrowser Component (Dependencies: Phase 4)

**File to Modify**: `src/components/FontBrowser.tsx`

**Changes**:

1. Replace `import('../data/font-index.json')` with `loadManifest()`
2. Update state: Store `FontManifestEntry[]` instead of `FontRecord[]`
3. Lazy load full `FontRecord` when user clicks font card (for preview)
4. Update `FontCard` to work with `FontManifestEntry` (may need modification)

**Before**:

```typescript
React.useEffect(() => {
  import("../data/font-index.json").then((module: any) => {
    const data = module.default as FontIndex;
    setFonts(data.fonts || []);
  });
}, []);
```

**After**:

```typescript
React.useEffect(() => {
  loadManifest()
    .then((manifest) => {
      setFonts(manifest.fonts || []);
    })
    .catch((error) => {
      console.error("Failed to load font manifest:", error);
      setFonts([]);
    });
}, []);

// Lazy load full font when needed
const handleFontClick = async (fontEntry: FontManifestEntry) => {
  const fullFont = await loadFont(fontEntry.id);
  onFontSelect?.(fullFont);
};
```

**Performance Considerations**:

- Manifest loads quickly (small file)
- Full font data loaded only when user interacts
- Caching prevents redundant loads

### Phase 6: Update FontPreview Component (Dependencies: Phase 4)

**File to Modify**: `src/components/FontPreview.tsx`

**Changes**:

1. Ensure component accepts `FontRecord` (already does)
2. Verify no direct dependency on `font-index.json`

**Validation**:

- Component works with lazy-loaded fonts
- No breaking changes to existing functionality

### Phase 7: Migration Execution (Dependencies: Phase 2-6)

**Steps**:

1. Run migration script in dry-run mode
2. Review generated files
3. Execute migration
4. Verify all fonts accessible
5. Test upload script with new format
6. Update documentation

**Rollback Plan**:

- Keep backup of original `font-index.json`
- Migration script includes rollback functionality
- Maintain backward compatibility during transition

## Integration Points

### Build System Integration

**Vite Configuration**:

- Ensure dynamic imports work correctly
- Verify JSON files are included in build
- Test that `import()` statements resolve correctly at runtime

**Potential Issues**:

- Dynamic imports may require path resolution configuration
- Build-time optimization may need adjustment for many small files

**Solution**:

- Use explicit paths: `import('../data/fonts/${fontId}.json')`
- Configure Vite to handle dynamic imports
- Test in production build

### Type Safety

**Import Types**:

```typescript
// May need to add type declarations for JSON imports
declare module "*.json" {
  const value: any;
  export default value;
}
```

### Error Handling

**Missing Font Files**:

- Graceful degradation: Show error message, allow user to continue browsing
- Log errors for debugging
- Consider retry mechanism for transient failures

**Manifest Loading Failure**:

- Fallback to empty state
- Show user-friendly error message
- Provide refresh option

### Caching Strategy

**Browser Caching**:

- Individual font files cached separately
- Manifest cached separately
- Cache invalidation: Update `lastUpdated` timestamp

**Application Caching**:

- In-memory cache for loaded fonts (Map)
- Cache size limit: Prevent memory bloat
- LRU eviction for large font libraries

## Success Criteria

### Functional Requirements

- [ ] All existing fonts remain accessible after migration
- [ ] Font browsing works with manifest (faster initial load)
- [ ] Individual fonts load on-demand when selected
- [ ] Upload script creates individual files and updates manifest
- [ ] No breaking changes to existing UI/UX

### Performance Requirements

- [ ] Initial page load time reduced (manifest vs. full index)
- [ ] Font selection responsiveness maintained or improved
- [ ] Memory usage optimized (fonts loaded on-demand)
- [ ] Bundle size reduced for initial load

### Quality Requirements

- [ ] Type safety maintained throughout
- [ ] Error handling graceful and user-friendly
- [ ] Migration script includes dry-run and rollback
- [ ] Documentation updated

### Scalability Requirements

- [ ] Architecture supports 100+ fonts without performance degradation
- [ ] Architecture supports 1000+ fonts with acceptable performance
- [ ] File organization remains manageable at scale

### Testing Requirements

- [ ] Migration script tested with current 6 fonts
- [ ] Upload script tested with new format
- [ ] FontBrowser component tested with manifest
- [ ] FontPreview component tested with lazy-loaded fonts
- [ ] Error scenarios tested (missing files, invalid JSON)

## Risk & Rollback

### Risks

1. **Dynamic Import Failures**: Vite/build system may not handle dynamic JSON imports correctly

   - **Mitigation**: Test thoroughly in dev and production builds, use explicit paths
   - **Rollback**: Maintain old `font-index.json` as fallback

2. **Path Resolution Issues**: Dynamic imports with template strings may fail

   - **Mitigation**: Use explicit import paths or configure path aliases
   - **Rollback**: Revert to static import of monolithic file

3. **Migration Data Loss**: Font data corrupted or lost during migration

   - **Mitigation**: Comprehensive validation, backup before migration
   - **Rollback**: Restore from backup, re-run migration after fixes

4. **Performance Regression**: Lazy loading may feel slower for users

   - **Mitigation**: Implement preloading for likely-to-be-selected fonts
   - **Rollback**: Option to load all fonts upfront if needed

5. **Developer Experience**: More complex file structure
   - **Mitigation**: Clear documentation, helper scripts
   - **Rollback**: N/A (architectural improvement)

### Rollback Strategy

1. **Immediate Rollback**: Restore `font-index.json` from backup
2. **Code Rollback**: Revert component changes to use old format
3. **Partial Rollback**: Support both formats during transition period

### Backward Compatibility

- Maintain `FontIndex` type for compatibility
- Support reading old format during transition
- Provide migration path for existing deployments

## Migration Timeline

**Estimated Duration**: 2-3 hours

1. **Phase 1-2** (30 min): Type updates + migration script
2. **Phase 3** (20 min): Upload script update
3. **Phase 4** (30 min): Font loading service
4. **Phase 5-6** (30 min): Component updates
5. **Phase 7** (30 min): Testing and validation
6. **Documentation** (20 min): Update docs

## References

- Web search results: Best practices for managing large JSON datasets
- Current implementation: `src/components/FontBrowser.tsx`, `.workspace/scripts/upload-font-to-arweave.ts`
- Type definitions: `src/types/font.ts`
- Planning doc standard: `.cursor/rules/006_planning_doc.mdc`
