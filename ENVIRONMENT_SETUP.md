# Environment Setup for Infinite Library

## Overview

The Infinite Library requires configuration for AI services and content generation parameters. This guide covers all necessary environment variables and setup options.

## Required Environment Variables

Create a `.env.local` file in the project root with the following configuration:

```bash
# LLM Provider Selection
# Options: 'ollama' or 'openai'
LLM_PROVIDER=ollama

# Ollama Configuration (for local AI)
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

**Advantages:**
- Free to use
- No API costs
- Complete privacy
- Offline operation

**Setup Steps:**

1. **Install Ollama:**
   - Visit https://ollama.ai/
   - Download and install for your platform
   - Verify installation: `ollama --version`

2. **Pull the AI Model:**
   ```bash
   # Pull the recommended model
   ollama pull gpt-oss:20
   
   # Alternative models you can try:
   # ollama pull llama2
   # ollama pull codellama
   # ollama pull mistral
   ```

3. **Start Ollama Server:**
   ```bash
   # Start the server (runs in background)
   ollama serve
   
   # Verify it's running
   curl http://localhost:11434/api/tags
   ```

4. **Configure Environment:**
   ```bash
   # In your .env.local file
   LLM_PROVIDER=ollama
   OLLAMA_BASE_URL=http://localhost:11434
   OLLAMA_MODEL=gpt-oss:20
   ```

### Option 2: OpenAI-Compatible API

**Advantages:**
- Higher quality responses
- More reliable uptime
- Access to latest models
- Better streaming performance

**Setup Steps:**

1. **Get API Key:**
   - **OpenAI**: https://platform.openai.com/api-keys
   - **Anthropic**: https://console.anthropic.com/
   - **Other Providers**: Check their documentation

2. **Configure Environment:**
   ```bash
   # For OpenAI
   LLM_PROVIDER=openai
   OPENAI_API_KEY=sk-your-key-here
   OPENAI_BASE_URL=https://api.openai.com/v1
   OPENAI_MODEL=gpt-4
   
   # For Anthropic
   LLM_PROVIDER=openai
   OPENAI_API_KEY=sk-ant-your-key-here
   OPENAI_BASE_URL=https://api.anthropic.com/v1
   OPENAI_MODEL=claude-3-sonnet-20240229
   ```

## Configuration Parameters

### LLM Provider Settings

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `LLM_PROVIDER` | AI provider to use | `ollama` | Yes |
| `OLLAMA_BASE_URL` | Ollama server URL | `http://localhost:11434` | If using Ollama |
| `OLLAMA_MODEL` | Ollama model name | `gpt-oss:20` | If using Ollama |
| `OPENAI_API_KEY` | API key for OpenAI-compatible service | - | If using OpenAI |
| `OPENAI_BASE_URL` | API base URL | `https://api.openai.com/v1` | If using OpenAI |
| `OPENAI_MODEL` | Model name | `gpt-4` | If using OpenAI |

### Content Generation Settings

| Variable | Description | Default | Range |
|----------|-------------|---------|-------|
| `MAX_CHAPTER_WORDS` | Maximum words per chapter | `4000` | 1000-10000 |
| `MIN_CHAPTER_WORDS` | Minimum words per chapter | `2000` | 500-5000 |
| `DEFAULT_TEMPERATURE` | AI creativity level | `0.7` | 0.0-1.0 |
| `MAX_RETRIES` | Retry attempts for failed requests | `3` | 1-10 |

### Streaming Settings

| Variable | Description | Default | Range |
|----------|-------------|---------|-------|
| `STREAM_CHUNK_SIZE` | Bytes per stream chunk | `1024` | 256-4096 |
| `STREAM_TIMEOUT_MS` | Stream timeout in milliseconds | `30000` | 5000-120000 |

## Configuration Validation

The application validates your configuration on startup and provides helpful error messages:

### Common Validation Errors

```bash
# Missing required variables
Error: Missing required environment variable: LLM_PROVIDER

# Invalid provider
Error: Invalid LLM_PROVIDER. Must be 'ollama' or 'openai'

# Invalid temperature
Error: DEFAULT_TEMPERATURE must be between 0.0 and 1.0

# Invalid word count range
Error: MIN_CHAPTER_WORDS must be less than MAX_CHAPTER_WORDS
```

### Configuration Testing

Test your configuration:

```bash
# Start the development server
npm run dev

# Check the console for configuration validation messages
# Look for: "✅ Configuration validated successfully"
```

## Troubleshooting

### Ollama Issues

**Server Not Running:**
```bash
# Check if Ollama is running
ps aux | grep ollama

# Start Ollama if not running
ollama serve
```

**Model Not Found:**
```bash
# List available models
ollama list

# Pull the required model
ollama pull gpt-oss:20
```

**Connection Refused:**
```bash
# Check if port 11434 is available
netstat -an | grep 11434

# Try different port
OLLAMA_BASE_URL=http://localhost:11435
```

### OpenAI Issues

**Invalid API Key:**
- Verify the key is correct and active
- Check for extra spaces or characters
- Ensure the key has proper permissions

**Rate Limiting:**
- Check your API usage limits
- Consider upgrading your plan
- Implement request throttling

**Model Not Available:**
- Verify the model name is correct
- Check if the model is available in your region
- Try a different model

## Production Deployment

### Environment Security

```bash
# Use environment-specific files
.env.local          # Local development
.env.production     # Production deployment
.env.staging        # Staging environment

# Never commit API keys to version control
echo ".env.local" >> .gitignore
echo ".env.production" >> .gitignore
```

### Vercel Deployment

```bash
# Set environment variables in Vercel dashboard
# Or use Vercel CLI
vercel env add LLM_PROVIDER
vercel env add OPENAI_API_KEY
vercel env add OPENAI_MODEL
```

### Docker Deployment

```dockerfile
# Use environment variables in Docker
ENV LLM_PROVIDER=openai
ENV OPENAI_API_KEY=${OPENAI_API_KEY}
ENV OPENAI_MODEL=gpt-4
```

## Performance Optimization

### Ollama Optimization

```bash
# Increase context length
OLLAMA_CONTEXT_LENGTH=4096

# Use GPU acceleration (if available)
OLLAMA_GPU_LAYERS=32

# Optimize memory usage
OLLAMA_NUM_THREADS=4
```

### OpenAI Optimization

```bash
# Use faster models for development
OPENAI_MODEL=gpt-3.5-turbo

# Optimize for cost
DEFAULT_TEMPERATURE=0.3
MAX_CHAPTER_WORDS=2000
```

## Monitoring and Logging

### Enable Debug Logging

```bash
# Add to .env.local
DEBUG=true
LOG_LEVEL=debug
```

### Monitor API Usage

```bash
# Check Ollama usage
ollama ps

# Monitor OpenAI usage in dashboard
# https://platform.openai.com/usage
```

## Support

For additional help:

1. Check the [API Documentation](docs/API.md)
2. Review the [Architecture Documentation](docs/ARCHITECTURE.md)
3. Open an issue on GitHub
4. Check the troubleshooting section above
