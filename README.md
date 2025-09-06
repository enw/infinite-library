# Infinite Library - Table of Contents Generator

A Next.js application that generates historically accurate table of contents for books using AI, with era-specific context and comprehensive chapter planning.

## Features

- **Era-Specific Generation**: Generate table of contents for any historical era (1500-2200)
- **AI-Powered Content**: Uses LLM (Ollama/OpenAI) to create contextually appropriate chapter structures
- **Brutalist Design**: Clean, geometric interface with high contrast and minimal aesthetics
- **Comprehensive Validation**: Robust input validation and error handling
- **Streaming Support**: Real-time content generation with streaming responses
- **Responsive Design**: Works seamlessly across desktop and mobile devices

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS with custom brutalist design system
- **AI Integration**: Ollama and OpenAI-compatible APIs
- **Testing**: Jest + React Testing Library
- **State Management**: React Hooks

## Getting Started

### Prerequisites

- Node.js 18+ 
- pnpm (recommended) or npm
- Ollama (for local AI) or OpenAI API key

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd infinite-library
```

2. Install dependencies:
```bash
pnpm install
# or
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env.local
```

Edit `.env.local` with your configuration:
```env
# LLM Configuration
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=gpt-oss:20

# Or for OpenAI
# LLM_PROVIDER=openai
# OPENAI_API_KEY=your-api-key
# OPENAI_MODEL=gpt-4

# Optional: Customize generation parameters
MAX_CHAPTER_WORDS=4000
MIN_CHAPTER_WORDS=2000
DEFAULT_TEMPERATURE=0.7
MAX_RETRIES=3
```

4. Start the development server:
```bash
pnpm dev
# or
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── generate-toc/          # TOC generation API
│   │   └── generate-chapter/      # Chapter content API
│   ├── globals.css                # Brutalist design system
│   ├── layout.tsx                 # Root layout
│   └── page.tsx                   # Home page
├── components/
│   ├── BookForm.tsx               # Input form component
│   ├── TableOfContents.tsx        # TOC display component
│   └── ChapterReader.tsx          # Chapter reading component
├── lib/
│   ├── config.ts                  # Environment configuration
│   ├── llm-client.ts              # AI client abstraction
│   ├── prompt-engineering.ts      # Era-specific prompt generation
│   ├── session-storage.ts         # Local storage utilities
│   └── reading-time.ts            # Reading time calculations
└── types/
    └── book.ts                    # TypeScript type definitions
```

## API Endpoints

### POST /api/generate-toc

Generates a table of contents based on user specifications.

**Request Body:**
```json
{
  "era": 1850,
  "subject": "The Science of Steam Power",
  "length": "medium"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "book-1234567890",
    "title": "The Science of Steam Power in the Victorian Era: A Comprehensive Study",
    "era": 1850,
    "subject": "The Science of Steam Power",
    "length": "medium",
    "chapters": [
      {
        "id": "chapter-1",
        "title": "Introduction to Steam Power",
        "description": "An overview of steam technology...",
        "wordCount": 2500,
        "readingTime": 13
      }
    ],
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### POST /api/generate-chapter

Generates chapter content with streaming support.

**Request Body:**
```json
{
  "chapterId": "chapter-1",
  "title": "Introduction to Steam Power",
  "era": 1850,
  "subject": "The Science of Steam Power"
}
```

**Response:** Server-Sent Events stream with chapter content.

## Configuration

### LLM Providers

#### Ollama (Local)
```env
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=gpt-oss:20
```

#### OpenAI
```env
LLM_PROVIDER=openai
OPENAI_API_KEY=your-api-key
OPENAI_MODEL=gpt-4
```

### Generation Parameters

- `MAX_CHAPTER_WORDS`: Maximum words per chapter (default: 4000)
- `MIN_CHAPTER_WORDS`: Minimum words per chapter (default: 2000)
- `DEFAULT_TEMPERATURE`: AI creativity level 0-1 (default: 0.7)
- `MAX_RETRIES`: Retry attempts for failed requests (default: 3)

## Testing

Run the test suite:

```bash
# Run all tests
pnpm test

# Run specific test file
pnpm test src/components/BookForm.test.tsx

# Run with coverage
pnpm test --coverage
```

## Design System

The application uses a custom brutalist design system with:

- **High Contrast**: Black/white primary colors with accent colors
- **Geometric Shapes**: Sharp edges and bold typography
- **Minimal Aesthetics**: Clean, uncluttered interface
- **Responsive Grid**: Flexible layout system
- **Accessibility**: ARIA labels and keyboard navigation

## Development

### Code Style

- TypeScript strict mode enabled
- ESLint configuration for code quality
- Prettier for code formatting
- Comprehensive error handling
- Extensive test coverage

### Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions, please open an issue on GitHub.
