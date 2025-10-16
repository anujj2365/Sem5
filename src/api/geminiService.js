

// Get API key from environment or use fallback
const GEMINI_API_KEY = "AIzaSyCU8s5CZ3yjR6t5a2iMDm7vFXc1fexnTmM";
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent";

// Debug API key loading
console.log("Environment check:", {
  hasEnvKey: !!process.env.REACT_APP_GEMINI_API_KEY,
  hasFallbackKey: !!GEMINI_API_KEY,
  envKey: process.env.REACT_APP_GEMINI_API_KEY ? "***" + process.env.REACT_APP_GEMINI_API_KEY.slice(-4) : "Not set"
});

if (!GEMINI_API_KEY) {
  console.error("GEMINI_API_KEY is not set. Please set REACT_APP_GEMINI_API_KEY in your environment variables.");
}

// Check if API quota is exceeded
export const isQuotaExceeded = (error) => {
  if (typeof error === 'string') {
    return error.includes('quota') || error.includes('429') || error.includes('RESOURCE_EXHAUSTED');
  }
  if (error && error.error) {
    return error.error.code === 429 || error.error.status === 'RESOURCE_EXHAUSTED';
  }
  return false;
};

// Get quota reset time from error
export const getQuotaResetTime = (error) => {
  try {
    if (error && error.error && error.error.details) {
      const retryInfo = error.error.details.find(detail => detail['@type'] === 'type.googleapis.com/google.rpc.RetryInfo');
      if (retryInfo && retryInfo.retryDelay) {
        return parseInt(retryInfo.retryDelay);
      }
    }
  } catch (e) {
    console.error('Error parsing quota reset time:', e);
  }
  return 60; // Default to 60 seconds
};

// Fallback functions for when API quota is exceeded
export const fallbackTranslate = (text, targetLang) => {
  // Simple fallback translation using basic rules
  const translations = {
    'hi': {
      'hello': 'नमस्ते',
      'world': 'दुनिया',
      'good': 'अच्छा',
      'bad': 'बुरा',
      'yes': 'हाँ',
      'no': 'नहीं',
      'thank you': 'धन्यवाद',
      'please': 'कृपया'
    },
    'mr': {
      'hello': 'नमस्कार',
      'world': 'जग',
      'good': 'चांगले',
      'bad': 'वाईट',
      'yes': 'होय',
      'no': 'नाही',
      'thank you': 'धन्यवाद',
      'please': 'कृपया'
    }
  };
  
  const langTranslations = translations[targetLang] || {};
  let translatedText = text;
  
  // Simple word replacement
  Object.entries(langTranslations).forEach(([english, translation]) => {
    const regex = new RegExp(`\\b${english}\\b`, 'gi');
    translatedText = translatedText.replace(regex, translation);
  });
  
  return `[Fallback Translation to ${targetLang}]: ${translatedText}`;
};

export const fallbackAnalyze = (text) => {
  // Basic text analysis without API
  const wordCount = text.split(/\s+/).length;
  const charCount = text.length;
  const sentences = text.split(/[.!?]+/).length;
  
  return `[Fallback Analysis]:
Text Length: ${charCount} characters
Word Count: ${wordCount} words
Sentences: ${sentences}
Language: English (detected)
Complexity: Basic analysis available
Note: Full AI analysis unavailable due to API quota exceeded.`;
};

export const fallbackSummarize = (text, targetLanguage = 'en') => {
  // Basic summarization by taking first few sentences
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const summary = sentences.slice(0, 3).join('. ') + '.';
  
  const languageLabel = targetLanguage === 'hi' ? 'Hindi' : targetLanguage === 'mr' ? 'Marathi' : 'English';
  
  return `[Fallback Summary in ${languageLabel}]: ${summary}`;
};

export const fallbackExtractEntities = (text) => {
  // Basic entity extraction using regex
  const entities = [];
  
  // Extract potential names (capitalized words)
  const names = text.match(/\b[A-Z][a-z]+\b/g) || [];
  entities.push(...names.map(name => `Name: ${name}`));
  
  // Extract potential dates
  const dates = text.match(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b|\b\d{4}\b/g) || [];
  entities.push(...dates.map(date => `Date: ${date}`));
  
  // Extract potential places (words ending with common place suffixes)
  const places = text.match(/\b\w+(?:city|town|state|country|land|ia|stan)\b/gi) || [];
  entities.push(...places.map(place => `Place: ${place}`));
  
  return `[Fallback Entity Extraction]:
${entities.length > 0 ? entities.join('\n') : 'No entities detected with basic extraction'}`;
};

// Test API connection
export const testApiConnection = async () => {
  try {
    console.log("Testing API connection...");
    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: "Hello, this is a test message."
          }]
        }]
      })
    });
    
    console.log("Test API Response status:", response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error("Test API Error details:", errorText);
      
      // Check if it's a quota error
      if (response.status === 429) {
        try {
          const errorData = JSON.parse(errorText);
          const resetTime = getQuotaResetTime(errorData);
          return { 
            success: false, 
            error: `API quota exceeded. Please wait ${resetTime} seconds before trying again.`,
            quotaExceeded: true,
            resetTime: resetTime
          };
        } catch (e) {
          return { 
            success: false, 
            error: "API quota exceeded. Please try again later.",
            quotaExceeded: true
          };
        }
      }
      
      return { success: false, error: errorText };
    }
    
    const data = await response.json();
    console.log("Test API Response data:", data);
    return { success: true, data };
  } catch (error) {
    console.error("Test API connection error:", error);
    return { success: false, error: error.message };
  }
};

// Function to scan and analyze text
export const scanText = async (text) => {
  try {
    console.log("Making API call with key:", GEMINI_API_KEY ? "***" + GEMINI_API_KEY.slice(-4) : "No key");
    
    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `Analyze this text and provide:
1. Language detection
2. Text length and word count
3. Key topics and themes
4. Sentiment analysis
5. Text complexity level

Text to analyze: "${text}"`
          }]
        }]
      })
    });

    console.log("API Response status:", response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error("API Error details:", errorText);
      
      // Check if it's a quota error
      if (response.status === 429) {
        try {
          const errorData = JSON.parse(errorText);
          const resetTime = getQuotaResetTime(errorData);
          console.log("API quota exceeded, using fallback analysis");
          return fallbackAnalyze(text);
        } catch (e) {
          console.log("API quota exceeded, using fallback analysis");
          return fallbackAnalyze(text);
        }
      }
      
      throw new Error(`API Error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log("API Response data:", data);
    
    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
      throw new Error("Invalid API response format");
    }
    
    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error("Error scanning text:", error);
    throw new Error(`Failed to scan text: ${error.message}`);
  }
};

// Function to translate text
export const translateText = async (text, targetLang) => {
  try {
    console.log(`Translating to ${targetLang} with key:`, GEMINI_API_KEY ? "***" + GEMINI_API_KEY.slice(-4) : "No key");
    
    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `Translate the following text to ${targetLang}. 
Provide only the translation, no additional text or explanations.

Text to translate: "${text}"`
          }]
        }]
      })
    });

    console.log("Translation API Response status:", response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error("Translation API Error details:", errorText);
      
      // Check if it's a quota error
      if (response.status === 429) {
        try {
          const errorData = JSON.parse(errorText);
          const resetTime = getQuotaResetTime(errorData);
          console.log("API quota exceeded, using fallback translation");
          return fallbackTranslate(text, targetLang);
        } catch (e) {
          console.log("API quota exceeded, using fallback translation");
          return fallbackTranslate(text, targetLang);
        }
      }
      
      throw new Error(`API Error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log("Translation API Response data:", data);
    
    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
      throw new Error("Invalid translation API response format");
    }
    
    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error("Error translating text:", error);
    throw new Error(`Failed to translate text: ${error.message}`);
  }
};

// Function to translate to multiple languages
export const translateToMultipleLanguages = async (text, languages) => {
  try {
    const translations = {};
    
    for (const lang of languages) {
      try {
        const translation = await translateText(text, lang);
        translations[lang] = translation;
      } catch (error) {
        console.error(`Error translating to ${lang}:`, error);
        translations[lang] = `Translation to ${lang} failed`;
      }
    }
    
    return translations;
  } catch (error) {
    console.error("Error in multi-language translation:", error);
    throw new Error("Failed to translate to multiple languages");
  }
};

// Function to summarize text
export const summarizeText = async (text, targetLanguage = 'en') => {
  try {
    console.log(`Summarizing text in ${targetLanguage} with key:`, GEMINI_API_KEY ? "***" + GEMINI_API_KEY.slice(-4) : "No key");
    
    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `Provide a concise summary of the following text in ${targetLanguage === 'en' ? 'English' : targetLanguage === 'hi' ? 'Hindi' : 'Marathi'}. 
Include the main points and key information.

Text to summarize: "${text}"`
          }]
        }]
      })
    });

    console.log("Summary API Response status:", response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Summary API Error details:", errorText);
      
      // Check if it's a quota error
      if (response.status === 429) {
        try {
          const errorData = JSON.parse(errorText);
          const resetTime = getQuotaResetTime(errorData);
          console.log("API quota exceeded, using fallback summary");
          return fallbackSummarize(text, targetLanguage);
        } catch (e) {
          console.log("API quota exceeded, using fallback summary");
          return fallbackSummarize(text, targetLanguage);
        }
      }
      
      throw new Error(`API Error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log("Summary API Response data:", data);
    
    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
      throw new Error("Invalid summary API response format");
    }
    
    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error("Error summarizing text:", error);
    return fallbackSummarize(text, targetLanguage);
  }
};

// Function to extract entities
export const extractEntities = async (text) => {
  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `Extract and list all important entities from the following text. 
Include names, places, organizations, dates, and other key information.
Format as a clear list.

Text to analyze: "${text}"`
          }]
        }]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("API Error details:", errorText);

      // Check if it's a quota error
      if (response.status === 429) {
        try {
          const errorData = JSON.parse(errorText);
          const resetTime = getQuotaResetTime(errorData);
          console.log("API quota exceeded, using fallback entity extraction");
          return fallbackExtractEntities(text);
        } catch (e) {
          console.log("API quota exceeded, using fallback entity extraction");
          return fallbackExtractEntities(text);
        }
      }

      throw new Error(`API Error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error("Error extracting entities:", error);
    throw new Error(`Failed to extract entities: ${error.message}`);
  }
};

// Function to analyze image and extract text
export const analyzeImage = async (imageData) => {
  try {
    console.log("Analyzing image with key:", GEMINI_API_KEY ? "***" + GEMINI_API_KEY.slice(-4) : "No key");

    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{
          parts: [
            {
              text: "Analyze this image and extract all text content. Provide a detailed description of what you see in the image, including any text, numbers, diagrams, or other visual elements."
            },
            {
              inline_data: {
                mime_type: imageData.mimeType,
                data: imageData.base64
              }
            }
          ]
        }]
      })
    });

    console.log("Image Analysis API Response status:", response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Image Analysis API Error details:", errorText);

      // Check if it's a quota error
      if (response.status === 429) {
        try {
          const errorData = JSON.parse(errorText);
          const resetTime = getQuotaResetTime(errorData);
          console.log("API quota exceeded, using fallback image analysis");
          return fallbackAnalyzeImage(imageData);
        } catch (e) {
          console.log("API quota exceeded, using fallback image analysis");
          return fallbackAnalyzeImage(imageData);
        }
      }

      throw new Error(`API Error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log("Image Analysis API Response data:", data);

    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
      throw new Error("Invalid image analysis API response format");
    }

    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error("Error analyzing image:", error);
    throw new Error(`Failed to analyze image: ${error.message}`);
  }
};

// Fallback function for image analysis
export const fallbackAnalyzeImage = (imageData) => {
  return `[Fallback Image Analysis]:
Image: ${imageData.name}
Type: ${imageData.mimeType}
Note: Full AI image analysis unavailable due to API quota exceeded.
Please try again later or convert the image to text format for better results.`;
};


