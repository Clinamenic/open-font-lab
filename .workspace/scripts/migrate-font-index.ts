#!/usr/bin/env tsx

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FONT_INDEX_PATH = path.join(__dirname, '../../src/data/font-index.json');
const FONTS_DIR = path.join(__dirname, '../../src/data/fonts');
const MANIFEST_PATH = path.join(__dirname, '../../src/data/font-manifest.json');
const BACKUP_DIR = path.join(__dirname, '../../.workspace/backups');

interface FontRecord {
  id: string;
  name: string;
  family: string;
  category: string;
  files: any[];
  weights: number[];
  styles: string[];
  bundleUri: string;
  bundleTxId: string;
  license: string;
  uploadedAt: string;
  indexedAt: string;
}

interface FontIndex {
  version: string;
  lastUpdated: string;
  totalFonts: number;
  fonts: FontRecord[];
}

interface FontManifestEntry {
  id: string;
  name: string;
  family: string;
  category: string;
  weights: number[];
  styles: string[];
  uploadedAt: string;
  indexedAt: string;
}

interface FontManifest {
  version: string;
  lastUpdated: string;
  totalFonts: number;
  fonts: FontManifestEntry[];
}

function log(message: string) {
  console.log(`[migrate-font-index] ${message}`);
}

function logError(message: string) {
  console.error(`[migrate-font-index] ERROR: ${message}`);
}

function ensureDirectoryExists(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    log(`Created directory: ${dirPath}`);
  }
}

function backupOriginalFile() {
  ensureDirectoryExists(BACKUP_DIR);
  const backupPath = path.join(BACKUP_DIR, `font-index-${Date.now()}.json`);
  fs.copyFileSync(FONT_INDEX_PATH, backupPath);
  log(`Backed up original file to: ${backupPath}`);
  return backupPath;
}

function migrateFonts(dryRun: boolean = false): void {
  log(`Starting migration (dry-run: ${dryRun})...`);

  // Read existing font index
  if (!fs.existsSync(FONT_INDEX_PATH)) {
    logError(`Font index not found at: ${FONT_INDEX_PATH}`);
    process.exit(1);
  }

  const indexContent = fs.readFileSync(FONT_INDEX_PATH, 'utf-8');
  let index: FontIndex;

  try {
    index = JSON.parse(indexContent);
  } catch (error) {
    logError(`Failed to parse font index: ${error}`);
    process.exit(1);
  }

  log(`Found ${index.fonts.length} fonts to migrate`);

  // Create backup
  if (!dryRun) {
    backupOriginalFile();
  }

  // Ensure fonts directory exists
  if (!dryRun) {
    ensureDirectoryExists(FONTS_DIR);
  }

  // Process each font
  const manifestEntries: FontManifestEntry[] = [];
  let successCount = 0;
  let errorCount = 0;

  for (const font of index.fonts) {
    try {
      // Create manifest entry (minimal data)
      const manifestEntry: FontManifestEntry = {
        id: font.id,
        name: font.name,
        family: font.family,
        category: font.category,
        weights: font.weights,
        styles: font.styles,
        uploadedAt: font.uploadedAt,
        indexedAt: font.indexedAt,
      };
      manifestEntries.push(manifestEntry);

      // Write individual font file
      if (!dryRun) {
        const fontFilePath = path.join(FONTS_DIR, `${font.id}.json`);
        const fontJson = JSON.stringify(font, null, 2);
        fs.writeFileSync(fontFilePath, fontJson, 'utf-8');
        log(`Created: ${fontFilePath}`);
      } else {
        log(`Would create: ${FONTS_DIR}/${font.id}.json`);
      }

      successCount++;
    } catch (error) {
      logError(`Failed to process font ${font.id}: ${error}`);
      errorCount++;
    }
  }

  // Create manifest
  const manifest: FontManifest = {
    version: index.version,
    lastUpdated: index.lastUpdated,
    totalFonts: manifestEntries.length,
    fonts: manifestEntries.sort((a, b) => a.name.localeCompare(b.name)),
  };

  if (!dryRun) {
    const manifestJson = JSON.stringify(manifest, null, 2);
    fs.writeFileSync(MANIFEST_PATH, manifestJson, 'utf-8');
    log(`Created manifest: ${MANIFEST_PATH}`);
  } else {
    log(`Would create manifest: ${MANIFEST_PATH}`);
  }

  // Summary
  log('\n=== Migration Summary ===');
  log(`Total fonts: ${index.fonts.length}`);
  log(`Successfully migrated: ${successCount}`);
  if (errorCount > 0) {
    logError(`Errors: ${errorCount}`);
  }
  log(`Dry-run mode: ${dryRun}`);

  if (dryRun) {
    log('\nDry-run completed. Run without --dry-run to execute migration.');
  } else {
    log('\nMigration completed successfully!');
    log(`Font files: ${FONTS_DIR}`);
    log(`Manifest: ${MANIFEST_PATH}`);
  }
}

// Main execution
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run') || args.includes('-d');

if (args.includes('--help') || args.includes('-h')) {
  console.log(`
Usage: tsx migrate-font-index.ts [options]

Options:
  --dry-run, -d    Preview changes without writing files
  --help, -h       Show this help message

This script migrates font-index.json to individual font files and a manifest.
  `);
  process.exit(0);
}

migrateFonts(dryRun);

