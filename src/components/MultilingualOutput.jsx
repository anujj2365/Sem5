import { useState } from "react";

const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'hi', name: 'Hindi', flag: '🇮🇳' },
  { code: 'mr', name: 'Marathi', flag: '🇮🇳' }
];

export default function MultilingualOutput({ originalText, translations = {}, onLanguageSelect }) {
  const [selectedLanguages, setSelectedLanguages] = useState(['hi', 'mr']);
  const [showAllLanguages, setShowAllLanguages] = useState(false);

  const handleLanguageToggle = (langCode) => {
    if (selectedLanguages.includes(langCode)) {
      setSelectedLanguages(selectedLanguages.filter(lang => lang !== langCode));
    } else {
      setSelectedLanguages([...selectedLanguages, langCode]);
    }
  };

  const downloadTranslation = (language, content) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `translation_${language}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadAllTranslations = () => {
    const allContent = Object.entries(translations)
      .map(([lang, content]) => `=== ${lang.toUpperCase()} ===\n${content}\n`)
      .join('\n');
    
    const blob = new Blob([allContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "all_translations.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="multilingual-output">
      <div className="multilingual-header">
        <h3 className="multilingual-title">Multilingual Translations</h3>
        <div className="multilingual-controls">
          <button 
            className="multilingual-toggle"
            onClick={() => setShowAllLanguages(!showAllLanguages)}
          >
            {showAllLanguages ? 'Hide' : 'Show'} All Languages
          </button>
          <button 
            className="download-all-button"
            onClick={downloadAllTranslations}
            disabled={Object.keys(translations).length === 0}
          >
            📥 Download All
          </button>
        </div>
      </div>

      {/* Language Selection */}
      <div className="language-selection">
        <h4 className="language-selection-title">Select Languages to Translate:</h4>
        <div className="language-grid">
          {SUPPORTED_LANGUAGES.map((lang) => (
            <label key={lang.code} className="language-option">
              <input
                type="checkbox"
                checked={selectedLanguages.includes(lang.code)}
                onChange={() => handleLanguageToggle(lang.code)}
              />
              <span className="language-flag">{lang.flag}</span>
              <span className="language-name">{lang.name}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Original Text */}
      <div className="translation-card original-text">
        <div className="translation-header">
          <h4 className="translation-title">Original Text</h4>
        <div className="translation-controls">
          <button
            className="download-button"
            onClick={() => downloadTranslation('original', originalText)}
          >
            📥 Download Original
          </button>
        </div>
        </div>
        <div className="translation-content">
          <pre className="translation-text">{originalText}</pre>
        </div>
      </div>

      {/* Translations */}
      <div className="translations-grid">
        {Object.entries(translations).map(([langCode, content]) => {
          const language = SUPPORTED_LANGUAGES.find(l => l.code === langCode);
          return (
            <div key={langCode} className="translation-card">
              <div className="translation-header">
                <h4 className="translation-title">
                  {language?.flag} {language?.name || langCode.toUpperCase()}
                </h4>
                <div className="translation-controls">
                  <button
                    className="download-button"
                    onClick={() => downloadTranslation(langCode, content)}
                  >
                    📥 Download
                  </button>
                </div>
              </div>
              <div className="translation-content">
                <pre className="translation-text">{content}</pre>
              </div>
            </div>
          );
        })}
      </div>

      {Object.keys(translations).length === 0 && (
        <div className="no-translations">
          <p>No translations available yet. Upload a document to get started.</p>
        </div>
      )}
    </div>
  );
}
