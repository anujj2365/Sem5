export const readTxtFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsText(file);
  });

export const readPdfFile = async (file) => {
  try {
    console.log('Starting PDF text extraction for:', file.name);
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);
    
    // Convert to string for text extraction
    const pdfText = new TextDecoder('utf-8', { fatal: false }).decode(uint8Array);
    
    let extractedText = '';
    let extractionMethod = '';
    
    // Method 1: Extract text from PDF streams (most reliable)
    try {
      const streamMatches = pdfText.match(/stream[\s\S]*?endstream/g);
      if (streamMatches) {
        console.log('Found', streamMatches.length, 'streams in PDF');
        
        for (const stream of streamMatches) {
          const streamContent = stream.replace(/stream|endstream/g, '').trim();
          
          // Extract text from parentheses (PDF text content)
          const textInParens = streamContent.match(/\([^)]+\)/g);
          if (textInParens) {
            const cleanText = textInParens
              .map(match => match.replace(/[()]/g, ''))
              .filter(text => {
                return text.length > 1 && 
                       /[a-zA-Z]/.test(text) && 
                       !/^[0-9\s]+$/.test(text);
              })
              .join(' ');
            
            if (cleanText.length > 5) {
              extractedText += cleanText + ' ';
            }
          }
        }
        
        if (extractedText.length > 20) {
          extractionMethod = 'Stream extraction';
        }
      }
    } catch (e) {
      console.log('Stream extraction failed:', e);
    }
    
    // Method 2: Extract text from BT/ET blocks
    if (!extractedText || extractedText.length < 50) {
      try {
        const textMatches = pdfText.match(/BT[\s\S]*?ET/g);
        if (textMatches && textMatches.length > 0) {
          console.log('Found', textMatches.length, 'text objects in PDF');
          
          const btText = textMatches
            .map(match => {
              const content = match.replace(/BT|ET/g, '').trim();
              const textInParens = content.match(/\([^)]+\)/g);
              if (textInParens) {
                return textInParens
                  .map(t => t.replace(/[()]/g, ''))
                  .filter(t => t.length > 1 && /[a-zA-Z]/.test(t))
                  .join(' ');
              }
              return '';
            })
            .filter(text => text.length > 3)
            .join(' ');
          
          if (btText.length > 10) {
            extractedText = btText;
            extractionMethod = 'BT/ET extraction';
          }
        }
      } catch (e) {
        console.log('BT/ET extraction failed:', e);
      }
    }
    
    // Method 3: Extract from PDF structure elements
    if (!extractedText || extractedText.length < 50) {
      try {
        const structureText = pdfText.match(/\/Text\s*\([^)]+\)/g);
        if (structureText) {
          console.log('Found', structureText.length, 'structure text elements');
          extractedText = structureText
            .map(match => match.replace(/\/Text\s*\(|\)/g, ''))
            .filter(text => text.length > 2 && /[a-zA-Z]/.test(text))
            .join(' ');
          
          if (extractedText.length > 10) {
            extractionMethod = 'Structure extraction';
          }
        }
      } catch (e) {
        console.log('Structure extraction failed:', e);
      }
    }
    
    // Method 4: Advanced pattern matching for difficult PDFs
    if (!extractedText || extractedText.length < 50) {
      try {
        // Look for text patterns that might be encoded differently
        const patterns = [
          /[A-Za-z][A-Za-z0-9\s.,!?;:'"()-]{5,}[A-Za-z]/g,
          /[A-Za-z]{3,}\s+[A-Za-z]{3,}/g,
          /[A-Za-z][A-Za-z0-9\s]{10,}/g
        ];
        
        for (const pattern of patterns) {
          const matches = pdfText.match(pattern);
          if (matches) {
            const filteredMatches = matches
              .filter(text => {
                const wordCount = text.split(/\s+/).length;
                const hasLetters = /[a-zA-Z]/.test(text);
                const notTooManyNumbers = (text.match(/\d/g) || []).length < text.length * 0.7;
                return wordCount > 1 && hasLetters && notTooManyNumbers;
              });
            
            if (filteredMatches.length > 0) {
              extractedText = filteredMatches.join(' ');
              extractionMethod = 'Pattern matching';
              break;
            }
          }
        }
      } catch (e) {
        console.log('Pattern extraction failed:', e);
      }
    }
    
    // Method 5: Raw text extraction (last resort)
    if (!extractedText || extractedText.length < 50) {
      try {
        // Extract all words that look like text
        const words = pdfText.match(/\b[A-Za-z]{3,}\b/g);
        if (words && words.length > 10) {
          // Group words into sentences
          const sentences = [];
          let currentSentence = [];
          
          for (let i = 0; i < words.length; i++) {
            currentSentence.push(words[i]);
            if (currentSentence.length >= 5) {
              sentences.push(currentSentence.join(' '));
              currentSentence = [];
            }
          }
          
          if (currentSentence.length > 0) {
            sentences.push(currentSentence.join(' '));
          }
          
          if (sentences.length > 0) {
            extractedText = sentences.join('. ');
            extractionMethod = 'Raw word extraction';
          }
        }
      } catch (e) {
        console.log('Raw extraction failed:', e);
      }
    }
    
    // Method 6: Aggressive text reconstruction for very difficult PDFs
    if (!extractedText || extractedText.length < 50) {
      try {
        // Look for any sequence of letters that might be words
        const letterSequences = pdfText.match(/[A-Za-z]{4,}/g);
        if (letterSequences && letterSequences.length > 5) {
          // Filter out sequences that look like real words
          const realWords = letterSequences.filter(seq => {
            // Must have at least 4 letters
            if (seq.length < 4) return false;
            
            // Must have a good mix of vowels and consonants
            const vowels = (seq.match(/[aeiouAEIOU]/g) || []).length;
            const consonants = seq.length - vowels;
            
            // Should have at least one vowel and one consonant
            return vowels > 0 && consonants > 0;
          });
          
          if (realWords.length > 3) {
            // Group into sentences
            const sentences = [];
            let currentSentence = [];
            
            for (let i = 0; i < realWords.length; i++) {
              currentSentence.push(realWords[i]);
              if (currentSentence.length >= 4) {
                sentences.push(currentSentence.join(' '));
                currentSentence = [];
              }
            }
            
            if (currentSentence.length > 0) {
              sentences.push(currentSentence.join(' '));
            }
            
            if (sentences.length > 0) {
              extractedText = sentences.join('. ');
              extractionMethod = 'Aggressive reconstruction';
            }
          }
        }
      } catch (e) {
        console.log('Aggressive reconstruction failed:', e);
      }
    }
    
    // Clean and validate the extracted text
    if (extractedText && extractedText.length > 10) {
      // First try standard cleaning
      const cleanedText = cleanExtractedText(extractedText);
      
      if (cleanedText && isValidText(cleanedText)) {
        console.log(`PDF extraction successful using ${extractionMethod}. Extracted ${cleanedText.length} characters`);
        return cleanedText;
      }
      
      // If standard cleaning failed, try garbage filtering
      const filteredText = filterGarbageText(extractedText);
      
      if (filteredText && isValidText(filteredText)) {
        console.log(`PDF extraction successful using ${extractionMethod} (filtered). Extracted ${filteredText.length} characters`);
        return filteredText;
      }
    }
    
    // If still no readable text, try a more lenient approach
    if (extractedText && extractedText.length > 20) {
      const lenientText = filterGarbageText(extractedText);
      
      if (lenientText && isValidTextLenient(lenientText)) {
        console.log(`PDF extraction successful using ${extractionMethod} (lenient mode). Extracted ${lenientText.length} characters`);
        return lenientText;
      }
    }
    
    // If no text found at all, return a helpful message
    console.log('No readable text extracted from PDF');
    return "PDF text extraction completed. The PDF may contain images, scanned content, or complex formatting that prevents text extraction. For better results, try converting to text format first or use a PDF with selectable text.";
  } catch (error) {
    console.error('Error reading PDF:', error);
    return "Error reading PDF file. Please convert to text format for better results.";
  }
};

export const readDocxFile = async (file) => {
  try {
    console.log('Starting DOCX text extraction for:', file.name);
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);
    
    // Convert to string for text extraction
    const text = new TextDecoder('utf-8', { fatal: false }).decode(uint8Array);
    
    // Method 1: Extract text from DOCX XML structure (most reliable)
    let extractedText = '';
    
    try {
      // Look for text in DOCX XML elements
      const textMatches = text.match(/<w:t[^>]*>([^<]*)<\/w:t>/g);
      if (textMatches && textMatches.length > 0) {
        console.log('Found', textMatches.length, 'text elements in DOCX');
        
        extractedText = textMatches
          .map(match => {
            const textContent = match.replace(/<[^>]*>/g, '');
            return textContent;
          })
          .filter(text => {
            // Only keep text that looks like real words
            return text.length > 0 && 
                   /[a-zA-Z]/.test(text) && 
                   !/^[0-9\s]+$/.test(text);
          })
          .join(' ');
      }
    } catch (e) {
      console.log('XML extraction failed:', e);
    }
    
    // Method 2: Extract from paragraph structure
    if (!extractedText || extractedText.length < 50) {
      try {
        const paragraphMatches = text.match(/<w:p[^>]*>[\s\S]*?<\/w:p>/g);
        if (paragraphMatches) {
          console.log('Found', paragraphMatches.length, 'paragraphs in DOCX');
          
          extractedText = paragraphMatches
            .map(para => {
              const textContent = para.match(/<w:t[^>]*>([^<]*)<\/w:t>/g);
              if (textContent) {
                return textContent
                  .map(match => match.replace(/<[^>]*>/g, ''))
                  .filter(text => text.length > 0 && /[a-zA-Z]/.test(text))
                  .join(' ');
              }
              return '';
            })
            .filter(text => text.length > 5)
            .join(' ');
        }
      } catch (e) {
        console.log('Paragraph extraction failed:', e);
      }
    }
    
    // Method 3: Extract from document structure
    if (!extractedText || extractedText.length < 50) {
      try {
        const documentMatches = text.match(/document\.xml[\s\S]*?<\/w:document>/g);
        if (documentMatches) {
          console.log('Found', documentMatches.length, 'document sections');
          
          extractedText = documentMatches
            .map(doc => {
              const textContent = doc.match(/<w:t[^>]*>([^<]*)<\/w:t>/g);
              if (textContent) {
                return textContent
                  .map(match => match.replace(/<[^>]*>/g, ''))
                  .filter(text => text.length > 0 && /[a-zA-Z]/.test(text))
                  .join(' ');
              }
              return '';
            })
            .filter(text => text.length > 5)
            .join(' ');
        }
      } catch (e) {
        console.log('Document extraction failed:', e);
      }
    }
    
    // Method 4: Look for readable text patterns (fallback)
    if (!extractedText || extractedText.length < 50) {
      try {
        // Look for sequences that look like real text
        const readableText = text.match(/[A-Za-z][A-Za-z0-9\s.,!?;:'"()-]{10,}[A-Za-z]/g);
        if (readableText) {
          console.log('Found', readableText.length, 'readable text patterns');
          extractedText = readableText
            .filter(text => {
              // Filter out garbage text
              const wordCount = text.split(/\s+/).length;
              const hasLetters = /[a-zA-Z]/.test(text);
              const notTooManyNumbers = (text.match(/\d/g) || []).length < text.length * 0.5;
              return wordCount > 2 && hasLetters && notTooManyNumbers;
            })
            .join(' ');
        }
      } catch (e) {
        console.log('Pattern extraction failed:', e);
      }
    }
    
    // Clean and validate the extracted text
    if (extractedText && extractedText.length > 10) {
      const cleanedText = cleanExtractedText(extractedText);
      
      if (cleanedText && isValidText(cleanedText)) {
        console.log('DOCX extraction successful. Extracted', cleanedText.length, 'characters');
        return cleanedText;
      }
    }
    
    // If no readable text found, return a helpful message
    console.log('No readable text extracted from DOCX');
    return "DOCX text extraction completed. The document may contain complex formatting that prevents text extraction. For better results, try converting to text format first.";
  } catch (error) {
    console.error('Error reading DOCX:', error);
    return "Error reading DOCX file. Please convert to text format for better results.";
  }
};

// Function to validate if extracted text is readable
export const isValidText = (text) => {
  if (!text || text.length < 10) return false;
  
  // Check if text contains mostly readable words
  const words = text.split(/\s+/);
  const readableWords = words.filter(word => 
    word.length > 2 && 
    /[a-zA-Z]/.test(word) && 
    !/^[0-9\s]+$/.test(word) &&
    !/^[^\w\s]+$/.test(word) &&
    !/^[^a-zA-Z\s]+$/.test(word) // Reject words with no letters
  );
  
  // At least 30% of words should be readable
  const readableRatio = readableWords.length / words.length;
  return readableRatio > 0.3 && readableWords.length > 3;
};

// Function to filter out garbage characters and reconstruct text
export const filterGarbageText = (text) => {
  if (!text) return '';
  
  // Remove excessive special characters and numbers
  let filtered = text
    .replace(/[^\w\s.,!?;:'"()-]/g, ' ') // Keep only basic punctuation
    .replace(/\s+/g, ' ') // Normalize spaces
    .trim();
  
  // Split into words and filter
  const words = filtered.split(/\s+/);
  const cleanWords = words.filter(word => {
    // Must have at least 2 letters
    const letterCount = (word.match(/[a-zA-Z]/g) || []).length;
    const totalLength = word.length;
    
    // Reject words that are mostly numbers or symbols
    if (letterCount < 2) return false;
    if (letterCount / totalLength < 0.5) return false;
    
    // Reject single character words (except common ones)
    if (totalLength === 1 && !['a', 'i', 'A', 'I'].includes(word)) return false;
    
    // Reject words that are mostly numbers
    if (/^\d+$/.test(word)) return false;
    
    return true;
  });
  
  return cleanWords.join(' ');
};

// Function to validate text with lenient criteria (for difficult PDFs)
export const isValidTextLenient = (text) => {
  if (!text || text.length < 5) return false;
  
  const words = text.split(/\s+/);
  const readableWords = words.filter(word => 
    word.length > 1 && 
    /[a-zA-Z]/.test(word)
  );
  
  // At least 10% of words should be readable (very lenient)
  const readableRatio = readableWords.length / words.length;
  return readableRatio > 0.1 && readableWords.length > 1;
};

// Function to clean and validate extracted text
export const cleanExtractedText = (text) => {
  if (!text) return '';
  
  // Clean up the text
  let cleaned = text
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s.,!?;:'"()-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  
  // Validate readability
  if (isValidText(cleaned)) {
    return cleaned;
  }
  
  return '';
};

export const isType = (file, exts = []) =>
  exts.some((ext) => file.name.toLowerCase().endsWith(ext));

// Function to process image files
export const readImageFile = async (file) => {
  try {
    console.log('Processing image file:', file.name);
    
    // Convert image to base64 for API processing
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result.split(',')[1]; // Remove data:image/...;base64, prefix
        resolve({
          type: 'image',
          base64: base64,
          mimeType: file.type,
          name: file.name
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  } catch (error) {
    console.error('Error processing image:', error);
    return `Error processing image ${file.name}: ${error.message}`;
  }
};

// Import the Python document converter service
let DocumentConverterService = null;
try {
  DocumentConverterService = require('../../documentConverterService');
} catch (error) {
  console.log('Python document converter not available, using fallback methods');
}

// Enhanced file processing with Python backend support
export const extractTextFromFile = async (file) => {
  console.log('Processing file:', file.name, 'Type:', file.type, 'Size:', file.size);
  
  try {
    // For PDF and Word documents, try Python backend first
    if (isType(file, [".pdf", ".docx", ".doc"]) && DocumentConverterService) {
      console.log('Using Python backend for enhanced processing:', file.name);
      return await processWithPythonBackend(file);
    }
    
    // Fallback to existing methods
    if (isType(file, [".txt"])) {
      console.log('Processing as TXT file');
      return await readTxtFile(file);
    } else if (isType(file, [".pdf"])) {
      console.log('Processing as PDF file (fallback method)');
      return await readPdfFile(file);
    } else if (isType(file, [".docx", ".doc"])) {
      console.log('Processing as DOCX/DOC file (fallback method)');
      return await readDocxFile(file);
    } else if (isType(file, [".rtf"])) {
      console.log('Processing as RTF file');
      return await readTxtFile(file); // RTF can be read as text
    } else if (isType(file, [".md", ".markdown"])) {
      console.log('Processing as Markdown file');
      return await readTxtFile(file); // Markdown files
    } else if (isType(file, [".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp"])) {
      console.log('Processing as Image file');
      return await readImageFile(file);
    } else {
      console.log('Unknown file type, trying to read as text');
      // Try to read as text for other file types
      try {
        return await readTxtFile(file);
      } catch (error) {
        console.error('Failed to read file as text:', error);
        return `Unsupported file type: ${file.name}. Please convert to .txt, .pdf, .docx, or image format.`;
      }
    }
  } catch (error) {
    console.error('Error processing file:', file.name, error);
    return `Error processing ${file.name}: ${error.message}. Please try converting to a different format.`;
  }
};

// Process file using Python backend
const processWithPythonBackend = async (file) => {
  try {
    const converter = new DocumentConverterService();
    
    // Save file temporarily for Python processing
    const tempFilePath = await saveFileTemporarily(file);
    
    // Convert using Python backend
    const result = await converter.convertDocument(tempFilePath);
    
    // Clean up temporary file
    await cleanupTempFile(tempFilePath);
    
    if (result.success) {
      console.log(`Python backend conversion successful: ${result.text_length} characters`);
      return result.text_content;
    } else {
      console.warn(`Python backend conversion failed: ${result.error}, falling back to JavaScript method`);
      // Fallback to existing method
      if (isType(file, [".pdf"])) {
        return await readPdfFile(file);
      } else if (isType(file, [".docx", ".doc"])) {
        return await readDocxFile(file);
      }
    }
  } catch (error) {
    console.error('Python backend processing failed:', error);
    // Fallback to existing method
    if (isType(file, [".pdf"])) {
      return await readPdfFile(file);
    } else if (isType(file, [".docx", ".doc"])) {
      return await readDocxFile(file);
    }
  }
};

// Save file temporarily for Python processing
const saveFileTemporarily = async (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        // Create a temporary file path
        const tempPath = `temp_${Date.now()}_${file.name}`;
        
        // In a real implementation, you would save to a temporary directory
        // For now, we'll use the file object directly
        resolve(file);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
};

// Clean up temporary file
const cleanupTempFile = async (filePath) => {
  // In a real implementation, you would delete the temporary file
  // For now, we'll just log the cleanup
  console.log('Cleaning up temporary file:', filePath);
};


