

// Get API key from environment or use fallback
let GEMINI_API_KEY = process.env.REACT_APP_GEMINI_API_KEY || "";
let lastKnownApiKey = GEMINI_API_KEY;
// Try different models in order of preference
// gemini-flash-latest is an alias that always points to the latest stable flash model
// Common models: gemini-flash-latest, gemini-2.5-flash, gemini-pro, gemini-1.5-pro
let CURRENT_MODEL = "gemini-flash-latest";
let CURRENT_API_VERSION = "v1beta";
const BASE_API_URL = "https://generativelanguage.googleapis.com";
const getApiUrl = () => `${BASE_API_URL}/${CURRENT_API_VERSION}/models/${CURRENT_MODEL}:generateContent`;
let GEMINI_API_URL = getApiUrl();

// Rate limiting and quota management
let requestQueue = [];
let isProcessingQueue = false;
let quotaExceededUntil = null;
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 1000; // 1 second minimum between requests

// Function to reset quota state (useful when API key changes)
export const resetQuotaState = () => {
  quotaExceededUntil = null;
  lastRequestTime = 0;
  console.log("Quota state has been reset.");
};

// Function to set the model (useful for trying different models)
export const setModel = (model, version = "v1beta") => {
  CURRENT_MODEL = model;
  CURRENT_API_VERSION = version;
  GEMINI_API_URL = getApiUrl();
  console.log(`Model changed to: ${model} (${version})`);
};

// Function to try alternative models if current one fails
const tryAlternativeModels = async (requestBody, apiKey) => {
  const alternatives = [
    { model: "gemini-2.5-flash", version: "v1beta" },
    { model: "gemini-pro", version: "v1beta" },
    { model: "gemini-1.5-pro", version: "v1beta" },
    { model: "gemini-pro", version: "v1" },
    { model: "gemini-1.5-pro", version: "v1" },
  ];

  for (const alt of alternatives) {
    try {
      const altUrl = `${BASE_API_URL}/${alt.version}/models/${alt.model}:generateContent`;
      console.log(`Trying alternative model: ${alt.model} (${alt.version})`);
      const response = await fetch(`${altUrl}?key=${apiKey}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody)
      });

      if (response.ok) {
        console.log(`✅ Success with model: ${alt.model} (${alt.version})`);
        // Update current model to the working one
        setModel(alt.model, alt.version);
        return response;
      } else if (response.status !== 404) {
        // If it's not a 404, this might be a different error, return it
        return response;
      }
    } catch (error) {
      console.error(`Error trying ${alt.model}:`, error);
      continue;
    }
  }
  
  return null; // No working model found
};

// Check if API key has changed and reset quota state if it has
const checkApiKeyChange = () => {
  GEMINI_API_KEY = process.env.REACT_APP_GEMINI_API_KEY || "";
  if (GEMINI_API_KEY && GEMINI_API_KEY !== lastKnownApiKey && lastKnownApiKey) {
    console.log("API key changed detected. Resetting quota state...");
    resetQuotaState();
    lastKnownApiKey = GEMINI_API_KEY;
  } else if (GEMINI_API_KEY && !lastKnownApiKey) {
    lastKnownApiKey = GEMINI_API_KEY;
  }
};

// Debug API key loading
console.log("Environment check:", {
  hasEnvKey: !!process.env.REACT_APP_GEMINI_API_KEY,
  envKey: process.env.REACT_APP_GEMINI_API_KEY ? "***" + process.env.REACT_APP_GEMINI_API_KEY.slice(-4) : "Not set",
  apiUrl: GEMINI_API_URL
});

if (!GEMINI_API_KEY) {
  console.warn("GEMINI_API_KEY is not set. Please set REACT_APP_GEMINI_API_KEY in your environment variables. Using fallback mode.");
}

// Check if API quota is exceeded
export const isQuotaExceeded = (error) => {
  if (typeof error === 'string') {
    const lowerError = error.toLowerCase();
    // Only match specific quota-related errors, not generic errors
    return lowerError.includes('quota') || 
           lowerError.includes('429') || 
           lowerError.includes('resource_exhausted') ||
           lowerError.includes('rate limit') ||
           lowerError.includes('too many requests');
  }
  if (error && error.error) {
    return error.error.code === 429 || 
           error.error.status === 'RESOURCE_EXHAUSTED' ||
           (error.error.message && error.error.message.toLowerCase().includes('quota'));
  }
  return false;
};

// Set quota exceeded state with retry time
export const setQuotaExceeded = (resetTimeSeconds) => {
  quotaExceededUntil = Date.now() + (resetTimeSeconds * 1000);
  console.warn(`API quota exceeded. Will retry after ${resetTimeSeconds} seconds.`);
};

// Check if quota is still exceeded
export const isQuotaStillExceeded = () => {
  if (!quotaExceededUntil) return false;
  if (Date.now() >= quotaExceededUntil) {
    quotaExceededUntil = null;
    return false;
  }
  return true;
};

// Get remaining quota wait time
export const getQuotaWaitTime = () => {
  if (!quotaExceededUntil) return 0;
  const remainingMs = quotaExceededUntil - Date.now();
  return Math.ceil(remainingMs / 1000);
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
export const callApiWithRateLimit = async (requestBody) => {
  // Check if API key has changed (for hot-reload scenarios)
  checkApiKeyChange();

  // Check if quota is still exceeded
  if (isQuotaStillExceeded()) {
    const waitTime = getQuotaWaitTime();
    throw new Error(`API quota exceeded. Please wait ${waitTime} more seconds before trying again.`);
  }

  // Enforce minimum time between requests
  const timeSinceLastRequest = Date.now() - lastRequestTime;
  if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
    await new Promise(resolve => setTimeout(resolve, MIN_REQUEST_INTERVAL - timeSinceLastRequest));
  }

  lastRequestTime = Date.now();

  // Refresh API key from environment
  GEMINI_API_KEY = process.env.REACT_APP_GEMINI_API_KEY || "";

  // Check if API key is available
  if (!GEMINI_API_KEY) {
    throw new Error("API key not configured. Please set REACT_APP_GEMINI_API_KEY environment variable.");
  }

  try {
    // Refresh API URL in case model changed
    GEMINI_API_URL = getApiUrl();
    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody)
    });

    console.log("API Response status:", response.status);
    console.log("Using API key ending in:", GEMINI_API_KEY.slice(-4));
    console.log("Using model:", CURRENT_MODEL);
    console.log("Using API version:", CURRENT_API_VERSION);
    console.log("Using API URL:", GEMINI_API_URL);

    // Handle 404 errors first (model not found) - try alternative models
    if (response.status === 404) {
      const errorText = await response.text();
      const errorMsg = errorText.toLowerCase();
      console.error("API Error details:", errorText);
      console.error("API Error status: 404 (Model not found)");
      
      if (errorMsg.includes('model') && (errorMsg.includes('not found') || errorMsg.includes('is not found'))) {
        console.log(`Model ${CURRENT_MODEL} not found, trying alternative models...`);
        const altResponse = await tryAlternativeModels(requestBody, GEMINI_API_KEY);
        
        if (altResponse && altResponse.ok) {
          // Success with alternative model, use it
          response = altResponse;
          console.log("✅ Using alternative model that worked");
        } else {
          throw new Error(`Model ${CURRENT_MODEL} not found and no alternative models worked. Please check available models at https://ai.google.dev/models/gemini. Common models: gemini-pro, gemini-1.5-pro, gemini-1.5-flash-latest`);
        }
      } else {
        // 404 but not a model error
        throw new Error(`API Error: 404 - ${errorText.substring(0, 200)}`);
      }
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error("API Error details:", errorText);
      console.error("API Error status:", response.status);

      // Handle quota exceeded (429 status) or RESOURCE_EXHAUSTED
      if (response.status === 429) {
        try {
          const errorData = JSON.parse(errorText);
          console.error("Quota error data:", errorData);
          
          // Check if this is actually a quota error or something else
          const isQuotaError = isQuotaExceeded(errorData);
          
          if (isQuotaError) {
            const resetTime = getQuotaResetTime(errorData);
            setQuotaExceeded(resetTime);
            throw new Error(`API quota exceeded. Please wait ${resetTime} seconds before trying again.`);
          } else {
            // It's a 429 but not a quota error - might be rate limiting
            setQuotaExceeded(60);
            throw new Error("API rate limit exceeded. Please wait 60 seconds before trying again.");
          }
        } catch (e) {
          if (e.message.includes("quota") || e.message.includes("rate limit")) throw e;
          // If parsing failed, check the error text directly
          if (errorText.toLowerCase().includes('quota') || errorText.toLowerCase().includes('resource_exhausted')) {
            setQuotaExceeded(60);
            throw new Error("API quota exceeded. Please wait 60 seconds before trying again.");
          }
          // Not a quota error, throw the original error
          throw new Error(`API Error: ${response.status} - ${errorText}`);
        }
      }

      // Handle 400 errors (bad request) - might be invalid API key
      if (response.status === 400) {
        try {
          const errorData = JSON.parse(errorText);
          if (errorData.error && (errorData.error.message || '').toLowerCase().includes('api key')) {
            throw new Error("Invalid API key. Please check your REACT_APP_GEMINI_API_KEY in .env.local file.");
          }
        } catch (e) {
          // If error parsing fails, check error text
          if (errorText.toLowerCase().includes('api key') || errorText.toLowerCase().includes('invalid')) {
            throw new Error("Invalid API key. Please check your REACT_APP_GEMINI_API_KEY in .env.local file.");
          }
        }
      }

      // Handle 403 errors (forbidden) - might be API key issue or billing
      if (response.status === 403) {
        if (errorText.toLowerCase().includes('permission') || errorText.toLowerCase().includes('forbidden')) {
          throw new Error("API access forbidden. Please check your API key permissions and billing status.");
        }
      }

      // Handle other errors
      throw new Error(`API Error: ${response.status} - ${errorText.substring(0, 200)}`);
    }

    // Clear quota state on successful request
    if (quotaExceededUntil) {
      console.log("Successfully made API request. Clearing quota state.");
      quotaExceededUntil = null;
    }

    const data = await response.json();
    console.log("API Response data received successfully");

    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
      throw new Error("Invalid API response format");
    }

    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error("API request error:", error);
    // Only set quota if it's actually a quota error
    if (!isQuotaExceeded(error.message) && error.message && !error.message.includes("API Error:")) {
      // Don't treat network errors or other errors as quota errors
      throw error;
    }
    throw error;
  }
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

    // Check for API key change and reset quota if needed
    checkApiKeyChange();
    
    // Refresh API key
    GEMINI_API_KEY = process.env.REACT_APP_GEMINI_API_KEY || "";

    if (!GEMINI_API_KEY) {
      return {
        success: false,
        error: "API key not configured. Please set REACT_APP_GEMINI_API_KEY in your environment variables.",
        quotaExceeded: false
      };
    }

    console.log("Testing with API key ending in:", GEMINI_API_KEY.slice(-4));

    // Reset quota state for testing (allow fresh test)
    // But only if it's been more than 5 minutes since last quota error
    if (quotaExceededUntil && (Date.now() - quotaExceededUntil) > -300000) {
      // Quota was set less than 5 minutes ago, keep it
      const waitTime = getQuotaWaitTime();
      if (waitTime > 0) {
        return {
          success: false,
          error: `API quota exceeded. Please wait ${waitTime} seconds before trying again.`,
          quotaExceeded: true,
          resetTime: waitTime
        };
      }
    }

    const requestBody = {
      contents: [{
        parts: [{
          text: "Hello, this is a test message. Please respond with 'OK' if you can read this."
        }]
      }]
    };

    try {
      const result = await callApiWithRateLimit(requestBody);
      console.log("API test successful. Response:", result);
      return { 
        success: true,
        message: "API connection successful!",
        apiKeySuffix: GEMINI_API_KEY.slice(-4)
      };
    } catch (error) {
      console.error("API test error:", error);
      if (error.message.includes("quota") || error.message.includes("rate limit")) {
        const waitTime = getQuotaWaitTime();
        return {
          success: false,
          error: error.message,
          quotaExceeded: true,
          resetTime: waitTime
        };
      }
      return { 
        success: false, 
        error: error.message,
        apiKeySuffix: GEMINI_API_KEY.slice(-4)
      };
    }
  } catch (error) {
    console.error("Test API connection error:", error);
    return { success: false, error: error.message };
  }
};

// Function to scan and analyze text
export const scanText = async (text) => {
  try {
    console.log("Scanning text...");

    const requestBody = {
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
    };

    try {
      return await callApiWithRateLimit(requestBody);
    } catch (error) {
      console.log("API call failed, using fallback analysis:", error.message);
      return fallbackAnalyze(text);
    }
  } catch (error) {
    console.error("Error scanning text:", error);
    return fallbackAnalyze(text);
  }
};

// Function to translate text
export const translateText = async (text, targetLang) => {
  try {
    console.log(`Translating to ${targetLang}...`);

    const requestBody = {
      contents: [{
        parts: [{
          text: `Translate the following text to ${targetLang}. 
Provide only the translation, no additional text or explanations.

Text to translate: "${text}"`
        }]
      }]
    };

    try {
      return await callApiWithRateLimit(requestBody);
    } catch (error) {
      console.log("API call failed, using fallback translation:", error.message);
      return fallbackTranslate(text, targetLang);
    }
  } catch (error) {
    console.error("Error translating text:", error);
    return fallbackTranslate(text, targetLang);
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
    console.log(`Summarizing text in ${targetLanguage}...`);

    const requestBody = {
      contents: [{
        parts: [{
          text: `Provide a concise summary of the following text in ${targetLanguage === 'en' ? 'English' : targetLanguage === 'hi' ? 'Hindi' : 'Marathi'}. 
Include the main points and key information.

Text to summarize: "${text}"`
        }]
      }]
    };

    try {
      return await callApiWithRateLimit(requestBody);
    } catch (error) {
      console.log("API call failed, using fallback summary:", error.message);
      return fallbackSummarize(text, targetLanguage);
    }
  } catch (error) {
    console.error("Error summarizing text:", error);
    return fallbackSummarize(text, targetLanguage);
  }
};

// Function to extract entities
export const extractEntities = async (text) => {
  try {
    console.log("Extracting entities...");

    const requestBody = {
      contents: [{
        parts: [{
          text: `Extract and list all important entities from the following text. 
Include names, places, organizations, dates, and other key information.
Format as a clear list.

Text to analyze: "${text}"`
        }]
      }]
    };

    try {
      return await callApiWithRateLimit(requestBody);
    } catch (error) {
      console.log("API call failed, using fallback entity extraction:", error.message);
      return fallbackExtractEntities(text);
    }
  } catch (error) {
    console.error("Error extracting entities:", error);
    return fallbackExtractEntities(text);
  }
};

// Function to analyze image and extract text
export const analyzeImage = async (imageData) => {
  try {
    console.log("Analyzing image...");

    const requestBody = {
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
    };

    try {
      return await callApiWithRateLimit(requestBody);
    } catch (error) {
      console.log("API call failed, using fallback image analysis:", error.message);
      return fallbackAnalyzeImage(imageData);
    }
  } catch (error) {
    console.error("Error analyzing image:", error);
    return fallbackAnalyzeImage(imageData);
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


