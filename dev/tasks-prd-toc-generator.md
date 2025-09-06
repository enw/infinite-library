# Task List: Table of Contents Generator

## Relevant Files

- `src/app/page.tsx` - Main application page with input form and content display
- `src/app/page.test.tsx` - Unit tests for main page component
- `src/components/BookForm.tsx` - Input form component for book specifications
- `src/components/BookForm.test.tsx` - Unit tests for BookForm component
- `src/components/TableOfContents.tsx` - Table of contents display component
- `src/components/TableOfContents.test.tsx` - Unit tests for TableOfContents component
- `src/components/ChapterReader.tsx` - Chapter content display and navigation component
- `src/components/ChapterReader.test.tsx` - Unit tests for ChapterReader component
- `src/app/api/generate-toc/route.ts` - API route for table of contents generation
- `src/app/api/generate-toc/route.test.ts` - Unit tests for TOC generation API
- `src/app/api/generate-chapter/route.ts` - API route for chapter content generation with streaming
- `src/app/api/generate-chapter/route.test.ts` - Unit tests for chapter generation API
- `src/lib/llm-client.ts` - LLM client with support for Ollama and OpenAI-compatible APIs
- `src/lib/llm-client.test.ts` - Unit tests for LLM client
- `src/lib/prompt-engineering.ts` - Context engineering and prompting strategies
- `src/lib/prompt-engineering.test.ts` - Unit tests for prompt engineering
- `src/lib/session-storage.ts` - Session storage utilities for book persistence
- `src/lib/session-storage.test.ts` - Unit tests for session storage
- `src/lib/reading-time.ts` - Reading time calculation utilities
- `src/lib/reading-time.test.ts` - Unit tests for reading time calculation
- `src/types/book.ts` - TypeScript types for book, chapter, and metadata
- `src/lib/config.ts` - Environment configuration and validation for LLM APIs
- `src/styles/globals.css` - Global styles with brutalist design system
- `ENVIRONMENT_SETUP.md` - Environment setup instructions and configuration guide

### Notes

- Unit tests should typically be placed alongside the code files they are testing (e.g., `MyComponent.tsx` and `MyComponent.test.tsx` in the same directory).
- Use `npx jest [optional/path/to/test/file]` to run tests. Running without a path executes all tests found by the Jest configuration.

## Tasks

- [x] 1.0 Setup Project Foundation and Core Infrastructure
  - [x] 1.1 Create TypeScript types for Book, Chapter, and metadata in `src/types/book.ts`
  - [x] 1.2 Set up environment variable configuration for LLM APIs (Ollama/OpenAI)
  - [x] 1.3 Install and configure testing framework (Jest + React Testing Library)
  - [x] 1.4 Create brutalist design system in `src/styles/globals.css`
  - [x] 1.5 Set up project structure and folder organization
  - [x] 1.6 Configure Next.js for API routes and streaming responses

- [x] 2.0 Implement Input Form and Validation
  - [x] 2.1 Create BookForm component with era dropdown (1500-2200, 25-year increments)
  - [x] 2.2 Add subject text input with placeholder examples
  - [x] 2.3 Implement length selection dropdown (Short/Medium/Long with chapter counts)
  - [x] 2.4 Add form validation for required fields
  - [x] 2.5 Create error message display system
  - [x] 2.6 Implement form reset functionality
  - [x] 2.7 Add "Generate Table of Contents" button with loading state
  - [x] 2.8 Write comprehensive unit tests for BookForm component

- [x] 3.0 Build Table of Contents Generation System
  - [x] 3.1 Create LLM client supporting both Ollama and OpenAI-compatible APIs
  - [x] 3.2 Implement prompt engineering system with era-specific context
  - [x] 3.3 Build API route `/api/generate-toc` for table of contents generation
  - [x] 3.4 Create TableOfContents component to display generated chapters
  - [x] 3.5 Add book metadata display (era, subject, length) alongside TOC
  - [x] 3.6 Implement clickable chapter titles for content generation
  - [x] 3.7 Add loading states and error handling for TOC generation
  - [x] 3.8 Write unit tests for LLM client and TOC generation API

- [x] 4.0 Create Chapter Content Generation with Streaming
  - [x] 4.1 Build streaming API route `/api/generate-chapter` with real-time text output
  - [x] 4.2 Implement sophisticated context engineering for historical accuracy
  - [x] 4.3 Create chapter content generation with 2000-4000 word target
  - [x] 4.4 Add "thinking" loading state before content streaming begins
  - [x] 4.5 Implement error handling and retry options for streaming failures
  - [x] 4.6 Add content length validation and appropriateness checking
  - [x] 4.7 Write unit tests for chapter generation and streaming functionality

- [x] 5.0 Develop Reading Interface and Navigation
  - [x] 5.1 Create ChapterReader component with scrollable text area
  - [x] 5.2 Implement chapter navigation (previous/next buttons)
  - [x] 5.3 Add chapter progress display (e.g., "Chapter 3 of 12")
  - [x] 5.4 Create reading time calculation utility (2000-4000 words)
  - [x] 5.5 Display estimated reading time for each chapter
  - [x] 5.6 Add return to table of contents functionality
  - [x] 5.7 Implement keyboard navigation (arrow keys for chapter navigation)
  - [x] 5.8 Ensure full WCAG 2.1 AA accessibility compliance
  - [x] 5.9 Write unit tests for ChapterReader component and navigation

- [x] 6.0 Integrate Components into Main Application
  - [x] 6.1 Create main application page with BookForm integration
  - [x] 6.2 Add state management for book generation and chapter navigation
  - [x] 6.3 Implement flow from BookForm → TableOfContents → ChapterReader
  - [x] 6.4 Add loading states and error handling for the complete flow
  - [x] 6.5 Create responsive layout for all screen sizes
  - [x] 6.6 Add navigation between different app states (form, TOC, reading)
  - [x] 6.7 Write integration tests for the complete user flow

- [ ] 7.0 Implement Session Management and Data Persistence
  - [ ] 7.1 Create session storage utilities for book persistence
  - [ ] 7.2 Implement book state management (current page, reading progress)
  - [ ] 7.3 Add support for multiple books per session
  - [ ] 7.4 Create session data cleanup and memory management
  - [ ] 7.5 Implement "clear session data" functionality
  - [ ] 7.6 Add book list/history display for returning to previous books
  - [ ] 7.7 Write unit tests for session storage and state management
