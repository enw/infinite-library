# API Documentation

## Overview

The Infinite Library API provides endpoints for generating historically accurate table of contents and chapter content using AI. The API supports both Ollama (local) and OpenAI-compatible services.

## Base URL

```
http://localhost:3000/api
```

## Authentication

Currently, no authentication is required. All endpoints are publicly accessible.

## Error Handling

The API includes sophisticated error handling with retry logic and user-friendly error messages:

### Error Response Format

```json
{
  "success": false,
  "error": "User-friendly error message",
  "errorType": "NETWORK_ERROR",
  "retryable": true,
  "retryCount": 2,
  "maxRetries": 3,
  "recoveryOptions": [
    "Check your internet connection",
    "Try again in a few moments",
    "Contact support if the issue persists"
  ],
  "technicalDetails": "Optional technical information for debugging"
}
```

### HTTP Status Codes

- `200` - Success
- `400` - Bad Request (validation errors, client errors)
- `408` - Request Timeout (timeout errors)
- `500` - Internal Server Error (unexpected errors)
- `503` - Service Unavailable (network errors, LLM service errors)

### Error Types

- **NETWORK_ERROR**: Connection issues, retryable with exponential backoff
- **LLM_ERROR**: AI service errors, retryable with alternative approaches
- **STREAMING_ERROR**: Content generation issues, retryable for partial content
- **VALIDATION_ERROR**: Input validation failures, not retryable
- **TIMEOUT_ERROR**: Request timeout, retryable with extended timeout
- **UNKNOWN_ERROR**: Unexpected errors, may or may not be retryable

### Retry Logic

- **Exponential Backoff**: Delays increase with each retry attempt
- **Maximum Retries**: Configurable retry limits (default: 3)
- **Retry Notifications**: Real-time feedback during retry attempts
- **Graceful Degradation**: Fallback options for failed requests

## Endpoints

### Generate Table of Contents

**POST** `/generate-toc`

Generates a table of contents based on user specifications using AI.

#### Request Body

```json
{
  "era": 1850,
  "subject": "The Science of Steam Power",
  "length": "medium"
}
```

#### Parameters

| Field | Type | Required | Description | Constraints |
|-------|------|----------|-------------|-------------|
| `era` | number | Yes | Historical era year | 1500-2200 |
| `subject` | string | Yes | Book subject/topic | 3-100 characters |
| `length` | string | Yes | Book length | "short", "medium", or "long" |

#### Response

**Success (200)**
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
        "title": "Introduction to Steam Power in the Victorian Era",
        "description": "An overview of steam technology and its revolutionary impact on society.",
        "wordCount": 2500,
        "readingTime": 13
      },
      {
        "id": "chapter-2",
        "title": "The Mechanical Principles of Steam Engines",
        "description": "A detailed examination of the scientific foundations underlying steam power.",
        "wordCount": 2300,
        "readingTime": 12
      }
    ],
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Error (400)**
```json
{
  "success": false,
  "error": "Era must be a number between 1500 and 2200"
}
```

**Error (503)**
```json
{
  "success": false,
  "error": "AI service temporarily unavailable. Please try again later.",
  "details": "Connection timeout"
}
```

#### Example Usage

```bash
curl -X POST http://localhost:3000/api/generate-toc \
  -H "Content-Type: application/json" \
  -d '{
    "era": 1850,
    "subject": "The Science of Steam Power",
    "length": "medium"
  }'
```

### Generate Chapter Content

**POST** `/generate-chapter`

Generates chapter content with streaming support using Server-Sent Events.

#### Request Body

```json
{
  "chapterId": "chapter-1",
  "title": "Introduction to Steam Power in the Victorian Era",
  "era": 1850,
  "subject": "The Science of Steam Power"
}
```

#### Parameters

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `chapterId` | string | Yes | Unique chapter identifier |
| `title` | string | Yes | Chapter title |
| `era` | number | Yes | Historical era year |
| `subject` | string | Yes | Book subject/topic |

#### Response

**Success (200)**
Server-Sent Events stream with `text/event-stream` content type:

**Thinking State (before content generation):**
```
data: {"content": "", "done": false, "thinking": true, "message": "Preparing to write 'Introduction to Steam Power' in the style of a Victorian era scholar...", "stage": "Initialization", "estimatedTime": "2-3 minutes", "progress": 16}

data: {"content": "", "done": false, "thinking": true, "message": "Gathering historical context and contemporary sources for The Science of Steam Power...", "stage": "Research", "estimatedTime": "1-2 minutes", "progress": 33}

data: {"content": "", "done": false, "thinking": true, "message": "Beginning content generation for 'Introduction to Steam Power'...", "stage": "Writing", "estimatedTime": "3-5 minutes", "progress": 100}
```

**Content Generation (streaming):**
```
data: {"content": "In the year 1850, the world stood at the threshold of a technological revolution...", "done": false, "wordCount": 45}

data: {"content": "The steam engine, that magnificent creation of human ingenuity...", "done": false, "wordCount": 89}

data: {"content": "", "done": true, "wordCount": 3247, "feedback": "Content length is optimal (3247 words).", "isValid": true}
```

**Error (400)**
```json
{
  "success": false,
  "error": "Missing required fields: chapterId, title, era, subject"
}
```

#### Example Usage

```bash
curl -X POST http://localhost:3000/api/generate-chapter \
  -H "Content-Type: application/json" \
  -d '{
    "chapterId": "chapter-1",
    "title": "Introduction to Steam Power",
    "era": 1850,
    "subject": "The Science of Steam Power"
  }' \
  -H "Accept: text/event-stream"
```

## Content Validation System

The chapter generation API includes comprehensive content validation with multi-dimensional quality assessment:

### Validation Response Format

```json
{
  "content": "Generated chapter content...",
  "done": false,
  "wordCount": 2847,
  "feedback": "Content length is optimal (2847 words). Content quality is excellent with strong academic tone and structure. Content is historically appropriate and academically sound.",
  "isValid": true,
  "qualityScore": 0.81,
  "appropriatenessScore": 0.85,
  "suggestions": [
    "Consider adding more transition words between sections",
    "Include additional historical context for key concepts"
  ],
  "warnings": [],
  "strengths": [
    "Excellent overall content quality",
    "Strong historical accuracy and authenticity",
    "Appropriate academic tone and scholarly language",
    "Well-structured and organized content"
  ]
}
```

### Quality Metrics

- **Word Count**: Target 2000-4000 words with detailed feedback
- **Readability Score**: Flesch Reading Ease calculation (0-1 scale)
- **Historical Accuracy**: Era-appropriate language and concept validation (0-1 scale)
- **Academic Tone**: Formal language and scholarly convention assessment (0-1 scale)
- **Structure Quality**: Paragraph organization and transition analysis (0-1 scale)
- **Overall Quality**: Weighted average of all quality dimensions (0-1 scale)

### Validation Features

- **Real-time Feedback**: Progressive validation during content generation
- **Quality Thresholds**: Clear standards for content acceptance
- **Anachronism Detection**: Identification of modern terms in historical contexts
- **Content Suggestions**: Specific improvement recommendations
- **Warning System**: Alerts for below-standard content quality
- **Strengths Recognition**: Positive feedback for high-quality content

## Thinking State System

The chapter generation API includes a sophisticated thinking state system that provides real-time feedback during the content generation process.

### Thinking Stages

The system progresses through 6 main stages with era-specific variations:

1. **Initialization** - Preparing to write in era-appropriate scholarly style
2. **Research** - Gathering historical context and contemporary sources
3. **Planning** - Structuring with era-appropriate academic conventions
4. **Validation** - Ensuring historical accuracy and authentic perspectives
5. **Writing** - Crafting comprehensive content with detailed analysis
6. **Review** - Finalizing with proper citations and scholarly references

### Era-Specific Thinking Messages

Each historical era has customized thinking messages:

- **Renaissance (1500-1599)**: Classical sources, humanistic principles, studia humanitatis
- **Enlightenment (1600-1799)**: Rational analysis, empirical methods, systematic organization
- **Victorian (1800-1899)**: Moral considerations, comprehensive documentation, scholarly authority
- **Modern (1900-1999)**: Scientific methodology, evidence-based analysis, accessibility
- **Contemporary (2000+)**: Digital perspectives, interdisciplinary approaches, practical application

### Response Properties

The thinking state includes the following properties in the streaming response:

| Property | Type | Description |
|----------|------|-------------|
| `thinking` | boolean | Indicates if the system is in thinking state |
| `message` | string | Current thinking message |
| `stage` | string | Current thinking stage |
| `estimatedTime` | string | Estimated time for current stage |
| `progress` | number | Progress percentage (0-100) |

### Example Thinking Flow

```
Stage 1: Initialization (16% progress)
"Preparing to write 'The Art of War' in the style of a Renaissance era scholar..."

Stage 2: Research (33% progress)
"Gathering historical context and contemporary sources for Military Strategy..."

Stage 3: Planning (50% progress)
"Structuring the chapter with era-appropriate academic conventions..."

Stage 4: Validation (66% progress)
"Ensuring historical accuracy and authentic Renaissance perspectives..."

Stage 5: Writing (83% progress)
"Crafting comprehensive content with detailed analysis and examples..."

Stage 6: Review (100% progress)
"Finalizing the chapter with proper citations and scholarly references..."
```

## Data Models

### Book

```typescript
interface Book {
  id: string
  title: string
  era: number
  subject: string
  length: 'short' | 'medium' | 'long'
  chapters: Chapter[]
  createdAt: string
  updatedAt: string
}
```

### Chapter

```typescript
interface Chapter {
  id: string
  title: string
  description: string
  wordCount: number
  readingTime: number
}
```

### ChapterGenerationResponse

```typescript
interface ChapterGenerationResponse {
  content: string
  done: boolean
  error?: string
  wordCount?: number
  thinking?: boolean
  message?: string
  stage?: string
  estimatedTime?: string
  progress?: number
  feedback?: string
  isValid?: boolean
}
```

### BookFormData

```typescript
interface BookFormData {
  era: number
  subject: string
  length: 'short' | 'medium' | 'long'
}
```

## Rate Limiting

Currently, no rate limiting is implemented. Consider implementing rate limiting for production use.

## CORS

All endpoints support CORS with the following headers:

- `Access-Control-Allow-Origin: *`
- `Access-Control-Allow-Methods: POST, OPTIONS`
- `Access-Control-Allow-Headers: Content-Type, Authorization`

## Configuration

The API behavior can be configured using environment variables:

### LLM Configuration

```env
# Provider selection
LLM_PROVIDER=ollama  # or "openai"

# Ollama configuration
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=gpt-oss:20

# OpenAI configuration
OPENAI_API_KEY=your-api-key
OPENAI_MODEL=gpt-4

# Generation parameters
MAX_CHAPTER_WORDS=4000
MIN_CHAPTER_WORDS=2000
DEFAULT_TEMPERATURE=0.7
MAX_RETRIES=3
STREAM_CHUNK_SIZE=1024
STREAM_TIMEOUT_MS=30000
```

## Error Codes

| Code | Description |
|------|-------------|
| `VALIDATION_ERROR` | Input validation failed |
| `LLM_ERROR` | AI service error |
| `NETWORK_ERROR` | Network connectivity issue |
| `TIMEOUT_ERROR` | Request timeout |
| `GENERATION_FAILED` | Content generation failed |
| `CLIENT_ERROR` | Client-side error (4xx) |
| `SERVER_ERROR` | Server-side error (5xx) |

## Testing

The API includes comprehensive test coverage. Run tests with:

```bash
# Run all API tests
npm test src/app/api/

# Run specific endpoint tests
npm test src/app/api/generate-toc/route.test.ts
npm test src/app/api/generate-chapter/route.test.ts
```

## Changelog

### v1.4.0
- Enhanced thinking state system with progressive messages
- Era-specific thinking content for all historical periods
- Real-time progress tracking and time estimates
- Smooth transitions from thinking to content generation
- Enhanced response interface with stage and progress properties

### v1.3.0
- Streaming chapter content generation with Server-Sent Events
- Real-time word count tracking and content validation
- Sophisticated context engineering for historical accuracy
- Enhanced prompt engineering with era-specific contexts
- Content length validation with 2000-4000 word targets

### v1.2.0
- Table of contents generation with AI-powered chapter creation
- Multi-provider LLM support (Ollama and OpenAI)
- Interactive user interface with form validation
- Comprehensive error handling and loading states

### v1.1.0
- Project foundation with Next.js 15 and TypeScript
- Brutalist design system with Tailwind CSS
- Comprehensive testing infrastructure with Jest
- Development tools and code quality enforcement

### v1.0.0
- Initial API implementation
- TOC generation endpoint
- Chapter content generation endpoint
- Comprehensive error handling
- CORS support
- Streaming responses
- Extensive test coverage
