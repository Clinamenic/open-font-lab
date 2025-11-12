#!/usr/bin/env node

/**
 * Upload Font to Arweave Script
 * 
 * Processes a font bundle zip file:
 * 1. Extracts the zip to a temporary directory
 * 2. Identifies font files and metadata files
 * 3. Parses font files to extract weight, style, format
 * 4. Uploads bundle and individual font files to Arweave
 * 5. Updates font index with new font record
 * 
 * Usage: node .workspace/scripts/upload-font-to-arweave.ts <path-to-font-bundle.zip>
 */

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import AdmZip from 'adm-zip';

interface FontFileInfo {
  path: string;
  name: string;
  format: 'woff2' | 'woff' | 'ttf' | 'otf';
  weight?: number;
  style?: string;
}

interface ParsedFontMetadata {
  weight: number;
  style: string;
  weightName?: string;
  styleName?: string;
  displayName?: string;
  metadataSource: 'file' | 'filename' | 'default';
}

interface FontMetadata {
  family: string;
  files: FontFileInfo[];
  licenseFile?: string;
  readmeFile?: string;
  description?: string;
  designer?: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../..');
const CONFIG_DIR = path.join(PROJECT_ROOT, '.workspace/config');
const WALLET_PATH = path.join(CONFIG_DIR, 'wallet.json');
const FONTS_DIR = path.join(PROJECT_ROOT, 'src/data/fonts');
const MANIFEST_PATH = path.join(PROJECT_ROOT, 'src/data/font-manifest.json');
const TEMP_DIR = path.join(PROJECT_ROOT, '.workspace/temp/font-extraction');

// Logging utilities
function logInfo(message: string) {
  console.log(`[INFO] ${message}`);
}

function logError(message: string) {
  console.error(`[ERROR] ${message}`);
}

function logSuccess(message: string) {
  console.log(`[SUCCESS] ${message}`);
}

// Check if wallet exists
function checkWallet(): void {
  if (!fs.existsSync(WALLET_PATH)) {
    logError(`Wallet not found at ${WALLET_PATH}`);
    logInfo('Please create a wallet.json file with your Arweave wallet');
    process.exit(1);
  }
}

// Extract zip bundle
function extractBundle(zipPath: string): string {
  logInfo(`Extracting bundle: ${zipPath}`);
  
  if (!fs.existsSync(zipPath)) {
    logError(`Font bundle not found: ${zipPath}`);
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

  logSuccess(`Extracted to: ${TEMP_DIR}`);
  return TEMP_DIR;
}

// Find font files in extracted directory
function findFontFiles(extractDir: string): FontFileInfo[] {
  const fontFiles: FontFileInfo[] = [];
  const fontExtensions = ['.woff2', '.woff', '.ttf', '.otf'];

  function walkDir(dir: string): void {
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);

      // Skip __MACOSX and other system/metadata directories
      if (entry.isDirectory()) {
        if (entry.name !== '__MACOSX' && !entry.name.startsWith('.')) {
          walkDir(fullPath);
        }
      } else if (entry.isFile()) {
        // Skip macOS metadata files
        if (entry.name.startsWith('._')) {
          continue;
        }
        
        const ext = path.extname(entry.name).toLowerCase();
        if (fontExtensions.includes(ext)) {
          fontFiles.push({
            path: fullPath,
            name: entry.name,
            format: ext.slice(1) as 'woff2' | 'woff' | 'ttf' | 'otf',
          });
        }
      }
    }
  }

  walkDir(extractDir);
  logInfo(`Found ${fontFiles.length} font files`);
  return fontFiles;
}

// Find metadata files (license, readme)
function findMetadataFiles(extractDir: string): { license?: string; readme?: string } {
  const licensePatterns = [/OFL\.txt$/i, /LICENSE\.txt$/i, /LICENSE$/i];
  const readmePatterns = [/README\.txt$/i, /README\.md$/i, /FONTLOG\.txt$/i];

  let licenseFile: string | undefined;
  let readmeFile: string | undefined;

  function walkDir(dir: string): void {
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        walkDir(fullPath);
      } else if (entry.isFile()) {
        const name = entry.name;
        
        if (!licenseFile && licensePatterns.some(pattern => pattern.test(name))) {
          licenseFile = fullPath;
        }
        if (!readmeFile && readmePatterns.some(pattern => pattern.test(name))) {
          readmeFile = fullPath;
        }
      }
    }
  }

  walkDir(extractDir);
  
  if (licenseFile) logInfo(`Found license file: ${path.basename(licenseFile)}`);
  if (readmeFile) logInfo(`Found readme file: ${path.basename(readmeFile)}`);

  return { license: licenseFile, readme: readmeFile };
}

// Parse font file to extract metadata using opentype.js
async function parseFontFile(fileInfo: FontFileInfo): Promise<ParsedFontMetadata> {
  // Skip WOFF2 files - opentype.js doesn't support them directly
  // Use filename parsing as fallback
  if (fileInfo.format === 'woff2') {
    return await parseFontFileFromFilename(fileInfo.name);
  }

  try {
    // Import opentype.js dynamically
    const opentype = await import('opentype.js');
    
    // Read font file
    const fontBuffer = fs.readFileSync(fileInfo.path);
    
    // Parse font
    const font = opentype.parse(fontBuffer.buffer);
    
    // Extract family name (prefer Typographic Family Name ID 16, fallback to Family Name ID 1)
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
    
    const subfamilyName = getFontName(17) || getFontName(2) || 'Regular';
    const numericWeight = font.tables.os2?.usWeightClass;
    
    // Import mapping utilities
    const {
      normalizeWeight,
      normalizeStyle,
      createDisplayLabel,
    } = await import('../../src/utils/font-weight-mapper.js');
    
    // Normalize weight and style
    const weight = normalizeWeight(subfamilyName, numericWeight);
    const style = normalizeStyle(subfamilyName);
    
    // Extract weight and style names
    const extractWeightName = (subfamily: string): string | null => {
      const cleaned = subfamily
        .replace(/\b(italic|oblique|roman|normal|upright)\b/gi, '')
        .trim();
      return cleaned || null;
    };
    
    const extractStyleName = (subfamily: string): string | null => {
      const normalized = subfamily.toLowerCase();
      if (normalized.includes('italic')) return 'Italic';
      if (normalized.includes('oblique') || normalized.includes('slanted')) return 'Oblique';
      return null;
    };
    
    const weightName = extractWeightName(subfamilyName);
    const styleName = extractStyleName(subfamilyName);
    const displayName = createDisplayLabel(weight, style);
    
    return {
      weight,
      style,
      weightName: weightName || undefined,
      styleName: styleName || undefined,
      displayName,
      metadataSource: 'file',
    };
  } catch (error) {
    // Fallback to filename parsing
    console.warn(
      `Failed to extract metadata from ${fileInfo.name}: ${error instanceof Error ? error.message : 'Unknown error'}. Using filename parsing.`
    );
    
    return await parseFontFileFromFilename(fileInfo.name);
  }
}

// Fallback: Parse font file from filename
async function parseFontFileFromFilename(fileName: string): Promise<ParsedFontMetadata> {
  const name = fileName.toLowerCase();
  
  // Extract weight from filename
  let weight = 400; // default
  if (name.includes('thin') || name.includes('100')) weight = 100;
  else if (name.includes('extralight') || name.includes('200')) weight = 200;
  else if (name.includes('light') || name.includes('300')) weight = 300;
  else if (name.includes('regular') || name.includes('normal') || name.includes('400')) weight = 400;
  else if (name.includes('medium') || name.includes('500')) weight = 500;
  else if (name.includes('semibold') || name.includes('600')) weight = 600;
  else if (name.includes('bold') || name.includes('700')) weight = 700;
  else if (name.includes('extrabold') || name.includes('800')) weight = 800;
  else if (name.includes('black') || name.includes('900')) weight = 900;

  // Extract style from filename
  const style = name.includes('italic') ? 'italic' : 'normal';
  
  // Generate display name (use dynamic import for consistency)
  let displayName = 'Regular';
  try {
    const { createDisplayLabel } = await import('../../src/utils/font-weight-mapper.js');
    displayName = createDisplayLabel(weight, style);
  } catch (error) {
    // Fallback to simple label if import fails
    const weightLabel = weight === 400 ? 'Regular' : weight === 700 ? 'Bold' : weight.toString();
    const styleLabel = style === 'italic' ? 'Italic' : '';
    displayName = styleLabel ? `${weightLabel} ${styleLabel}` : weightLabel;
  }

  return {
    weight,
    style,
    displayName,
    metadataSource: 'filename',
  };
}

// Upload file to Arweave using arkb
function uploadToArweave(filePath: string, tags: Record<string, string>): string {
  logInfo(`Uploading: ${path.basename(filePath)}`);
  
  // Build arkb command with tags
  let tagArgs = '';
  for (const [key, value] of Object.entries(tags)) {
    tagArgs += ` --tag "${key}" "${value}"`;
  }

  const command = `arkb deploy "${filePath}" --wallet "${WALLET_PATH}" --auto-confirm${tagArgs}`;
  
  try {
    const output = execSync(command, { encoding: 'utf-8', cwd: PROJECT_ROOT });
    
    // Extract transaction ID from output
    const txIdMatch = output.match(/https:\/\/arweave\.net\/([A-Za-z0-9_-]{43})/);
    if (txIdMatch && txIdMatch[1]) {
      const txId = txIdMatch[1];
      logSuccess(`Uploaded: ${txId}`);
      return txId;
    }
    
    throw new Error('Could not extract transaction ID from upload output');
  } catch (error: any) {
    logError(`Upload failed: ${error.message}`);
    throw error;
  }
}

// Generate font ID from name
function generateFontId(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Main upload function
async function uploadFont(zipPath: string): Promise<void> {
  checkWallet();

  const zipName = path.basename(zipPath, '.zip');
  const fontId = generateFontId(zipName);
  
  logInfo(`Processing font: ${zipName}`);
  logInfo(`Font ID: ${fontId}`);

  // Step 1: Extract bundle
  const extractDir = extractBundle(zipPath);

  // Step 2: Find font files
  const fontFiles = findFontFiles(extractDir);
  if (fontFiles.length === 0) {
    logError('No font files found in bundle');
    process.exit(1);
  }

  // Step 3: Find metadata files
  const { license: licenseFile, readme: readmeFile } = findMetadataFiles(extractDir);

  // Step 4: Parse font files
  const parsedFiles = await Promise.all(
    fontFiles.map(async (file) => {
      const metadata = await parseFontFile(file);
      return { ...file, ...metadata };
    })
  );

  // Determine font family name (prefer metadata, fallback to filename parsing)
  let familyName: string;
  
  // Try to extract family name from first font file's metadata
  try {
    const opentype = await import('opentype.js');
    const firstFontPath = parsedFiles[0].path;
    const fontBuffer = fs.readFileSync(firstFontPath);
    const font = opentype.parse(fontBuffer.buffer);
    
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
    
    familyName = getFontName(16) || getFontName(1) || null;
    
    if (familyName) {
      logInfo(`Font family (from metadata): ${familyName}`);
    }
  } catch (error) {
    // Fall through to filename parsing
    familyName = null;
  }
  
  // Fallback to filename parsing if metadata extraction failed
  if (!familyName) {
    familyName = parsedFiles[0].name
      .replace(/\.(woff2|woff|ttf|otf)$/i, '')
      .replace(/[-_](bold|italic|regular|normal|black|light|thin|medium|semibold|demibold|extrabold|ultrabold)/gi, '')
      .replace(/[-_]/g, ' ')
      .replace(/\b\w/g, (l) => l.toUpperCase())
      .trim();
    
    logInfo(`Font family (from filename): ${familyName}`);
  }

  // Step 5: Upload bundle
  logInfo('Uploading bundle...');
  const bundleTxId = uploadToArweave(zipPath, {
    'Content-Type': 'application/zip',
    'App-Name': 'OpenFontLab',
    'Font-Name': zipName,
    'Font-Family': familyName,
    'License': 'OFL',
    'Type': 'FontBundle',
  });
  const bundleUri = `https://arweave.net/${bundleTxId}`;

  // Step 6: Upload individual font files
  logInfo(`Uploading ${parsedFiles.length} font files...`);
  const uploadedFiles = [];

  for (const file of parsedFiles) {
    const contentTypes: Record<string, string> = {
      woff2: 'font/woff2',
      woff: 'font/woff',
      ttf: 'font/ttf',
      otf: 'font/otf',
    };

    const txId = uploadToArweave(file.path, {
      'Content-Type': contentTypes[file.format] || 'application/octet-stream',
      'App-Name': 'OpenFontLab',
      'Font-Name': zipName,
      'Font-Family': familyName,
      'Font-Weight': file.weight.toString(),
      'Font-Style': file.style,
      'License': 'OFL',
      'Type': 'FontFile',
    });

    uploadedFiles.push({
      weight: file.weight,
      style: file.style,
      format: file.format,
      uri: `https://arweave.net/${txId}`,
      txId,
      fileName: file.name,
      weightName: file.weightName,
      styleName: file.styleName,
      displayName: file.displayName,
      metadataSource: file.metadataSource,
    });
  }

  // Step 7: Create font record
  // Ensure all files have displayName set (should already be set from parsing)
  for (const file of uploadedFiles) {
    if (!file.displayName) {
      const { createDisplayLabel } = await import('../../src/utils/font-weight-mapper.js');
      file.displayName = createDisplayLabel(file.weight, file.style);
    }
  }
  
  // Extract unified style variants from files
  const { extractStyleVariants } = await import('../../src/utils/font-style-variant.js');
  const styles = extractStyleVariants(uploadedFiles);

  const fontRecord = {
    id: fontId,
    name: familyName,
    family: familyName,
    category: 'sans-serif', // TODO: Detect from font metadata
    files: uploadedFiles,
    styles,
    tags: [], // Tags will be manually added later
    bundleUri,
    bundleTxId,
    license: 'OFL' as const,
    uploadedAt: new Date().toISOString(),
    indexedAt: new Date().toISOString(),
  };

  // Step 8: Write individual font file and update manifest
  logInfo('Writing font file and updating manifest...');
  
  // Ensure fonts directory exists
  if (!fs.existsSync(FONTS_DIR)) {
    fs.mkdirSync(FONTS_DIR, { recursive: true });
    logInfo(`Created fonts directory: ${FONTS_DIR}`);
  }
  
  // Write individual font file
  const fontFilePath = path.join(FONTS_DIR, `${fontId}.json`);
  fs.writeFileSync(fontFilePath, JSON.stringify(fontRecord, null, 2) + '\n', 'utf-8');
  logSuccess(`Font file written: ${fontFilePath}`);
  
  // Update manifest
  let manifest: {
    version: string;
    lastUpdated: string;
    totalFonts: number;
    fonts: Array<{
      id: string;
      name: string;
      family: string;
      category: string;
      styles: string[];
      tags?: string[];
      uploadedAt: string;
      indexedAt: string;
    }>;
  };
  
  if (fs.existsSync(MANIFEST_PATH)) {
    const manifestContent = fs.readFileSync(MANIFEST_PATH, 'utf-8');
    manifest = JSON.parse(manifestContent);
  } else {
    // Create new manifest
    manifest = {
      version: '1.0.0',
      lastUpdated: new Date().toISOString(),
      totalFonts: 0,
      fonts: [],
    };
  }
  
  // Create manifest entry
  const manifestEntry = {
    id: fontRecord.id,
    name: fontRecord.name,
    family: fontRecord.family,
    category: fontRecord.category,
    styles: fontRecord.styles,
    tags: fontRecord.tags || [],
    uploadedAt: fontRecord.uploadedAt,
    indexedAt: fontRecord.indexedAt,
  };
  
  // Check if font already exists in manifest
  const existingIndex = manifest.fonts.findIndex((f) => f.id === fontId);
  if (existingIndex >= 0) {
    logInfo(`Font ${fontId} already exists in manifest, updating...`);
    manifest.fonts[existingIndex] = manifestEntry;
  } else {
    manifest.fonts.push(manifestEntry);
  }
  
  // Sort fonts by name and update metadata
  manifest.fonts.sort((a, b) => a.name.localeCompare(b.name));
  manifest.totalFonts = manifest.fonts.length;
  manifest.lastUpdated = new Date().toISOString();
  
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf-8');
  logSuccess(`Manifest updated: ${manifest.totalFonts} fonts`);

  // Step 9: Cleanup
  logInfo('Cleaning up temporary files...');
  fs.rmSync(TEMP_DIR, { recursive: true, force: true });
  logSuccess('Cleanup complete');

  logSuccess(`Font ${familyName} uploaded successfully!`);
  logInfo(`Bundle: ${bundleUri}`);
  logInfo(`Files: ${uploadedFiles.length} font files uploaded`);
}

// Main
const zipPath = process.argv[2];

if (!zipPath) {
  logError('Usage: node upload-font-to-arweave.ts <path-to-font-bundle.zip>');
  process.exit(1);
}

uploadFont(zipPath).catch((error) => {
  logError(`Upload failed: ${error.message}`);
  process.exit(1);
});

