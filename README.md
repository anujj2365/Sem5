# Student Document Converter

A modern React application for converting study materials to Hindi and Marathi using Google's Gemini AI. Perfect for students who want to understand their notes in their preferred language.

## Features

- **Multiple File Upload**: Upload single or multiple files (.txt, .pdf, .docx, .doc, .rtf, .md) for batch processing
- **Multilingual Translation**: Translate text to English, Hindi, and Marathi with high-quality AI translation
- **Study Material Analysis**: Get detailed analysis of your study materials including summaries and key points
- **Text Summarization**: Generate concise summaries of your notes and documents
- **Key Points Extraction**: Extract important concepts, definitions, and topics from your study materials
- **Batch Processing**: Process multiple files simultaneously with individual results
- **Download Results**: Download your converted study materials in Hindi and Marathi for offline study
- **Student-Friendly UI**: Clean, simple interface designed for students

## Getting Started

### Prerequisites

- Node.js (version 14 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd ai
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env` file in the root directory and add your Gemini API key:
```
REACT_APP_GEMINI_API_KEY=your_api_key_here
```

4. Start the development server:
```bash
npm start
```

The application will open in your browser at `http://localhost:3000`.

## Usage

1. **Upload Study Materials**: Click on the upload area and select your study files (.txt, .pdf, .docx, .doc, .rtf, .md)
2. **Automatic Processing**: The AI will analyze your documents and convert them to Hindi and Marathi
3. **View Results**: See your original documents, Hindi translations, Marathi translations, summaries, and key points
4. **Download for Study**: Download your converted study materials for offline study
5. **Batch Processing**: Upload multiple files at once for efficient processing

## API Configuration

The application uses Google's Gemini AI API. Make sure to:

1. Get an API key from Google AI Studio
2. Set the `REACT_APP_GEMINI_API_KEY` environment variable
3. Ensure your API key has the necessary permissions

## Project Structure

```
src/
├── api/
│   └── geminiService.js      # Gemini AI API integration
├── components/
│   ├── FileUpload.jsx        # File upload component
│   ├── Loader.jsx           # Loading animation
│   ├── EntityList.jsx       # Entity display component
│   ├── SummaryCard.jsx      # Summary display component
│   └── TranslationOutput.jsx # Translation display component
├── pages/
│   └── Home.jsx             # Main application page
├── styles/
│   └── custom.css          # Custom styling
├── utils/
│   ├── fileHelper.js       # File processing utilities
│   └── ocrHelper.js        # OCR utilities (disabled)
└── App.js                  # Main app component
```

## Technologies Used

- **React 19**: Modern React with hooks
- **CSS3**: Custom styling with modern design patterns
- **Google Gemini AI**: For text processing and analysis
- **File API**: For file upload and processing

## Features in Detail

### Text Analysis
- Language detection
- Word count and text length
- Key topics and themes
- Sentiment analysis
- Text complexity assessment

### Translation
- High-quality translation to Hindi
- Preserves original formatting
- Context-aware translation

### Summarization
- Concise summaries
- Key point extraction
- Maintains important information

### Entity Extraction
- Names and people
- Places and locations
- Organizations
- Dates and times
- Other key information

## Development

### Available Scripts

- `npm start`: Start development server
- `npm build`: Build for production
- `npm test`: Run tests
- `npm eject`: Eject from Create React App

### Building for Production

```bash
npm run build
```

This creates an optimized production build in the `build` folder.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For issues and questions, please create an issue in the repository.