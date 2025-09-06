import { PromptEngineer, EraContext, PromptContext } from './prompt-engineering'
import { BookFormData } from '@/types/book'

describe('PromptEngineer', () => {
  let promptEngineer: PromptEngineer

  beforeEach(() => {
    promptEngineer = new PromptEngineer()
  })

  describe('Constructor and Initialization', () => {
    it('initializes with era contexts', () => {
      expect(promptEngineer).toBeInstanceOf(PromptEngineer)
      const eras = promptEngineer.getAvailableEras()
      expect(eras).toHaveLength(5)
      expect(eras.map(e => e.name)).toContain('Renaissance')
      expect(eras.map(e => e.name)).toContain('Enlightenment')
      expect(eras.map(e => e.name)).toContain('Victorian')
      expect(eras.map(e => e.name)).toContain('Modern')
      expect(eras.map(e => e.name)).toContain('Contemporary')
    })
  })

  describe('Era Context Management', () => {
    it('gets correct era context for different years', () => {
      const renaissance = promptEngineer.getEraContextByYear(1550)
      expect(renaissance?.name).toBe('Renaissance')

      const enlightenment = promptEngineer.getEraContextByYear(1750)
      expect(enlightenment?.name).toBe('Enlightenment')

      const victorian = promptEngineer.getEraContextByYear(1850)
      expect(victorian?.name).toBe('Victorian')

      const modern = promptEngineer.getEraContextByYear(1950)
      expect(modern?.name).toBe('Modern')

      const contemporary = promptEngineer.getEraContextByYear(2050)
      expect(contemporary?.name).toBe('Contemporary')
    })

    it('handles edge cases for era selection', () => {
      const earlyRenaissance = promptEngineer.getEraContextByYear(1500)
      expect(earlyRenaissance?.name).toBe('Renaissance')

      const lateRenaissance = promptEngineer.getEraContextByYear(1599)
      expect(lateRenaissance?.name).toBe('Renaissance')

      const veryEarly = promptEngineer.getEraContextByYear(1400)
      expect(veryEarly?.name).toBe('Renaissance')

      const veryLate = promptEngineer.getEraContextByYear(2200)
      expect(veryLate?.name).toBe('Contemporary')
    })

    it('returns default era for invalid year', () => {
      const invalid = promptEngineer.getEraContextByYear(-1000)
      expect(invalid?.name).toBe('Renaissance') // Should return the earliest era
    })
  })

  describe('Prompt Context Creation', () => {
    const mockFormData: BookFormData = {
      era: 1850,
      subject: 'The Science of Steam Power',
      length: 'medium'
    }

    it('creates prompt context from form data', () => {
      const context = promptEngineer.createPromptContext(mockFormData)

      expect(context.era.name).toBe('Victorian')
      expect(context.subject).toBe('The Science of Steam Power')
      expect(context.bookLength).toBe('medium')
      expect(context.targetAudience).toContain('students, professionals')
      expect(context.academicLevel).toContain('intermediate to advanced')
    })

    it('handles different book lengths', () => {
      const shortContext = promptEngineer.createPromptContext({
        ...mockFormData,
        length: 'short'
      })
      expect(shortContext.targetAudience).toContain('general educated readers')
      expect(shortContext.academicLevel).toContain('introductory to intermediate')

      const longContext = promptEngineer.createPromptContext({
        ...mockFormData,
        length: 'long'
      })
      expect(longContext.targetAudience).toContain('scholars, researchers')
      expect(longContext.academicLevel).toContain('advanced to expert')
    })
  })

  describe('TOC Prompt Generation', () => {
    const mockContext: PromptContext = {
      era: {
        name: 'Victorian',
        timeRange: '1850-1900',
        keyCharacteristics: ['Industrial revolution', 'Scientific advancement'],
        writingStyle: 'Comprehensive, detailed, with moral undertones',
        academicApproach: 'Comprehensive documentation, systematic analysis',
        commonTopics: ['Industrial development', 'Technology'],
        technologicalLevel: 'Steam power, railways, telegraph',
        socialStructures: ['Industrial capitalism', 'Professional societies'],
        culturalValues: ['Progress and improvement', 'Moral responsibility'],
        languageStyle: 'Comprehensive, detailed, with moral authority',
        historicalEvents: ['Great Exhibition (1851)', 'Crimean War (1853-1856)', 'American Civil War (1861-1865)'],
        keyFigures: ['Queen Victoria', 'Charles Darwin', 'Karl Marx', 'Florence Nightingale'],
        scientificKnowledge: ['Theory of evolution', 'Germ theory', 'Periodic table'],
        culturalMovements: ['Realism', 'Naturalism', 'Aestheticism'],
        philosophicalTrends: ['Utilitarianism', 'Positivism', 'Pragmatism'],
        economicSystems: ['Industrial capitalism', 'Free trade', 'Gold standard'],
        religiousContext: ['Evangelicalism', 'Broad Church', 'Nonconformism'],
        educationalInstitutions: ['Public schools', 'Universities', 'Mechanics institutes'],
        communicationMethods: ['Telegraph', 'Railway post', 'Newspapers'],
        artisticMovements: ['Victorian art', 'Pre-Raphaelites', 'Arts and Crafts'],
        politicalSystems: ['Constitutional monarchy', 'Parliamentary democracy'],
        genderRoles: ['Separate spheres', 'Angel in the house', 'New Woman'],
        classStructures: ['Upper class', 'Middle class', 'Working class'],
        internationalRelations: ['British Empire', 'Balance of power'],
        dailyLife: ['Industrial work', 'Urban living', 'Railway travel'],
        terminology: ['Progress', 'Improvement', 'Respectability'],
        citationStyle: 'Footnotes, bibliographies, statistical tables',
        measurementSystems: ['Imperial system', 'Metric adoption'],
        currencySystems: ['Gold standard', 'Pound sterling'],
        legalFrameworks: ['Common law', 'Statute law'],
        medicalKnowledge: ['Germ theory', 'Antiseptic surgery']
      },
      subject: 'The Science of Steam Power',
      bookLength: 'medium',
      targetAudience: 'students, professionals, and serious readers',
      academicLevel: 'intermediate to advanced level'
    }

    it('generates TOC prompt with correct structure', () => {
      const tocPrompt = promptEngineer.generateTOCPrompt(mockContext)

      expect(tocPrompt).toHaveProperty('systemPrompt')
      expect(tocPrompt).toHaveProperty('userPrompt')
      expect(tocPrompt).toHaveProperty('context')
      expect(tocPrompt.context).toEqual(mockContext)
    })

    it('includes era-specific information in system prompt', () => {
      const tocPrompt = promptEngineer.generateTOCPrompt(mockContext)

      expect(tocPrompt.systemPrompt).toContain('Victorian era scholar')
      expect(tocPrompt.systemPrompt).toContain('1850')
      expect(tocPrompt.systemPrompt).toContain('Comprehensive, detailed, with moral undertones')
      expect(tocPrompt.systemPrompt).toContain('The Science of Steam Power')
    })

    it('includes subject and length in user prompt', () => {
      const tocPrompt = promptEngineer.generateTOCPrompt(mockContext)

      expect(tocPrompt.userPrompt).toContain('The Science of Steam Power in the Victorian Era')
      expect(tocPrompt.userPrompt).toContain('medium book')
      expect(tocPrompt.userPrompt).toContain('10-15 chapters')
    })

    it('emphasizes historical accuracy', () => {
      const tocPrompt = promptEngineer.generateTOCPrompt(mockContext)

      expect(tocPrompt.userPrompt).toContain('authentic to the Victorian era')
      expect(tocPrompt.userPrompt).toContain('as understood during this period')
      expect(tocPrompt.userPrompt).toContain('not how we understand it today')
    })
  })

  describe('Chapter Prompt Generation', () => {
    const mockContext: PromptContext = {
      era: {
        name: 'Renaissance',
        timeRange: '1500-1600',
        keyCharacteristics: ['Humanism and classical revival'],
        writingStyle: 'Formal, scholarly, with classical references',
        academicApproach: 'Systematic analysis with emphasis on classical sources',
        commonTopics: ['Classical studies', 'Natural philosophy'],
        technologicalLevel: 'Early printing press, basic scientific instruments',
        socialStructures: ['Feudal remnants', 'Rising merchant class'],
        culturalValues: ['Individual achievement', 'Classical learning'],
        languageStyle: 'Elevated, formal, with classical allusions',
        historicalEvents: ['Fall of Constantinople (1453)', 'Discovery of the New World (1492)', 'Protestant Reformation begins (1517)'],
        keyFigures: ['Leonardo da Vinci', 'Michelangelo', 'Raphael', 'Erasmus'],
        scientificKnowledge: ['Geocentric model of universe', 'Four humors theory', 'Alchemy and early chemistry'],
        culturalMovements: ['Humanism', 'Classical revival', 'Renaissance art'],
        philosophicalTrends: ['Neoplatonism', 'Aristotelianism', 'Stoicism revival'],
        economicSystems: ['Mercantilism', 'Banking development', 'Trade expansion'],
        religiousContext: ['Catholic Church dominance', 'Protestant Reformation', 'Religious wars'],
        educationalInstitutions: ['Universities', 'Humanist schools', 'Court academies'],
        communicationMethods: ['Handwritten manuscripts', 'Early printing', 'Personal letters'],
        artisticMovements: ['Renaissance art', 'Classical revival', 'Perspective technique'],
        politicalSystems: ['City-states', 'Monarchies', 'Papal states'],
        genderRoles: ['Patriarchal society', 'Limited female education', 'Court ladies'],
        classStructures: ['Nobility', 'Clergy', 'Merchants'],
        internationalRelations: ['Italian city-states', 'Habsburg Empire', 'Ottoman expansion'],
        dailyLife: ['Court life', 'Urban development', 'Rural traditions'],
        terminology: ['Virtù', 'Fortuna', 'Humanitas'],
        citationStyle: 'Classical references, manuscript citations',
        measurementSystems: ['Roman measurements', 'Local standards'],
        currencySystems: ['Florins', 'Ducats', 'Guilders'],
        legalFrameworks: ['Roman law', 'Canon law'],
        medicalKnowledge: ['Four humors', 'Galenic medicine']
      },
      subject: 'The Art of Perspective',
      bookLength: 'short',
      targetAudience: 'general educated readers',
      academicLevel: 'introductory to intermediate level'
    }

    const chapterInfo = {
      title: 'The Mathematical Foundations of Perspective',
      chapterNumber: 3,
      totalChapters: 8,
      previousChapters: ['Introduction to Visual Arts', 'Classical Proportions']
    }

    it('generates chapter prompt with correct structure', () => {
      const chapterPrompt = promptEngineer.generateChapterPrompt(mockContext, chapterInfo)

      expect(chapterPrompt).toHaveProperty('systemPrompt')
      expect(chapterPrompt).toHaveProperty('userPrompt')
      expect(chapterPrompt).toHaveProperty('context')
      expect(chapterPrompt).toHaveProperty('chapterInfo')
      expect(chapterPrompt.chapterInfo).toEqual(chapterInfo)
    })

    it('includes chapter-specific information', () => {
      const chapterPrompt = promptEngineer.generateChapterPrompt(mockContext, chapterInfo)

      expect(chapterPrompt.systemPrompt).toContain('Chapter 3')
      expect(chapterPrompt.userPrompt).toContain('Write Chapter 3: "The Mathematical Foundations of Perspective"')
      expect(chapterPrompt.userPrompt).toContain('The Mathematical Foundations of Perspective')
    })

    it('includes previous chapters context', () => {
      const chapterPrompt = promptEngineer.generateChapterPrompt(mockContext, chapterInfo)

      expect(chapterPrompt.systemPrompt).toContain('Introduction to Visual Arts, Classical Proportions')
    })

    it('includes era-specific writing instructions', () => {
      const chapterPrompt = promptEngineer.generateChapterPrompt(mockContext, chapterInfo)

      expect(chapterPrompt.systemPrompt).toContain('Renaissance era scholar')
      expect(chapterPrompt.systemPrompt).toContain('1500')
      expect(chapterPrompt.systemPrompt).toContain('classical references')
    })

    it('specifies target length and audience', () => {
      const chapterPrompt = promptEngineer.generateChapterPrompt(mockContext, chapterInfo)

      expect(chapterPrompt.userPrompt).toContain('2000-4000 words')
      expect(chapterPrompt.userPrompt).toContain('general educated readers')
      expect(chapterPrompt.userPrompt).toContain('introductory to intermediate level')
    })
  })

  describe('Historical Context Enhancement', () => {
    const mockContext: PromptContext = {
      era: {
        name: 'Enlightenment',
        timeRange: '1700-1800',
        keyCharacteristics: ['Rationalism and scientific method'],
        writingStyle: 'Clear, logical, systematic',
        academicApproach: 'Empirical analysis, systematic classification',
        commonTopics: ['Natural philosophy', 'Political theory'],
        technologicalLevel: 'Improved scientific instruments',
        socialStructures: ['Emerging middle class', 'Academic societies'],
        culturalValues: ['Reason and logic', 'Progress and improvement'],
        languageStyle: 'Clear, precise, analytical'
      },
      subject: 'The Principles of Natural Philosophy',
      bookLength: 'long',
      targetAudience: 'scholars, researchers, and experts',
      academicLevel: 'advanced to expert level'
    }

    it('enhances prompt with historical context', () => {
      const basePrompt = 'Write about natural philosophy.'
      const enhanced = promptEngineer.enhanceWithHistoricalContext(basePrompt, mockContext)

      expect(enhanced).toContain('HISTORICAL CONTEXT FOR ENLIGHTENMENT ERA')
      expect(enhanced).toContain('Rationalism and scientific method')
      expect(enhanced).toContain('Natural philosophy, Political theory')
      expect(enhanced).toContain('Reason and logic, Progress and improvement')
    })

    it('includes era-specific reminder', () => {
      const basePrompt = 'Write about natural philosophy.'
      const enhanced = promptEngineer.enhanceWithHistoricalContext(basePrompt, mockContext)

      expect(enhanced).toContain('You are writing as a Enlightenment era scholar')
      expect(enhanced).toContain('not a modern researcher')
      expect(enhanced).toContain('authentic to this historical period')
    })
  })

  describe('Era Context Data', () => {
    it('has comprehensive Renaissance context', () => {
      const renaissance = promptEngineer.getEraContextByYear(1550)
      expect(renaissance?.keyCharacteristics).toContain('Humanism and classical revival')
      expect(renaissance?.writingStyle).toContain('classical references and Latin phrases')
      expect(renaissance?.commonTopics).toContain('Classical studies')
      expect(renaissance?.technologicalLevel).toContain('Early printing press')
    })

    it('has comprehensive Victorian context', () => {
      const victorian = promptEngineer.getEraContextByYear(1850)
      expect(victorian?.keyCharacteristics).toContain('Industrial revolution')
      expect(victorian?.writingStyle).toContain('moral undertones')
      expect(victorian?.commonTopics).toContain('Industrial development')
      expect(victorian?.technologicalLevel).toContain('Steam power, railways')
    })

    it('has comprehensive Contemporary context', () => {
      const contemporary = promptEngineer.getEraContextByYear(2050)
      expect(contemporary?.keyCharacteristics).toContain('Digital revolution')
      expect(contemporary?.writingStyle).toContain('data-driven')
      expect(contemporary?.commonTopics).toContain('Digital technology')
      expect(contemporary?.technologicalLevel).toContain('Internet, mobile devices')
    })
  })

  describe('Chapter Count Logic', () => {
    it('returns correct chapter counts for different lengths', () => {
      // Test through TOC prompt generation
      const shortContext = promptEngineer.createPromptContext({
        era: 1850,
        subject: 'Test',
        length: 'short'
      })
      const shortTOC = promptEngineer.generateTOCPrompt(shortContext)
      expect(shortTOC.userPrompt).toContain('5-8 chapters')

      const mediumContext = promptEngineer.createPromptContext({
        era: 1850,
        subject: 'Test',
        length: 'medium'
      })
      const mediumTOC = promptEngineer.generateTOCPrompt(mediumContext)
      expect(mediumTOC.userPrompt).toContain('10-15 chapters')

      const longContext = promptEngineer.createPromptContext({
        era: 1850,
        subject: 'Test',
        length: 'long'
      })
      const longTOC = promptEngineer.generateTOCPrompt(longContext)
      expect(longTOC.userPrompt).toContain('15-25 chapters')
    })
  })

  describe('Error Handling', () => {
    it('handles invalid form data gracefully', () => {
      const invalidFormData = {
        era: 1850,
        subject: '',
        length: 'medium' as const
      }

      const context = promptEngineer.createPromptContext(invalidFormData)
      expect(context.subject).toBe('')
      expect(context.era.name).toBe('Victorian')
    })

    it('handles extreme year values', () => {
      const veryOld = promptEngineer.getEraContextByYear(1000)
      expect(veryOld?.name).toBe('Renaissance')

      const veryNew = promptEngineer.getEraContextByYear(3000)
      expect(veryNew?.name).toBe('Contemporary')
    })
  })
})
