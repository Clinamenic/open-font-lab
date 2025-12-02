import { useState, useEffect, useMemo } from 'react';
import type { FontRecord, FontManifestEntry, FontFile, FontVariant } from '../types/font';
import { loadFont } from '../services/font-loader-service';
import { loadFontFile } from '../services/font-loader';

interface FontCardProps {
  font: FontRecord | FontManifestEntry;
  onClick?: () => void;
  sampleText?: string;
  fontSize?: number;
}

export function FontCard({ font, onClick, sampleText, fontSize = 16 }: FontCardProps) {
  const isFullFont = 'variants' in font && 'bundle' in font;
  const [fullFont, setFullFont] = useState<FontRecord | null>(
    isFullFont ? (font as FontRecord) : null
  );
  const [selectedVariant, setSelectedVariant] = useState<FontVariant | null>(null);
  const [selectedFile, setSelectedFile] = useState<FontFile | null>(null);
  const [loading, setLoading] = useState(false);

  // Load full font data if we only have manifest entry
  useEffect(() => {
    if (!fullFont && !isFullFont && 'id' in font) {
      const fontId = (font as FontManifestEntry).id;
      setLoading(true);
      loadFont(fontId)
        .then((loaded) => {
          setFullFont(loaded);
          setLoading(false);
        })
        .catch((error) => {
          console.error(`Failed to load font ${fontId}:`, error);
          setLoading(false);
        });
    }
  }, [font, fullFont, isFullFont]);

  // Get variants from full font
  const variants = useMemo(() => {
    if (!fullFont) return [];
    return fullFont.variants;
  }, [fullFont]);

  // Set initial selected variant (regular 400 or first available)
  useEffect(() => {
    if (variants.length > 0 && !selectedVariant) {
      const regularVariant =
        variants.find((v) => v.weight === 400 && v.style === 'normal') ||
        variants[0];
      setSelectedVariant(regularVariant);
    }
  }, [variants, selectedVariant]);

  // Set selected file from variant's preferred file
  useEffect(() => {
    if (selectedVariant) {
      const file = selectedVariant.preferredFile || selectedVariant.files[0];
      setSelectedFile(file);
    }
  }, [selectedVariant]);

  // Load the selected font file
  useEffect(() => {
    if (selectedFile && fullFont) {
      loadFontFile(selectedFile, fullFont.family).catch((error) => {
        console.error('Failed to load font file:', error);
      });
    }
  }, [selectedFile, fullFont]);

  const handleVariantChange = (variantName: string) => {
    const variant = variants.find((v) => v.name === variantName);
    if (variant) {
      setSelectedVariant(variant);
    }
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
          {variants.length > 0 && (
            <select
              className="form-select form-select-sm"
              value={selectedVariant?.name || ''}
              onChange={(e) => handleVariantChange(e.target.value)}
              onClick={(e) => e.stopPropagation()}
            >
              {variants.map((variant) => (
                <option key={variant.name} value={variant.name}>
                  {variant.name}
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



