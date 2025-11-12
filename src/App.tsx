import React, { useState } from 'react';
import { FontBrowser } from './components/FontBrowser';
import { FontPreview } from './components/FontPreview';
import type { FontRecord } from './types/font';
import './App.css';

function App() {
  const [selectedFont, setSelectedFont] = useState<FontRecord | null>(null);

  const handleFontSelect = (font: FontRecord) => {
    setSelectedFont(font);
  };

  const handleBack = () => {
    setSelectedFont(null);
  };

  return (
    <div className="app">
      {selectedFont ? (
        <FontPreview font={selectedFont} onBack={handleBack} />
      ) : (
        <FontBrowser onFontSelect={handleFontSelect} />
      )}
    </div>
  );
}

export default App;

