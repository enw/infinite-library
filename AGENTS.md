
# AGENTS.md

This file provides guidelines for agentic coding agents operating in this repository.

## Build, Lint, and Test

- **Build:** `pnpm run build`
- **Lint:** `pnpm run lint`
- **Test:** `pnpm run test`
- **Test a specific file:** `pnpm run test -- <path/to/test/file>`

## Code Style

- **Formatting:** This project uses Prettier for code formatting. Run `pnpm exec prettier --write .` to format the code.
- **Linting:** This project uses ESLint. Run `pnpm run lint` to check for linting errors. The configuration is in `eslint.config.mjs`.
- **Types:** Use TypeScript and adhere to the types defined in the `src/types` directory.
- **Naming Conventions:**
  - Components: `PascalCase` (e.g., `BookForm`)
  - Functions and variables: `camelCase` (e.g., `handleSubmit`)
  - Interfaces and types: `PascalCase` (e.g., `Book`)
- **Error Handling:** Use `try...catch` blocks for asynchronous operations and handle errors gracefully.
- **Imports:** Use absolute imports for modules within the `src` directory (e.g., `import { Book } from 'lib/types/book'`).

## Cursor Rules

- Adhere to the rules defined in `.cursor/rules/frontend-dev.mdc`.
