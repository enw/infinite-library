/**
 * Environment configuration for the Table of Contents Generator
 * Handles LLM API configuration and content generation settings
 */

export type LLMProvider = 'ollama' | 'openai';

export interface LLMConfig {
  provider: LLMProvider;
  ollama: {
    baseUrl: string;
    model: string;
  };
  openai: {
    apiKey: string;
    baseUrl: string;
    model: string;
  };
  content: {
    maxChapterWords: number;
    minChapterWords: number;
    defaultTemperature: number;
    maxRetries: number;
    timeoutMs: number;
  };
  streaming: {
    chunkSize: number;
    timeoutMs: number;
  };
}

export const getLLMConfig = (): LLMConfig => {
  return {
    provider: (process.env.LLM_PROVIDER as LLMProvider) || 'ollama',
    ollama: {
      baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
      model: process.env.OLLAMA_MODEL || 'gpt-oss:20b',
    },
    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
      baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
      model: process.env.OPENAI_MODEL || 'gpt-4',
    },
    content: {
      maxChapterWords: parseInt(process.env.MAX_CHAPTER_WORDS || '4000'),
      minChapterWords: parseInt(process.env.MIN_CHAPTER_WORDS || '2000'),
      defaultTemperature: parseFloat(process.env.DEFAULT_TEMPERATURE || '0.7'),
      maxRetries: parseInt(process.env.MAX_RETRIES || '3'),
      timeoutMs: parseInt(process.env.CONTENT_TIMEOUT_MS || '300000'), // 5 minutes for chapter generation
    },
    streaming: {
      chunkSize: parseInt(process.env.STREAM_CHUNK_SIZE || '1024'),
      timeoutMs: parseInt(process.env.STREAM_TIMEOUT_MS || '300000'), // 5 minutes for streaming
    },
  };
};

// Validation function to ensure required environment variables are set
export const validateConfig = (config: LLMConfig): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (config.provider === 'openai') {
    if (!config.openai.apiKey) {
      errors.push('OPENAI_API_KEY is required when using OpenAI provider');
    }
    if (!config.openai.baseUrl) {
      errors.push('OPENAI_BASE_URL is required when using OpenAI provider');
    }
  }

  if (config.provider === 'ollama') {
    if (!config.ollama.baseUrl) {
      errors.push('OLLAMA_BASE_URL is required when using Ollama provider');
    }
    if (!config.ollama.model) {
      errors.push('OLLAMA_MODEL is required when using Ollama provider');
    }
  }

  if (config.content.maxChapterWords < config.content.minChapterWords) {
    errors.push('MAX_CHAPTER_WORDS must be greater than or equal to MIN_CHAPTER_WORDS');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};
