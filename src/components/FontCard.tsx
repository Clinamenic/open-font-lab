import React, { useState, useEffect, useMemo } from 'react';
import type { FontRecord, FontManifestEntry, FontFile } from '../types/font';
import { loadFont } from '../services/font-loader-service';
import { loadFontFile } from '../services/font-loader';
import { getBestFormatFiles } from '../utils/font-utils';
import { createDisplayLabel } from '../utils/font-weight-mapper';

interface FontCardProps {
  font: FontRecord | FontManifestEntry;
  onClick?: () => void;
  sampleText?: string;
  fontSize?: number;
}

export function FontCard({ font, onClick, sampleText, fontSize = 16 }: FontCardProps) {
  const [fullFont, setFullFont] = useState<FontRecord | null>(
    'files' in font ? font : null
  );
  const [selectedFile, setSelectedFile] = useState<FontFile | null>(null);
  const [loading, setLoading] = useState(false);

  // Load full font data if we only have manifest entry
  useEffect(() => {
    if (!fullFont && 'id' in font && !('files' in font)) {
      setLoading(true);
      loadFont(font.id)
        .then((loaded) => {
          setFullFont(loaded);
          setLoading(false);
        })
        .catch((error) => {
          console.error(`Failed to load font ${font.id}:`, error);
          setLoading(false);
        });
    }
  }, [font, fullFont]);

  // Get filtered files (best format per weight/style combo)
  const filteredFiles = useMemo(() => {
    if (!fullFont) return [];
    return getBestFormatFiles(fullFont.files);
  }, [fullFont]);

  // Set initial selected file (regular 400 or first available)
  useEffect(() => {
    if (filteredFiles.length > 0 && !selectedFile) {
      const regularFile =
        filteredFiles.find((f) => f.weight === 400 && f.style === 'normal') ||
        filteredFiles[0];
      setSelectedFile(regularFile);
    }
  }, [filteredFiles, selectedFile]);

  // Load the selected font file
  useEffect(() => {
    if (selectedFile && fullFont) {
      loadFontFile(selectedFile, fullFont.family).catch((error) => {
        console.error('Failed to load font file:', error);
      });
    }
  }, [selectedFile, fullFont]);

  const handleStyleChange = (txId: string) => {
    const file = filteredFiles.find((f) => f.txId === txId);
    if (file) {
      setSelectedFile(file);
    }
  };

  const getFontStyleLabel = (file: FontFile) => {
    // Use displayName from metadata if available, otherwise generate it
    if (file.displayName) {
      return file.displayName;
    }
    return createDisplayLabel(file.weight, file.style);
  };

  // Calculate adjusted font size with UI multiplier
  // Prefer fullFont.uiSizeMult if available, otherwise use font.uiSizeMult, default to 1.0
  const uiSizeMult = fullFont?.uiSizeMult ?? font.uiSizeMult ?? 1.0;
  const adjustedFontSize = fontSize * uiSizeMult;

  // If we're still loading full font data, show loading state
  if (loading || !fullFont) {
    const displayText = sampleText && sampleText.trim() ? sampleText : font.name;
    return (
      <article className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}>
          <h3 className="card-title" style={{ fontFamily: 'var(--font-sans)', margin: 0 }}>
            {font.name}
          </h3>
        <div className="card-header-controls">
          <span className="badge badge-primary">OFL</span>
        </div>
        </div>
        <p className="card-body" style={{ fontFamily: font.family, margin: 0, fontSize: `${adjustedFontSize}px`, marginBottom: 'var(--space-md)' }}>
          {displayText}
        </p>
      </article>
    );
  }

  return (
    <article
      className="card"
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      <div
        className="card-header"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3
          className="card-title"
          style={{
            fontFamily: 'var(--font-sans)',
            margin: 0,
          }}
        >
          {fullFont.name}
        </h3>
        <div className="card-header-controls">
          {filteredFiles.length > 0 && (
            <select
              className="form-select form-select-sm"
              value={selectedFile?.txId || ''}
              onChange={(e) => handleStyleChange(e.target.value)}
              onClick={(e) => e.stopPropagation()}
            >
              {filteredFiles.map((file) => (
                <option key={file.txId} value={file.txId}>
                  {getFontStyleLabel(file)}
                </option>
              ))}
            </select>
          )}
          <span className="badge badge-primary">OFL</span>
        </div>
      </div>

      <p
        className="card-body"
        style={{
          fontFamily: fullFont.family,
          fontWeight: selectedFile?.weight || 400,
          fontStyle: selectedFile?.style || 'normal',
          fontSize: `${adjustedFontSize}px`,
          margin: 0,
          marginBottom: 'var(--space-md)',
        }}
      >
        {sampleText && sampleText.trim() ? sampleText : fullFont.name}
      </p>
    </article>
  );
}


