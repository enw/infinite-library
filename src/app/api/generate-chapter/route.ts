import { NextRequest, NextResponse } from 'next/server'
import { llmClient } from '@/lib/llm-client'
import { promptEngineer } from '@/lib/prompt-engineering'

interface ChapterGenerationRequest {
  chapterId: string
  title: string
  era: number
  subject: string
}

interface ChapterGenerationResponse {
  content: string
  done: boolean
  error?: string
  wordCount?: number
  thinking?: boolean
  message?: string
  stage?: string
  estimatedTime?: string
  progress?: number
  feedback?: string
  isValid?: boolean
  retryable?: boolean
  retryCount?: number
  maxRetries?: number
  errorType?: string
  recoveryOptions?: string[]
  technicalDetails?: string
  retryDelay?: number
  qualityScore?: number
  appropriatenessScore?: number
  suggestions?: string[]
  warnings?: string[]
  strengths?: string[]
}

interface RetryConfig {
  maxRetries: number
  baseDelay: number
  maxDelay: number
  backoffMultiplier: number
}

interface ErrorDetails {
  type: 'NETWORK_ERROR' | 'LLM_ERROR' | 'STREAMING_ERROR' | 'VALIDATION_ERROR' | 'TIMEOUT_ERROR' | 'UNKNOWN_ERROR'
  message: string
  retryable: boolean
  retryCount?: number
  maxRetries?: number
  originalError?: Error
}

interface ContentValidationResult {
  isValid: boolean
  wordCount: number
  feedback: string
  needsMoreContent: boolean
  qualityScore: number
  appropriatenessScore: number
  suggestions: string[]
  warnings: string[]
  strengths: string[]
}

interface ContentQualityMetrics {
  wordCount: number
  sentenceCount: number
  averageSentenceLength: number
  paragraphCount: number
  averageParagraphLength: number
  readabilityScore: number
  historicalAccuracy: number
  academicTone: number
  structureQuality: number
  overallQuality: number
}

interface ContentAppropriatenessCheck {
  isAppropriate: boolean
  historicalAccuracy: number
  academicTone: number
  contentQuality: number
  issues: string[]
  suggestions: string[]
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { chapterId, title, era, subject }: ChapterGenerationRequest = body

    // Validate input
    const validation = validateChapterRequest(body)
    if (!validation.isValid) {
      return NextResponse.json(
        { success: false, error: validation.error },
        { status: 400 }
      )
    }

    // Create prompt context
    const promptContext = promptEngineer.createPromptContext({ era, subject, length: 'medium' })

    // Generate chapter prompt
    const chapterPrompt = promptEngineer.generateChapterPrompt(promptContext, {
      title,
      chapterNumber: 1, // This would need to be calculated based on chapter position
      totalChapters: 10, // This would need to be passed from the TOC
      previousChapters: [] // This would need to be populated with previous chapter titles
    })

    // Create streaming response
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder()

        try {
          // Generate thinking messages
          const thinkingMessages = generateThinkingMessages(era, subject, title)
          
          // Send progressive thinking messages
          for (let i = 0; i < thinkingMessages.length; i++) {
            const message = thinkingMessages[i]
            const thinkingData = JSON.stringify({
              content: '',
              done: false,
              thinking: true,
              message: message.message,
              stage: message.stage,
              estimatedTime: message.estimatedTime,
              progress: Math.round(((i + 1) / thinkingMessages.length) * 100)
            })
            controller.enqueue(encoder.encode(`data: ${thinkingData}\n\n`))
            
            // Add a small delay between messages for better UX
            await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 400))
          }

          // Send final thinking message before content generation
          const finalThinkingData = JSON.stringify({
            content: '',
            done: false,
            thinking: true,
            message: `Beginning content generation for "${title}"...`,
            progress: 100
          })
          controller.enqueue(encoder.encode(`data: ${finalThinkingData}\n\n`))

          // Brief pause before content generation
          await new Promise(resolve => setTimeout(resolve, 500))

          // Send transition message
          const transitionData = JSON.stringify({
            content: '',
            done: false,
            thinking: false,
            message: `Now generating chapter content...`,
            progress: 0
          })
          controller.enqueue(encoder.encode(`data: ${transitionData}\n\n`))

          // Generate content using LLM with streaming
          const llmResponse = llmClient.generateStreamingCompletion({
            messages: [
              { role: 'system', content: chapterPrompt.systemPrompt },
              { role: 'user', content: chapterPrompt.userPrompt }
            ],
            temperature: 0.8, // Slightly higher for more creative and detailed content
            maxTokens: 6000, // Increased for longer chapters
            stream: true
          })

          // Handle streaming response with enhanced error handling
          let accumulatedContent = ''
          try {
            for await (const chunk of llmResponse) {
              if (chunk.done) break
              
              // Add chunk content to accumulated content
              accumulatedContent += chunk.content
              
              // Send chunk to client
              const chunkData = JSON.stringify({
                content: chunk.content,
                done: false,
                wordCount: estimateWordCount(accumulatedContent),
                thinking: false,
                stage: 'generating'
              })
              
              controller.enqueue(encoder.encode(`data: ${chunkData}\n\n`))
            }
          } catch (streamError) {
              // Handle streaming errors
              const errorDetails = categorizeError(streamError as Error)
              logError(streamError as Error, { chapterId, title, era, subject })
              
              if (errorDetails.retryable) {
                // Send retry notification
                sendRetryNotification(controller, encoder, 0, DEFAULT_RETRY_CONFIG.maxRetries, 1000)
                
                // Retry the entire generation process
                throw streamError
              } else {
                // Send error response
                sendErrorResponse(controller, encoder, errorDetails, { chapterId, title, era, subject })
                return
              }
            }

          // Comprehensive content validation
          const validation = validateContent(accumulatedContent, { era, subject, title })
          
          // Send comprehensive feedback
          const feedbackData = JSON.stringify({
            content: '',
            done: false,
            wordCount: validation.wordCount,
            feedback: validation.feedback,
            isValid: validation.isValid,
            qualityScore: validation.qualityScore,
            appropriatenessScore: validation.appropriatenessScore,
            suggestions: validation.suggestions,
            warnings: validation.warnings,
            strengths: validation.strengths
          })
          controller.enqueue(encoder.encode(`data: ${feedbackData}\n\n`))

          // Send completion signal with final validation
          const finalValidation = validateContent(accumulatedContent, { era, subject, title })
          const finalData = JSON.stringify({
            content: '',
            done: true,
            wordCount: finalValidation.wordCount,
            feedback: finalValidation.feedback,
            isValid: finalValidation.isValid,
            qualityScore: finalValidation.qualityScore,
            appropriatenessScore: finalValidation.appropriatenessScore,
            suggestions: finalValidation.suggestions,
            warnings: finalValidation.warnings,
            strengths: finalValidation.strengths,
            promptData: {
              systemPrompt: chapterPrompt.systemPrompt,
              userPrompt: chapterPrompt.userPrompt,
              context: {
                era: promptContext.era.name,
                subject: promptContext.subject,
                bookLength: promptContext.bookLength,
                targetAudience: promptContext.targetAudience,
                academicLevel: promptContext.academicLevel
              },
              chapterInfo: {
                title,
                chapterNumber: 1, // This would need to be calculated based on chapter position
                totalChapters: 10, // This would need to be passed from the TOC
                previousChapters: [] // This would need to be populated with previous chapter titles
              }
            }
          })
          controller.enqueue(encoder.encode(`data: ${finalData}\n\n`))

        } catch (error) {
          // Enhanced error handling with categorization and retry logic
          const errorDetails = categorizeError(error as Error)
          logError(error as Error, { chapterId, title, era, subject })
          
          // Send appropriate error response
          try {
            sendErrorResponse(controller, encoder, errorDetails, { chapterId, title, era, subject })
          } catch (enqueueError) {
            // If we can't enqueue the error response, just log it
            console.error('Failed to send error response:', enqueueError)
          }
        } finally {
          try {
            controller.close()
          } catch (closeError) {
            // Controller might already be closed, ignore the error
            console.warn('Controller already closed:', closeError)
          }
        }
      }
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      }
    })

  } catch (error) {
    // Enhanced API-level error handling
    const errorDetails = categorizeError(error as Error)
    logError(error as Error, { chapterId: 'unknown', title: 'unknown', era: 0, subject: 'unknown' })
    
    // Determine appropriate HTTP status code
    let statusCode = 500
    if (errorDetails.type === 'NETWORK_ERROR') statusCode = 503
    if (errorDetails.type === 'VALIDATION_ERROR') statusCode = 400
    if (errorDetails.type === 'TIMEOUT_ERROR') statusCode = 408
    if (errorDetails.type === 'UNKNOWN_ERROR') statusCode = 400

    return NextResponse.json(
      { 
        success: false, 
        error: errorDetails.message,
        errorType: errorDetails.type,
        retryable: errorDetails.retryable,
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: statusCode }
    )
  }
}

export async function OPTIONS(request: NextRequest) {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    }
  })
}

/**
 * Estimates word count from text content
 * @param text - Text content to count
 * @returns Estimated word count
 */
function estimateWordCount(text: string): number {
  if (!text || text.trim().length === 0) return 0
  
  // Remove extra whitespace and split by spaces
  const words = text.trim().split(/\s+/).filter(word => word.length > 0)
  return words.length
}

/**
 * Comprehensive content validation with quality and appropriateness checking
 * @param content - Generated content
 * @param context - Content context (era, subject, title)
 * @returns Comprehensive validation result
 */
function validateContent(content: string, context: { era: number; subject: string; title: string }): ContentValidationResult {
  const wordCount = estimateWordCount(content)
  const qualityMetrics = calculateContentQuality(content)
  const appropriatenessCheck = checkContentAppropriateness(content, context)
  
  // Length validation
  const lengthValidation = validateContentLength(wordCount)
  
  // Overall validation
  const isValid = lengthValidation.isValid && appropriatenessCheck.isAppropriate && qualityMetrics.overallQuality >= 0.6
  
  // Generate comprehensive feedback
  const feedback = generateComprehensiveFeedback(lengthValidation, qualityMetrics, appropriatenessCheck)
  const suggestions = generateContentSuggestions(lengthValidation, qualityMetrics, appropriatenessCheck)
  const warnings = generateContentWarnings(qualityMetrics, appropriatenessCheck)
  const strengths = generateContentStrengths(qualityMetrics, appropriatenessCheck)
  
  return {
    isValid,
    wordCount,
    feedback,
    needsMoreContent: lengthValidation.needsMoreContent,
    qualityScore: qualityMetrics.overallQuality,
    appropriatenessScore: appropriatenessCheck.contentQuality,
    suggestions,
    warnings,
    strengths
  }
}

/**
 * Validates content length with detailed feedback
 * @param wordCount - Word count of the content
 * @returns Length validation result
 */
function validateContentLength(wordCount: number): {
  isValid: boolean
  needsMoreContent: boolean
  feedback: string
} {
  if (wordCount < 1500) {
    return {
      isValid: false,
      needsMoreContent: true,
      feedback: `Content is too short (${wordCount} words). Target: 2000-4000 words. Consider adding more detailed analysis, examples, or historical context.`
    }
  }
  
  if (wordCount > 4500) {
    return {
      isValid: false,
      needsMoreContent: false,
      feedback: `Content is too long (${wordCount} words). Target: 2000-4000 words. Consider condensing or focusing on key points.`
    }
  }
  
  if (wordCount >= 2000 && wordCount <= 4000) {
    return {
      isValid: true,
      needsMoreContent: false,
      feedback: `Content length is optimal (${wordCount} words).`
    }
  }
  
  // Close to target but not quite there
  const target = wordCount < 2000 ? '2000' : '4000'
  return {
    isValid: false,
    needsMoreContent: wordCount < 2000,
    feedback: `Content length is close to target (${wordCount} words). Aim for ${target} words for optimal coverage.`
  }
}

/**
 * Calculates comprehensive content quality metrics
 * @param content - Content to analyze
 * @returns Quality metrics
 */
function calculateContentQuality(content: string): ContentQualityMetrics {
  const words = content.trim().split(/\s+/).filter(word => word.length > 0)
  const sentences = content.split(/[.!?]+/).filter(sentence => sentence.trim().length > 0)
  const paragraphs = content.split(/\n\s*\n/).filter(paragraph => paragraph.trim().length > 0)
  
  const wordCount = words.length
  const sentenceCount = sentences.length
  const paragraphCount = paragraphs.length
  
  const averageSentenceLength = sentenceCount > 0 ? wordCount / sentenceCount : 0
  const averageParagraphLength = paragraphCount > 0 ? wordCount / paragraphCount : 0
  
  // Calculate readability score (simplified Flesch Reading Ease)
  const readabilityScore = calculateReadabilityScore(words, sentences)
  
  // Calculate historical accuracy (based on era-appropriate language and concepts)
  const historicalAccuracy = calculateHistoricalAccuracy(content)
  
  // Calculate academic tone (based on formal language, citations, structure)
  const academicTone = calculateAcademicTone(content)
  
  // Calculate structure quality (based on paragraph organization, transitions)
  const structureQuality = calculateStructureQuality(content, paragraphs)
  
  // Overall quality score (weighted average)
  const overallQuality = (
    readabilityScore * 0.2 +
    historicalAccuracy * 0.3 +
    academicTone * 0.3 +
    structureQuality * 0.2
  )
  
  return {
    wordCount,
    sentenceCount,
    averageSentenceLength,
    paragraphCount,
    averageParagraphLength,
    readabilityScore,
    historicalAccuracy,
    academicTone,
    structureQuality,
    overallQuality
  }
}

/**
 * Checks content appropriateness for historical accuracy and quality
 * @param content - Content to check
 * @param context - Content context
 * @returns Appropriateness check result
 */
function checkContentAppropriateness(content: string, context: { era: number; subject: string; title: string }): ContentAppropriatenessCheck {
  const issues: string[] = []
  const suggestions: string[] = []
  
  // Check historical accuracy
  const historicalAccuracy = calculateHistoricalAccuracy(content)
  if (historicalAccuracy < 0.7) {
    issues.push('Content may contain anachronistic language or concepts')
    suggestions.push('Review historical context and ensure era-appropriate terminology')
  }
  
  // Check academic tone
  const academicTone = calculateAcademicTone(content)
  if (academicTone < 0.6) {
    issues.push('Content may lack appropriate academic tone')
    suggestions.push('Use more formal language and scholarly conventions')
  }
  
  // Check content quality
  const contentQuality = (historicalAccuracy + academicTone) / 2
  
  // Check for inappropriate content
  const inappropriatePatterns = [
    /modern slang/i,
    /contemporary references/i,
    /anachronistic terms/i
  ]
  
  for (const pattern of inappropriatePatterns) {
    if (pattern.test(content)) {
      issues.push('Content contains inappropriate or anachronistic elements')
      suggestions.push('Remove modern references and use era-appropriate language')
    }
  }
  
  return {
    isAppropriate: issues.length === 0 && contentQuality >= 0.6,
    historicalAccuracy,
    academicTone,
    contentQuality,
    issues,
    suggestions
  }
}

/**
 * Calculates readability score using simplified Flesch Reading Ease
 * @param words - Array of words
 * @param sentences - Array of sentences
 * @returns Readability score (0-1)
 */
function calculateReadabilityScore(words: string[], sentences: string[]): number {
  if (sentences.length === 0) return 0
  
  const totalSyllables = words.reduce((count, word) => count + countSyllables(word), 0)
  const averageWordsPerSentence = words.length / sentences.length
  const averageSyllablesPerWord = totalSyllables / words.length
  
  // Simplified Flesch Reading Ease formula
  const score = 206.835 - (1.015 * averageWordsPerSentence) - (84.6 * averageSyllablesPerWord)
  
  // Normalize to 0-1 scale
  return Math.max(0, Math.min(1, (score + 50) / 100))
}

/**
 * Counts syllables in a word (simplified)
 * @param word - Word to count syllables for
 * @returns Number of syllables
 */
function countSyllables(word: string): number {
  const cleanWord = word.toLowerCase().replace(/[^a-z]/g, '')
  if (cleanWord.length === 0) return 0
  
  const vowels = 'aeiouy'
  let syllableCount = 0
  let previousWasVowel = false
  
  for (let i = 0; i < cleanWord.length; i++) {
    const isVowel = vowels.includes(cleanWord[i])
    if (isVowel && !previousWasVowel) {
      syllableCount++
    }
    previousWasVowel = isVowel
  }
  
  // Handle silent 'e'
  if (cleanWord.endsWith('e') && syllableCount > 1) {
    syllableCount--
  }
  
  return Math.max(1, syllableCount)
}

/**
 * Calculates historical accuracy based on era-appropriate language and concepts
 * @param content - Content to analyze
 * @returns Historical accuracy score (0-1)
 */
function calculateHistoricalAccuracy(content: string): number {
  const lowerContent = content.toLowerCase()
  
  // Check for modern anachronisms
  const modernTerms = [
    'internet', 'computer', 'smartphone', 'email', 'website', 'social media',
    'television', 'radio', 'automobile', 'airplane', 'electricity', 'plastic',
    'nuclear', 'quantum', 'digital', 'cyber', 'online', 'offline'
  ]
  
  const anachronismCount = modernTerms.filter(term => lowerContent.includes(term)).length
  
  // Check for era-appropriate language patterns
  const formalLanguage = [
    'therefore', 'moreover', 'furthermore', 'consequently', 'hence',
    'thus', 'indeed', 'verily', 'perchance', 'wherefore'
  ]
  
  const formalLanguageCount = formalLanguage.filter(term => lowerContent.includes(term)).length
  
  // Calculate score (penalize anachronisms, reward formal language)
  const anachronismPenalty = Math.min(0.5, anachronismCount * 0.1)
  const formalLanguageBonus = Math.min(0.3, formalLanguageCount * 0.05)
  
  return Math.max(0, Math.min(1, 0.7 - anachronismPenalty + formalLanguageBonus))
}

/**
 * Calculates academic tone based on formal language and scholarly conventions
 * @param content - Content to analyze
 * @returns Academic tone score (0-1)
 */
function calculateAcademicTone(content: string): number {
  const lowerContent = content.toLowerCase()
  
  // Check for academic language patterns
  const academicTerms = [
    'analysis', 'examination', 'investigation', 'study', 'research',
    'evidence', 'data', 'findings', 'conclusion', 'hypothesis',
    'methodology', 'approach', 'framework', 'paradigm', 'theory'
  ]
  
  const academicTermCount = academicTerms.filter(term => lowerContent.includes(term)).length
  
  // Check for formal sentence structures
  const formalStructures = [
    'it is evident that', 'it can be observed', 'it should be noted',
    'according to', 'in accordance with', 'with respect to',
    'in the context of', 'in light of', 'considering that'
  ]
  
  const formalStructureCount = formalStructures.filter(phrase => lowerContent.includes(phrase)).length
  
  // Check for citations and references
  const citationPatterns = [
    /\d{4}\)/, // (2024)
    /et al\./, // et al.
    /ibid\./, // ibid.
    /op\. cit\./, // op. cit.
    /see also/, // see also
    /as noted in/, // as noted in
  ]
  
  const citationCount = citationPatterns.filter(pattern => pattern.test(content)).length
  
  // Calculate score
  const academicTermScore = Math.min(0.4, academicTermCount * 0.05)
  const formalStructureScore = Math.min(0.3, formalStructureCount * 0.1)
  const citationScore = Math.min(0.3, citationCount * 0.1)
  
  return Math.max(0, Math.min(1, 0.3 + academicTermScore + formalStructureScore + citationScore))
}

/**
 * Calculates structure quality based on paragraph organization and transitions
 * @param content - Content to analyze
 * @param paragraphs - Array of paragraphs
 * @returns Structure quality score (0-1)
 */
function calculateStructureQuality(content: string, paragraphs: string[]): number {
  if (paragraphs.length === 0) return 0
  
  // Check for paragraph length consistency
  const paragraphLengths = paragraphs.map(p => p.trim().split(/\s+/).length)
  const averageLength = paragraphLengths.reduce((sum, len) => sum + len, 0) / paragraphLengths.length
  const lengthVariance = paragraphLengths.reduce((sum, len) => sum + Math.pow(len - averageLength, 2), 0) / paragraphLengths.length
  const lengthConsistency = Math.max(0, 1 - (lengthVariance / (averageLength * averageLength)))
  
  // Check for transition words
  const transitionWords = [
    'however', 'moreover', 'furthermore', 'additionally', 'consequently',
    'therefore', 'thus', 'hence', 'meanwhile', 'subsequently',
    'firstly', 'secondly', 'finally', 'in conclusion', 'to summarize'
  ]
  
  const transitionCount = transitionWords.filter(word => content.toLowerCase().includes(word)).length
  const transitionScore = Math.min(0.3, transitionCount * 0.05)
  
  // Check for introduction and conclusion
  const hasIntroduction = paragraphs[0]?.toLowerCase().includes('introduction') || 
                         paragraphs[0]?.toLowerCase().includes('overview') ||
                         paragraphs[0]?.toLowerCase().includes('begin')
  
  const hasConclusion = paragraphs[paragraphs.length - 1]?.toLowerCase().includes('conclusion') ||
                       paragraphs[paragraphs.length - 1]?.toLowerCase().includes('summary') ||
                       paragraphs[paragraphs.length - 1]?.toLowerCase().includes('final')
  
  const structureScore = (hasIntroduction ? 0.2 : 0) + (hasConclusion ? 0.2 : 0)
  
  return Math.max(0, Math.min(1, lengthConsistency * 0.5 + transitionScore + structureScore))
}

/**
 * Generates comprehensive feedback based on all validation results
 * @param lengthValidation - Length validation result
 * @param qualityMetrics - Quality metrics
 * @param appropriatenessCheck - Appropriateness check result
 * @returns Comprehensive feedback message
 */
function generateComprehensiveFeedback(
  lengthValidation: { isValid: boolean; feedback: string },
  qualityMetrics: ContentQualityMetrics,
  appropriatenessCheck: ContentAppropriatenessCheck
): string {
  const feedbackParts: string[] = []
  
  // Length feedback
  feedbackParts.push(lengthValidation.feedback)
  
  // Quality feedback
  if (qualityMetrics.overallQuality >= 0.8) {
    feedbackParts.push('Content quality is excellent with strong academic tone and structure.')
  } else if (qualityMetrics.overallQuality >= 0.6) {
    feedbackParts.push('Content quality is good with room for minor improvements.')
  } else {
    feedbackParts.push('Content quality needs improvement in academic tone and structure.')
  }
  
  // Appropriateness feedback
  if (appropriatenessCheck.isAppropriate) {
    feedbackParts.push('Content is historically appropriate and academically sound.')
  } else {
    feedbackParts.push('Content may need review for historical accuracy and appropriateness.')
  }
  
  return feedbackParts.join(' ')
}

/**
 * Generates content improvement suggestions
 * @param lengthValidation - Length validation result
 * @param qualityMetrics - Quality metrics
 * @param appropriatenessCheck - Appropriateness check result
 * @returns Array of suggestions
 */
function generateContentSuggestions(
  lengthValidation: { needsMoreContent: boolean },
  qualityMetrics: ContentQualityMetrics,
  appropriatenessCheck: ContentAppropriatenessCheck
): string[] {
  const suggestions: string[] = []
  
  // Length suggestions
  if (lengthValidation.needsMoreContent) {
    suggestions.push('Add more detailed analysis and examples')
    suggestions.push('Include additional historical context and background')
    suggestions.push('Expand on key concepts with supporting evidence')
  }
  
  // Quality suggestions
  if (qualityMetrics.academicTone < 0.6) {
    suggestions.push('Use more formal academic language and terminology')
    suggestions.push('Include scholarly references and citations')
    suggestions.push('Strengthen the analytical framework')
  }
  
  if (qualityMetrics.historicalAccuracy < 0.7) {
    suggestions.push('Review historical context and terminology')
    suggestions.push('Ensure era-appropriate language and concepts')
    suggestions.push('Remove any anachronistic references')
  }
  
  if (qualityMetrics.structureQuality < 0.6) {
    suggestions.push('Improve paragraph organization and flow')
    suggestions.push('Add transition words between sections')
    suggestions.push('Strengthen introduction and conclusion')
  }
  
  // Appropriateness suggestions
  suggestions.push(...appropriatenessCheck.suggestions)
  
  return suggestions
}

/**
 * Generates content warnings
 * @param qualityMetrics - Quality metrics
 * @param appropriatenessCheck - Appropriateness check result
 * @returns Array of warnings
 */
function generateContentWarnings(
  qualityMetrics: ContentQualityMetrics,
  appropriatenessCheck: ContentAppropriatenessCheck
): string[] {
  const warnings: string[] = []
  
  if (qualityMetrics.overallQuality < 0.5) {
    warnings.push('Content quality is below acceptable standards')
  }
  
  if (qualityMetrics.historicalAccuracy < 0.6) {
    warnings.push('Historical accuracy may be compromised')
  }
  
  if (qualityMetrics.academicTone < 0.5) {
    warnings.push('Academic tone may be insufficient')
  }
  
  warnings.push(...appropriatenessCheck.issues)
  
  return warnings
}

/**
 * Generates content strengths
 * @param qualityMetrics - Quality metrics
 * @param appropriatenessCheck - Appropriateness check result
 * @returns Array of strengths
 */
function generateContentStrengths(
  qualityMetrics: ContentQualityMetrics,
  appropriatenessCheck: ContentAppropriatenessCheck
): string[] {
  const strengths: string[] = []
  
  if (qualityMetrics.overallQuality >= 0.8) {
    strengths.push('Excellent overall content quality')
  }
  
  if (qualityMetrics.historicalAccuracy >= 0.8) {
    strengths.push('Strong historical accuracy and authenticity')
  }
  
  if (qualityMetrics.academicTone >= 0.8) {
    strengths.push('Appropriate academic tone and scholarly language')
  }
  
  if (qualityMetrics.structureQuality >= 0.8) {
    strengths.push('Well-structured and organized content')
  }
  
  if (qualityMetrics.readabilityScore >= 0.7) {
    strengths.push('Good readability and clarity')
  }
  
  return strengths
}

/**
 * Generates era-specific thinking messages for the loading state
 * @param era - The historical era
 * @param subject - The subject matter
 * @param title - The chapter title
 * @returns Array of thinking messages with progress info
 */
function generateThinkingMessages(era: number, subject: string, title: string): Array<{
  message: string
  stage: string
  estimatedTime?: string
}> {
  const eraName = getEraName(era)
  
  const baseMessages = [
    {
      message: `Preparing to write "${title}" in the style of a scholar of the present age...`,
      stage: 'Initialization',
      estimatedTime: '2-3 minutes'
    },
    {
      message: `Gathering historical context and contemporary sources for ${subject}...`,
      stage: 'Research',
      estimatedTime: '1-2 minutes'
    },
    {
      message: `Structuring the chapter with contemporary academic conventions...`,
      stage: 'Planning',
      estimatedTime: '30 seconds'
    },
    {
      message: `Ensuring historical accuracy and authentic contemporary perspectives...`,
      stage: 'Validation',
      estimatedTime: '30 seconds'
    },
    {
      message: `Crafting comprehensive content with detailed analysis and examples...`,
      stage: 'Writing',
      estimatedTime: '3-5 minutes'
    },
    {
      message: `Finalizing the chapter with proper citations and scholarly references...`,
      stage: 'Review',
      estimatedTime: '1 minute'
    }
  ]
  
  // Add era-specific messages
  const eraMessages = getEraSpecificThinkingMessages(eraName, subject)
  
  return [...baseMessages, ...eraMessages]
}

/**
 * Gets the era name from the year
 * @param year - Historical year
 * @returns Era name
 */
function getEraName(year: number): string {
  if (year < 1600) return 'Renaissance'
  if (year < 1800) return 'Enlightenment'
  if (year < 1900) return 'Victorian'
  if (year < 2000) return 'Modern'
  return 'Contemporary'
}

/**
 * Default retry configuration
 */
const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  backoffMultiplier: 2
}

/**
 * Calculates retry delay with exponential backoff
 * @param attempt - Current attempt number (0-based)
 * @param config - Retry configuration
 * @returns Delay in milliseconds
 */
function calculateRetryDelay(attempt: number, config: RetryConfig): number {
  const delay = config.baseDelay * Math.pow(config.backoffMultiplier, attempt)
  return Math.min(delay, config.maxDelay)
}

/**
 * Determines if an error is retryable
 * @param error - The error to analyze
 * @returns True if the error is retryable
 */
function isRetryableError(error: Error): boolean {
  const retryablePatterns = [
    /network/i,
    /timeout/i,
    /connection/i,
    /ECONNRESET/i,
    /ENOTFOUND/i,
    /ETIMEDOUT/i,
    /rate limit/i,
    /too many requests/i,
    /service unavailable/i,
    /internal server error/i,
    /bad gateway/i,
    /gateway timeout/i
  ]
  
  const errorMessage = error.message.toLowerCase()
  return retryablePatterns.some(pattern => pattern.test(errorMessage))
}

/**
 * Categorizes an error and determines retry strategy
 * @param error - The error to categorize
 * @returns Error details with retry information
 */
function categorizeError(error: Error): ErrorDetails {
  const message = error.message.toLowerCase()
  
  if (message.includes('network') || message.includes('connection') || message.includes('timeout')) {
    return {
      type: 'NETWORK_ERROR',
      message: 'Network connection failed. Please check your internet connection and try again.',
      retryable: true,
      originalError: error
    }
  }
  
  if (message.includes('rate limit') || message.includes('too many requests')) {
    return {
      type: 'LLM_ERROR',
      message: 'AI service is temporarily overloaded. Please wait a moment and try again.',
      retryable: true,
      originalError: error
    }
  }
  
  if (message.includes('streaming') || message.includes('stream')) {
    return {
      type: 'STREAMING_ERROR',
      message: 'Content streaming failed. The system will automatically retry.',
      retryable: true,
      originalError: error
    }
  }
  
  if (message.includes('json') || message.includes('parse')) {
    return {
      type: 'UNKNOWN_ERROR',
      message: 'An unexpected error occurred. Please try again or contact support if the issue persists.',
      retryable: false,
      originalError: error
    }
  }
  
  if (message.includes('validation') || message.includes('invalid')) {
    return {
      type: 'VALIDATION_ERROR',
      message: 'Content validation failed. Please check your input and try again.',
      retryable: false,
      originalError: error
    }
  }
  
  if (message.includes('timeout')) {
    return {
      type: 'TIMEOUT_ERROR',
      message: 'Request timed out. The system will automatically retry with a longer timeout.',
      retryable: true,
      originalError: error
    }
  }
  
  if (message.includes('unauthorized') || message.includes('forbidden')) {
    return {
      type: 'LLM_ERROR',
      message: 'Authentication failed. Please check your API configuration.',
      retryable: false,
      originalError: error
    }
  }
  
  if (message.includes('not found') || message.includes('404')) {
    return {
      type: 'LLM_ERROR',
      message: 'AI service not found. Please check your service configuration.',
      retryable: false,
      originalError: error
    }
  }
  
  return {
    type: 'UNKNOWN_ERROR',
    message: 'An unexpected error occurred. Please try again or contact support if the issue persists.',
    retryable: isRetryableError(error),
    originalError: error
  }
}

/**
 * Generates user-friendly error messages with recovery suggestions
 * @param errorDetails - Error details
 * @param context - Request context
 * @returns User-friendly error message with recovery options
 */
function generateUserFriendlyError(errorDetails: ErrorDetails, context: { chapterId: string; title: string; era: number; subject: string }): {
  message: string
  recoveryOptions: string[]
  technicalDetails?: string
} {
  const baseMessage = errorDetails.message
  let recoveryOptions: string[] = []
  let technicalDetails: string | undefined

  switch (errorDetails.type) {
    case 'NETWORK_ERROR':
      recoveryOptions = [
        'Check your internet connection',
        'Try refreshing the page',
        'Wait a few moments and try again',
        'Check if your firewall is blocking the connection'
      ]
      technicalDetails = 'Network connectivity issue detected'
      break

    case 'LLM_ERROR':
      recoveryOptions = [
        'Wait a few moments and try again',
        'Check your AI service configuration',
        'Verify your API key is valid',
        'Try with a different AI model'
      ]
      technicalDetails = 'AI service error detected'
      break

    case 'STREAMING_ERROR':
      recoveryOptions = [
        'The system will automatically retry',
        'Wait for the retry to complete',
        'Try again if the issue persists',
        'Check your browser\'s network settings'
      ]
      technicalDetails = 'Content streaming interruption detected'
      break

    case 'VALIDATION_ERROR':
      recoveryOptions = [
        'Check your input parameters',
        'Ensure the chapter title is appropriate',
        'Verify the era and subject are valid',
        'Try with different input values'
      ]
      technicalDetails = 'Input validation failed'
      break

    case 'TIMEOUT_ERROR':
      recoveryOptions = [
        'The system will retry with a longer timeout',
        'Wait for the retry to complete',
        'Try again if the issue persists',
        'Check your network speed'
      ]
      technicalDetails = 'Request timeout detected'
      break

    case 'UNKNOWN_ERROR':
      recoveryOptions = [
        'Try again in a few moments',
        'Refresh the page and try again',
        'Check your browser console for more details',
        'Contact support if the issue persists'
      ]
      technicalDetails = 'Unexpected error occurred'
      break
  }

  return {
    message: baseMessage,
    recoveryOptions,
    technicalDetails
  }
}

/**
 * Logs error details for monitoring
 * @param error - The error to log
 * @param context - Additional context information
 */
function logError(error: Error, context: { chapterId: string; title: string; era: number; subject: string; retryCount?: number }) {
  console.error('Chapter generation error:', {
    error: error.message,
    stack: error.stack,
    context,
    timestamp: new Date().toISOString()
  })
}

/**
 * Sends error response through the stream
 * @param controller - Stream controller
 * @param encoder - Text encoder
 * @param errorDetails - Error details
 * @param context - Request context
 * @param retryCount - Current retry count
 * @param maxRetries - Maximum retry attempts
 */
function sendErrorResponse(
  controller: ReadableStreamDefaultController<Uint8Array>,
  encoder: TextEncoder,
  errorDetails: ErrorDetails,
  context: { chapterId: string; title: string; era: number; subject: string },
  retryCount: number = 0,
  maxRetries: number = DEFAULT_RETRY_CONFIG.maxRetries
) {
  try {
    const userFriendlyError = generateUserFriendlyError(errorDetails, context)
    
    const errorData = JSON.stringify({
      content: '',
      done: true,
      error: userFriendlyError.message,
      errorType: errorDetails.type,
      retryable: errorDetails.retryable,
      retryCount,
      maxRetries,
      recoveryOptions: userFriendlyError.recoveryOptions,
      technicalDetails: userFriendlyError.technicalDetails
    })
    controller.enqueue(encoder.encode(`data: ${errorData}\n\n`))
  } catch (error) {
    // If we can't enqueue the error response, just log it
    console.error('Failed to enqueue error response:', error)
  }
}

/**
 * Retries a function with exponential backoff
 * @param fn - Function to retry
 * @param config - Retry configuration
 * @param context - Context for error logging
 * @returns Promise that resolves with the function result
 */
async function withRetry<T>(
  fn: () => Promise<T>,
  config: RetryConfig = DEFAULT_RETRY_CONFIG,
  context: { chapterId: string; title: string; era: number; subject: string }
): Promise<T> {
  let lastError: Error
  
  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error as Error
      const errorDetails = categorizeError(lastError)
      
      // Log error for monitoring
      logError(lastError, { ...context, retryCount: attempt })
      
      // If not retryable or max retries reached, throw
      if (!errorDetails.retryable || attempt >= config.maxRetries) {
        throw lastError
      }
      
      // Calculate delay and wait
      const delay = calculateRetryDelay(attempt, config)
      console.log(`Retrying in ${delay}ms (attempt ${attempt + 1}/${config.maxRetries + 1})`)
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  
  throw lastError!
}

/**
 * Sends retry notification through the stream
 * @param controller - Stream controller
 * @param encoder - Text encoder
 * @param retryCount - Current retry count
 * @param maxRetries - Maximum retry attempts
 * @param delay - Delay before retry
 */
function sendRetryNotification(
  controller: ReadableStreamDefaultController<Uint8Array>,
  encoder: TextEncoder,
  retryCount: number,
  maxRetries: number,
  delay: number
) {
  const retryData = JSON.stringify({
    content: '',
    done: false,
    thinking: true,
    message: `Retrying... (attempt ${retryCount + 1}/${maxRetries + 1})`,
    stage: 'Retry',
    progress: Math.round(((retryCount + 1) / (maxRetries + 1)) * 100),
    retryCount,
    maxRetries,
    retryDelay: delay
  })
  controller.enqueue(encoder.encode(`data: ${retryData}\n\n`))
}

/**
 * Generates era-specific thinking messages
 * @param eraName - The era name
 * @param subject - The subject matter
 * @returns Array of era-specific thinking messages
 */
function getEraSpecificThinkingMessages(eraName: string, subject: string): Array<{
  message: string
  stage: string
  estimatedTime?: string
}> {
  switch (eraName) {
    case 'Renaissance':
      return [
        {
          message: `Consulting classical sources and humanistic principles for ${subject}...`,
          stage: 'Classical Research',
          estimatedTime: '1 minute'
        },
        {
          message: `Integrating Renaissance artistic and scientific perspectives...`,
          stage: 'Synthesis',
          estimatedTime: '30 seconds'
        },
        {
          message: `Applying the studia humanitatis approach to ${subject}...`,
          stage: 'Humanistic Analysis',
          estimatedTime: '30 seconds'
        }
      ]
    case 'Enlightenment':
      return [
        {
          message: `Applying rational analysis and empirical methods to ${subject}...`,
          stage: 'Rational Analysis',
          estimatedTime: '1 minute'
        },
        {
          message: `Incorporating Enlightenment philosophical principles...`,
          stage: 'Philosophical Integration',
          estimatedTime: '30 seconds'
        },
        {
          message: `Ensuring systematic organization and logical progression...`,
          stage: 'Systematic Organization',
          estimatedTime: '30 seconds'
        }
      ]
    case 'Victorian':
      return [
        {
          message: `Incorporating Victorian moral and social considerations...`,
          stage: 'Moral Framework',
          estimatedTime: '30 seconds'
        },
        {
          message: `Applying comprehensive documentation and systematic analysis...`,
          stage: 'Documentation',
          estimatedTime: '1 minute'
        },
        {
          message: `Ensuring proper academic tone and scholarly authority...`,
          stage: 'Academic Tone',
          estimatedTime: '30 seconds'
        }
      ]
    case 'Modern':
      return [
        {
          message: `Applying modern scientific methodology to ${subject}...`,
          stage: 'Scientific Method',
          estimatedTime: '1 minute'
        },
        {
          message: `Incorporating contemporary research and evidence-based analysis...`,
          stage: 'Evidence Integration',
          estimatedTime: '30 seconds'
        },
        {
          message: `Ensuring accessibility while maintaining academic rigor...`,
          stage: 'Accessibility Review',
          estimatedTime: '30 seconds'
        }
      ]
    case 'Contemporary':
      return [
        {
          message: `Integrating digital-age perspectives and global context...`,
          stage: 'Digital Integration',
          estimatedTime: '1 minute'
        },
        {
          message: `Applying interdisciplinary approaches to ${subject}...`,
          stage: 'Interdisciplinary Analysis',
          estimatedTime: '30 seconds'
        },
        {
          message: `Ensuring contemporary relevance and practical application...`,
          stage: 'Relevance Check',
          estimatedTime: '30 seconds'
        }
      ]
    default:
      return []
  }
}

function validateChapterRequest(body: any): { isValid: boolean; error?: string } {
  if (!body) {
    return { isValid: false, error: 'Request body is required' }
  }

  const { chapterId, title, era, subject } = body

  if (!chapterId || typeof chapterId !== 'string') {
    return { isValid: false, error: 'chapterId is required and must be a string' }
  }

  if (!title || typeof title !== 'string') {
    return { isValid: false, error: 'title is required and must be a string' }
  }

  if (title.length < 3 || title.length > 200) {
    return { isValid: false, error: 'title must be between 3 and 200 characters' }
  }

  if (!era || typeof era !== 'number') {
    return { isValid: false, error: 'era is required and must be a number' }
  }

  if (era < 1500 || era > 2200) {
    return { isValid: false, error: 'era must be between 1500 and 2200' }
  }

  if (!subject || typeof subject !== 'string') {
    return { isValid: false, error: 'subject is required and must be a string' }
  }

  if (subject.length < 3 || subject.length > 100) {
    return { isValid: false, error: 'subject must be between 3 and 100 characters' }
  }

  return { isValid: true }
}