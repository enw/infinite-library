# Environment Setup for Table of Contents Generator

## Required Environment Variables

Create a `.env.local` file in the project root with the following configuration:

```bash
# LLM Provider Selection
# Options: 'ollama' or 'openai'
LLM_PROVIDER=ollama

# Ollama Configuration (for local gpt-oss:20)
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=gpt-oss:20

# OpenAI-Compatible API Configuration
# Use this for OpenAI, Anthropic, or other OpenAI-compatible APIs
OPENAI_API_KEY=your_api_key_here
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4

# Content Generation Settings
MAX_CHAPTER_WORDS=4000
MIN_CHAPTER_WORDS=2000
DEFAULT_TEMPERATURE=0.7
MAX_RETRIES=3

# Streaming Configuration
STREAM_CHUNK_SIZE=1024
STREAM_TIMEOUT_MS=30000
```

## Setup Instructions

### Option 1: Local Ollama (Recommended for Development)

1. Install Ollama: https://ollama.ai/
2. Pull the gpt-oss:20 model:
   ```bash
   ollama pull gpt-oss:20
   ```
3. Start Ollama server:
   ```bash
   ollama serve
   ```
4. Set `LLM_PROVIDER=ollama` in your `.env.local`

### Option 2: OpenAI-Compatible API

1. Get an API key from your preferred provider (OpenAI, Anthropic, etc.)
2. Set `LLM_PROVIDER=openai` in your `.env.local`
3. Configure the appropriate `OPENAI_API_KEY` and `OPENAI_BASE_URL`

## Configuration Validation

The application will validate your configuration on startup and show helpful error messages if any required variables are missing or misconfigured.
