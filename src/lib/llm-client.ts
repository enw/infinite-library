/**
 * LLM Client
 * Handles communication with both Ollama and OpenAI-compatible APIs
 */

import { getLLMConfig, type LLMConfig } from './config'

export interface LLMResponse {
  content: string
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
  model: string
  finishReason?: string
}

export interface LLMStreamChunk {
  content: string
  done: boolean
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
}

export interface LLMRequest {
  messages: Array<{
    role: 'system' | 'user' | 'assistant'
    content: string
  }>
  temperature?: number
  maxTokens?: number
  stream?: boolean
}

export class LLMError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode?: number,
    public retryable: boolean = false
  ) {
    super(message)
    this.name = 'LLMError'
  }
}

/**
 * LLM Client for communicating with various language model providers
 */
export class LLMClient {
  private config: LLMConfig
  private retryCount: number = 0

  constructor(config?: LLMConfig) {
    this.config = config || getLLMConfig()
  }

  /**
   * Generates a completion using the configured LLM provider
   * @param request - The LLM request parameters
   * @returns Promise resolving to LLM response
   */
  async generateCompletion(request: LLMRequest): Promise<LLMResponse> {
    try {
      switch (this.config.provider) {
        case 'ollama':
          return await this.generateOllamaCompletion(request)
        case 'openai':
          return await this.generateOpenAICompletion(request)
        default:
          throw new LLMError(
            `Unsupported LLM provider: ${this.config.provider}`,
            'UNSUPPORTED_PROVIDER'
          )
      }
    } catch (error) {
      if (error instanceof LLMError) {
        throw error
      }
      throw new LLMError(
        `LLM generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'GENERATION_FAILED',
        undefined,
        true
      )
    }
  }

  /**
   * Generates a streaming completion using the configured LLM provider
   * @param request - The LLM request parameters
   * @returns AsyncGenerator yielding stream chunks
   */
  async* generateStreamingCompletion(request: LLMRequest): AsyncGenerator<LLMStreamChunk> {
    try {
      switch (this.config.provider) {
        case 'ollama':
          yield* this.generateOllamaStreamingCompletion(request)
          break
        case 'openai':
          yield* this.generateOpenAIStreamingCompletion(request)
          break
        default:
          throw new LLMError(
            `Unsupported LLM provider: ${this.config.provider}`,
            'UNSUPPORTED_PROVIDER'
          )
      }
    } catch (error) {
      if (error instanceof LLMError) {
        throw error
      }
      throw new LLMError(
        `LLM streaming failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'STREAMING_FAILED',
        undefined,
        true
      )
    }
  }

  /**
   * Generates completion using Ollama
   * @param request - The LLM request parameters
   * @returns Promise resolving to LLM response
   */
  private async generateOllamaCompletion(request: LLMRequest): Promise<LLMResponse> {
    const { ollama } = this.config
    const url = `${ollama.baseUrl}/api/generate`
    
    const payload = {
      model: ollama.model,
      prompt: this.formatMessagesForOllama(request.messages),
      stream: false,
      options: {
        temperature: request.temperature || this.config.content.defaultTemperature,
        num_predict: request.maxTokens || this.config.content.maxChapterWords,
      }
    }

    const response = await this.makeRequest(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    }, false) // Non-streaming request

    const data = await response.json()
    
    if (!response.ok) {
      throw new LLMError(
        data.error || 'Ollama request failed',
        'OLLAMA_ERROR',
        response.status,
        response.status >= 500
      )
    }

    return {
      content: data.response,
      model: ollama.model,
      finishReason: data.done ? 'stop' : undefined
    }
  }

  /**
   * Generates streaming completion using Ollama
   * @param request - The LLM request parameters
   * @returns AsyncGenerator yielding stream chunks
   */
  private async* generateOllamaStreamingCompletion(request: LLMRequest): AsyncGenerator<LLMStreamChunk> {
    const { ollama } = this.config
    const url = `${ollama.baseUrl}/api/generate`
    
    const payload = {
      model: ollama.model,
      prompt: this.formatMessagesForOllama(request.messages),
      stream: true,
      options: {
        temperature: request.temperature || this.config.content.defaultTemperature,
        num_predict: request.maxTokens || this.config.content.maxChapterWords,
      }
    }

    const response = await this.makeRequest(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    }, true) // Streaming request

    if (!response.ok) {
      const errorData = await response.json()
      throw new LLMError(
        errorData.error || 'Ollama streaming request failed',
        'OLLAMA_STREAMING_ERROR',
        response.status,
        response.status >= 500
      )
    }

    const reader = response.body?.getReader()
    if (!reader) {
      throw new LLMError('No response body reader available', 'NO_READER')
    }

    const decoder = new TextDecoder()
    let buffer = ''
    let lastDataTime = Date.now()
    const timeoutMs = this.config.streaming.timeoutMs

    try {
      while (true) {
        // Check for timeout since last data
        const now = Date.now()
        if (now - lastDataTime > timeoutMs) {
          throw new LLMError(
            `Streaming timeout: No data received for ${timeoutMs}ms`,
            'STREAMING_TIMEOUT',
            undefined,
            true
          )
        }

        const { done, value } = await reader.read()
        
        if (done) break

        // Reset timeout timer on data received
        lastDataTime = Date.now()
        
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.trim() === '') continue
          
          try {
            const data = JSON.parse(line)
            yield {
              content: data.response || '',
              done: data.done || false,
            }
          } catch (parseError) {
            // Skip malformed JSON lines
            continue
          }
        }
      }
    } finally {
      reader.releaseLock()
    }
  }

  /**
   * Generates completion using OpenAI-compatible API
   * @param request - The LLM request parameters
   * @returns Promise resolving to LLM response
   */
  private async generateOpenAICompletion(request: LLMRequest): Promise<LLMResponse> {
    const { openai } = this.config
    const url = `${openai.baseUrl}/chat/completions`
    
    const payload = {
      model: openai.model,
      messages: request.messages,
      temperature: request.temperature || this.config.content.defaultTemperature,
      max_tokens: request.maxTokens || this.config.content.maxChapterWords,
      stream: false
    }

    const response = await this.makeRequest(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openai.apiKey}`,
      },
      body: JSON.stringify(payload)
    }, false) // Non-streaming request

    const data = await response.json()
    
    if (!response.ok) {
      throw new LLMError(
        data.error?.message || 'OpenAI request failed',
        'OPENAI_ERROR',
        response.status,
        response.status >= 500
      )
    }

    const choice = data.choices?.[0]
    if (!choice) {
      throw new LLMError('No completion choice returned', 'NO_CHOICE')
    }

    return {
      content: choice.message?.content || '',
      usage: data.usage,
      model: data.model,
      finishReason: choice.finish_reason
    }
  }

  /**
   * Generates streaming completion using OpenAI-compatible API
   * @param request - The LLM request parameters
   * @returns AsyncGenerator yielding stream chunks
   */
  private async* generateOpenAIStreamingCompletion(request: LLMRequest): AsyncGenerator<LLMStreamChunk> {
    const { openai } = this.config
    const url = `${openai.baseUrl}/chat/completions`
    
    const payload = {
      model: openai.model,
      messages: request.messages,
      temperature: request.temperature || this.config.content.defaultTemperature,
      max_tokens: request.maxTokens || this.config.content.maxChapterWords,
      stream: true
    }

    const response = await this.makeRequest(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openai.apiKey}`,
      },
      body: JSON.stringify(payload)
    }, true) // Streaming request

    if (!response.ok) {
      const errorData = await response.json()
      throw new LLMError(
        errorData.error?.message || 'OpenAI streaming request failed',
        'OPENAI_STREAMING_ERROR',
        response.status,
        response.status >= 500
      )
    }

    const reader = response.body?.getReader()
    if (!reader) {
      throw new LLMError('No response body reader available', 'NO_READER')
    }

    const decoder = new TextDecoder()
    let buffer = ''
    let lastDataTime = Date.now()
    const timeoutMs = this.config.streaming.timeoutMs

    try {
      while (true) {
        // Check for timeout since last data
        const now = Date.now()
        if (now - lastDataTime > timeoutMs) {
          throw new LLMError(
            `Streaming timeout: No data received for ${timeoutMs}ms`,
            'STREAMING_TIMEOUT',
            undefined,
            true
          )
        }

        const { done, value } = await reader.read()
        
        if (done) break

        // Reset timeout timer on data received
        lastDataTime = Date.now()

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.trim() === '') continue
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data === '[DONE]') {
              yield { content: '', done: true }
              return
            }
            
            try {
              const parsed = JSON.parse(data)
              const choice = parsed.choices?.[0]
              if (choice?.delta?.content) {
                yield {
                  content: choice.delta.content,
                  done: choice.finish_reason === 'stop',
                }
              }
            } catch (parseError) {
              // Skip malformed JSON lines
              continue
            }
          }
        }
      }
    } finally {
      reader.releaseLock()
    }
  }

  /**
   * Formats messages for Ollama (converts to single prompt)
   * @param messages - Array of message objects
   * @returns Formatted prompt string
   */
  private formatMessagesForOllama(messages: Array<{ role: string; content: string }>): string {
    return messages
      .map(msg => {
        const role = msg.role === 'assistant' ? 'Assistant' : 
                    msg.role === 'system' ? 'System' : 'Human'
        return `${role}: ${msg.content}`
      })
      .join('\n\n')
  }

  /**
   * Makes HTTP request with retry logic
   * @param url - Request URL
   * @param options - Fetch options
   * @returns Promise resolving to Response
   */
  private async makeRequest(url: string, options: RequestInit, isStreaming = false): Promise<Response> {
    const maxRetries = this.config.content.maxRetries
    const timeoutMs = isStreaming ? this.config.streaming.timeoutMs : this.config.content.timeoutMs
    let lastError: Error | null = null

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        // For streaming requests, don't use AbortSignal timeout - we handle it manually
        const fetchOptions = isStreaming 
          ? options 
          : { ...options, signal: AbortSignal.timeout(timeoutMs) }

        const response = await fetch(url, fetchOptions)

        if (response.ok) {
          this.retryCount = 0
          return response
        }

        // Don't retry on client errors (4xx)
        if (response.status >= 400 && response.status < 500) {
          throw new LLMError(
            `Client error: ${response.status}`,
            'CLIENT_ERROR',
            response.status
          )
        }

        // Retry on server errors (5xx) or network issues
        if (attempt < maxRetries) {
          const delay = Math.pow(2, attempt) * 1000 // Exponential backoff
          await new Promise(resolve => setTimeout(resolve, delay))
          continue
        }

        throw new LLMError(
          `Server error: ${response.status}`,
          'SERVER_ERROR',
          response.status,
          true
        )

      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error')
        
        // Handle timeout errors specifically (only for non-streaming requests)
        if (!isStreaming && error instanceof Error && error.name === 'AbortError') {
          throw new LLMError(
            `Request timeout after ${timeoutMs}ms. Content generation may take longer than expected.`,
            'TIMEOUT_ERROR',
            undefined,
            false
          )
        }
        
        if (attempt < maxRetries && this.isRetryableError(error)) {
          const delay = Math.pow(2, attempt) * 1000
          await new Promise(resolve => setTimeout(resolve, delay))
          continue
        }

        throw lastError
      }
    }

    throw lastError || new Error('Max retries exceeded')
  }

  /**
   * Determines if an error is retryable
   * @param error - The error to check
   * @returns True if error is retryable
   */
  private isRetryableError(error: unknown): boolean {
    if (error instanceof LLMError) {
      return error.retryable
    }
    
    // Network errors are typically retryable, but not timeout errors
    if (error instanceof Error) {
      // Don't retry timeout errors
      if (error.name === 'AbortError') {
        return false
      }
      
      return error.name === 'TypeError' || // Network error
             error.message.includes('fetch') ||
             error.message.includes('network')
    }
    
    return false
  }

  /**
   * Updates the client configuration
   * @param config - New configuration
   */
  updateConfig(config: LLMConfig): void {
    this.config = config
  }

  /**
   * Gets the current configuration
   * @returns Current LLM configuration
   */
  getConfig(): LLMConfig {
    return this.config
  }
}

// Export a default instance
export const llmClient = new LLMClient()
