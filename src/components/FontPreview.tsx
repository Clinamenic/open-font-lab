import { useState, useEffect, useMemo, useRef } from 'react';
import type { FontRecord, FontFile } from '../types/font';
import { loadFontFile } from '../services/font-loader';
import { generateMultiFileCSSSnippet, copyToClipboard } from '../services/css-generator';
import { getSupplementalFilesFromBundle } from '../utils/font-utils';

interface FontPreviewProps {
  font: FontRecord;
  onBack: () => void;
}

export function FontPreview({ font, onBack }: FontPreviewProps) {
  const [selectedFiles, setSelectedFiles] = useState<FontFile[]>([]);
  const [previewText, setPreviewText] = useState('The quick brown fox jumps over the lazy dog');
  const [fontSize, setFontSize] = useState(24);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [previewFontFile, setPreviewFontFile] = useState<FontFile | null>(null);
  const previewAreaRef = useRef<HTMLDivElement>(null);

  // Get variants from font
  const variants = useMemo(() => {
    return font.variants;
  }, [font.variants]);

  // Get supplemental files from bundle
  const supplementalFiles = useMemo(() => {
    return getSupplementalFilesFromBundle(font.bundle);
  }, [font.bundle]);

  // Get license and readme files
  const licenseFile = useMemo(() => {
    return supplementalFiles.find((f) => f.type === 'license');
  }, [supplementalFiles]);

  const readmeFile = useMemo(() => {
    return supplementalFiles.find((f) => f.type === 'readme');
  }, [supplementalFiles]);

  // Load font files when component mounts or font changes
  useEffect(() => {
    const loadFonts = async () => {
      setLoading(true);
      try {
        // Load the first (regular) variant by default
        const regularVariant = variants.find(
          (v) => v.weight === 400 && v.style === 'normal'
        ) || variants[0];

        if (regularVariant && regularVariant.preferredFile) {
          const file = regularVariant.preferredFile;
          await loadFontFile(file, font.family);
          setSelectedFiles([file]);
          setPreviewFontFile(file);
        }
      } catch (error) {
        console.error('Failed to load font:', error);
      } finally {
        setLoading(false);
      }
    };

    loadFonts();
  }, [font, variants]);

  // Load selected font files
  useEffect(() => {
    const loadSelected = async () => {
      for (const file of selectedFiles) {
        try {
          await loadFontFile(file, font.family);
        } catch (error) {
          console.error('Failed to load font file:', error);
        }
      }
    };

    if (selectedFiles.length > 0) {
      loadSelected();
    }
  }, [selectedFiles, font.family]);

  // Load preview font file when it changes
  useEffect(() => {
    const loadPreviewFont = async () => {
      if (previewFontFile) {
        try {
          await loadFontFile(previewFontFile, font.family);
        } catch (error) {
          console.error('Failed to load preview font file:', error);
        }
      }
    };

    loadPreviewFont();
  }, [previewFontFile, font.family]);

  // Initialize preview area content on mount and handle loading state
  useEffect(() => {
    if (previewAreaRef.current) {
      if (loading) {
        previewAreaRef.current.textContent = 'Loading font...';
      } else if (previewAreaRef.current.textContent === '' || previewAreaRef.current.textContent === 'Loading font...') {
        previewAreaRef.current.textContent = previewText;
      }
    }
  }, [loading, previewText]);

  const handlePreviewVariantChange = (variantName: string) => {
    const variant = variants.find((v) => v.name === variantName);
    if (variant && variant.preferredFile) {
      setPreviewFontFile(variant.preferredFile);
    }
  };

  const toggleFile = (file: FontFile) => {
    setSelectedFiles((prev) => {
      const exists = prev.some((f) => f.txId === file.txId);
      if (exists) {
        return prev.filter((f) => f.txId !== file.txId);
      } else {
        return [...prev, file];
      }
    });
  };

  const handleCopyCSS = async () => {
    const css = generateMultiFileCSSSnippet(selectedFiles, font.family);
    const success = await copyToClipboard(css);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    // Open first font file or show all bundle files
    // For now, open the first font file's URI
    if (variants.length > 0 && variants[0].preferredFile) {
      window.open(variants[0].preferredFile.uri, '_blank');
    }
  };

  return (
    <div className="page">
      <header className="page-header page-header--compact">
        <button className="btn btn-ghost" onClick={onBack}>
          ← Back to Fonts
        </button>
        <h1 className="page-title page-title--inline">{font.name}</h1>
        <div className="flex gap-sm">
          <button
            className="btn btn-primary"
            onClick={handleDownload}
          >
            Download Bundle
          </button>
        </div>
      </header>

      <div className="page-content page-content--with-sidebar">
        <div className="flex flex-col gap-xl">
          <div className="section">
            <div className="section-controls">
              <label className="form-group">
                Style
                <select
                  className="form-select"
                  value={previewFontFile ? variants.find((v) => v.files.some((f) => f.txId === previewFontFile.txId))?.name || '' : ''}
                  onChange={(e) => handlePreviewVariantChange(e.target.value)}
                  disabled={loading}
                >
                  {variants.map((variant) => (
                    <option key={variant.name} value={variant.name}>
                      {variant.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="form-group">
                Size
                <input
                  type="range"
                  style={{ width: '200px' }}
                  min="12"
                  max="72"
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                />
                <span className="text-sm text-secondary">{fontSize}px</span>
              </label>
            </div>

            <div
              ref={previewAreaRef}
              className="preview-area"
              contentEditable
              suppressContentEditableWarning
              onInput={(e) => {
                const text = e.currentTarget.textContent || '';
                setPreviewText(text);
              }}
              style={{
                fontFamily: font.family,
                fontSize: `${fontSize}px`,
                fontWeight: previewFontFile?.weight || 400,
                fontStyle: previewFontFile?.style || 'normal',
              }}
            />
          </div>

          <div className="section">
            <h2 className="section-title">Select Font Files</h2>
            <div className="grid-auto-fill-sm">
              {variants.flatMap((variant) =>
                variant.files.map((file) => {
                  const isSelected = selectedFiles.some((f) => f.txId === file.txId);
                  return (
                    <button
                      key={file.txId}
                      className={`file-button ${isSelected ? 'file-button--selected' : ''}`}
                      onClick={() => toggleFile(file)}
                    >
                      <span className="file-button-weight">{file.weight}</span>
                      <span className="file-button-style">{file.style}</span>
                      <span className="file-button-format">{file.format}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <aside className="page-sidebar">
          <div className="section">
            <div className="section-header">
              <h2 className="section-title" style={{ margin: 0 }}>CSS Snippet</h2>
              <button
                className="btn btn-primary btn-sm"
                onClick={handleCopyCSS}
                disabled={selectedFiles.length === 0}
              >
                {copied ? 'Copied!' : 'Copy CSS'}
              </button>
            </div>
            <pre className="code-block">
              {selectedFiles.length > 0
                ? generateMultiFileCSSSnippet(selectedFiles, font.family)
                : 'Select font files to generate CSS'}
            </pre>
          </div>

          <div className="section">
            <h3 className="section-title section-title--small">Font Information</h3>
            <dl className="info-list">
              <dt>Family</dt>
              <dd>{font.family}</dd>
              <dt>Weights</dt>
              <dd>
                {Array.from(new Set(variants.map((v) => v.weight)))
                  .sort((a, b) => a - b)
                  .join(', ')}
              </dd>
              <dt>Variants</dt>
              <dd>{variants.map((v) => v.name).join(', ')}</dd>
              <dt>License</dt>
              <dd>{font.license}</dd>
              {licenseFile && (
                <>
                  <dt>License File</dt>
                  <dd>
                    <a href={licenseFile.uri} target="_blank" rel="noopener noreferrer">
                      {licenseFile.fileName}
                    </a>
                  </dd>
                </>
              )}
              {readmeFile && (
                <>
                  <dt>Readme</dt>
                  <dd>
                    <a href={readmeFile.uri} target="_blank" rel="noopener noreferrer">
                      {readmeFile.fileName}
                    </a>
                  </dd>
                </>
              )}
              {font.designer && (
                <>
                  <dt>Designer</dt>
                  <dd>{font.designer}</dd>
                </>
              )}
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}

