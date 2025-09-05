# Source Code Structure

This directory contains the source code for the Table of Contents Generator application.

## Directory Structure

```
src/
├── app/                          # Next.js App Router
│   ├── api/                      # API Routes
│   │   ├── generate-toc/         # Table of contents generation
│   │   │   └── route.ts
│   │   └── generate-chapter/     # Chapter content generation
│   │       └── route.ts
│   ├── globals.css              # Global styles and design system
│   ├── layout.tsx               # Root layout component
│   └── page.tsx                 # Home page
├── components/                   # React Components
│   ├── BookForm.tsx             # Input form for book specifications
│   ├── TableOfContents.tsx      # TOC display component
│   ├── ChapterReader.tsx        # Chapter content reader
│   └── index.ts                 # Component exports
├── lib/                         # Utility Libraries
│   ├── config.ts                # Environment configuration
│   ├── llm-client.ts            # LLM API client
│   ├── prompt-engineering.ts    # Context engineering
│   ├── session-storage.ts       # Session management
│   ├── reading-time.ts          # Reading time calculation
│   ├── test-utils.tsx           # Testing utilities
│   └── index.ts                 # Library exports
└── types/                       # TypeScript Type Definitions
    └── book.ts                  # Book, Chapter, and metadata types
```

## Component Architecture

### Components
- **BookForm**: Handles user input for book specifications (era, subject, length)
- **TableOfContents**: Displays generated chapter list with clickable titles
- **ChapterReader**: Shows chapter content with navigation controls

### API Routes
- **POST /api/generate-toc**: Generates table of contents based on user input
- **POST /api/generate-chapter**: Streams chapter content in real-time

### Library Utilities
- **config**: Environment variable management and validation
- **llm-client**: Unified interface for Ollama and OpenAI APIs
- **prompt-engineering**: Historical context and prompting strategies
- **session-storage**: Browser session persistence for books
- **reading-time**: Word count to reading time conversion

## Design System

The application uses a brutalist design system defined in `globals.css` with:
- High contrast black/white color palette
- Geometric spacing and sharp edges
- Bold typography with strong hierarchy
- Minimal use of accent colors
- Card-based layout with brutalist shadows

## Development Guidelines

- All components should be functional components using TypeScript
- Use the design system classes from `globals.css`
- Follow the established naming conventions
- Include comprehensive unit tests for all components
- Maintain accessibility standards (WCAG 2.1 AA)
