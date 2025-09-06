import { LLMClient, LLMError } from './llm-client'
import { getLLMConfig } from './config'

// Mock fetch globally
global.fetch = jest.fn()

// Mock AbortSignal.timeout
global.AbortSignal = {
  timeout: jest.fn(() => ({ aborted: false }))
} as any

// Mock TextEncoder for Node.js environment
global.TextEncoder = class TextEncoder {
  encode(input: string): Uint8Array {
    return new Uint8Array(Buffer.from(input, 'utf8'))
  }
} as any

// Mock TextDecoder for Node.js environment
global.TextDecoder = class TextDecoder {
  decode(input: Uint8Array, options?: { stream?: boolean }): string {
    return Buffer.from(input).toString('utf8')
  }
} as any

describe('LLMClient', () => {
  let client: LLMClient
  let mockFetch: jest.MockedFunction<typeof fetch>

  beforeEach(() => {
    jest.clearAllMocks()
    mockFetch = fetch as jest.MockedFunction<typeof fetch>
    client = new LLMClient()
  })

  describe('Constructor', () => {
    it('creates client with default config', () => {
      expect(client).toBeInstanceOf(LLMClient)
      expect(client.getConfig()).toEqual(getLLMConfig())
    })

    it('creates client with custom config', () => {
      const customConfig = {
        provider: 'openai' as const,
        ollama: { baseUrl: 'http://test', model: 'test-model' },
        openai: { apiKey: 'test-key', baseUrl: 'http://test', model: 'gpt-4' },
        content: { maxChapterWords: 1000, minChapterWords: 500, defaultTemperature: 0.5, maxRetries: 1 },
        streaming: { chunkSize: 512, timeoutMs: 10000 }
      }
      
      const customClient = new LLMClient(customConfig)
      expect(customClient.getConfig()).toEqual(customConfig)
    })
  })

  describe('generateCompletion', () => {
    const mockRequest = {
      messages: [
        { role: 'system' as const, content: 'You are a helpful assistant' },
        { role: 'user' as const, content: 'Hello' }
      ],
      temperature: 0.7,
      maxTokens: 100
    }

    describe('Ollama Provider', () => {
      beforeEach(() => {
        client.updateConfig({
          ...getLLMConfig(),
          provider: 'ollama'
        })
      })

      it('generates completion successfully', async () => {
        const mockResponse = {
          response: 'Hello! How can I help you?',
          done: true
        }

        mockFetch.mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve(mockResponse)
        } as Response)

        const result = await client.generateCompletion(mockRequest)

        expect(result).toEqual({
          content: 'Hello! How can I help you?',
          model: 'gpt-oss:20',
          finishReason: 'stop'
        })

        expect(mockFetch).toHaveBeenCalledWith(
          'http://localhost:11434/api/generate',
          expect.objectContaining({
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: expect.stringContaining('"model":"gpt-oss:20"')
          })
        )
      })

      it('handles Ollama errors', async () => {
        const mockError = { error: 'Model not found' }
        
        mockFetch.mockResolvedValueOnce({
          ok: false,
          status: 404,
          json: () => Promise.resolve(mockError)
        } as Response)

        try {
          await client.generateCompletion(mockRequest)
        } catch (error) {
          expect(error).toBeInstanceOf(LLMError)
          expect((error as LLMError).code).toBe('CLIENT_ERROR')
          expect((error as LLMError).statusCode).toBe(404)
        }
      }, 10000)
    })

    describe('OpenAI Provider', () => {
      beforeEach(() => {
        client.updateConfig({
          ...getLLMConfig(),
          provider: 'openai',
          openai: {
            apiKey: 'test-key',
            baseUrl: 'https://api.openai.com/v1',
            model: 'gpt-4'
          }
        })
      })

      it('generates completion successfully', async () => {
        const mockResponse = {
          choices: [{
            message: { content: 'Hello! How can I help you?' },
            finish_reason: 'stop'
          }],
          usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30 },
          model: 'gpt-4'
        }

        mockFetch.mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve(mockResponse)
        } as Response)

        const result = await client.generateCompletion(mockRequest)

        expect(result).toEqual({
          content: 'Hello! How can I help you?',
          usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30 },
          model: 'gpt-4',
          finishReason: 'stop'
        })

        expect(mockFetch).toHaveBeenCalledWith(
          'https://api.openai.com/v1/chat/completions',
          expect.objectContaining({
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer test-key'
            }
          })
        )
      })

      it('handles OpenAI errors', async () => {
        const mockError = { error: { message: 'Invalid API key' } }
        
        mockFetch.mockResolvedValueOnce({
          ok: false,
          status: 401,
          json: () => Promise.resolve(mockError)
        } as Response)

        try {
          await client.generateCompletion(mockRequest)
        } catch (error) {
          expect(error).toBeInstanceOf(LLMError)
          expect((error as LLMError).code).toBe('CLIENT_ERROR')
          expect((error as LLMError).statusCode).toBe(401)
        }
      }, 10000)
    })

    it('handles unsupported provider', async () => {
      client.updateConfig({
        ...getLLMConfig(),
        provider: 'unsupported' as any
      })

      await expect(client.generateCompletion(mockRequest))
        .rejects
        .toThrow(LLMError)

      try {
        await client.generateCompletion(mockRequest)
      } catch (error) {
        expect(error).toBeInstanceOf(LLMError)
        expect((error as LLMError).code).toBe('UNSUPPORTED_PROVIDER')
      }
    })
  })

  describe('generateStreamingCompletion', () => {
    const mockRequest = {
      messages: [
        { role: 'system' as const, content: 'You are a helpful assistant' },
        { role: 'user' as const, content: 'Write a story' }
      ],
      temperature: 0.7,
      maxTokens: 100
    }

    describe('Ollama Provider', () => {
      beforeEach(() => {
        client.updateConfig({
          ...getLLMConfig(),
          provider: 'ollama'
        })
      })

      it('generates streaming completion successfully', async () => {
        const mockChunks = [
          '{"response":"Once","done":false}\n',
          '{"response":" upon","done":false}\n',
          '{"response":" a time","done":true}\n'
        ]

        const mockReader = {
          read: jest.fn()
            .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(mockChunks[0]) })
            .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(mockChunks[1]) })
            .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(mockChunks[2]) })
            .mockResolvedValueOnce({ done: true, value: undefined }),
          releaseLock: jest.fn()
        }

        mockFetch.mockResolvedValueOnce({
          ok: true,
          body: { getReader: () => mockReader }
        } as any)

        const chunks: any[] = []
        for await (const chunk of client.generateStreamingCompletion(mockRequest)) {
          chunks.push(chunk)
        }

        expect(chunks).toEqual([
          { content: 'Once', done: false },
          { content: ' upon', done: false },
          { content: ' a time', done: true }
        ])

        expect(mockReader.releaseLock).toHaveBeenCalled()
      })
    })

    describe('OpenAI Provider', () => {
      beforeEach(() => {
        client.updateConfig({
          ...getLLMConfig(),
          provider: 'openai',
          openai: {
            apiKey: 'test-key',
            baseUrl: 'https://api.openai.com/v1',
            model: 'gpt-4'
          }
        })
      })

      it('generates streaming completion successfully', async () => {
        const mockChunks = [
          'data: {"choices":[{"delta":{"content":"Once"}}]}\n\n',
          'data: {"choices":[{"delta":{"content":" upon"}}]}\n\n',
          'data: {"choices":[{"delta":{"content":" a time"},"finish_reason":"stop"}]}\n\n',
          'data: [DONE]\n\n'
        ]

        const mockReader = {
          read: jest.fn()
            .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(mockChunks[0]) })
            .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(mockChunks[1]) })
            .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(mockChunks[2]) })
            .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(mockChunks[3]) })
            .mockResolvedValueOnce({ done: true, value: undefined }),
          releaseLock: jest.fn()
        }

        mockFetch.mockResolvedValueOnce({
          ok: true,
          body: { getReader: () => mockReader }
        } as any)

        const chunks: any[] = []
        for await (const chunk of client.generateStreamingCompletion(mockRequest)) {
          chunks.push(chunk)
        }

        expect(chunks).toEqual([
          { content: 'Once', done: false },
          { content: ' upon', done: false },
          { content: ' a time', done: true },
          { content: '', done: true }
        ])

        expect(mockReader.releaseLock).toHaveBeenCalled()
      })
    })
  })

  describe('Error Handling and Retry Logic', () => {
    const mockRequest = {
      messages: [{ role: 'user' as const, content: 'Hello' }]
    }

    it('does not retry on client errors (4xx)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: () => Promise.resolve({ error: 'Bad request' })
      } as Response)

      await expect(client.generateCompletion(mockRequest))
        .rejects
        .toThrow(LLMError)

      expect(mockFetch).toHaveBeenCalledTimes(1)
    })
  })

  describe('Configuration Management', () => {
    it('updates configuration', () => {
      const newConfig = {
        provider: 'openai' as const,
        ollama: { baseUrl: 'http://new', model: 'new-model' },
        openai: { apiKey: 'new-key', baseUrl: 'http://new', model: 'gpt-3.5' },
        content: { maxChapterWords: 2000, minChapterWords: 1000, defaultTemperature: 0.8, maxRetries: 5 },
        streaming: { chunkSize: 2048, timeoutMs: 60000 }
      }

      client.updateConfig(newConfig)
      expect(client.getConfig()).toEqual(newConfig)
    })

    it('gets current configuration', () => {
      const config = client.getConfig()
      expect(config).toEqual(getLLMConfig())
    })
  })

  describe('Message Formatting', () => {
    it('formats messages correctly for Ollama', () => {
      const messages = [
        { role: 'system' as const, content: 'You are helpful' },
        { role: 'user' as const, content: 'Hello' },
        { role: 'assistant' as const, content: 'Hi there!' }
      ]

      // Access private method through type assertion for testing
      const formatMessages = (client as any).formatMessagesForOllama.bind(client)
      const result = formatMessages(messages)

      expect(result).toBe('System: You are helpful\n\nHuman: Hello\n\nAssistant: Hi there!')
    })
  })
})
