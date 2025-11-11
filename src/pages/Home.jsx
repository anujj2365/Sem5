import { useState } from "react";
import FileUpload from "../components/FileUpload";
import Loader from "../components/Loader";
import MultilingualOutput from "../components/MultilingualOutput";
import { translateText, summarizeText, extractEntities, analyzeImage, testApiConnection, resetQuotaState } from "../api/geminiService";

export default function Home() {
  const [sourceText, setSourceText] = useState("");
  const [translations, setTranslations] = useState({});
  const [summary, setSummary] = useState("");
  const [entities, setEntities] = useState("");
  const [multipleFiles, setMultipleFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState('en'); // Default to English
  const [apiStatus, setApiStatus] = useState("");

  const testApi = async () => {
    setApiStatus("Testing API connection...");
    try {
      const result = await testApiConnection();
      if (result.success) {
        setApiStatus(`✅ API connection successful! Using API key ending in: ${result.apiKeySuffix || '****'}`);
      } else if (result.quotaExceeded) {
        setApiStatus(`⚠️ API quota exceeded. Using fallback mode. ${result.error}`);
      } else {
        setApiStatus(`❌ API connection failed: ${result.error}`);
      }
    } catch (error) {
      setApiStatus(`❌ API test error: ${error.message}`);
    }
  };

  const handleResetQuota = () => {
    resetQuotaState();
    setApiStatus("🔄 Quota state has been reset. Try testing the API connection again.");
  };

  const process = async (text) => {
    setError("");
    setLoading(true);
    
    // Check if it's image data
    if (typeof text === 'object' && text.type === 'image') {
      try {
        console.log('Processing image:', text.name);
        const imageAnalysis = await analyzeImage(text);
        setSourceText(imageAnalysis);
        setTranslations({});
        setSummary("");
        setEntities("");
      } catch (e) {
        setError("Image analysis failed. Please try again.");
        console.error("Image analysis error:", e);
      }
    } else {
      setSourceText(text);
      setTranslations({});
      setSummary("");
      setEntities("");
    }
    
    setLoading(false);
  };

  const handleTranslate = async () => {
    if (!sourceText) return;
    
    setError("");
    setLoading(true);
    
    try {
      // Process all operations in parallel
      const [summaryText, entitiesText] = await Promise.all([
        summarizeText(sourceText, selectedLanguage),
        extractEntities(sourceText)
      ]);
      
      // Handle translation based on selected language
      if (selectedLanguage === 'en') {
        // For English, use original text
        setTranslations({ [selectedLanguage]: sourceText });
        setSummary(summaryText);
      } else {
        // For Hindi/Marathi, translate the main text
        const translation = await translateText(sourceText, selectedLanguage);
        setTranslations({ [selectedLanguage]: translation });
        setSummary(summaryText); // Summary is already in the target language
      }
      
      // Set entities in English
      setEntities(entitiesText);
      
    } catch (e) {
      console.error("Translation error:", e);
      // Don't show error if it's just a fallback being used
      if (!e.message.includes('Fallback')) {
        setError("Translation failed. Please check your API key and try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const processMultipleFiles = async (files) => {
    setError("");
    setLoading(true);
    
    try {
      const processedFiles = [];
      
      for (const file of files) {
        // Check if it's image data
        if (typeof file.content === 'object' && file.content.type === 'image') {
          try {
            console.log('Processing image:', file.content.name);
            const imageAnalysis = await analyzeImage(file.content);
            processedFiles.push({
              ...file,
              content: imageAnalysis
            });
          } catch (e) {
            console.error(`Error processing image ${file.content.name}:`, e);
            processedFiles.push({
              ...file,
              content: `Error analyzing image: ${file.content.name}`
            });
          }
        } else {
          processedFiles.push(file);
        }
      }
      
      setMultipleFiles(processedFiles);
    } catch (e) {
      setError("File processing failed. Please try again.");
      console.error("File processing error:", e);
    }
    
    setLoading(false);
  };

  const handleTranslateMultiple = async () => {
    if (multipleFiles.length === 0) return;
    
    setError("");
    setLoading(true);
    
    try {
      // Process each file
      const fileResults = [];
      for (const file of multipleFiles) {
        const [summaryText, entitiesText] = await Promise.all([
          summarizeText(file.content, selectedLanguage),
          extractEntities(file.content)
        ]);
        
        // Handle translation based on selected language
        if (selectedLanguage === 'en') {
          // For English, use original text
          fileResults.push({
            ...file,
            translations: { [selectedLanguage]: file.content },
            summary: summaryText,
            entities: entitiesText
          });
        } else {
          // For Hindi/Marathi, translate the main text
          const translation = await translateText(file.content, selectedLanguage);
          
          fileResults.push({
            ...file,
            translations: { [selectedLanguage]: translation },
            summary: summaryText, // Summary is already in the target language
            entities: entitiesText
          });
        }
      }
      
      setMultipleFiles(fileResults);
    } catch (e) {
      console.error("Translation error:", e);
      // Don't show error if it's just a fallback being used
      if (!e.message.includes('Fallback')) {
        setError("Translation failed. Please check your API key and try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const downloadAsTxt = (label, content) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${label}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-container">
      {/* Modern Header */}
      <div className="modern-header">
        <div className="header-content">
          <div className="header-left">
            <div className="header-logo">
              <span>AI</span>
            </div>
            <div>
            <h1 className="header-title">Student Document Converter</h1>
            <p className="header-subtitle">Convert your study materials to Hindi and Marathi</p>
            </div>
          </div>
          <div className="header-right">
            <button className="header-button">
              <svg width="20" height="20" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd"/>
              </svg>
            </button>
            <div className="header-profile"></div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        {/* Welcome Section */}
        <div className="welcome-section">
          <h2 className="welcome-title">Convert Your Study Materials</h2>
          <p className="welcome-subtitle">Upload your notes, PDFs, and documents to convert them into Hindi and Marathi for better understanding and learning.</p>
        </div>

        {/* Feature Cards Grid */}
        <div className="features-grid">
          {/* Add Files Card */}
          <div className="feature-card add-files">
            <div className="feature-icon add-files">
              <svg fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2H4zm2 6a2 2 0 114 0 2 2 0 01-4 0zm6 0a2 2 0 114 0 2 2 0 01-4 0z" clipRule="evenodd"/>
              </svg>
            </div>
            <h3 className="feature-title">Upload Documents</h3>
            <p className="feature-description">Upload your study materials in various formats - PDFs, Word docs, text files, and more.</p>
          </div>

          {/* Translate Card */}
          <div className="feature-card translate">
            <div className="feature-icon translate">
              <svg fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M7 2a1 1 0 011 1v1h3a1 1 0 110 2H9.578a18.87 18.87 0 01-1.724 4.78c.29.354.596.696.914 1.026a1 1 0 11-1.44 1.389c-.188-.196-.373-.396-.554-.6a19.098 19.098 0 01-3.107 3.567 1 1 0 01-1.334-1.49 17.087 17.087 0 003.13-3.733 18.992 18.992 0 01-1.487-2.494 1 1 0 111.79-.89c.234.47.489.928.764 1.372.417-.934.752-1.913.997-2.927H3a1 1 0 110-2h3V3a1 1 0 011-1zm6 6a1 1 0 01.894.553l2.991 5.982a.869.869 0 01.02.037l.99 1.98a1 1 0 11-1.79.895L15.383 16h-4.764l-.724 1.447a1 1 0 11-1.788-.894l.99-1.98.019-.038 2.99-5.982A1 1 0 0113 8zm-1.382 6h2.764L13 11.236 11.618 14z" clipRule="evenodd"/>
              </svg>
            </div>
            <h3 className="feature-title">Convert to Hindi & Marathi</h3>
            <p className="feature-description">Get accurate translations of your study materials in Hindi and Marathi for better understanding.</p>
          </div>

          {/* Audio Chat Card */}
          <div className="feature-card audio-chat">
            <div className="feature-icon audio-chat">
              <svg fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5.002 5.002 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd"/>
              </svg>
            </div>
            <h3 className="feature-title">Study Analysis</h3>
            <p className="feature-description">Get detailed analysis of your study materials including summaries and key points extraction.</p>
          </div>

          {/* Add Images Card */}
          <div className="feature-card add-images">
            <div className="feature-icon add-images">
              <svg fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd"/>
              </svg>
            </div>
            <h3 className="feature-title">Download Results</h3>
            <p className="feature-description">Download your converted study materials in Hindi and Marathi for offline study.</p>
          </div>
        </div>

        {/* API Test Section */}
        <div className="api-test-section">
          <div className="api-test-header">
            <h3 className="api-test-title">API Connection Test</h3>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button className="api-test-button" onClick={testApi}>
                Test API Connection
              </button>
              <button 
                className="api-test-button" 
                onClick={handleResetQuota}
                style={{ backgroundColor: '#ff6b6b' }}
              >
                Reset Quota State
              </button>
            </div>
          </div>
          {apiStatus && (
            <div className="api-status">
              <p className="api-status-text">{apiStatus}</p>
            </div>
          )}
          
          {/* Quota Information */}
          <div className="quota-info">
            <h4 className="quota-title">📊 API Quota Information</h4>
            <div className="quota-details">
              <p><strong>Free Tier Limit:</strong> 50 requests per day</p>
              <p><strong>Current Status:</strong> {apiStatus.includes('quota exceeded') ? '⚠️ Quota Exceeded' : '✅ Available'}</p>
              <p><strong>Fallback Mode:</strong> Basic translation and analysis available when quota exceeded</p>
            </div>
          </div>
        </div>

        {/* Document Upload Section */}
        <div className="upload-section">
          <div className="upload-header">
            <h3 className="upload-title">Upload Your Study Materials</h3>
            <p className="upload-subtitle">Upload your notes, PDFs, or documents to convert them to Hindi or Marathi</p>
          </div>
          <FileUpload onTextReady={process} onMultipleFilesReady={processMultipleFiles} />
        </div>

        {/* Language Selection and Translation Controls */}
        {(sourceText || multipleFiles.length > 0) && (
          <div className="translation-controls-section">
            <div className="translation-controls">
              <div className="language-selection">
                <label htmlFor="language-select" className="language-label">
                  Select Translation Language:
                </label>
                        <select
                          id="language-select"
                          value={selectedLanguage}
                          onChange={(e) => setSelectedLanguage(e.target.value)}
                          className="language-select"
                        >
                          <option value="en">English</option>
                          <option value="hi">Hindi (हिंदी)</option>
                          <option value="mr">Marathi (मराठी)</option>
                        </select>
              </div>
              
              <div className="translate-buttons">
                {sourceText && (
                  <button 
                    className="translate-button primary"
                    onClick={handleTranslate}
                    disabled={loading}
                  >
                    {loading ? 'Translating...' : `Translate to ${selectedLanguage === 'en' ? 'English' : selectedLanguage === 'hi' ? 'Hindi' : 'Marathi'}`}
                  </button>
                )}
                
                {multipleFiles.length > 0 && (
                  <button 
                    className="translate-button secondary"
                    onClick={handleTranslateMultiple}
                    disabled={loading}
                  >
                    {loading ? 'Translating...' : `Translate All Files to ${selectedLanguage === 'en' ? 'English' : selectedLanguage === 'hi' ? 'Hindi' : 'Marathi'}`}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}


        {/* Results Section */}
        {loading && <Loader />}
        {error && (
          <div className="error-container">
            <div className="error-content">
              <svg className="error-icon" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
              </svg>
              <p className="error-text">{error}</p>
            </div>
          </div>
        )}

        {!loading && (sourceText || multipleFiles.length > 0) && (
          <div className="results-section">
            {/* Results Header */}
            <div className="results-header">
              <h3 className="results-title">Document Analysis Results</h3>
              <p className="results-subtitle">Your document(s) have been processed successfully</p>
            </div>

            {/* Multilingual Output */}
            {sourceText && (
              <div className="multilingual-section">
                <MultilingualOutput 
                  originalText={sourceText} 
                  translations={translations}
                  showOnlySelected={true}
                />
                
                {/* Summary in selected language */}
                {summary && (
                  <div className="summary-section">
                    <div className="summary-card">
                      <div className="summary-header">
                        <h4 className="summary-title">
                          Summary ({selectedLanguage === 'en' ? 'English' : selectedLanguage === 'hi' ? 'Hindi' : 'Marathi'})
                        </h4>
                        <button
                          className="download-button summary"
                          onClick={() => downloadAsTxt("summary", summary)}
                        >
                          Download Summary
                        </button>
                      </div>
                      <div className="summary-content">
                        <pre className="summary-text">{summary}</pre>
                      </div>
                    </div>
                  </div>
                )}

                {/* Key Entities in English */}
                {entities && (
                  <div className="entities-section">
                    <div className="entities-card">
                      <div className="entities-header">
                        <h4 className="entities-title">
                          Key Entities (English)
                        </h4>
                        <button
                          className="download-button entities"
                          onClick={() => downloadAsTxt("entities", entities)}
                        >
                          Download Entities
                        </button>
                      </div>
                      <div className="entities-content">
                        <pre className="entities-text">{entities}</pre>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Multiple Files Results */}
            {multipleFiles.length > 0 && (
              <div className="multiple-files-section">
                <h3 className="multiple-files-title">Multiple Files Results</h3>
                {multipleFiles.map((file, index) => (
                  <div key={index} className="file-result-card">
                    <div className="file-result-header">
                      <h4 className="file-result-title">{file.name}</h4>
                      <span className="file-result-size">({(file.size / 1024).toFixed(1)} KB)</span>
                    </div>
                    <MultilingualOutput 
                      originalText={file.content} 
                      translations={file.translations}
                    />
                    
                    {/* Summary for each file */}
                    {file.summary && (
                      <div className="file-summary-section">
                        <div className="file-summary-card">
                          <div className="file-summary-header">
                            <h5 className="file-summary-title">
                              Summary ({selectedLanguage === 'en' ? 'English' : selectedLanguage === 'hi' ? 'Hindi' : 'Marathi'})
                            </h5>
                            <button
                              className="download-button file-summary"
                              onClick={() => downloadAsTxt(`${file.name}-summary`, file.summary)}
                            >
                              Download Summary
                            </button>
                          </div>
                          <div className="file-summary-content">
                            <pre className="file-summary-text">{file.summary}</pre>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Entities for each file */}
                    {file.entities && (
                      <div className="file-entities-section">
                        <div className="file-entities-card">
                          <div className="file-entities-header">
                            <h5 className="file-entities-title">
                              Key Entities (English)
                            </h5>
                            <button
                              className="download-button file-entities"
                              onClick={() => downloadAsTxt(`${file.name}-entities`, file.entities)}
                            >
                              Download Entities
                            </button>
                          </div>
                          <div className="file-entities-content">
                            <pre className="file-entities-text">{file.entities}</pre>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

          </div>
        )}
      </div>
    </div>
  );
}


