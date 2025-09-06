/**
 * Prompt Engineering
 * Context engineering and prompting strategies for historical accuracy
 */

import { BookFormData, Chapter } from '@/types/book'

export interface EraContext {
  name: string
  timeRange: string
  keyCharacteristics: string[]
  writingStyle: string
  academicApproach: string
  commonTopics: string[]
  technologicalLevel: string
  socialStructures: string[]
  culturalValues: string[]
  languageStyle: string
}

export interface PromptContext {
  era: EraContext
  subject: string
  bookLength: 'short' | 'medium' | 'long'
  targetAudience: string
  academicLevel: string
}

export interface TOCPrompt {
  systemPrompt: string
  userPrompt: string
  context: PromptContext
}

export interface ChapterPrompt {
  systemPrompt: string
  userPrompt: string
  context: PromptContext
  chapterInfo: {
    title: string
    chapterNumber: number
    totalChapters: number
    previousChapters: string[]
  }
}

/**
 * Prompt Engineering class for generating historically accurate content
 */
export class PromptEngineer {
  private eraContexts: Map<number, EraContext> = new Map()

  constructor() {
    this.initializeEraContexts()
  }

  /**
   * Initializes historical context data for different eras
   */
  private initializeEraContexts(): void {
    // Renaissance Era (1500-1600)
    this.eraContexts.set(1500, {
      name: 'Renaissance',
      timeRange: '1500-1600',
      keyCharacteristics: [
        'Humanism and classical revival',
        'Scientific revolution begins',
        'Artistic and cultural flourishing',
        'Exploration and discovery',
        'Religious reformation'
      ],
      writingStyle: 'Formal, scholarly, with classical references and Latin phrases',
      academicApproach: 'Systematic analysis with emphasis on classical sources and humanistic principles',
      commonTopics: ['Classical studies', 'Art theory', 'Natural philosophy', 'Theology', 'Exploration'],
      technologicalLevel: 'Early printing press, basic scientific instruments, hand-crafted tools',
      socialStructures: ['Feudal remnants', 'Rising merchant class', 'Patronage systems', 'Guilds'],
      culturalValues: ['Individual achievement', 'Classical learning', 'Artistic excellence', 'Religious devotion'],
      languageStyle: 'Elevated, formal, with classical allusions and complex sentence structures'
    })

    // Enlightenment Era (1700-1800)
    this.eraContexts.set(1750, {
      name: 'Enlightenment',
      timeRange: '1700-1800',
      keyCharacteristics: [
        'Rationalism and scientific method',
        'Political philosophy development',
        'Encyclopedic knowledge systems',
        'Social contract theory',
        'Empirical observation'
      ],
      writingStyle: 'Clear, logical, systematic, with emphasis on reason and evidence',
      academicApproach: 'Empirical analysis, systematic classification, rational argumentation',
      commonTopics: ['Natural philosophy', 'Political theory', 'Social reform', 'Scientific method', 'Education'],
      technologicalLevel: 'Improved scientific instruments, early industrial machinery, better printing',
      socialStructures: ['Emerging middle class', 'Salon culture', 'Academic societies', 'Urban centers'],
      culturalValues: ['Reason and logic', 'Progress and improvement', 'Individual rights', 'Scientific inquiry'],
      languageStyle: 'Clear, precise, analytical, with logical progression and systematic organization'
    })

    // Victorian Era (1850-1900)
    this.eraContexts.set(1850, {
      name: 'Victorian',
      timeRange: '1850-1900',
      keyCharacteristics: [
        'Industrial revolution',
        'Scientific advancement',
        'Social reform movements',
        'Imperial expansion',
        'Technological innovation'
      ],
      writingStyle: 'Comprehensive, detailed, with moral undertones and systematic organization',
      academicApproach: 'Comprehensive documentation, systematic analysis, moral and social considerations',
      commonTopics: ['Industrial development', 'Social reform', 'Scientific progress', 'Imperial studies', 'Technology'],
      technologicalLevel: 'Steam power, railways, telegraph, photography, early electricity',
      socialStructures: ['Industrial capitalism', 'Class stratification', 'Professional societies', 'Urban growth'],
      culturalValues: ['Progress and improvement', 'Moral responsibility', 'Social order', 'Scientific advancement'],
      languageStyle: 'Comprehensive, detailed, with moral authority and systematic documentation'
    })

    // Modern Era (1900-2000)
    this.eraContexts.set(1950, {
      name: 'Modern',
      timeRange: '1900-2000',
      keyCharacteristics: [
        'Rapid technological change',
        'Global conflicts and cooperation',
        'Mass communication',
        'Scientific revolution',
        'Social transformation'
      ],
      writingStyle: 'Accessible, evidence-based, with clear methodology and contemporary relevance',
      academicApproach: 'Empirical research, statistical analysis, interdisciplinary approaches, peer review',
      commonTopics: ['Technology', 'Globalization', 'Social change', 'Scientific advancement', 'Communication'],
      technologicalLevel: 'Electricity, automobiles, radio, television, computers, space technology',
      socialStructures: ['Mass society', 'Corporate structures', 'Government institutions', 'International organizations'],
      culturalValues: ['Efficiency and progress', 'Democracy and equality', 'Scientific advancement', 'Global cooperation'],
      languageStyle: 'Clear, accessible, evidence-based, with contemporary relevance and practical application'
    })

    // Contemporary Era (2000-2200)
    this.eraContexts.set(2050, {
      name: 'Contemporary',
      timeRange: '2000-2200',
      keyCharacteristics: [
        'Digital revolution',
        'Global connectivity',
        'Environmental awareness',
        'AI and automation',
        'Sustainable development'
      ],
      writingStyle: 'Concise, data-driven, with multimedia integration and global perspective',
      academicApproach: 'Interdisciplinary research, data analysis, systems thinking, sustainability focus',
      commonTopics: ['Digital technology', 'Sustainability', 'Global challenges', 'AI and automation', 'Climate change'],
      technologicalLevel: 'Internet, mobile devices, AI, renewable energy, biotechnology, space exploration',
      socialStructures: ['Network society', 'Digital platforms', 'Global organizations', 'Virtual communities'],
      culturalValues: ['Sustainability', 'Global cooperation', 'Innovation', 'Digital inclusion', 'Environmental responsibility'],
      languageStyle: 'Concise, data-driven, with global perspective and emphasis on practical solutions'
    })
  }

  /**
   * Gets the appropriate era context for a given year
   * @param year - The historical year
   * @returns Era context for the specified year
   */
  private getEraContext(year: number): EraContext {
    // Find the closest era context
    const years = Array.from(this.eraContexts.keys()).sort((a, b) => a - b)
    let closestYear = years[0]
    
    for (const eraYear of years) {
      if (year >= eraYear) {
        closestYear = eraYear
      } else {
        break
      }
    }
    
    return this.eraContexts.get(closestYear) || this.eraContexts.get(1850)!
  }

  /**
   * Creates a prompt context from book form data
   * @param formData - Book form data
   * @returns Prompt context
   */
  createPromptContext(formData: BookFormData): PromptContext {
    const era = this.getEraContext(formData.era)
    
    return {
      era,
      subject: formData.subject,
      bookLength: formData.length,
      targetAudience: this.getTargetAudience(formData.length),
      academicLevel: this.getAcademicLevel(formData.length)
    }
  }

  /**
   * Determines target audience based on book length
   * @param length - Book length
   * @returns Target audience description
   */
  private getTargetAudience(length: 'short' | 'medium' | 'long'): string {
    switch (length) {
      case 'short':
        return 'general educated readers seeking an accessible introduction'
      case 'medium':
        return 'students, professionals, and serious readers seeking comprehensive understanding'
      case 'long':
        return 'scholars, researchers, and experts seeking in-depth analysis and detailed coverage'
      default:
        return 'general educated readers'
    }
  }

  /**
   * Determines academic level based on book length
   * @param length - Book length
   * @returns Academic level description
   */
  private getAcademicLevel(length: 'short' | 'medium' | 'long'): string {
    switch (length) {
      case 'short':
        return 'introductory to intermediate level'
      case 'medium':
        return 'intermediate to advanced level'
      case 'long':
        return 'advanced to expert level'
      default:
        return 'intermediate level'
    }
  }

  /**
   * Generates a table of contents prompt
   * @param context - Prompt context
   * @returns TOC prompt
   */
  generateTOCPrompt(context: PromptContext): TOCPrompt {
    const { era, subject, bookLength } = context
    
    const systemPrompt = `You are a distinguished ${era.name} era scholar and author, writing in the year ${context.era.timeRange.split('-')[0]}. Your expertise spans ${subject} and the broader intellectual currents of your time.

WRITING STYLE: ${era.writingStyle}
ACADEMIC APPROACH: ${era.academicApproach}
LANGUAGE STYLE: ${era.languageStyle}

Your task is to create a comprehensive table of contents for a ${bookLength} book on ${subject} that would be written during the ${era.name} era. The book should reflect the knowledge, perspectives, and writing conventions of this historical period.

Key considerations:
- Historical accuracy: Only include knowledge and perspectives available during the ${era.name} era
- Cultural context: Reflect the values, beliefs, and social structures of the time
- Academic standards: Follow the scholarly conventions and methodologies of the era
- Target audience: Write for ${context.targetAudience}
- Academic level: ${context.academicLevel}

The book should be structured as a serious academic work that would be respected by contemporary scholars.`

    const userPrompt = `Create a detailed table of contents for a ${bookLength} book titled "${subject} in the ${era.name} Era: A Comprehensive Study."

The book should:
1. Begin with an introduction that establishes the historical context and importance of ${subject} during the ${era.name} era
2. Include chapters that systematically explore different aspects of ${subject} as understood during this period
3. Reflect the ${era.name} era's approach to knowledge organization and academic presentation
4. Conclude with a synthesis that demonstrates the era's understanding of ${subject}

Please provide:
- Chapter titles that sound authentic to the ${era.name} era
- Brief descriptions (1-2 sentences) for each chapter explaining its focus and approach
- A logical progression that builds understanding systematically
- Approximately ${this.getChapterCount(bookLength)} chapters total

Focus on how ${subject} was understood, studied, and written about during the ${era.name} era, not how we understand it today.`

    return {
      systemPrompt,
      userPrompt,
      context
    }
  }

  /**
   * Generates a chapter content prompt
   * @param context - Prompt context
   * @param chapterInfo - Chapter information
   * @returns Chapter prompt
   */
  generateChapterPrompt(context: PromptContext, chapterInfo: {
    title: string
    chapterNumber: number
    totalChapters: number
    previousChapters: string[]
  }): ChapterPrompt {
    const { era, subject } = context
    
    const systemPrompt = `You are a distinguished ${era.name} era scholar writing Chapter ${chapterInfo.chapterNumber} of your comprehensive study on ${subject}. You are writing in the year ${context.era.timeRange.split('-')[0]}, and this chapter should reflect the knowledge, perspectives, and writing style of the ${era.name} era.

WRITING STYLE: ${era.writingStyle}
ACADEMIC APPROACH: ${era.academicApproach}
LANGUAGE STYLE: ${era.languageStyle}

Your chapter should:
- Be written from the perspective of a ${era.name} era scholar
- Use only knowledge and sources available during this historical period
- Reflect the cultural values and intellectual frameworks of the time
- Follow the academic conventions and writing style of the era
- Be approximately 2000-4000 words in length
- Include appropriate scholarly references and citations as they would appear in the ${era.name} era

Previous chapters in this work have covered: ${chapterInfo.previousChapters.join(', ')}

Write as if you are a respected academic of your time, addressing your peers and educated readers.`

    const userPrompt = `Write Chapter ${chapterInfo.chapterNumber}: "${chapterInfo.title}"

This chapter is part of a comprehensive ${context.bookLength} book on ${subject} in the ${era.name} era. The chapter should:

1. Begin with a clear introduction that establishes the chapter's purpose and connection to the overall work
2. Develop the main arguments and analysis systematically
3. Use examples, evidence, and sources that would be available during the ${era.name} era
4. Reflect the ${era.name} era's understanding of ${subject} and related concepts
5. Include appropriate transitions and connections to other chapters
6. Conclude with a summary that reinforces the chapter's main points

Write in the style and voice of a ${era.name} era scholar, using the knowledge, perspectives, and methodologies available during this historical period. The content should be historically accurate to what was known and believed about ${subject} during the ${era.name} era.

Target length: 2000-4000 words
Academic level: ${context.academicLevel}
Target audience: ${context.targetAudience}`

    return {
      systemPrompt,
      userPrompt,
      context,
      chapterInfo
    }
  }

  /**
   * Gets the expected chapter count for a book length
   * @param length - Book length
   * @returns Chapter count range
   */
  private getChapterCount(length: 'short' | 'medium' | 'long'): string {
    switch (length) {
      case 'short':
        return '5-8'
      case 'medium':
        return '10-15'
      case 'long':
        return '15-25'
      default:
        return '10-15'
    }
  }

  /**
   * Enhances a prompt with additional historical context
   * @param basePrompt - Base prompt
   * @param context - Prompt context
   * @returns Enhanced prompt with historical context
   */
  enhanceWithHistoricalContext(basePrompt: string, context: PromptContext): string {
    const { era } = context
    
    const historicalContext = `

HISTORICAL CONTEXT FOR ${era.name.toUpperCase()} ERA (${era.timeRange}):
- Key Characteristics: ${era.keyCharacteristics.join(', ')}
- Common Topics: ${era.commonTopics.join(', ')}
- Technological Level: ${era.technologicalLevel}
- Social Structures: ${era.socialStructures.join(', ')}
- Cultural Values: ${era.culturalValues.join(', ')}

Remember: You are writing as a ${era.name} era scholar, not a modern researcher. Your knowledge, perspectives, and methodologies should be authentic to this historical period.`

    return basePrompt + historicalContext
  }

  /**
   * Gets all available era contexts
   * @returns Array of era contexts
   */
  getAvailableEras(): EraContext[] {
    return Array.from(this.eraContexts.values())
  }

  /**
   * Gets a specific era context by year
   * @param year - Historical year
   * @returns Era context or null if not found
   */
  getEraContextByYear(year: number): EraContext | null {
    return this.getEraContext(year)
  }
}

// Export a default instance
export const promptEngineer = new PromptEngineer()
