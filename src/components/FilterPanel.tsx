import React from 'react';
import { displayTag } from '../utils/tag-utils';

interface FilterPanelProps {
  tags: string[];
  selectedTags: string[];
  onTagsChange: (tags: string[]) => void;
}

export function FilterPanel({
  tags,
  selectedTags,
  onTagsChange,
}: FilterPanelProps) {
  const handleTagToggle = (tag: string) => {
    if (selectedTags.includes(tag)) {
      onTagsChange(selectedTags.filter((t) => t !== tag));
    } else {
      onTagsChange([...selectedTags, tag]);
    }
  };

  return (
    <div>
      <div className="form-group" style={{ marginBottom: 'var(--space-md)' }}>
        <label className="form-label">Tags</label>
        {tags.length === 0 ? (
          <div className="text-sm text-secondary" style={{ padding: 'var(--space-sm) 0' }}>
            No tags available
          </div>
        ) : (
          <ul className="tag-list">
            {tags.map((tag) => {
              const isSelected = selectedTags.includes(tag);
              return (
                <li key={tag} className="tag-item">
                  <button
                    type="button"
                    className={`tag ${isSelected ? 'tag--selected' : ''}`}
                    onClick={() => handleTagToggle(tag)}
                    aria-pressed={isSelected}
                  >
                    {displayTag(tag)}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}


