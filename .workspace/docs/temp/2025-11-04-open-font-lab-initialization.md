# Open Font Lab Project Initialization Plan

**Created:** 2025-11-04T01:16:34Z  
**Status:** Planning Phase - Awaiting Approval  
**Target:** Rule 005a project initialization for @open-font-lab/

## Project Overview

Open Font Lab is a lightweight client-side web application that enables users to:

- Browse and test hundreds of OFL (SIL Open Font License) licensed fonts
- Download fonts directly from the application
- Generate CSS snippets for easy font integration
- Access all font assets stored permanently on Arweave

## Baseline Knowledge

### Current Project State

- **Template Status**: Based on starter-sawa template with placeholder variables
- **Technology Stack**: React 18 + TypeScript + Vite
- **Architecture**: Client-side web application
- **Deployment Target**: Arweave permaweb
- **Styling**: Raw CSS with semantic styling approach

### Key Requirements

1. **DOAP.json Configuration**: Populate with author information from @lattelier/ reference
2. **Font Storage**: Upload hundreds of OFL-licensed font files to Arweave
3. **URI Tracking**: Maintain mapping of font names and individual font files (weight/style variants) to Arweave URIs
4. **Bundle Preservation**: Preserve original zip bundles (license files, readmes, etc.) while providing individual font file access
5. **Lightweight App**: Minimal client-side application for font browsing and testing
6. **Dev Upload Tool**: Upload script in `.workspace/scripts/` for development environment (not part of app)
7. **OFL Documentation**: Include official OFL license documentation in application

## Research Findings

### Arweave Integration for Font Storage

Based on research into Arweave best practices for file storage and organization:

#### 1. File Upload Strategy

- **Arweave Transactions**: Each file upload creates a unique transaction ID (TX ID)
- **URI Format**: `https://arweave.net/<transaction-id>`
- **Tagging System**: Use Arweave tags for metadata (Content-Type, App-Name, Font-Name, etc.)
- **Cost Considerations**: One-time fee per upload based on data size and network rates

#### 2. Manifest System for Bundles

- **Arweave Manifests**: Logical groupings of content using manifest files
- **Bundle Preservation**: Upload entire zip bundles to preserve all files (fonts, licenses, readmes)
- **File Reference**: Use manifests to reference individual files within bundles by friendly names
- **Structure Preservation**: Maintains original file structure for easy access

#### 3. Data Organization

- **Transaction Tags**: Embed metadata in transaction tags for discoverability
- **GraphQL API**: Query Arweave transactions using GraphQL based on tags
- **Indexing Strategy**: Maintain local index/mapping of fonts to Arweave URIs

### Recommended Storage Architecture

**Approach**: Upload both bundle and individual font files for optimal access

```
Font Upload Structure:
├── Original Zip Bundles (preserves all files)
│   └── font-name.zip → Arweave TX ID (contains OTF/TTF/WOFF, README, LICENSE)
├── Individual Font Files (for direct CSS access)
│   ├── font-name-regular-400.woff2 → Arweave TX ID
│   ├── font-name-bold-700.woff2 → Arweave TX ID
│   ├── font-name-italic-400.woff2 → Arweave TX ID
│   └── ... (one TX ID per weight/style combination)
└── Font Index (bundled with app)
    └── font-index.json → Contains all font metadata and Arweave URIs
```

**Rationale**:

- Bundle preserves original structure and license files
- Individual files enable direct CSS @font-face generation per weight/style
- Index bundled with app for fast initial load

## Implementation Plan

### Phase 1: Project Metadata Configuration

#### 1.1 DOAP.json Population

**Author Information** (from @lattelier/ reference):

```json
"author": {
  "@type": "Person",
  "name": "Spencer Saar Cavanaugh",
  "email": "ssc@clinamenic.com",
  "url": "https://www.clinamenic.com"
},
"maintainer": {
  "@type": "Person",
  "name": "Spencer Saar Cavanaugh",
  "email": "ssc@clinamenic.com"
},
"publisher": {
  "@type": "Organization",
  "name": "Clinamenic LLC",
  "url": "https://www.clinamenic.com"
}
```

**Project-Specific Fields**:

- `name`: "Open Font Lab"
- `description`: "Client-side web application for testing, downloading, and obtaining CSS snippets for hundreds of OFL licensed fonts"
- `keywords`: ["fonts", "typography", "OFL", "open-font-license", "web-fonts", "css", "arweave"]
- `featureList`: [
  "Browse hundreds of OFL licensed fonts",
  "Test fonts with customizable preview text",
  "Download fonts directly from Arweave",
  "Generate CSS snippets for easy integration",
  "100% client-side operation",
  "Permanent font storage on Arweave"
  ]
- `relatedProjects`: [] (omit as requested)

**Action Items**:

1. Replace `{{PLACEHOLDER}}` variables in `doap.json` with actual project information
2. Copy author/maintainer/publisher information from @lattelier/ doap.json
3. Set initial version to `0.1.0`
4. Configure repository URLs and homepage
5. Omit `relatedProjects` field entirely

### Phase 2: Font Storage Architecture

#### 2.1 Font Data Structure

**TypeScript Interface**:

```typescript
interface FontFile {
  weight: number; // Font weight (100-900)
  style: string; // Font style ("normal" or "italic")
  format: string; // File format ("woff2", "woff", "ttf", "otf")
  uri: string; // Arweave URI for this specific font file
  txId: string; // Arweave transaction ID
  fileName: string; // Original filename
}

interface FontRecord {
  id: string; // Unique identifier (e.g., "roboto", "open-sans")
  name: string; // Display name (e.g., "Roboto")
  family: string; // Font family name for CSS
  category: string; // Category (e.g., "sans-serif", "serif", "monospace")

  // Font files - one per weight/style combination
  files: FontFile[]; // All available font file variants

  // Derived for convenience
  weights: number[]; // Available weights (e.g., [400, 700])
  styles: string[]; // Available styles (e.g., ["normal", "italic"])

  // Arweave Storage
  bundleUri: string; // Arweave URI for original zip bundle
  bundleTxId: string; // Arweave transaction ID for bundle

  // Metadata
  license: "OFL"; // Always OFL for this project
  licenseUri?: string; // URI to license file within bundle (for download)
  readmeUri?: string; // URI to readme file within bundle (for download)
  description?: string; // Font description
  designer?: string; // Font designer/creator
  source?: string; // Original source (e.g., Google Fonts, Font Squirrel)

  // Timestamps
  uploadedAt: string; // ISO timestamp
  indexedAt: string; // ISO timestamp
}
```

**Key Design Decisions**:

- Each weight/style combination has its own Arweave URI for direct CSS access
- Bundle URI preserved for downloading complete font package
- Files array contains all variants for easy filtering and CSS generation

#### 2.2 Font Index Storage

**Location**: `src/data/font-index.json` or external JSON file

**Structure**:

```json
{
  "version": "1.0.0",
  "lastUpdated": "2025-01-27T00:00:00Z",
  "totalFonts": 0,
  "fonts": [
    {
      "id": "roboto",
      "name": "Roboto",
      "family": "Roboto",
      "category": "sans-serif",
      "weights": [100, 300, 400, 500, 700, 900],
      "styles": ["normal", "italic"],
      "bundleUri": "https://arweave.net/abc123...",
      "bundleTxId": "abc123...",
      "license": "OFL",
      "uploadedAt": "2025-01-27T00:00:00Z",
      "indexedAt": "2025-01-27T00:00:00Z"
    }
  ]
}
```

**Considerations**:

- Start with empty array, populate as fonts are uploaded
- Consider splitting into multiple files if index becomes too large (>1MB)
- Version the index format for future migrations

#### 2.3 Arweave Upload Strategy

**Upload Script Location**: `.workspace/scripts/upload-font-to-arweave.sh` (or `.ts`)

**Recommended Workflow for Adding Fonts**:

**Step 1: Obtain Font Zip Bundle**

- Download zip file from font source (Google Fonts, Font Squirrel, GitHub, etc.)
- Ensure zip contains:
  - Font files (OTF/TTF/WOFF/WOFF2)
  - License file (OFL.txt, LICENSE.txt, etc.)
  - Readme/documentation (README.txt, FONTLOG.txt, etc.)
- Place zip file in a working directory (e.g., `.workspace/temp/fonts/`)

**Step 2: Run Upload Script**

```bash
.workspace/scripts/upload-font-to-arweave.sh path/to/font-bundle.zip
```

**Step 3: Script Processing** (automated):

1. **Extract Bundle**: Unzip to temporary directory
2. **Identify Files**:
   - Find all font files (OTF, TTF, WOFF, WOFF2)
   - Find license file (OFL.txt, LICENSE.txt, etc.)
   - Find readme file (README.txt, FONTLOG.txt, etc.)
3. **Parse Font Files**:
   - For each font file, extract:
     - Font family name
     - Font weight (100-900)
     - Font style (normal/italic)
     - Format (woff2/woff/ttf/otf)
   - Use font parsing library (fontkit/opentype.js) if needed
4. **Upload Bundle to Arweave**:
   - Upload original zip bundle
   - Tag with: `Content-Type: application/zip`, `App-Name: OpenFontLab`, `Font-Name: [font-name]`, `Font-Family: [font-family]`, `License: OFL`, `Type: FontBundle`
   - Record transaction ID and URI
5. **Upload Individual Font Files**:
   - For each font file (weight/style combination):
     - Upload to Arweave
     - Tag with: `Content-Type: font/woff2` (or appropriate type), `App-Name: OpenFontLab`, `Font-Name: [font-name]`, `Font-Family: [font-family]`, `Font-Weight: [weight]`, `Font-Style: [style]`, `License: OFL`, `Type: FontFile`
     - Record transaction ID and URI
6. **Create Font Record**:
   - Build FontRecord with all file URIs and metadata
   - Extract/derive font category (sans-serif/serif/monospace)
   - Collect available weights and styles
7. **Update Font Index**:
   - Append new font record to `src/data/font-index.json`
   - Update `totalFonts` count and `lastUpdated` timestamp
8. **Cleanup**:
   - Remove temporary extraction directory
   - Output summary of uploads

**Step 4: Review and Commit**

- Review updated `src/data/font-index.json`
- Verify all files uploaded correctly
- Commit index update to repository

**Upload Tools**:

- **arkb CLI**: Command-line tool for Arweave uploads (already in project)
- **Node.js Script**: Use arkb programmatically or Turbo SDK for batch uploads
- **Font Parsing**: Use libraries like `fontkit` or `opentype.js` to extract font metadata

**Font Bundle Sources**:

- **Google Fonts**: Download zip from font family page
- **Font Squirrel**: OFL fonts available as zip downloads
- **GitHub**: Many OFL font projects release zip bundles
- **Direct Downloads**: Font foundries often provide zip bundles for OFL fonts

**Cost Estimation**:

- Average font bundle: ~500KB - 2MB
- Individual font files: ~50-200KB each (varies by weight/style count)
- Total per font: Bundle + 4-12 individual files = ~1-4MB total
- Arweave cost: ~$0.01-0.05 per MB (varies with network)
- 100 fonts: ~$10-20 (one-time cost, includes bundle + individual files)
- 500 fonts: ~$50-100 (one-time cost)

**Note**: Uploading both bundle and individual files increases cost but provides:

- Direct CSS access (no client-side extraction needed)
- Better user experience (load only needed weights/styles)
- Preserved bundle for complete downloads

### Phase 3: Application Architecture

#### 3.1 Core Application Structure

```
src/
├── components/
│   ├── FontBrowser.tsx          # Main font browsing interface
│   ├── FontCard.tsx             # Individual font preview card
│   ├── FontPreview.tsx          # Font testing/preview component
│   ├── FontDownload.tsx         # Download interface
│   ├── CSSSnippet.tsx           # CSS snippet generator
│   └── FilterPanel.tsx          # Category/weight/style filters
├── data/
│   └── font-index.json          # Font registry (loaded at runtime)
├── services/
│   ├── font-loader.ts           # Font loading from Arweave
│   ├── arweave-client.ts        # Arweave API client
│   └── css-generator.ts         # CSS snippet generation
├── types/
│   └── font.ts                  # Font type definitions
├── utils/
│   ├── font-utils.ts            # Font utility functions
│   └── arweave-utils.ts         # Arweave helper functions
└── App.tsx                      # Main application component
```

#### 3.2 Font Loading Strategy

**Dynamic Font Loading**:

```typescript
// Load specific font file (weight/style) from Arweave URI
async function loadFontFile(
  fontFile: FontFile,
  fontFamily: string
): Promise<void> {
  const format =
    fontFile.format === "woff2"
      ? "woff2"
      : fontFile.format === "woff"
      ? "woff"
      : fontFile.format === "ttf"
      ? "truetype"
      : "opentype";

  const fontFace = new FontFace(
    fontFamily,
    `url(${fontFile.uri}) format('${format}')`,
    {
      weight: fontFile.weight.toString(),
      style: fontFile.style,
    }
  );

  await fontFace.load();
  document.fonts.add(fontFace);
}

// Load all variants for a font family
async function loadFontFamily(font: FontRecord): Promise<void> {
  await Promise.all(font.files.map((file) => loadFontFile(file, font.family)));
}
```

**Lazy Loading Strategy**:

- **Virtual Scrolling**: Only render font cards visible in viewport
- **On-Demand Loading**: Load font files only when user previews/selects a font
- **Progressive Loading**: Load regular weight first, then other weights/styles on demand
- **Browser Caching**: Leverage browser font cache for repeated access
- **Preload Strategy**: Optionally preload first page of popular fonts

#### 3.3 CSS Snippet Generation

**Per-File CSS Generation** (one @font-face per weight/style):

```typescript
function generateCSSSnippet(fontFile: FontFile, fontFamily: string): string {
  const format =
    fontFile.format === "woff2"
      ? "woff2"
      : fontFile.format === "woff"
      ? "woff"
      : fontFile.format === "ttf"
      ? "truetype"
      : "opentype";

  return `@font-face {
  font-family: '${fontFamily}';
  src: url('${fontFile.uri}') format('${format}');
  font-weight: ${fontFile.weight};
  font-style: ${fontFile.style};
  font-display: swap;
}`;
}

// Generate CSS for multiple selected files
function generateMultiFileCSSSnippet(
  fontFiles: FontFile[],
  fontFamily: string
): string {
  return fontFiles
    .map((file) => generateCSSSnippet(file, fontFamily))
    .join("\n\n");
}

// Usage example: User selects "Roboto Regular 400" and "Roboto Bold 700"
// Generates two @font-face declarations, one for each file
```

**User Interface**:

- User selects specific weight/style combinations
- CSS snippet generated for selected files only
- Copy-to-clipboard functionality
- Preview of generated CSS

### Phase 4: Data Management

#### 4.1 Font Index Management

**Initial State**:

- Empty font index (`src/data/font-index.json`)
- Index bundled with application (not hosted separately)
- Script in `.workspace/scripts/` to populate index as fonts are uploaded
- Version control for index format

**Index Structure**:

```json
{
  "version": "1.0.0",
  "lastUpdated": "2025-11-04T01:16:34Z",
  "totalFonts": 0,
  "fonts": []
}
```

**Update Workflow**:

1. Developer runs upload script: `.workspace/scripts/upload-font-to-arweave.sh [font-bundle.zip]`
2. Script uploads bundle and individual font files to Arweave
3. Script extracts metadata (weights, styles, formats) from font files
4. Script creates FontRecord with all file URIs
5. Script appends record to `src/data/font-index.json`
6. Developer commits updated index to repository
7. Index is bundled with app on next build

**Update Frequency**:

- Manual: Developer runs upload script when adding new fonts
- Index updated in repository, not dynamically on Arweave
- App rebuild required to include new fonts in deployment

#### 4.2 Bundle Processing Strategy

**Approach**: Extract and upload individual files during development

**Processing Steps**:

1. **Extract Bundle**: Unzip font bundle to temporary directory
2. **Identify Font Files**:
   - Filter for OTF, TTF, WOFF, WOFF2 files
   - Parse each file to extract weight, style, format
   - Use font parsing library (fontkit/opentype.js) if needed
3. **Identify Metadata Files**:
   - Find license file (OFL.txt, LICENSE.txt, etc.)
   - Find readme file (README.txt, FONTLOG.txt, etc.)
4. **Upload Files**:
   - Upload bundle (preserves original structure)
   - Upload each individual font file
   - Tag appropriately for discovery
5. **Cleanup**: Remove temporary extraction directory

**Benefits**:

- Direct URI access for CSS @font-face generation
- Bundle preserved for complete downloads
- No client-side extraction needed
- Efficient font loading (only load what's needed)

**Cost Consideration**:

- Multiple uploads per font (bundle + individual files)
- Acceptable trade-off for better user experience and CSS generation

### Phase 5: Implementation Order

#### Step 1: DOAP.json Configuration

- [ ] Replace placeholders with actual project information
- [ ] Copy author information from @lattelier/
- [ ] Configure project-specific fields
- [ ] Remove `relatedProjects` field
- [ ] Run `doap-sync.sh` to synchronize files

#### Step 2: Font Index Structure

- [ ] Create TypeScript type definitions for font records
- [ ] Create empty font index JSON file
- [ ] Implement font index loading in application
- [ ] Create utility functions for font index management

#### Step 3: Arweave Upload Script

- [ ] Create `.workspace/scripts/upload-font-to-arweave.sh` (or `.ts`)
- [ ] Implement zip bundle extraction to temp directory
- [ ] Implement font file discovery (OTF/TTF/WOFF/WOFF2)
- [ ] Implement license/readme file discovery
- [ ] Implement font file parsing (weight, style, format detection)
  - [ ] Use fontkit or opentype.js library
  - [ ] Extract font family name from font metadata
  - [ ] Extract weight and style from font properties
- [ ] Implement bundle upload with arkb and proper tagging
- [ ] Implement individual font file uploads with arkb and tagging
- [ ] Implement font index update (append to JSON, update metadata)
- [ ] Implement cleanup (remove temp directory)
- [ ] Add error handling and validation (verify OFL license, etc.)
- [ ] Test with single font bundle (verify all files uploaded correctly)
- [ ] Document script usage, requirements, and example commands

#### Step 4: Application Core

- [ ] Build font browsing interface with virtual scrolling
- [ ] Implement font preview/testing (load fonts on-demand)
- [ ] Create per-file CSS snippet generator
- [ ] Add download functionality (bundle download)
- [ ] Implement filtering (category, weight, style)
- [ ] Implement search functionality
- [ ] Add OFL license documentation display
- [ ] Implement font selection UI (weight/style picker)

#### Step 5: Font Upload Workflow

- [ ] Document font upload process
- [ ] Create batch upload script (if needed)
- [ ] Test with multiple fonts
- [ ] Verify bundle preservation

#### Step 6: Optimization & Documentation

- [ ] Implement virtual scrolling for font list (handle hundreds/thousands)
- [ ] Optimize font loading (progressive, on-demand)
- [ ] Add browser font caching strategy
- [ ] Performance testing with large font index
- [ ] Include OFL license documentation in app
- [ ] Document font upload process

## Clarifying Questions - Answered

### 1. Font Sources

**Answer**: Fonts will come from various sources, all with open licensing (OFL initially). Focus on OFL licenses for logistical simplicity. Manual import to start.

**Implementation**:

- Upload script accepts any OFL-licensed font bundle
- Manual verification of OFL license during upload
- Display license information in app

### 2. Upload Process

**Answer**: Upload script in `.workspace/scripts/` directory (dev tool, not part of app). Manual upload process.

**Implementation**:

- Script: `.workspace/scripts/upload-font-to-arweave.sh` or `.ts`
- Developer runs script when adding fonts
- Script handles bundle processing and Arweave uploads

### 3. Bundle Structure

**Answer**: Bundles typically contain OTF and/or TTF and/or WOFF files, plus readme and license file. Structure varies slightly.

**Implementation**:

- Extract and identify all font files (OTF/TTF/WOFF/WOFF2)
- Preserve readme and license files
- Handle varying bundle structures

### 4. Metadata Extraction

**Answer**: Font families have different files for each weight and style. Need to handle this properly.

**Implementation**:

- Parse each font file to extract weight, style, format
- Use font parsing library (fontkit/opentype.js) if needed
- Create individual FontFile records for each weight/style combination
- Upload each file separately to Arweave for direct CSS access

### 5. Font Index Hosting

**Answer**: Font index should be bundled with the app.

**Implementation**:

- Index location: `src/data/font-index.json`
- Bundled with application build
- Updated manually when fonts are added
- App rebuild required to include new fonts

### 6. Performance Requirements

**Answer**: Load only visible fonts (e.g., only those visible on list as user scrolls). App will include hundreds, eventually thousands of fonts.

**Implementation**:

- Virtual scrolling for font list
- Lazy loading: load fonts only when previewed
- Progressive loading: regular weight first, others on demand
- Browser caching for performance

### 7. CSS Snippet Features

**Answer**: Generate @font-face for each actual font file. User selects a given weight/style for a font and copies the CSS snippet.

**Implementation**:

- One @font-face per font file (weight/style combination)
- User selects specific files to include
- Generate CSS snippet for selected files only
- Copy-to-clipboard functionality

### 8. License Compliance

**Answer**: Manual import of OFL fonts to start. All fonts will be OFL initially. Should have official OFL documentation available.

**Implementation**:

- Include OFL license documentation in app
- Display license information for each font
- Link to official OFL documentation
- Verify OFL license during upload process

## Success Criteria

- [ ] DOAP.json fully populated with correct author information (no `relatedProjects` field)
- [ ] Font index structure implemented with FontRecord and FontFile types
- [ ] Upload script in `.workspace/scripts/` functional (bundle + individual files)
- [ ] Font index bundled with app in `src/data/font-index.json`
- [ ] Application can load and display fonts from Arweave (lazy loading)
- [ ] Virtual scrolling implemented for font list (handles hundreds/thousands)
- [ ] Per-file CSS snippet generation working (one @font-face per weight/style)
- [ ] Font bundles preserved with all original files (license, readme)
- [ ] Individual font files accessible via Arweave URIs for CSS
- [ ] OFL license documentation included in application
- [ ] At least one font successfully uploaded and accessible
- [ ] Documentation complete for font upload process

## References

- [Arweave Documentation](https://docs.arweave.org)
- [Arweave Tagging](https://docs.ar.io/build/upload/tagging)
- [Arweave GraphQL API](https://docs.arweave.org/developers/server/http-api/graphql)
- [SIL Open Font License (OFL)](https://scripts.sil.org/OFL)
- [OFL FAQ](https://scripts.sil.org/cms/scripts/page.php?site_id=nrsi&id=OFL-FAQ_web)
- [Font Parsing Libraries](https://github.com/opentypejs/opentype.js) (opentype.js)
- [@lattelier/ doap.json reference](../lattelier/doap.json)

## Additional Notes

### OFL License Documentation

Include official OFL documentation in the application:

- SIL Open Font License 1.1 text
- OFL FAQ
- Links to official OFL resources
- Display in app for user reference

### Font File Format Priority

When multiple formats available (OTF, TTF, WOFF, WOFF2):

- Prefer WOFF2 for web (best compression)
- Fallback to WOFF if WOFF2 not available
- Include TTF/OTF in bundle for download
