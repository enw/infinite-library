# Testing Documentation

## Overview

The Infinite Library project uses Jest and React Testing Library for comprehensive testing coverage. The testing strategy focuses on unit tests, integration tests, and API endpoint testing.

## Test Structure

```
src/
├── __tests__/                    # Test files
│   ├── components/               # Component tests
│   │   └── BookForm.test.tsx
│   ├── lib/                      # Library tests
│   │   ├── config.test.ts
│   │   ├── llm-client.test.ts
│   │   └── prompt-engineering.test.ts
│   └── api/                      # API tests
│       ├── generate-toc/
│       └── generate-chapter/
```

## Test Configuration

### Jest Configuration (`jest.config.js`)

```javascript
const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jsdom',
  testPathIgnorePatterns: ['<rootDir>/.next/', '<rootDir>/node_modules/'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  collectCoverageFrom: [
    'src/**/*.{js,jsx,ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.stories.{js,jsx,ts,tsx}',
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
}
```

### Jest Setup (`jest.setup.js`)

```javascript
import '@testing-library/jest-dom'

// Mock Next.js components and APIs
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
  }),
}))

// Mock global objects
global.fetch = jest.fn()
global.TextEncoder = class TextEncoder { /* ... */ }
global.TextDecoder = class TextDecoder { /* ... */ }
```

## Test Categories

### 1. Component Tests

#### BookForm Component (`src/components/BookForm.test.tsx`)

**Test Coverage:**
- Rendering and initial state
- Form validation (required fields, ranges, formats)
- User interactions (input changes, form submission)
- Error handling and display
- Accessibility features
- Loading states

**Key Test Cases:**
```typescript
describe('BookForm', () => {
  it('renders all form elements correctly')
  it('validates required fields')
  it('validates era range (1500-2200)')
  it('validates subject length (3-100 characters)')
  it('validates length options')
  it('handles form submission with valid data')
  it('displays error messages for invalid input')
  it('resets form when reset button is clicked')
  it('has proper accessibility attributes')
  it('shows loading state during submission')
})
```

### 2. Library Tests

#### LLM Client (`src/lib/llm-client.test.ts`)

**Test Coverage:**
- Constructor and configuration
- Completion generation (Ollama, OpenAI)
- Streaming generation
- Error handling and retry logic
- Message formatting
- Provider switching

**Key Test Cases:**
```typescript
describe('LLMClient', () => {
  it('initializes with default configuration')
  it('generates completion with Ollama')
  it('generates completion with OpenAI')
  it('handles streaming responses')
  it('retries on network errors')
  it('handles authentication errors')
  it('formats messages correctly for each provider')
})
```

#### Prompt Engineering (`src/lib/prompt-engineering.test.ts`)

**Test Coverage:**
- Era context selection
- Prompt generation for TOC and chapters
- Historical context enhancement
- Error handling for invalid inputs
- Chapter count logic

**Key Test Cases:**
```typescript
describe('PromptEngineer', () => {
  it('selects correct era context for given year')
  it('generates TOC prompts with era-specific context')
  it('generates chapter prompts with proper structure')
  it('enhances prompts with historical context')
  it('handles edge cases for era selection')
})
```

### 3. API Tests

#### TOC Generation API (`src/app/api/generate-toc/route.test.ts`)

**Test Coverage:**
- Input validation
- LLM integration
- Response parsing
- Error handling
- CORS support

**Key Test Cases:**
```typescript
describe('/api/generate-toc', () => {
  it('generates TOC successfully with valid input')
  it('validates required fields')
  it('validates era range')
  it('validates subject length')
  it('validates length option')
  it('handles LLM errors gracefully')
  it('handles general errors gracefully')
  it('parses LLM response correctly')
  it('creates fallback chapters when parsing fails')
  it('handles different book lengths correctly')
})
```

## Test Utilities

### Mock Data (`src/lib/test-utils.tsx`)

```typescript
// Mock fetch responses
export const mockFetch = (response: unknown, ok = true) => {
  return jest.fn().mockResolvedValue({
    ok,
    json: () => Promise.resolve(response),
    text: () => Promise.resolve(JSON.stringify(response)),
  })
}

// Mock LLM responses
export const mockLLMResponse = {
  content: 'Generated content...',
  usage: { promptTokens: 100, completionTokens: 500 },
  model: 'gpt-4',
  finishReason: 'stop'
}

// Mock prompt context
export const mockPromptContext = {
  era: { name: 'Victorian', timeRange: '1850-1900' },
  subject: 'Test Subject',
  bookLength: 'medium'
}
```

### Custom Render Function

```typescript
import { render, RenderOptions } from '@testing-library/react'
import { ReactElement } from 'react'

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) => render(ui, { ...options })

export * from '@testing-library/react'
export { customRender as render }
```

## Running Tests

### Command Line

```bash
# Run all tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run specific test file
npm test src/components/BookForm.test.tsx

# Run tests with coverage
npm test -- --coverage

# Run tests in CI mode
npm test -- --ci --coverage --watchAll=false
```

### Test Scripts

```json
{
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "test:ci": "jest --ci --coverage --watchAll=false"
  }
}
```

## Test Coverage

### Current Coverage Targets

- **Statements**: 80%
- **Branches**: 80%
- **Functions**: 80%
- **Lines**: 80%

### Coverage Reports

Coverage reports are generated in the `coverage/` directory:

```
coverage/
├── lcov-report/           # HTML coverage report
├── lcov.info             # LCOV format for CI
└── clover.xml            # Clover format for CI
```

## Mocking Strategies

### 1. API Mocks

```typescript
// Mock fetch globally
global.fetch = jest.fn()

// Mock specific API responses
beforeEach(() => {
  (global.fetch as jest.Mock).mockResolvedValue({
    ok: true,
    json: () => Promise.resolve(mockData)
  })
})
```

### 2. Component Mocks

```typescript
// Mock Next.js components
jest.mock('next/image', () => ({
  __esModule: true,
  default: (props: any) => <img {...props} />
}))
```

### 3. Library Mocks

```typescript
// Mock external libraries
jest.mock('@/lib/llm-client', () => ({
  llmClient: {
    generateCompletion: jest.fn()
  }
}))
```

## Testing Best Practices

### 1. Test Organization

- Group related tests in `describe` blocks
- Use descriptive test names
- Follow AAA pattern (Arrange, Act, Assert)
- Keep tests focused and independent

### 2. Mock Management

- Reset mocks between tests
- Use `beforeEach` and `afterEach` for setup/cleanup
- Mock at the appropriate level (unit vs integration)
- Avoid over-mocking

### 3. Assertions

- Use specific matchers when possible
- Test both positive and negative cases
- Verify side effects and state changes
- Test error conditions

### 4. Async Testing

```typescript
// Use async/await for async operations
it('handles async operations', async () => {
  const result = await asyncFunction()
  expect(result).toBeDefined()
})

// Test loading states
it('shows loading state', async () => {
  render(<Component />)
  expect(screen.getByText('Loading...')).toBeInTheDocument()
  
  await waitFor(() => {
    expect(screen.queryByText('Loading...')).not.toBeInTheDocument()
  })
})
```

## Continuous Integration

### GitHub Actions

```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm ci
      - run: npm test -- --ci --coverage
      - uses: codecov/codecov-action@v1
```

### Pre-commit Hooks

```json
{
  "husky": {
    "hooks": {
      "pre-commit": "npm test -- --passWithNoTests"
    }
  }
}
```

## Debugging Tests

### 1. Debug Mode

```bash
# Run tests in debug mode
npm test -- --detectOpenHandles --forceExit

# Run specific test with debug output
npm test -- --verbose src/components/BookForm.test.tsx
```

### 2. Test Debugging Tools

- Use `screen.debug()` to inspect rendered output
- Use `console.log()` for debugging (remove before commit)
- Use Jest's `--verbose` flag for detailed output
- Use `--detectOpenHandles` to find memory leaks

### 3. Common Issues

- **Async operations**: Use `waitFor` or `findBy` queries
- **Memory leaks**: Clean up timers and subscriptions
- **Mock conflicts**: Reset mocks between tests
- **Environment issues**: Check Jest setup and configuration

## Performance Testing

### 1. Test Performance

```bash
# Run tests with performance monitoring
npm test -- --detectLeaks --detectOpenHandles
```

### 2. Component Performance

```typescript
// Test component re-renders
it('does not re-render unnecessarily', () => {
  const renderSpy = jest.fn()
  const Component = () => {
    renderSpy()
    return <div>Test</div>
  }
  
  render(<Component />)
  expect(renderSpy).toHaveBeenCalledTimes(1)
})
```

## Future Testing Enhancements

### Planned Improvements

- **E2E Testing**: Add Playwright or Cypress for end-to-end tests
- **Visual Testing**: Add screenshot testing for UI components
- **Performance Testing**: Add performance benchmarks
- **Accessibility Testing**: Add automated accessibility testing
- **Load Testing**: Add API load testing

### Test Automation

- **Auto-generated Tests**: Generate tests from API schemas
- **Mutation Testing**: Add mutation testing for test quality
- **Test Data Management**: Centralized test data management
- **Parallel Testing**: Run tests in parallel for faster execution
