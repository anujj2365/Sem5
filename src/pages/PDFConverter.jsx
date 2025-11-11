import { useState, useRef, useEffect } from 'react';
import { translateText } from '../api/geminiService';
import Loader from '../components/Loader';
import '../styles/pdfConverter.css';
import '../styles/custom.css';

// Note: PDF.js will be loaded from CDN in index.html
// mammoth is already installed as a dependency

const PDFConverter = () => {
  const [filesToProcess, setFilesToProcess] = useState([]);
  const [processedFiles, setProcessedFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState({ current: 0, total: 0, fileName: '' });
  const [selectedLanguage, setSelectedLanguage] = useState('hi'); // Default to Hindi
  const [translations, setTranslations] = useState({});
  
  const fileInputRef = useRef(null);
  const uploadAreaRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  // Check if PDF.js is loaded
  useEffect(() => {
    const checkPDFjs = () => {
      if (typeof window !== 'undefined' && window.pdfjsLib) {
        // PDF.js is loaded, set up worker
        if (window.pdfjsLib.GlobalWorkerOptions) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = 
            'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        }
      } else {
        // Retry after a short delay
        setTimeout(checkPDFjs, 100);
      }
    };
    checkPDFjs();
  }, []);

  // Handle file input change
  const handleFileInputChange = (e) => {
    const files = Array.from(e.target.files);
    handleFiles(files);
  };

  // Handle files
  const handleFiles = (files) => {
    const validFiles = files.filter(file => {
      const ext = file.name.split('.').pop().toLowerCase();
      return ['pdf', 'doc', 'docx'].includes(ext);
    });

    if (validFiles.length === 0) {
      setError('Please select PDF, DOC, or DOCX files only.');
      return;
    }

    const newFiles = validFiles.filter(file => {
      return !filesToProcess.find(f => f.name === file.name && f.size === file.size);
    });

    if (newFiles.length > 0) {
      setFilesToProcess(prev => [...prev, ...newFiles]);
      setError('');
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  };

  // Format file size
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Convert PDF to text
  const convertPDFToText = async (file) => {
    // Wait for PDF.js to be available
    let retries = 0;
    while (!window.pdfjsLib && retries < 50) {
      await new Promise(resolve => setTimeout(resolve, 100));
      retries++;
    }

    if (!window.pdfjsLib) {
      throw new Error('PDF.js is not loaded. Please refresh the page and try again.');
    }

    // Ensure worker is configured
    if (window.pdfjsLib.GlobalWorkerOptions && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map(item => item.str).join(' ');
      fullText += pageText + '\n\n';
    }

    return fullText.trim();
  };

  // Convert DOCX to text
  const convertDOCXToText = async (file) => {
    const mammoth = await import('mammoth');
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer: arrayBuffer });

    if (result.messages.length > 0) {
      console.warn('DOCX conversion warnings:', result.messages);
    }

    return result.value;
  };

  // Convert file to text
  const convertToText = async (file) => {
    const ext = file.name.split('.').pop().toLowerCase();

    if (ext === 'pdf') {
      return await convertPDFToText(file);
    } else if (ext === 'docx') {
      return await convertDOCXToText(file);
    } else if (ext === 'doc') {
      throw new Error('DOC format is not supported. Please convert to DOCX first or use PDF.');
    } else {
      throw new Error('Unsupported file format');
    }
  };

  // Process all files
  const processFiles = async () => {
    if (filesToProcess.length === 0) return;

    setLoading(true);
    setError('');
    setProcessedFiles([]);
    setTranslations({});

    const results = [];

    for (let i = 0; i < filesToProcess.length; i++) {
      const file = filesToProcess[i];
      const progressPercent = ((i + 1) / filesToProcess.length) * 100;

      setProgress({
        current: i + 1,
        total: filesToProcess.length,
        fileName: file.name,
        percent: progressPercent
      });

      try {
        const text = await convertToText(file);
        results.push({
          file: file,
          text: text,
          status: 'success',
          error: null
        });
      } catch (error) {
        console.error(`Error processing ${file.name}:`, error);
        results.push({
          file: file,
          text: '',
          status: 'error',
          error: error.message
        });
      }
    }

    setProcessedFiles(results);
    setProgress({ current: 0, total: 0, fileName: '', percent: 0 });
    setLoading(false);
  };

  // Translate all processed files
  const translateFiles = async () => {
    if (processedFiles.length === 0) return;

    setLoading(true);
    setError('');
    const newTranslations = {};

    try {
      for (const fileResult of processedFiles) {
        if (fileResult.status === 'success' && fileResult.text) {
          try {
            const translation = await translateText(fileResult.text, selectedLanguage);
            newTranslations[fileResult.file.name] = translation;
          } catch (error) {
            console.error(`Error translating ${fileResult.file.name}:`, error);
            newTranslations[fileResult.file.name] = `Translation failed: ${error.message}`;
          }
        }
      }

      setTranslations(newTranslations);
    } catch (error) {
      setError(`Translation failed: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Download text file
  const downloadText = (fileName, text) => {
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName.replace(/\.[^/.]+$/, '') + '.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Remove file from processing list
  const removeFile = (fileName) => {
    setFilesToProcess(prev => prev.filter(f => f.name !== fileName));
    setProcessedFiles(prev => prev.filter(f => f.file.name !== fileName));
    setTranslations(prev => {
      const newTranslations = { ...prev };
      delete newTranslations[fileName];
      return newTranslations;
    });
  };

  // Clear all files
  const clearAll = () => {
    setFilesToProcess([]);
    setProcessedFiles([]);
    setTranslations({});
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="pdf-converter-container">
      {/* Main Content */}
      <div className="main-content">
        {/* Welcome Section */}
        <div className="welcome-section">
          <h2 className="welcome-title">PDF & DOCX Converter</h2>
          <p className="welcome-subtitle">Convert PDFs and DOCX files to text and translate them to your preferred language</p>
        </div>
        {/* Upload Section */}
        <div className="upload-section">
          <div className="upload-header">
            <h3 className="upload-title">Upload PDF or DOCX Files</h3>
            <p className="upload-subtitle">Drag and drop files or click to select</p>
          </div>

          <div
            ref={uploadAreaRef}
            className={`upload-area ${isDragging ? 'dragover' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="upload-icon-container">
              <div className="upload-icon">
                <svg width="48" height="48" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
            </div>
            <div className="upload-text">
              <div className="upload-main-text">Click to upload or drag and drop</div>
              <div className="upload-sub-text">PDF, DOC, or DOCX files</div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx"
              onChange={handleFileInputChange}
              style={{ display: 'none' }}
            />
          </div>

          {/* File List */}
          {filesToProcess.length > 0 && (
            <div className="file-list-container">
              <div className="file-list-header">
                <h3>Files to Process ({filesToProcess.length})</h3>
                <button className="clear-button" onClick={clearAll}>Clear All</button>
              </div>
              <div className="file-list">
                {filesToProcess.map((file, index) => (
                  <div key={index} className="file-item">
                    <div className="file-info">
                      <div className="file-name">{file.name}</div>
                      <div className="file-size">{formatFileSize(file.size)}</div>
                    </div>
                    <button className="remove-button" onClick={() => removeFile(file.name)}>×</button>
                  </div>
                ))}
              </div>
              <button className="process-button" onClick={processFiles} disabled={loading}>
                {loading ? 'Processing...' : `Process ${filesToProcess.length} File(s)`}
              </button>
            </div>
          )}

          {/* Progress Bar */}
          {loading && progress.total > 0 && (
            <div className="progress-container">
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${progress.percent}%` }}></div>
              </div>
              <div className="progress-text">
                Processing {progress.current} of {progress.total}: {progress.fileName}
              </div>
            </div>
          )}
        </div>

        {/* Error Message */}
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

        {/* Translation Controls */}
        {processedFiles.length > 0 && (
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
              <button
                className="translate-button primary"
                onClick={translateFiles}
                disabled={loading}
              >
                {loading ? 'Translating...' : `Translate to ${selectedLanguage === 'en' ? 'English' : selectedLanguage === 'hi' ? 'Hindi' : 'Marathi'}`}
              </button>
            </div>
          </div>
        )}

        {/* Results Section */}
        {processedFiles.length > 0 && (
          <div className="results-section">
            <div className="results-header">
              <h3 className="results-title">Conversion Results</h3>
              <p className="results-subtitle">Your files have been processed successfully</p>
            </div>

            <div className="results-grid">
              {processedFiles.map((fileResult, index) => (
                <div key={index} className="result-item">
                  <div className="result-header">
                    <div className="result-title">{fileResult.file.name}</div>
                    <div className="result-actions">
                      {fileResult.status === 'success' && fileResult.text && (
                        <button
                          className="download-btn"
                          onClick={() => downloadText(fileResult.file.name, fileResult.text)}
                        >
                          Download TXT
                        </button>
                      )}
                    </div>
                  </div>

                  {fileResult.status === 'success' ? (
                    <div className="result-content">
                      <div className="preview-text">
                        {fileResult.text.substring(0, 500)}
                        {fileResult.text.length > 500 && '...'}
                      </div>

                      {/* Translation */}
                      {translations[fileResult.file.name] && (
                        <div className="translation-section">
                          <h4 className="translation-title">
                            Translation ({selectedLanguage === 'en' ? 'English' : selectedLanguage === 'hi' ? 'Hindi' : 'Marathi'})
                          </h4>
                          <div className="translation-text">
                            {translations[fileResult.file.name].substring(0, 500)}
                            {translations[fileResult.file.name].length > 500 && '...'}
                          </div>
                          <button
                            className="download-btn translation"
                            onClick={() => downloadText(`${fileResult.file.name}_translated`, translations[fileResult.file.name])}
                          >
                            Download Translation
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="error-message">
                      Error: {fileResult.error || 'Unknown error'}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {loading && <Loader />}
      </div>
    </div>
  );
};

export default PDFConverter;
