import { useState } from "react";
import { extractTextFromFile } from "../utils/fileHelper";

export default function FileUpload({ onTextReady, onMultipleFilesReady }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFile = async (file) => {
    setError("");
    setLoading(true);
    console.log('Processing single file:', file.name, 'Type:', file.type, 'Size:', file.size);
    
    try {
      const result = await extractTextFromFile(file);
      console.log('File processing result:', result ? 'Success' : 'No content');
      
      if (!result) throw new Error("Empty file or unreadable content");
      
      // Check if it's image data (object with type property)
      if (typeof result === 'object' && result.type === 'image') {
        console.log('Image file detected, passing image data');
        onTextReady(result);
      } else {
        console.log('Text extracted successfully, length:', result.length);
        onTextReady(result.trim());
      }
    } catch (e) {
      console.error('File processing error:', e);
      setError(`Failed to process ${file.name}. Enhanced support for PDF, DOCX, and image files. Please try again or convert to text format if issues persist.`);
    } finally {
      setLoading(false);
    }
  };

  const handleMultipleFiles = async (files) => {
    setError("");
    setLoading(true);
    const fileResults = [];
    
    console.log('Processing multiple files:', files.length);
    
    try {
      for (const file of files) {
        console.log('Processing file:', file.name);
        try {
          const result = await extractTextFromFile(file);
          if (result) {
            console.log('Successfully processed:', file.name);
            
            // Check if it's image data (object with type property)
            if (typeof result === 'object' && result.type === 'image') {
              console.log('Image file detected:', file.name);
              fileResults.push({
                name: file.name,
                content: result,
                size: file.size,
                type: file.type
              });
            } else {
              console.log('Text file processed:', file.name, 'Length:', result.length);
              fileResults.push({
                name: file.name,
                content: result.trim(),
                size: file.size,
                type: file.type
              });
            }
          } else {
            console.log('No content extracted from:', file.name);
          }
        } catch (e) {
          console.error(`Error processing ${file.name}:`, e);
        }
      }
      
      console.log('Processed files:', fileResults.length, 'out of', files.length);
      
      if (fileResults.length === 0) {
        throw new Error("No files could be processed");
      }
      
      if (onMultipleFilesReady) {
        onMultipleFilesReady(fileResults);
      }
    } catch (e) {
      console.error('Multiple files processing error:', e);
      setError("Failed to process files. Enhanced support for PDF, DOCX, and image files. Please try again or convert to text format if issues persist.");
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (event) => {
    const files = Array.from(event.target.files);
    if (files.length === 1) {
      handleFile(files[0]);
    } else if (files.length > 1) {
      handleMultipleFiles(files);
    }
  };

  return (
    <div className="file-upload-container">
      <div className="upload-area">
        <input
          type="file"
          accept=".txt,.pdf,.docx,.doc,.rtf,.md,.markdown,.jpg,.jpeg,.png,.gif,.bmp,.webp"
          multiple
          onChange={handleFileChange}
          style={{ display: 'none' }}
          id="file-input"
        />
        <label htmlFor="file-input" className="upload-content">
          <div className="upload-text">
            <p className="upload-main-text">
              Upload your documents
            </p>
            <p className="upload-sub-text">
              Click to select files (.txt, .pdf, .docx, .doc, .rtf, .md, .jpg, .png) - Enhanced PDF, DOCX & Image analysis support
            </p>
          </div>
          {/* Modern upload icon */}
          <div className="upload-icon-container">
            <div className="upload-icon">
              <svg fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd"/>
              </svg>
            </div>
            {/* Floating elements */}
            <div className="upload-floating-elements">
              <div className="dot"></div>
            </div>
            <div className="upload-floating-elements bottom">
              <div className="dot"></div>
            </div>
          </div>
        </label>
      </div>
      
      {loading && (
        <div className="loading-container">
          <div className="loading-dot"></div>
          <div className="loading-dot"></div>
          <div className="loading-dot"></div>
          <span className="loading-text">Processing your document...</span>
        </div>
      )}
      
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
    </div>
  );
}


