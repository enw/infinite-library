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

All endpoints return consistent error responses:

```json
{
  "success": false,
  "error": "Error message describing what went wrong",
  "details": "Additional error details (optional)"
}
```

### HTTP Status Codes

- `200` - Success
- `400` - Bad Request (validation errors)
- `500` - Internal Server Error
- `503` - Service Unavailable (LLM service errors)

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

```
data: {"content": "In the year 1850, the world stood at the threshold of a technological revolution...", "done": false}

data: {"content": "The steam engine, that magnificent creation of human ingenuity...", "done": false}

data: {"content": "", "done": true}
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

### v1.0.0
- Initial API implementation
- TOC generation endpoint
- Chapter content generation endpoint
- Comprehensive error handling
- CORS support
- Streaming responses
- Extensive test coverage
