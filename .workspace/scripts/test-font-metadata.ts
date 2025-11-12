#!/usr/bin/env node

/**
 * Test Font Metadata Extraction
 * 
 * Tests the metadata extraction system with font files from zip bundles
 * without requiring Arweave upload.
 * 
 * Usage: tsx .workspace/scripts/test-font-metadata.ts <path-to-font-bundle.zip>
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import AdmZip from 'adm-zip';
import opentype from 'opentype.js';
import {
  normalizeWeight,
  normalizeStyle,
  createDisplayLabel,
} from '../../src/utils/font-weight-mapper.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../..');
const TEMP_DIR = path.join(PROJECT_ROOT, '.workspace/temp/font-metadata-test');

// Extract zip bundle
function extractBundle(zipPath: string): string {
  console.log(`[INFO] Extracting bundle: ${zipPath}`);

  if (!fs.existsSync(zipPath)) {
    console.error(`[ERROR] Font bundle not found: ${zipPath}`);
    process.exit(1);
  }

  // Create temp directory
  if (fs.existsSync(TEMP_DIR)) {
    fs.rmSync(TEMP_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(TEMP_DIR, { recursive: true });

  // Extract zip
  const zip = new AdmZip(zipPath);
  zip.extractAllTo(TEMP_DIR, true);

  console.log(`[SUCCESS] Extracted to: ${TEMP_DIR}`);
  return TEMP_DIR;
}

// Find font files
function findFontFiles(extractDir: string): string[] {
  const fontFiles: string[] = [];
  const fontExtensions = ['.woff2', '.woff', '.ttf', '.otf'];

  function walkDir(dir: string): void {
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        walkDir(fullPath);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (fontExtensions.includes(ext)) {
          fontFiles.push(fullPath);
        }
      }
    }
  }

  walkDir(extractDir);
  console.log(`[INFO] Found ${fontFiles.length} font files`);
  return fontFiles;
}

// Extract metadata from font file
async function extractMetadata(fontPath: string): Promise<void> {
  const fileName = path.basename(fontPath);
  const ext = path.extname(fileName).toLowerCase();
  
  console.log(`\n[TEST] ${fileName}`);

  // Skip WOFF2 files - opentype.js doesn't support them directly
  if (ext === '.woff2') {
    console.log(`  ⚠ Skipping WOFF2 (opentype.js limitation - use OTF/TTF/WOFF)`);
    return;
  }

  try {
    const fontBuffer = fs.readFileSync(fontPath);
    const font = opentype.parse(fontBuffer.buffer);

    // Get font name helper
    const getFontName = (nameId: number): string | null => {
      if (!font.tables.name) return null;

      // Handle different name table structures
      const names = font.tables.name.names || (font.tables.name as any).records || [];
      
      if (!Array.isArray(names)) {
        return null;
      }

      for (const name of names) {
        if (name.nameID === nameId) {
          if (name.platformID === 3 || name.platformID === 0) {
            return name.string;
          }
        }
      }

      for (const name of names) {
        if (name.nameID === nameId) {
          return name.string;
        }
      }

      return null;
    };

    const family = getFontName(16) || getFontName(1) || 'Unknown';
    const subfamily = getFontName(17) || getFontName(2) || 'Regular';
    const numericWeight = font.tables.os2?.usWeightClass;

    const weight = normalizeWeight(subfamily, numericWeight);
    const style = normalizeStyle(subfamily);
    const displayLabel = createDisplayLabel(weight, style);

    console.log(`  Family: ${family}`);
    console.log(`  Subfamily: ${subfamily}`);
    console.log(`  OS/2 Weight: ${numericWeight || 'N/A'}`);
    console.log(`  Normalized Weight: ${weight}`);
    console.log(`  Normalized Style: ${style}`);
    console.log(`  Display Label: ${displayLabel}`);
    console.log(`  ✓ Success`);
  } catch (error) {
    console.error(`  ✗ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    // Try filename fallback
    const { extractWeightFromFilename, extractStyleFromFilename } = await import('../../src/utils/font-weight-mapper.js');
    const weight = extractWeightFromFilename(fileName) || 400;
    const style = extractStyleFromFilename(fileName) || 'normal';
    const displayLabel = createDisplayLabel(weight, style);
    console.log(`  [Fallback] Weight: ${weight}, Style: ${style}, Label: ${displayLabel}`);
  }
}

// Main test function
async function testFontMetadata(zipPath: string): Promise<void> {
  console.log('='.repeat(60));
  console.log('Font Metadata Extraction Test');
  console.log('='.repeat(60));

  // Extract bundle
  const extractDir = extractBundle(zipPath);

  // Find font files
  const fontFiles = findFontFiles(extractDir);

  if (fontFiles.length === 0) {
    console.error('[ERROR] No font files found in bundle');
    process.exit(1);
  }

  // Test metadata extraction for each font file
  for (const fontFile of fontFiles) {
    await extractMetadata(fontFile);
  }

  console.log('\n' + '='.repeat(60));
  console.log(`Test complete: ${fontFiles.length} font files processed`);
  console.log('='.repeat(60));

  // Cleanup
  fs.rmSync(TEMP_DIR, { recursive: true, force: true });
  console.log('\n[INFO] Cleanup complete');
}

// Main
const zipPath = process.argv[2];

if (!zipPath) {
  console.error('[ERROR] Usage: tsx test-font-metadata.ts <path-to-font-bundle.zip>');
  process.exit(1);
}

testFontMetadata(zipPath).catch((error) => {
  console.error(`[ERROR] Test failed: ${error.message}`);
  process.exit(1);
});

