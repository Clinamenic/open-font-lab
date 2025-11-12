import React, { useState, useMemo, useRef, useEffect } from 'react';
import type { FontRecord, FontManifestEntry } from '../types/font';
import { loadManifest, loadFont } from '../services/font-loader-service';
import { FontCard } from './FontCard';
import { FilterPanel } from './FilterPanel';

interface FontBrowserProps {
  onFontSelect?: (font: FontRecord) => void;
}

export function FontBrowser({ onFontSelect }: FontBrowserProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagFilterMode, setTagFilterMode] = useState<'any' | 'all'>('any');
  const [sampleText, setSampleText] = useState<string>('');
  const [fontSize, setFontSize] = useState<number>(16); // Default to 16px (1rem)
  const fontSizeRangeRef = useRef<HTMLInputElement>(null);

  // Load font manifest (lightweight metadata for browsing)
  const [fonts, setFonts] = React.useState<FontManifestEntry[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    loadManifest()
      .then((manifest) => {
        setFonts(manifest.fonts || []);
        setLoading(false);
      })
      .catch((error) => {
        console.error('Failed to load font manifest:', error);
        setFonts([]);
        setLoading(false);
      });
  }, []);

  // Filter fonts based on search and tag filters
  const filteredFonts = useMemo(() => {
    return fonts.filter((font) => {
      // Search filter
      if (
        searchQuery &&
        !font.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !font.family.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }

      // Tag filter
      if (selectedTags.length === 0) {
        return true; // Show all when no tags selected
      }

      const fontTags = font.tags || [];
      if (tagFilterMode === 'all') {
        // Font must have ALL selected tags
        return selectedTags.every((tag) => fontTags.includes(tag));
      } else {
        // Font must have ANY selected tag
        return selectedTags.some((tag) => fontTags.includes(tag));
      }
    });
  }, [fonts, searchQuery, selectedTags, tagFilterMode]);

  // Collect all available tags from fonts
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    fonts.forEach((font) => {
      (font.tags || []).forEach((tag) => tagSet.add(tag));
    });
    return Array.from(tagSet).sort();
  }, [fonts]);

  // Update range fill percentage based on fontSize value
  useEffect(() => {
    if (fontSizeRangeRef.current) {
      const input = fontSizeRangeRef.current;
      const min = parseFloat(input.min);
      const max = parseFloat(input.max);
      const value = parseFloat(input.value);
      const percentage = ((value - min) / (max - min)) * 100;
      
      const container = input.closest('.form-range-container') as HTMLElement;
      if (container) {
        container.style.setProperty('--fill-percentage', `${percentage}%`);
      }
    }
  }, [fontSize]);

  const handleFontSizeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newSize = Number(e.target.value);
    setFontSize(newSize);
  };

  return (
    <div className="page">
      <header className="page-header">
        <h1 className="page-title">Open Font Lab</h1>
        <p className="page-subtitle">
          Browse and test hundreds of OFL licensed fonts
        </p>
      </header>

      <div className="page-controls-toolbar">
        <div className="page-controls-toolbar-item">
          <textarea
            id="sample-text"
            className="form-input form-input-lg"
            placeholder="Type text to preview fonts..."
            value={sampleText}
            onChange={(e) => setSampleText(e.target.value)}
            rows={3}
            style={{
              resize: 'vertical',
              fontFamily: 'var(--font-sans)',
            }}
          />
        </div>
        <div className="page-controls-toolbar-item">
          <div className="form-range-container">
            <input
              ref={fontSizeRangeRef}
              id="font-size"
              type="range"
              min="12"
              max="48"
              step="1"
              value={fontSize}
              onChange={handleFontSizeChange}
              className="form-range"
            />
            <div className="form-range-display">
              <span className="form-range-label">{fontSize}px</span>
            </div>
          </div>
        </div>
      </div>

      <div className="page-controls">
        <div className="page-controls-filters">
          <div className="page-controls-search-row">
            <input
              type="search"
              className="form-input form-input-lg"
              placeholder="Search fonts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <div className="tag-filter-mode-toggle">
              <button
                type="button"
                className={`tag-filter-mode-option ${
                  tagFilterMode === 'any' ? 'tag-filter-mode-option--active' : ''
                }`}
                onClick={() => setTagFilterMode('any')}
              >
                Any
              </button>
              <button
                type="button"
                className={`tag-filter-mode-option ${
                  tagFilterMode === 'all' ? 'tag-filter-mode-option--active' : ''
                }`}
                onClick={() => setTagFilterMode('all')}
              >
                All
              </button>
            </div>
            <p className="text-sm text-secondary page-controls-results">
              {filteredFonts.length} font{filteredFonts.length !== 1 ? 's' : ''} found
            </p>
          </div>

          <FilterPanel
            tags={allTags}
            selectedTags={selectedTags}
            onTagsChange={setSelectedTags}
          />
        </div>
      </div>

      <div className="page-content">
        <div className="font-cards-grid">
          {filteredFonts.map((fontEntry) => (
            <FontCard
              key={fontEntry.id}
              font={fontEntry}
              sampleText={sampleText}
              fontSize={fontSize}
              onClick={async () => {
                try {
                  const fullFont = await loadFont(fontEntry.id);
                  onFontSelect?.(fullFont);
                } catch (error) {
                  console.error(`Failed to load font ${fontEntry.id}:`, error);
                }
              }}
            />
          ))}
        </div>

        {filteredFonts.length === 0 && (
          <div className="text-center" style={{ padding: 'var(--space-3xl)' }}>
            <p className="text-secondary">No fonts found matching your criteria.</p>
            <button
              className="btn btn-primary"
              style={{ marginTop: 'var(--space-md)' }}
              onClick={() => {
                setSearchQuery('');
                setSelectedTags([]);
              }}
            >
              Reset filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

