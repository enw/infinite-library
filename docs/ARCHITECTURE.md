# Architecture Documentation

## Overview

The Infinite Library is a Next.js application that generates historically accurate table of contents using AI. The architecture is designed for scalability, maintainability, and extensibility.

## System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   API Layer     │    │   AI Services   │
│   (React/Next)  │◄──►│   (Next.js)     │◄──►│   (Ollama/OpenAI)│
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │
         │                       │
         ▼                       ▼
┌─────────────────┐    ┌─────────────────┐
│   Design System │    │   Prompt Engine │
│   (Tailwind)    │    │   (Custom)      │
└─────────────────┘    └─────────────────┘
```

## Core Components

### 1. Frontend Layer

#### Components
- **BookForm**: Input form for era, subject, and length selection
- **TableOfContents**: Displays generated chapter structure
- **ChapterReader**: Renders individual chapter content

#### State Management
- React Hooks for local state
- Context API for global state (if needed)
- Session storage for persistence

### 2. API Layer

#### Endpoints
- **POST /api/generate-toc**: Generates table of contents
- **POST /api/generate-chapter**: Generates chapter content with streaming

#### Features
- Input validation and sanitization
- Error handling and logging
- CORS support
- Streaming responses (SSE)

### 3. AI Integration Layer

#### LLM Client (`src/lib/llm-client.ts`)
- Abstract interface for multiple AI providers
- Support for Ollama and OpenAI-compatible APIs
- Retry logic with exponential backoff
- Streaming support
- Error classification and handling

#### Prompt Engineering (`src/lib/prompt-engineering.ts`)
- Era-specific context generation
- Historical accuracy validation
- Academic writing style adaptation
- Chapter structure optimization

### 4. Configuration Layer

#### Environment Management (`src/lib/config.ts`)
- Centralized configuration
- Environment variable validation
- Default value management
- Provider-specific settings

## Data Flow

### Table of Contents Generation

```
1. User Input → BookForm
2. Validation → API Route
3. Prompt Generation → PromptEngineer
4. AI Request → LLMClient
5. Response Parsing → API Route
6. Chapter Structure → Frontend
7. Display → TableOfContents
```

### Chapter Content Generation

```
1. Chapter Click → TableOfContents
2. Request → API Route
3. Prompt Generation → PromptEngineer
4. Streaming Request → LLMClient
5. Stream Processing → API Route
6. Real-time Display → ChapterReader
```

## Design Patterns

### 1. Strategy Pattern
- **LLM Client**: Different providers (Ollama, OpenAI) implement the same interface
- **Prompt Engineering**: Different era contexts use the same generation strategy

### 2. Factory Pattern
- **Configuration**: Creates appropriate LLM client based on environment
- **Prompt Generation**: Creates appropriate prompts based on era and subject

### 3. Observer Pattern
- **Streaming**: Server-Sent Events for real-time content updates
- **State Management**: React hooks for component state updates

### 4. Template Method Pattern
- **API Routes**: Common error handling and validation structure
- **Prompt Templates**: Base prompt structure with era-specific variations

## File Structure

```
src/
├── app/                          # Next.js App Router
│   ├── api/                      # API Routes
│   │   ├── generate-toc/         # TOC generation endpoint
│   │   └── generate-chapter/     # Chapter generation endpoint
│   ├── globals.css               # Global styles and design system
│   ├── layout.tsx                # Root layout component
│   └── page.tsx                  # Home page
├── components/                   # React Components
│   ├── BookForm.tsx              # Input form component
│   ├── TableOfContents.tsx       # TOC display component
│   ├── ChapterReader.tsx         # Chapter reading component
│   └── index.ts                  # Component exports
├── lib/                          # Core Libraries
│   ├── config.ts                 # Configuration management
│   ├── llm-client.ts             # AI client abstraction
│   ├── prompt-engineering.ts     # Prompt generation system
│   ├── session-storage.ts        # Local storage utilities
│   ├── reading-time.ts           # Reading time calculations
│   └── index.ts                  # Library exports
├── types/                        # TypeScript Definitions
│   └── book.ts                   # Core type definitions
└── __tests__/                    # Test Files
    ├── components/               # Component tests
    ├── lib/                      # Library tests
    └── api/                      # API tests
```

## Technology Stack

### Frontend
- **Next.js 15**: React framework with App Router
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first styling
- **React Testing Library**: Component testing

### Backend
- **Next.js API Routes**: Serverless functions
- **Node.js**: JavaScript runtime
- **Server-Sent Events**: Real-time streaming

### AI Integration
- **Ollama**: Local AI model serving
- **OpenAI API**: Cloud-based AI services
- **Custom Prompt Engineering**: Era-specific context generation

### Development Tools
- **Jest**: Testing framework
- **ESLint**: Code linting
- **Prettier**: Code formatting
- **TypeScript**: Static type checking

## Security Considerations

### Input Validation
- Server-side validation for all inputs
- Type checking with TypeScript
- Sanitization of user-provided data

### API Security
- CORS configuration
- Rate limiting (to be implemented)
- Error message sanitization

### AI Safety
- Prompt injection prevention
- Content filtering (to be implemented)
- Usage monitoring and logging

## Performance Optimizations

### Frontend
- React component memoization
- Lazy loading for large components
- Optimized re-renders with proper state management

### Backend
- Streaming responses for large content
- Efficient prompt caching
- Connection pooling for AI services

### Caching Strategy
- Prompt template caching
- Response caching for similar requests
- CDN for static assets

## Scalability Considerations

### Horizontal Scaling
- Stateless API design
- Database abstraction (future)
- Load balancing support

### Vertical Scaling
- Memory-efficient streaming
- Optimized AI model usage
- Efficient prompt processing

### Monitoring
- Error logging and tracking
- Performance metrics
- Usage analytics

## Testing Strategy

### Unit Tests
- Component testing with React Testing Library
- Library function testing with Jest
- API endpoint testing

### Integration Tests
- End-to-end API testing
- AI service integration testing
- Cross-browser compatibility

### Test Coverage
- Target: 90%+ code coverage
- Critical path testing
- Error scenario testing

## Deployment Architecture

### Development
- Local development server
- Hot reloading
- Debug logging

### Production
- Vercel deployment (recommended)
- Environment variable management
- CDN integration
- Monitoring and alerting

## Future Enhancements

### Planned Features
- User authentication and authorization
- Book saving and sharing
- Advanced prompt customization
- Multiple language support
- Export functionality (PDF, EPUB)

### Technical Improvements
- Database integration
- Advanced caching strategies
- Real-time collaboration
- Mobile app development
- Performance monitoring

## Maintenance

### Code Quality
- Automated testing in CI/CD
- Code review requirements
- Documentation updates
- Dependency management

### Monitoring
- Error tracking and alerting
- Performance monitoring
- Usage analytics
- Security scanning

## Contributing

### Development Setup
1. Fork the repository
2. Create a feature branch
3. Install dependencies
4. Run tests
5. Make changes
6. Submit pull request

### Code Standards
- TypeScript strict mode
- ESLint configuration
- Prettier formatting
- Comprehensive testing
- Documentation updates
