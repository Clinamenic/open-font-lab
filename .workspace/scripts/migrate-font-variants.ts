#!/usr/bin/env node

/**
 * Migration Script: Font Family Variant Standardization
 * 
 * Converts existing font JSON files to new schema:
 * - Converts `files` array to `bundle` array (with type: 'font')
 * - Builds `variants` array from files
 * - Removes deprecated fields: `styles`, `tags`, `bundleUri`, `bundleTxId`, `licenseUri`, `readmeUri`
 * - Updates manifest to use `variants` instead of `styles`
 * 
 * Usage: tsx .workspace/scripts/migrate-font-variants.ts
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import type { FontRecord, BundleFile, FontVariant } from '../../src/types/font';
import { buildVariants } from '../../src/utils/font-style-variant';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../..');
const FONTS_DIR = path.join(PROJECT_ROOT, 'src/data/fonts');
const MANIFEST_PATH = path.join(PROJECT_ROOT, 'src/data/font-manifest.json');

interface OldFontRecord {
  id: string;
  name: string;
  family: string;
  files: Array<{
    weight: number;
    style: string;
    format: string;
    uri: string;
    txId: string;
    fileName: string;
    weightName?: string;
    styleName?: string;
    displayName?: string;
    metadataSource?: string;
  }>;
  styles?: string[];
  weights?: number[];
  bundleUri?: string;
  bundleTxId?: string;
  licenseUri?: string;
  readmeUri?: string;
  tags?: string[];
  license: "OFL";
  uiSizeMult?: number;
  uploadedAt: string;
  indexedAt: string;
  description?: string;
  designer?: string;
  source?: string;
}

function logInfo(message: string) {
  console.log(`[INFO] ${message}`);
}

function logError(message: string) {
  console.error(`[ERROR] ${message}`);
}

function logSuccess(message: string) {
  console.log(`[SUCCESS] ${message}`);
}

/**
 * Convert old FontFile to BundleFile
 */
function convertFileToBundleFile(file: OldFontRecord['files'][0]): BundleFile {
  return {
    type: 'font',
    uri: file.uri,
    txId: file.txId,
    fileName: file.fileName,
    format: file.format,
    mimeType: getMimeType(file.format),
    weight: file.weight,
    style: file.style,
    weightName: file.weightName,
    styleName: file.styleName,
    displayName: file.displayName,
    metadataSource: file.metadataSource as "file" | "filename" | "default" | undefined,
  };
}

/**
 * Get MIME type from file format
 */
function getMimeType(format: string): string {
  const mimeTypes: Record<string, string> = {
    woff2: 'font/woff2',
    woff: 'font/woff',
    ttf: 'font/ttf',
    otf: 'font/opentype',
  };
  return mimeTypes[format.toLowerCase()] || 'application/octet-stream';
}

/**
 * Migrate a single font file
 */
function migrateFontFile(filePath: string): FontRecord {
  logInfo(`Migrating: ${path.basename(filePath)}`);

  // Read old format
  const content = fs.readFileSync(filePath, 'utf-8');
  const oldFont: OldFontRecord = JSON.parse(content);

  // Convert files to bundle
  const bundle: BundleFile[] = oldFont.files.map(convertFileToBundleFile);

  // Build variants from bundle
  const variants = buildVariants(bundle);

  // Create new font record
  const newFont: FontRecord = {
    id: oldFont.id,
    name: oldFont.name,
    family: oldFont.family,
    variants: variants,
    bundle: bundle,
    license: oldFont.license,
    uiSizeMult: oldFont.uiSizeMult,
    uploadedAt: oldFont.uploadedAt,
    indexedAt: oldFont.indexedAt,
    description: oldFont.description,
    designer: oldFont.designer,
    source: oldFont.source,
  };

  return newFont;
}

/**
 * Migrate manifest file
 */
function migrateManifest(fontRecords: FontRecord[]): void {
  logInfo('Migrating manifest...');

  // Read old manifest to preserve tags
  let oldManifestTags: Map<string, string[]> = new Map();
  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      const oldManifestContent = fs.readFileSync(MANIFEST_PATH, 'utf-8');
      const oldManifest = JSON.parse(oldManifestContent);
      if (oldManifest.fonts && Array.isArray(oldManifest.fonts)) {
        for (const font of oldManifest.fonts) {
          if (font.id && font.tags) {
            oldManifestTags.set(font.id, font.tags);
          }
        }
      }
    } catch (error) {
      logError(`Failed to read old manifest: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  const manifest = {
    version: '1.0.0',
    lastUpdated: new Date().toISOString(),
    totalFonts: fontRecords.length,
    fonts: fontRecords.map((font) => ({
      id: font.id,
      name: font.name,
      family: font.family,
      variants: font.variants.map((v) => v.name),
      tags: oldManifestTags.get(font.id) || [], // Preserve tags from old manifest, or empty array
      uiSizeMult: font.uiSizeMult,
      uploadedAt: font.uploadedAt,
      indexedAt: font.indexedAt,
    })),
  };

  // Write manifest
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf-8');
  logSuccess(`Manifest updated: ${manifest.totalFonts} fonts`);
}

/**
 * Main migration function
 */
function migrate(): void {
  logInfo('Starting font variant migration...');

  // Get all font JSON files
  const fontFiles = fs.readdirSync(FONTS_DIR)
    .filter((file) => file.endsWith('.json'))
    .map((file) => path.join(FONTS_DIR, file));

  if (fontFiles.length === 0) {
    logError('No font files found');
    return;
  }

  logInfo(`Found ${fontFiles.length} font files`);

  // Migrate each font file
  const migratedFonts: FontRecord[] = [];
  for (const fontFile of fontFiles) {
    try {
      const migrated = migrateFontFile(fontFile);
      
      // Write migrated font file
      fs.writeFileSync(fontFile, JSON.stringify(migrated, null, 2) + '\n', 'utf-8');
      migratedFonts.push(migrated);
      logSuccess(`Migrated: ${path.basename(fontFile)}`);
    } catch (error) {
      logError(`Failed to migrate ${path.basename(fontFile)}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Migrate manifest
  if (migratedFonts.length > 0) {
    migrateManifest(migratedFonts);
  }

  logSuccess('Migration complete!');
  logInfo(`Migrated ${migratedFonts.length} font files`);
}

// Run migration
migrate();

