import { NextRequest } from 'next/server'
import { POST, OPTIONS } from './route'

// Mock the LLM client and prompt engineer
jest.mock('@/lib/llm-client', () => ({
  llmClient: {
    generateCompletion: jest.fn()
  }
}))

jest.mock('@/lib/prompt-engineering', () => ({
  promptEngineer: {
    createPromptContext: jest.fn(),
    generateTOCPrompt: jest.fn()
  }
}))

import { llmClient } from '@/lib/llm-client'
import { promptEngineer } from '@/lib/prompt-engineering'

const mockLLMClient = llmClient as jest.Mocked<typeof llmClient>
const mockPromptEngineer = promptEngineer as jest.Mocked<typeof promptEngineer>

describe('/api/generate-toc', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('POST', () => {
    const validRequest = {
      era: 1850,
      subject: 'The Science of Steam Power',
      length: 'medium' as const
    }

    const mockPromptContext = {
      era: {
        name: 'Victorian',
        timeRange: '1850-1900',
        keyCharacteristics: ['Industrial revolution'],
        writingStyle: 'Comprehensive, detailed',
        academicApproach: 'Systematic analysis',
        commonTopics: ['Industrial development'],
        technologicalLevel: 'Steam power, railways',
        socialStructures: ['Industrial capitalism'],
        culturalValues: ['Progress and improvement'],
        languageStyle: 'Comprehensive, detailed'
      },
      subject: 'The Science of Steam Power',
      bookLength: 'medium',
      targetAudience: 'students, professionals',
      academicLevel: 'intermediate to advanced level'
    }

    const mockTOCPrompt = {
      systemPrompt: 'You are a Victorian era scholar...',
      userPrompt: 'Create a table of contents...',
      context: mockPromptContext
    }

    const mockLLMResponse = {
      content: `Chapter 1: Introduction to Steam Power in the Victorian Era
An overview of steam technology and its revolutionary impact on society.

Chapter 2: The Mechanical Principles of Steam Engines
A detailed examination of the scientific foundations underlying steam power.

Chapter 3: Industrial Applications and Manufacturing
How steam power transformed production processes and industrial organization.

Chapter 4: Transportation Revolution
The impact of steam on railways, shipping, and the movement of goods and people.

Chapter 5: Social and Economic Transformations
The broader societal changes brought about by steam power adoption.

Chapter 6: Scientific Understanding and Technological Innovation
The relationship between theoretical knowledge and practical applications.

Chapter 7: Environmental and Health Considerations
Contemporary understanding of the effects of steam power on the environment.

Chapter 8: International Diffusion and Global Impact
How steam technology spread across different nations and cultures.

Chapter 9: Challenges and Limitations
The problems and obstacles faced in steam power implementation.

Chapter 10: Future Prospects and Emerging Technologies
Contemporary visions of technological progress and development.

Chapter 11: Case Studies of Major Steam Projects
Detailed examinations of significant steam power installations.

Chapter 12: Conclusion and Synthesis
A comprehensive summary of steam power's role in Victorian society.`,
      usage: { promptTokens: 100, completionTokens: 500, totalTokens: 600 },
      model: 'gpt-4',
      finishReason: 'stop'
    }

    it('generates TOC successfully with valid input', async () => {
      mockPromptEngineer.createPromptContext.mockReturnValue(mockPromptContext)
      mockPromptEngineer.generateTOCPrompt.mockReturnValue(mockTOCPrompt)
      mockLLMClient.generateCompletion.mockResolvedValue(mockLLMResponse)

      const request = {
        json: () => Promise.resolve(validRequest)
      } as NextRequest

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toHaveProperty('id')
      expect(data.data).toHaveProperty('title')
      expect(data.data).toHaveProperty('chapters')
      expect(data.data.chapters).toHaveLength(12)
      expect(data.data.title).toContain('The Science of Steam Power')
      expect(data.data.title).toContain('Victorian Era')
    })

    it('validates required fields', async () => {
      const invalidRequest = { era: 1850, subject: 'Test' } // Missing length

      const request = {
        json: () => Promise.resolve(invalidRequest)
      } as NextRequest

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error).toContain('Missing required fields')
    })

    it('validates era range', async () => {
      const invalidRequest = { ...validRequest, era: 1400 }

      const request = {
        json: () => Promise.resolve(invalidRequest)
      } as NextRequest

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error).toContain('Era must be a number between 1500 and 2200')
    })

    it('validates subject length', async () => {
      const invalidRequest = { ...validRequest, subject: 'A' }

      const request = {
        json: () => Promise.resolve(invalidRequest)
      } as NextRequest

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error).toContain('Subject must be a string between 3 and 100 characters')
    })

    it('validates length option', async () => {
      const invalidRequest = { ...validRequest, length: 'extra-long' }

      const request = {
        json: () => Promise.resolve(invalidRequest)
      } as NextRequest

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error).toContain('Length must be one of: short, medium, long')
    })

    it('handles LLM errors gracefully', async () => {
      mockPromptEngineer.createPromptContext.mockReturnValue(mockPromptContext)
      mockPromptEngineer.generateTOCPrompt.mockReturnValue(mockTOCPrompt)
      
      const llmError = new Error('LLM service unavailable')
      llmError.name = 'LLMError'
      mockLLMClient.generateCompletion.mockRejectedValue(llmError)

      const request = {
        json: () => Promise.resolve(validRequest)
      } as NextRequest

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(503)
      expect(data.success).toBe(false)
      expect(data.error).toContain('AI service temporarily unavailable')
    })

    it('handles general errors gracefully', async () => {
      mockPromptEngineer.createPromptContext.mockImplementation(() => {
        throw new Error('Unexpected error')
      })

      const request = {
        json: () => Promise.resolve(validRequest)
      } as NextRequest

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.success).toBe(false)
      expect(data.error).toContain('Failed to generate table of contents')
    })

    it('parses LLM response correctly', async () => {
      mockPromptEngineer.createPromptContext.mockReturnValue(mockPromptContext)
      mockPromptEngineer.generateTOCPrompt.mockReturnValue(mockTOCPrompt)
      mockLLMClient.generateCompletion.mockResolvedValue(mockLLMResponse)

      const request = {
        json: () => Promise.resolve(validRequest)
      } as NextRequest

      const response = await POST(request)
      const data = await response.json()

      expect(data.data.chapters[0]).toMatchObject({
        id: 'chapter-1',
        title: 'Introduction to Steam Power in the Victorian Era',
        description: 'An overview of steam technology and its revolutionary impact on society.',
        wordCount: expect.any(Number),
        readingTime: expect.any(Number)
      })
    })

    it('creates fallback chapters when parsing fails', async () => {
      mockPromptEngineer.createPromptContext.mockReturnValue(mockPromptContext)
      mockPromptEngineer.generateTOCPrompt.mockReturnValue(mockTOCPrompt)
      
      // Mock LLM response that can't be parsed
      mockLLMClient.generateCompletion.mockResolvedValue({
        content: 'This is not a valid table of contents format.',
        usage: { promptTokens: 100, completionTokens: 50, totalTokens: 150 },
        model: 'gpt-4',
        finishReason: 'stop'
      })

      const request = {
        json: () => Promise.resolve(validRequest)
      } as NextRequest

      const response = await POST(request)
      const data = await response.json()

      expect(data.data.chapters).toHaveLength(12) // Fallback for medium length
      expect(data.data.chapters[0].title).toContain('The Science of Steam Power')
    })

    it('handles different book lengths correctly', async () => {
      mockPromptEngineer.createPromptContext.mockReturnValue(mockPromptContext)
      mockPromptEngineer.generateTOCPrompt.mockReturnValue(mockTOCPrompt)
      mockLLMClient.generateCompletion.mockResolvedValue(mockLLMResponse)

      // Test short book
      const shortRequest = { ...validRequest, length: 'short' as const }
      const shortResponse = await POST({
        json: () => Promise.resolve(shortRequest)
      } as NextRequest)
      const shortData = await shortResponse.json()

      expect(shortData.data.chapters.length).toBeGreaterThanOrEqual(5)
      expect(shortData.data.chapters.length).toBeLessThanOrEqual(8)

      // Test long book
      const longRequest = { ...validRequest, length: 'long' as const }
      const longResponse = await POST({
        json: () => Promise.resolve(longRequest)
      } as NextRequest)
      const longData = await longResponse.json()

      expect(longData.data.chapters.length).toBeGreaterThanOrEqual(15)
      expect(longData.data.chapters.length).toBeLessThanOrEqual(25)
    })

    it('estimates word count and reading time correctly', async () => {
      mockPromptEngineer.createPromptContext.mockReturnValue(mockPromptContext)
      mockPromptEngineer.generateTOCPrompt.mockReturnValue(mockTOCPrompt)
      mockLLMClient.generateCompletion.mockResolvedValue(mockLLMResponse)

      const request = {
        json: () => Promise.resolve(validRequest)
      } as NextRequest

      const response = await POST(request)
      const data = await response.json()

      data.data.chapters.forEach((chapter: any) => {
        expect(chapter.wordCount).toBeGreaterThan(1000)
        expect(chapter.readingTime).toBeGreaterThan(0)
        expect(chapter.readingTime).toBe(Math.ceil(chapter.wordCount / 200))
      })
    })
  })

  describe('OPTIONS', () => {
    it('handles preflight requests correctly', async () => {
      const response = await OPTIONS()

      expect(response.status).toBe(200)
      expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
      expect(response.headers.get('Access-Control-Allow-Methods')).toBe('POST, OPTIONS')
      expect(response.headers.get('Access-Control-Allow-Headers')).toBe('Content-Type')
    })
  })
})
