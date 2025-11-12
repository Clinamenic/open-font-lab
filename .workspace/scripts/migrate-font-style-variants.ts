#!/usr/bin/env tsx

/**
 * Migration Script: Font Style Variants
 * 
 * Migrates existing font data files to use unified style variants:
 * - Removes `weights` array from FontRecord and FontManifestEntry
 * - Updates `styles` array to contain unified style variant names
 * - Ensures all FontFile entries have `displayName` set
 * 
 * Usage: tsx .workspace/scripts/migrate-font-style-variants.ts [--dry-run]
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FONTS_DIR = path.join(__dirname, '../../src/data/fonts');
const MANIFEST_PATH = path.join(__dirname, '../../src/data/font-manifest.json');
const BACKUP_DIR = path.join(__dirname, '../../.workspace/backups');

// Import utilities
const { extractStyleVariants } = await import('../../src/utils/font-style-variant.js');
const { createDisplayLabel } = await import('../../src/utils/font-weight-mapper.js');

interface FontFile {
  weight: number;
  style: string;
  displayName?: string;
  [key: string]: any;
}

interface FontRecord {
  id: string;
  name: string;
  family: string;
  files: FontFile[];
  weights?: number[];
  styles: string[];
  [key: string]: any;
}

interface FontManifestEntry {
  id: string;
  name: string;
  family: string;
  weights?: number[];
  styles: string[];
  [key: string]: any;
}

interface FontManifest {
  version: string;
  lastUpdated: string;
  totalFonts: number;
  fonts: FontManifestEntry[];
}

function log(message: string) {
  console.log(`[MIGRATE] ${message}`);
}

function logError(message: string) {
  console.error(`[MIGRATE ERROR] ${message}`);
}

function ensureBackupDir() {
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    log(`Created backup directory: ${BACKUP_DIR}`);
  }
}

function backupFile(filePath: string, dryRun: boolean): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = path.basename(filePath);
  const backupPath = path.join(BACKUP_DIR, `${timestamp}-${fileName}`);
  
  if (!dryRun) {
    fs.copyFileSync(filePath, backupPath);
    log(`Backed up: ${backupPath}`);
  } else {
    log(`Would backup: ${backupPath}`);
  }
  
  return backupPath;
}

function migrateFontFile(fontFilePath: string, dryRun: boolean): boolean {
  try {
    log(`Processing: ${path.basename(fontFilePath)}`);
    
    const content = fs.readFileSync(fontFilePath, 'utf-8');
    const font: FontRecord = JSON.parse(content);
    
    // Ensure all files have displayName
    let filesUpdated = false;
    for (const file of font.files) {
      if (!file.displayName) {
        file.displayName = createDisplayLabel(file.weight, file.style);
        filesUpdated = true;
      }
    }
    
    // Extract unified style variants
    const styles = extractStyleVariants(font.files);
    
    // Check if migration is needed
    const hasWeights = 'weights' in font && font.weights !== undefined;
    const stylesChanged = JSON.stringify(font.styles) !== JSON.stringify(styles);
    const needsMigration = hasWeights || stylesChanged || filesUpdated;
    
    if (!needsMigration) {
      log(`  No changes needed`);
      return false;
    }
    
    // Remove weights array
    if ('weights' in font) {
      delete font.weights;
      log(`  Removed weights array`);
    }
    
    // Update styles array
    if (stylesChanged) {
      log(`  Updated styles: ${JSON.stringify(font.styles)} -> ${JSON.stringify(styles)}`);
      font.styles = styles;
    }
    
    if (filesUpdated) {
      log(`  Updated displayName for ${font.files.length} files`);
    }
    
    if (!dryRun) {
      // Create backup
      backupFile(fontFilePath, false);
      
      // Write updated font file
      fs.writeFileSync(fontFilePath, JSON.stringify(font, null, 2) + '\n', 'utf-8');
      log(`  ✓ Migrated successfully`);
    } else {
      log(`  Would migrate (dry-run)`);
    }
    
    return true;
  } catch (error) {
    logError(`Failed to migrate ${fontFilePath}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return false;
  }
}

function migrateManifest(manifestPath: string, fontsDir: string, dryRun: boolean): boolean {
  try {
    log(`Processing manifest: ${path.basename(manifestPath)}`);
    
    if (!fs.existsSync(manifestPath)) {
      log(`  Manifest does not exist, skipping`);
      return false;
    }
    
    const content = fs.readFileSync(manifestPath, 'utf-8');
    const manifest: FontManifest = JSON.parse(content);
    
    let manifestUpdated = false;
    
    // Migrate each entry in manifest
    for (const entry of manifest.fonts) {
      // Load corresponding font file to get styles
      const fontFilePath = path.join(fontsDir, `${entry.id}.json`);
      
      if (fs.existsSync(fontFilePath)) {
        const fontContent = fs.readFileSync(fontFilePath, 'utf-8');
        const font: FontRecord = JSON.parse(fontContent);
        
        // Check if migration is needed
        const hasWeights = 'weights' in entry && entry.weights !== undefined;
        const stylesChanged = JSON.stringify(entry.styles) !== JSON.stringify(font.styles);
        
        if (hasWeights || stylesChanged) {
          // Remove weights
          if ('weights' in entry) {
            delete entry.weights;
            log(`  Removed weights from manifest entry: ${entry.id}`);
          }
          
          // Update styles from font file
          entry.styles = font.styles;
          log(`  Updated styles for manifest entry: ${entry.id}`);
          
          manifestUpdated = true;
        }
      } else {
        log(`  Warning: Font file not found for ${entry.id}, skipping manifest entry`);
      }
    }
    
    if (manifestUpdated) {
      // Update lastUpdated timestamp
      manifest.lastUpdated = new Date().toISOString();
      
      if (!dryRun) {
        // Create backup
        backupFile(manifestPath, false);
        
        // Write updated manifest
        fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf-8');
        log(`  ✓ Manifest migrated successfully`);
      } else {
        log(`  Would migrate manifest (dry-run)`);
      }
    } else {
      log(`  No changes needed in manifest`);
    }
    
    return manifestUpdated;
  } catch (error) {
    logError(`Failed to migrate manifest: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return false;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  
  log(`Starting migration (dry-run: ${dryRun})...`);
  
  // Ensure directories exist
  if (!fs.existsSync(FONTS_DIR)) {
    logError(`Fonts directory not found: ${FONTS_DIR}`);
    process.exit(1);
  }
  
  ensureBackupDir();
  
  // Migrate font files
  const fontFiles = fs.readdirSync(FONTS_DIR)
    .filter(file => file.endsWith('.json'))
    .map(file => path.join(FONTS_DIR, file));
  
  log(`Found ${fontFiles.length} font files to process`);
  
  let migratedCount = 0;
  let errorCount = 0;
  
  for (const fontFile of fontFiles) {
    if (migrateFontFile(fontFile, dryRun)) {
      migratedCount++;
    }
  }
  
  // Migrate manifest
  migrateManifest(MANIFEST_PATH, FONTS_DIR, dryRun);
  
  log(`\nMigration complete:`);
  log(`  Font files migrated: ${migratedCount}`);
  log(`  Errors: ${errorCount}`);
  
  if (dryRun) {
    log(`\nThis was a dry-run. No files were modified. Run without --dry-run to apply changes.`);
  }
}

main().catch((error) => {
  logError(`Fatal error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  process.exit(1);
});

