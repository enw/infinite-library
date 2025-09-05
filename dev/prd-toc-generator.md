# Product Requirements Document: Table of Contents Generator

## Introduction/Overview

The Table of Contents Generator is a focused application that creates historically accurate non-fiction book outlines based on user specifications. Users input structured details about a desired book (era, subject, length) and receive a realistic table of contents with chapters appropriate to the specified time period and subject matter. When users click on any chapter, the full content streams in real-time, creating an immersive reading experience. The app uses server-side LLM calls with sophisticated context engineering to ensure historical accuracy and appropriate content generation.

**Problem Statement:** Writers, researchers, and curious readers often need to understand what a book on a specific topic from a particular era would contain, but existing tools don't generate historically accurate outlines that reflect the knowledge, writing style, and chapter structure of different time periods.

**Goal:** Create a streamlined tool that generates realistic, historically accurate table of contents and chapter content for any subject across different eras, with a modern, minimal interface that focuses on content generation and reading experience.

## Goals

1. **Historical Accuracy:** Generate table of contents and content that authentically reflects the knowledge, writing style, and structure of specified historical eras
2. **Streaming Content:** Provide real-time text streaming for chapter content to create engaging reading experience
3. **Focused Input:** Support non-fiction book generation across all historical periods (1500-2200)
4. **Session Persistence:** Maintain generated content throughout user sessions for seamless navigation
5. **Modern Interface:** Deliver a clean, brutalist-inspired user experience focused on content consumption

## User Stories

### Primary User Stories

**As a writer, I want to input book specifications so that I can generate a realistic table of contents for research or inspiration.**

**As a researcher, I want to see what a book on a specific topic from a particular era would contain so that I can understand historical perspectives on that subject.**

**As a curious reader, I want to click on any chapter to read its full content so that I can explore the generated book in detail.**

**As a user exploring different eras, I want the content to reflect the writing style and knowledge of that time period so that the experience feels historically authentic.**

**As a reader, I want to navigate between chapters without returning to the table of contents so that I can read continuously.**

### Secondary User Stories

**As a returning user, I want my previously generated books to still be available so that I can continue reading where I left off.**

**As a user exploring different historical periods, I want to generate books from various eras so that I can understand how knowledge and writing evolved over time.**

## Functional Requirements

### 1. Input Form
1.1. The system must provide structured input fields for book generation:
   - Era selection (dropdown: 1500-2200, with 25-year increments)
   - Subject field (text input with placeholder examples)
   - Length selection (dropdown: Short 5-8 chapters, Medium 10-15 chapters, Long 15-25 chapters)
1.2. The system must include a "Generate Table of Contents" button
1.3. The system must validate that all fields are completed before generation
1.4. The system must provide clear error messages for validation failures
1.5. The system must support form reset functionality

### 2. Table of Contents Generation
2.1. The system must generate a table of contents based on user specifications
2.2. The system must create chapter titles that are appropriate to the era and subject
2.3. The system must vary chapter count based on the selected length option
2.4. The system must display book metadata (era, subject, length) alongside the TOC
2.5. The system must make each chapter title clickable for content generation
2.6. The system must show a loading state during TOC generation
2.7. The system must handle generation errors gracefully with user-friendly messages

### 3. Chapter Content Generation
3.1. The system must generate full chapter content when a user clicks a chapter title
3.2. The system must stream chapter content in real-time as it's generated
3.3. The system must display a "thinking" loading state before content starts streaming
3.4. The system must generate content appropriate to the specified era and subject
3.5. The system must ensure content length is appropriate for the chapter (2000-4000 words)
3.6. The system must maintain historical accuracy in non-fiction content
3.7. The system must handle streaming errors gracefully with retry options

### 4. Reading Interface
4.1. The system must display chapter content in a scrollable text area
4.2. The system must provide navigation between chapters (previous/next buttons)
4.3. The system must show current chapter progress (e.g., "Chapter 3 of 12")
4.4. The system must display estimated reading time for each chapter
4.5. The system must allow users to return to the table of contents
4.6. The system must maintain reading position when navigating between chapters
4.7. The system must support keyboard navigation (arrow keys for chapter navigation)
4.8. The system must be fully accessible following WCAG 2.1 AA standards

### 5. Session Management
5.1. The system must save all generated books in browser session storage
5.2. The system must allow users to return to previously generated books
5.3. The system must maintain chapter content once generated (no regeneration on revisit)
5.4. The system must support multiple books per session
5.5. The system must provide a way to clear session data

### 6. LLM Integration
6.1. The system must support both local Ollama (gpt-oss:20) and OpenAI-compatible APIs
6.2. The system must use environment variables for API configuration
6.3. The system must implement sophisticated context engineering for historical accuracy
6.4. The system must use different prompting strategies for different eras and content types
6.5. The system must handle API rate limits and errors gracefully by showing user-friendly error messages
6.6. The system must implement streaming responses for chapter content generation

## Non-Goals (Out of Scope)

- User accounts or persistent storage across browser sessions
- Book export or download functionality
- Content editing or modification capabilities
- Social features or sharing
- Book rating or review systems
- Advanced filtering or search within generated content
- Multi-language support
- Mobile app development
- Offline functionality
- Content moderation beyond basic appropriateness

## Design Considerations

### Visual Design
- **Aesthetic:** Modern, minimal, brutalist-inspired design with clean typography and stark geometric layouts
- **Typography:** Sans-serif fonts with strong hierarchy, monospace for code-like elements
- **Color Palette:** High contrast black/white with accent colors, minimal use of color
- **Layout:** Single-column layout with generous whitespace, card-based content sections
- **Interface Elements:** Bold, geometric buttons and form elements with sharp edges

### User Interface
- **Form Design:** Clean, structured input fields with clear labels and validation states
- **Content Display:** Full-width text areas with optimal reading line length
- **Navigation:** Prominent chapter navigation controls with clear visual hierarchy
- **Loading States:** Minimal, text-based loading indicators that don't distract from content
- **Responsive Design:** Optimized for desktop and tablet viewing

## Technical Considerations

### LLM Integration
- **API Flexibility:** Support for local Ollama and cloud-based OpenAI-compatible APIs
- **Context Engineering:** Implement era-specific prompting with historical context injection
- **Streaming:** Real-time content streaming with proper error handling and reconnection
- **Rate Limiting:** Implement exponential backoff and user-friendly error messages
- **Content Validation:** Basic appropriateness checking and content length validation

### Performance
- **Streaming Optimization:** Efficient text streaming with minimal latency
- **Caching Strategy:** Cache generated content in session storage to avoid regeneration
- **Error Handling:** Graceful degradation for API failures and network issues
- **Browser Compatibility:** Support for modern browsers with streaming capabilities

### Data Management
- **Session Storage:** Efficient storage of generated books and chapter content
- **Memory Management:** Cleanup of old session data to prevent browser performance issues
- **Content Structure:** Well-organized data structure for books, chapters, and metadata

## Success Metrics

### User Engagement
- **Generation Success Rate:** Percentage of successful TOC and chapter generations
- **Chapter Read Rate:** Percentage of generated chapters that users actually read
- **Session Duration:** Average time users spend with generated content
- **Multiple Book Generation:** Number of different books generated per session

### Content Quality
- **Historical Accuracy:** Validation of content against historical knowledge
- **User Satisfaction:** Feedback on realism and authenticity of generated content
- **Content Appropriateness:** Rate of inappropriate content generation (target: <0.1%)

### Technical Performance
- **Generation Speed:** Time to generate TOC (target: <3 seconds) and first chapter content (target: <10 seconds)
- **Streaming Latency:** Time from click to first content appearance (target: <2 seconds)
- **Error Rate:** Percentage of failed generations (target: <2%)
- **API Reliability:** Uptime and response consistency across different API providers

## Open Questions

~~1. **Content Length Validation:** Should there be minimum/maximum word counts for chapter content, and how should this be enforced?~~  
**RESOLVED:** 2000-4000 words per chapter

~~2. **Era Granularity:** Are 25-year increments sufficient for era selection, or should there be more granular options for certain periods?~~  
**RESOLVED:** 25-year increments are sufficient

~~3. **Fiction vs Nonfiction Handling:** Should there be different prompting strategies or content structures for fiction vs nonfiction books?~~  
**RESOLVED:** Focus on non-fiction books only

~~4. **Content Regeneration:** Should users be able to regenerate individual chapters or the entire TOC, or is the current "generate once" approach sufficient?~~  
**RESOLVED:** Generate once approach is sufficient

~~5. **Session Limits:** Should there be a maximum number of books or chapters per session to manage browser performance?~~  
**RESOLVED:** No session limits

~~6. **API Fallback:** Should the system automatically fall back to a different API if the primary one fails, or just show an error?~~  
**RESOLVED:** Show error messages only

~~7. **Content Preview:** Should there be a preview of chapter content length or estimated reading time before clicking?~~  
**RESOLVED:** No preview, but include estimated reading time

~~8. **Accessibility Features:** Beyond basic WCAG compliance, are there specific accessibility features needed for the reading interface?~~  
**RESOLVED:** Full WCAG 2.1 AA compliance; v2 will include text-to-speech reading

---

**Document Version:** 1.0  
**Created:** 4 September 2025  
**Status:** Draft - Ready for Review
