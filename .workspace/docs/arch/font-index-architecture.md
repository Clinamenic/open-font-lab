# Font Index Architecture

**Last Updated**: 2025-11-05  
**Version**: 1.0.0

## Overview

The font index system uses a modular architecture to efficiently manage font metadata at scale. Instead of storing all fonts in a single monolithic JSON file, the system uses individual JSON files per font family with a lightweight manifest for discovery and filtering.

## Architecture Decision

### Problem Statement

As the font library grows from 6 fonts to hundreds or thousands, a single `font-index.json` file would:

- Become prohibitively large (4MB+ at 500 fonts)
- Cause slow initial load times (50-200ms parse time)
- Consume excessive memory (all fonts loaded simultaneously)
- Create maintenance challenges (large files, complex diffs)

### Solution

**Modular Architecture**:

- Individual JSON file per font family: `src/data/fonts/{font-id}.json`
- Lightweight manifest: `src/data/font-manifest.json` (minimal metadata only)
- Lazy loading: Full font data loaded on-demand when user selects a font

## File Structure

```
src/data/
├── font-manifest.json          # Lightweight manifest (all fonts, minimal data)
└── fonts/
    ├── avara.json             # Full FontRecord for Avara
    ├── barber-v2-0-1.json    # Full FontRecord for Barber Complete
    ├── danhda-v2-0-1.json    # Full FontRecord for DanhDa
    ├── westgate-v2-0-1.json  # Full FontRecord for Westgate
    ├── finesse-v2-0.json     # Full FontRecord for Finesse Flair
    └── patriot-v1-0-1.json   # Full FontRecord for Patriot
```

## Data Structures

### FontManifest

Lightweight manifest containing minimal metadata for browsing and filtering:

```typescript
interface FontManifest {
  version: string;
  lastUpdated: string;
  totalFonts: number;
  fonts: FontManifestEntry[];
}
```

**Usage**: Loaded on initial page load for font browsing and filtering.

### FontManifestEntry

Minimal font metadata (excludes full file arrays):

```typescript
interface FontManifestEntry {
  id: string;
  name: string;
  family: string;
  category: string;
  weights: number[];
  styles: string[];
  uploadedAt: string;
  indexedAt: string;
  previewUri?: string; // Optional preview thumbnail
}
```

**Size**: ~200 bytes per font (vs ~8KB for full FontRecord)

### FontRecord (Individual Files)

Complete font data stored in individual JSON files:

```typescript
interface FontRecord {
  id: string;
  name: string;
  family: string;
  category: string;
  files: FontFile[]; // Full file array with all variants
  weights: number[];
  styles: string[];
  bundleUri: string;
  bundleTxId: string;
  license: "OFL";
  uploadedAt: string;
  indexedAt: string;
  // ... additional metadata
}
```

**Size**: ~8KB per font (varies by number of variants)

## Loading Strategy

### Initial Load (Manifest)

1. Application starts
2. Load `font-manifest.json` (~1-2KB for 6 fonts, ~100KB for 500 fonts)
3. Parse manifest (fast, <5ms)
4. Display font cards with minimal metadata
5. User can browse, search, and filter immediately

### Lazy Load (Full Font Data)

1. User clicks on a font card
2. Dynamically import `fonts/{font-id}.json`
3. Load font files as needed for preview
4. Cache loaded font in memory

### Benefits

- **Fast initial load**: Only manifest loaded initially
- **Reduced memory**: Fonts loaded on-demand
- **Better caching**: Individual files cached separately
- **Parallel loading**: Multiple fonts can load simultaneously

## Implementation

### Font Loader Service

`src/services/font-loader-service.ts` provides:

- `loadManifest()`: Load font manifest
- `loadFont(fontId)`: Lazy load individual font with caching
- `loadFonts(fontIds[])`: Load multiple fonts in parallel
- `getCachedFont(fontId)`: Get from cache without loading
- `clearFontCache()`: Clear cache (testing/memory management)

### Component Integration

**FontBrowser Component**:

- Loads manifest on mount
- Displays `FontManifestEntry[]` for browsing
- Lazy loads full `FontRecord` when user clicks font

**FontCard Component**:

- Accepts `FontRecord | FontManifestEntry`
- Works with minimal data for display
- Full font data loaded when needed for preview

## Upload Workflow

When a new font is uploaded via `.workspace/scripts/upload-font-to-arweave.ts`:

1. Upload font bundle and individual files to Arweave
2. Create `FontRecord` with all metadata
3. Write individual font file: `src/data/fonts/{font-id}.json`
4. Update manifest: Add/update entry in `font-manifest.json`
5. Sort manifest entries alphabetically

**No monolithic index update required** - changes are isolated to individual files.

## Migration

Migration from monolithic `font-index.json` to modular structure:

**Script**: `.workspace/scripts/migrate-font-index.ts`

**Process**:

1. Read existing `font-index.json`
2. Create `src/data/fonts/` directory
3. Extract each font to individual JSON file
4. Generate `font-manifest.json` with minimal entries
5. Backup original file to `.workspace/backups/`

**Usage**:

```bash
# Dry-run (preview changes)
tsx .workspace/scripts/migrate-font-index.ts --dry-run

# Execute migration
tsx .workspace/scripts/migrate-font-index.ts
```

## Performance Characteristics

### Current (6 fonts)

- **Manifest size**: ~1.5KB
- **Parse time**: <1ms
- **Individual font files**: ~8KB each
- **Total data**: ~50KB

### Projected (500 fonts)

- **Manifest size**: ~100KB
- **Parse time**: <5ms
- **Individual font files**: ~8KB each (average)
- **Total data**: ~4MB (but only manifest loaded initially)

### Benefits at Scale

- **Initial load**: ~100KB manifest vs ~4MB monolithic file (40x smaller)
- **Parse time**: <5ms vs 50-200ms (10-40x faster)
- **Memory**: Only selected fonts loaded vs all fonts (dramatic reduction)
- **Caching**: Individual files cached separately (better hit rates)

## Backward Compatibility

- `FontIndex` interface marked as `@deprecated` but maintained
- Legacy `font-index.json` file preserved (not deleted)
- Migration script creates backup before changes
- Components support both formats during transition

## Future Enhancements

### Potential Improvements

1. **Preview Thumbnails**: Add `previewUri` to manifest entries for visual previews
2. **Incremental Loading**: Load fonts as user scrolls (virtual scrolling)
3. **Preloading**: Preload likely-to-be-selected fonts (e.g., popular fonts)
4. **Compression**: Use Brotli/Gzip for JSON files in production
5. **CDN Optimization**: Serve individual font files from CDN with edge caching

### Scalability Considerations

- **100 fonts**: Current architecture handles easily
- **500 fonts**: Architecture scales well, manifest remains small
- **1000+ fonts**: May want pagination or search indexing for manifest
- **10,000+ fonts**: Consider database or search service for discovery

## Related Documentation

- **Planning Document**: `.workspace/docs/temp/2025-11-05-font-index-modular-architecture.md`
- **Type Definitions**: `src/types/font.ts`
- **Font Loader Service**: `src/services/font-loader-service.ts`
- **Migration Script**: `.workspace/scripts/migrate-font-index.ts`
- **Upload Script**: `.workspace/scripts/upload-font-to-arweave.ts`

## References

- Web search results on managing large JSON files
- Best practices for modular data architecture
- Performance optimization for web applications
