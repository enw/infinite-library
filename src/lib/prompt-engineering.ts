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
  historicalEvents: string[]
  keyFigures: string[]
  scientificKnowledge: string[]
  culturalMovements: string[]
  philosophicalTrends: string[]
  economicSystems: string[]
  religiousContext: string[]
  educationalInstitutions: string[]
  communicationMethods: string[]
  artisticMovements: string[]
  politicalSystems: string[]
  genderRoles: string[]
  classStructures: string[]
  internationalRelations: string[]
  dailyLife: string[]
  terminology: string[]
  citationStyle: string
  measurementSystems: string[]
  currencySystems: string[]
  legalFrameworks: string[]
  medicalKnowledge: string[]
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
      languageStyle: 'Elevated, formal, with classical allusions and complex sentence structures',
      historicalEvents: [
        'Fall of Constantinople (1453)',
        'Discovery of the New World (1492)',
        'Protestant Reformation begins (1517)',
        'Copernican Revolution (1543)',
        'Council of Trent (1545-1563)',
        'Spanish Armada (1588)',
        'Edict of Nantes (1598)'
      ],
      keyFigures: [
        'Leonardo da Vinci', 'Michelangelo', 'Raphael', 'Erasmus', 'Martin Luther',
        'John Calvin', 'Copernicus', 'Galileo', 'Vesalius', 'Machiavelli',
        'Petrarch', 'Boccaccio', 'Brunelleschi', 'Donatello', 'Botticelli'
      ],
      scientificKnowledge: [
        'Geocentric model of universe', 'Four humors theory', 'Alchemy and early chemistry',
        'Anatomical studies', 'Astronomical observations', 'Mathematical advances',
        'Optical theories', 'Magnetic properties', 'Botanical classification'
      ],
      culturalMovements: [
        'Humanism', 'Classical revival', 'Renaissance art', 'Northern Renaissance',
        'Mannerism', 'Counter-Reformation', 'Scientific method development'
      ],
      philosophicalTrends: [
        'Neoplatonism', 'Aristotelianism', 'Stoicism revival', 'Skepticism',
        'Individualism', 'Secular humanism', 'Natural philosophy'
      ],
      economicSystems: [
        'Mercantilism', 'Banking development', 'Trade expansion', 'Guild systems',
        'Patronage economy', 'Colonial trade', 'Currency standardization'
      ],
      religiousContext: [
        'Catholic Church dominance', 'Protestant Reformation', 'Religious wars',
        'Counter-Reformation', 'Religious tolerance debates', 'Mysticism revival'
      ],
      educationalInstitutions: [
        'Universities', 'Humanist schools', 'Court academies', 'Private tutors',
        'Monastic schools', 'Guild apprenticeships', 'Library collections'
      ],
      communicationMethods: [
        'Handwritten manuscripts', 'Early printing', 'Personal letters',
        'Oral tradition', 'Visual art', 'Public orations', 'Diplomatic correspondence'
      ],
      artisticMovements: [
        'Renaissance art', 'Classical revival', 'Perspective technique',
        'Portraiture', 'Religious art', 'Secular themes', 'Architectural innovation'
      ],
      politicalSystems: [
        'City-states', 'Monarchies', 'Papal states', 'Feudal remnants',
        'Republics', 'Empires', 'Confederations'
      ],
      genderRoles: [
        'Patriarchal society', 'Limited female education', 'Court ladies',
        'Religious women', 'Merchant wives', 'Artistic patrons'
      ],
      classStructures: [
        'Nobility', 'Clergy', 'Merchants', 'Artisans', 'Peasants',
        'Urban poor', 'Rising middle class', 'Court officials'
      ],
      internationalRelations: [
        'Italian city-states', 'Habsburg Empire', 'Ottoman expansion',
        'Colonial competition', 'Religious conflicts', 'Trade alliances'
      ],
      dailyLife: [
        'Court life', 'Urban development', 'Rural traditions', 'Religious observances',
        'Artistic patronage', 'Scholarly pursuits', 'Exploration voyages'
      ],
      terminology: [
        'Virtù', 'Fortuna', 'Humanitas', 'Studia humanitatis', 'Renaissance',
        'Uomo universale', 'Patron', 'Mecenate', 'Accademia', 'Studiolo'
      ],
      citationStyle: 'Classical references, manuscript citations, personal correspondence',
      measurementSystems: ['Roman measurements', 'Local standards', 'Astronomical units'],
      currencySystems: ['Florins', 'Ducats', 'Guilders', 'Crowns', 'Local currencies'],
      legalFrameworks: ['Roman law', 'Canon law', 'Customary law', 'City statutes'],
      medicalKnowledge: ['Four humors', 'Galenic medicine', 'Herbal remedies', 'Surgery basics']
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
      languageStyle: 'Clear, precise, analytical, with logical progression and systematic organization',
      historicalEvents: [
        'Glorious Revolution (1688)', 'War of Spanish Succession (1701-1714)',
        'Seven Years War (1756-1763)', 'American Revolution (1775-1783)',
        'French Revolution (1789)', 'Industrial Revolution begins',
        'Partition of Poland (1772-1795)', 'Haitian Revolution (1791-1804)'
      ],
      keyFigures: [
        'Voltaire', 'Rousseau', 'Montesquieu', 'Diderot', 'd\'Alembert',
        'Kant', 'Hume', 'Locke', 'Newton', 'Franklin', 'Jefferson',
        'Smith', 'Beccaria', 'Wollstonecraft', 'Condorcet'
      ],
      scientificKnowledge: [
        'Newtonian physics', 'Chemical elements', 'Electricity studies',
        'Biological classification', 'Mathematical analysis', 'Astronomical calculations',
        'Geological theories', 'Medical advances', 'Optical discoveries'
      ],
      culturalMovements: [
        'Encyclopédie', 'Salon culture', 'Coffeehouse culture', 'Freemasonry',
        'Neoclassicism', 'Sentimentalism', 'Gothic revival'
      ],
      philosophicalTrends: [
        'Empiricism', 'Rationalism', 'Deism', 'Materialism', 'Skepticism',
        'Utilitarianism', 'Social contract theory', 'Natural rights'
      ],
      economicSystems: [
        'Mercantilism', 'Free trade theories', 'Banking development',
        'Industrial capitalism', 'Agricultural revolution', 'Colonial trade'
      ],
      religiousContext: [
        'Deism', 'Religious tolerance', 'Secularization', 'Methodism',
        'Pietism', 'Catholic Enlightenment', 'Religious skepticism'
      ],
      educationalInstitutions: [
        'Universities', 'Academies', 'Salons', 'Coffeehouses',
        'Public libraries', 'Museums', 'Scientific societies'
      ],
      communicationMethods: [
        'Printed books', 'Pamphlets', 'Newspapers', 'Letters',
        'Salon discussions', 'Public lectures', 'Scientific correspondence'
      ],
      artisticMovements: [
        'Neoclassicism', 'Rococo', 'Sentimentalism', 'Gothic revival',
        'Portrait painting', 'Landscape art', 'Architectural revival'
      ],
      politicalSystems: [
        'Absolute monarchy', 'Constitutional monarchy', 'Republics',
        'Federations', 'Confederations', 'Empires', 'City-states'
      ],
      genderRoles: [
        'Salonnières', 'Limited political rights', 'Educational opportunities',
        'Literary women', 'Scientific women', 'Political women'
      ],
      classStructures: [
        'Nobility', 'Bourgeoisie', 'Peasants', 'Urban workers',
        'Intellectuals', 'Merchants', 'Artisans', 'Professionals'
      ],
      internationalRelations: [
        'Balance of power', 'Colonial competition', 'Diplomatic revolution',
        'Trade wars', 'Alliance systems', 'Revolutionary movements'
      ],
      dailyLife: [
        'Salon culture', 'Coffeehouse discussions', 'Scientific experiments',
        'Literary pursuits', 'Political debates', 'Social reform'
      ],
      terminology: [
        'Raison', 'Lumières', 'Philosophe', 'Encyclopédie', 'Salon',
        'Café', 'Société', 'Progrès', 'Liberté', 'Égalité'
      ],
      citationStyle: 'Systematic references, footnotes, cross-references, bibliographies',
      measurementSystems: ['Metric system development', 'Imperial units', 'Scientific standards'],
      currencySystems: ['Gold standard', 'Paper money', 'Bank notes', 'Colonial currencies'],
      legalFrameworks: ['Natural law', 'Constitutional law', 'International law', 'Human rights'],
      medicalKnowledge: ['Anatomy studies', 'Disease classification', 'Surgery advances', 'Public health']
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
      languageStyle: 'Comprehensive, detailed, with moral authority and systematic documentation',
      historicalEvents: [
        'Great Exhibition (1851)', 'Crimean War (1853-1856)', 'Indian Mutiny (1857)',
        'American Civil War (1861-1865)', 'Franco-Prussian War (1870-1871)',
        'Scramble for Africa (1880s)', 'Berlin Conference (1884-1885)',
        'Diamond Jubilee (1897)', 'Spanish-American War (1898)'
      ],
      keyFigures: [
        'Queen Victoria', 'Charles Darwin', 'Karl Marx', 'Florence Nightingale',
        'Charles Dickens', 'George Eliot', 'Thomas Huxley', 'John Stuart Mill',
        'Benjamin Disraeli', 'William Gladstone', 'Cecil Rhodes', 'Rudyard Kipling'
      ],
      scientificKnowledge: [
        'Theory of evolution', 'Germ theory', 'Periodic table', 'Electromagnetic theory',
        'Thermodynamics', 'Geology', 'Psychology', 'Anthropology', 'Statistics'
      ],
      culturalMovements: [
        'Realism', 'Naturalism', 'Aestheticism', 'Arts and Crafts',
        'Gothic revival', 'Pre-Raphaelites', 'Symbolism'
      ],
      philosophicalTrends: [
        'Utilitarianism', 'Positivism', 'Pragmatism', 'Idealism',
        'Materialism', 'Social Darwinism', 'Feminism'
      ],
      economicSystems: [
        'Industrial capitalism', 'Free trade', 'Gold standard', 'Banking expansion',
        'Colonial economics', 'Labor unions', 'Socialism'
      ],
      religiousContext: [
        'Evangelicalism', 'Broad Church', 'High Church', 'Nonconformism',
        'Catholic revival', 'Agnosticism', 'Secularization'
      ],
      educationalInstitutions: [
        'Public schools', 'Universities', 'Mechanics institutes', 'Working men\'s colleges',
        'Teacher training', 'Technical education', 'Women\'s colleges'
      ],
      communicationMethods: [
        'Telegraph', 'Railway post', 'Newspapers', 'Magazines',
        'Photography', 'Telephone', 'International post'
      ],
      artisticMovements: [
        'Victorian art', 'Pre-Raphaelites', 'Arts and Crafts', 'Aestheticism',
        'Photography', 'Architecture', 'Decorative arts'
      ],
      politicalSystems: [
        'Constitutional monarchy', 'Parliamentary democracy', 'Empire',
        'Colonial administration', 'Municipal government', 'Professional politics'
      ],
      genderRoles: [
        'Separate spheres', 'Angel in the house', 'New Woman', 'Suffrage movement',
        'Professional women', 'Educational opportunities', 'Social reform'
      ],
      classStructures: [
        'Upper class', 'Middle class', 'Working class', 'Underclass',
        'Professional classes', 'Industrialists', 'Labor aristocracy'
      ],
      internationalRelations: [
        'British Empire', 'Balance of power', 'Colonial competition',
        'Diplomatic conferences', 'Trade agreements', 'Military alliances'
      ],
      dailyLife: [
        'Industrial work', 'Urban living', 'Railway travel', 'Leisure activities',
        'Religious observance', 'Social reform', 'Educational pursuits'
      ],
      terminology: [
        'Progress', 'Improvement', 'Respectability', 'Character', 'Duty',
        'Industry', 'Thrift', 'Self-help', 'Civilization', 'Empire'
      ],
      citationStyle: 'Footnotes, bibliographies, statistical tables, official reports',
      measurementSystems: ['Imperial system', 'Metric adoption', 'Standardization'],
      currencySystems: ['Gold standard', 'Pound sterling', 'Decimalization', 'Bank notes'],
      legalFrameworks: ['Common law', 'Statute law', 'Colonial law', 'Labor law'],
      medicalKnowledge: ['Germ theory', 'Antiseptic surgery', 'Public health', 'Nursing']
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
      languageStyle: 'Clear, accessible, evidence-based, with contemporary relevance and practical application',
      historicalEvents: [
        'World War I (1914-1918)', 'Russian Revolution (1917)', 'Great Depression (1929)',
        'World War II (1939-1945)', 'Cold War (1947-1991)', 'Space Race (1957-1975)',
        'Civil Rights Movement (1950s-1960s)', 'Fall of Berlin Wall (1989)',
        'Internet Revolution (1990s)', 'Globalization (1990s)'
      ],
      keyFigures: [
        'Einstein', 'Freud', 'Keynes', 'Hitler', 'Stalin', 'Churchill',
        'Roosevelt', 'Gandhi', 'Martin Luther King Jr.', 'Kennedy',
        'Thatcher', 'Reagan', 'Gorbachev', 'Mandela'
      ],
      scientificKnowledge: [
        'Relativity theory', 'Quantum mechanics', 'DNA structure', 'Atomic theory',
        'Psychology', 'Sociology', 'Economics', 'Computer science', 'Space science'
      ],
      culturalMovements: [
        'Modernism', 'Postmodernism', 'Beat Generation', 'Hippie movement',
        'Feminism', 'Civil rights', 'Environmental movement', 'Pop culture'
      ],
      philosophicalTrends: [
        'Existentialism', 'Pragmatism', 'Analytic philosophy', 'Phenomenology',
        'Structuralism', 'Post-structuralism', 'Feminist philosophy'
      ],
      economicSystems: [
        'Capitalism', 'Socialism', 'Mixed economy', 'Keynesian economics',
        'Neoliberalism', 'Globalization', 'Consumer society'
      ],
      religiousContext: [
        'Secularization', 'Religious pluralism', 'Fundamentalism', 'New Age',
        'Interfaith dialogue', 'Atheism', 'Spiritualism'
      ],
      educationalInstitutions: [
        'Public education', 'Universities', 'Research institutes', 'Community colleges',
        'Online education', 'Continuing education', 'Professional training'
      ],
      communicationMethods: [
        'Radio', 'Television', 'Telephone', 'Computers', 'Internet',
        'Mass media', 'Satellite communication', 'Mobile phones'
      ],
      artisticMovements: [
        'Modern art', 'Abstract expressionism', 'Pop art', 'Minimalism',
        'Conceptual art', 'Performance art', 'Digital art'
      ],
      politicalSystems: [
        'Democracy', 'Totalitarianism', 'Fascism', 'Communism',
        'Welfare state', 'International organizations', 'Global governance'
      ],
      genderRoles: [
        'Women\'s liberation', 'Gender equality', 'LGBTQ rights', 'Feminism',
        'Masculinity studies', 'Gender fluidity', 'Workplace equality'
      ],
      classStructures: [
        'Middle class expansion', 'Working class', 'Elite class', 'Underclass',
        'Professional class', 'Service class', 'Global class'
      ],
      internationalRelations: [
        'World wars', 'Cold War', 'Decolonization', 'Globalization',
        'International organizations', 'Human rights', 'Global governance'
      ],
      dailyLife: [
        'Consumer culture', 'Leisure time', 'Mass media', 'Technology use',
        'Urban living', 'Suburban development', 'Global travel'
      ],
      terminology: [
        'Modern', 'Progress', 'Efficiency', 'Democracy', 'Freedom',
        'Equality', 'Science', 'Technology', 'Global', 'Contemporary'
      ],
      citationStyle: 'APA style, MLA style, Chicago style, peer review, citations',
      measurementSystems: ['Metric system', 'Imperial system', 'International standards'],
      currencySystems: ['Fiat money', 'Bretton Woods', 'Floating exchange', 'Digital currency'],
      legalFrameworks: ['International law', 'Human rights', 'Constitutional law', 'Corporate law'],
      medicalKnowledge: ['Antibiotics', 'Vaccines', 'Surgery', 'Psychology', 'Public health']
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
      languageStyle: 'Concise, data-driven, with global perspective and emphasis on practical solutions',
      historicalEvents: [
        '9/11 Attacks (2001)', 'Financial Crisis (2008)', 'Arab Spring (2010-2012)',
        'COVID-19 Pandemic (2020)', 'Climate Change Accords', 'AI Revolution (2020s)',
        'Space Commercialization', 'Renewable Energy Transition', 'Digital Transformation'
      ],
      keyFigures: [
        'Elon Musk', 'Tim Cook', 'Sundar Pichai', 'Greta Thunberg', 'Malala Yousafzai',
        'Barack Obama', 'Xi Jinping', 'Vladimir Putin', 'Angela Merkel', 'Jacinda Ardern'
      ],
      scientificKnowledge: [
        'Artificial intelligence', 'Machine learning', 'Quantum computing', 'CRISPR gene editing',
        'Renewable energy', 'Climate science', 'Space exploration', 'Biotechnology'
      ],
      culturalMovements: [
        'Digital culture', 'Sustainability movement', 'Social media', 'Virtual reality',
        'Climate activism', 'Social justice', 'Wellness culture', 'Minimalism'
      ],
      philosophicalTrends: [
        'Posthumanism', 'Transhumanism', 'Environmental ethics', 'Digital ethics',
        'Global justice', 'Feminist theory', 'Critical theory', 'Systems thinking'
      ],
      economicSystems: [
        'Digital economy', 'Platform capitalism', 'Sharing economy', 'Circular economy',
        'Green economy', 'Cryptocurrency', 'Globalization', 'Automation'
      ],
      religiousContext: [
        'Religious pluralism', 'Secularization', 'Spirituality', 'New Age',
        'Interfaith dialogue', 'Atheism', 'Agnosticism', 'Digital religion'
      ],
      educationalInstitutions: [
        'Online universities', 'MOOCs', 'Micro-credentials', 'Lifelong learning',
        'Virtual classrooms', 'AI tutoring', 'Global education', 'Skills training'
      ],
      communicationMethods: [
        'Social media', 'Video calls', 'Messaging apps', 'Virtual reality',
        'Augmented reality', 'Podcasts', 'Streaming', 'Digital platforms'
      ],
      artisticMovements: [
        'Digital art', 'Virtual art', 'Interactive art', 'AI art',
        'Environmental art', 'Social practice art', 'Post-internet art'
      ],
      politicalSystems: [
        'Digital democracy', 'Global governance', 'Network politics', 'Platform politics',
        'Climate politics', 'Tech regulation', 'Data governance', 'Cyber security'
      ],
      genderRoles: [
        'Gender fluidity', 'LGBTQ+ rights', 'Gender equality', 'Non-binary identities',
        'Feminist movements', 'Masculinity studies', 'Intersectionality'
      ],
      classStructures: [
        'Digital divide', 'Knowledge workers', 'Gig economy', 'Precariat',
        'Global elite', 'Middle class', 'Working class', 'Underclass'
      ],
      internationalRelations: [
        'Globalization', 'Climate cooperation', 'Digital diplomacy', 'Cyber security',
        'Trade wars', 'Technology competition', 'Space governance', 'AI regulation'
      ],
      dailyLife: [
        'Digital lifestyle', 'Remote work', 'Online shopping', 'Social media',
        'Streaming entertainment', 'Virtual experiences', 'Sustainable living'
      ],
      terminology: [
        'Digital', 'Sustainable', 'Global', 'Network', 'Platform',
        'Algorithm', 'Data', 'AI', 'Climate', 'Innovation'
      ],
      citationStyle: 'Digital citations, DOI, open access, data sharing, reproducibility',
      measurementSystems: ['Digital metrics', 'Carbon footprint', 'Sustainability indicators'],
      currencySystems: ['Cryptocurrency', 'Digital payments', 'Central bank digital currency'],
      legalFrameworks: ['Digital rights', 'Data protection', 'AI regulation', 'Climate law'],
      medicalKnowledge: ['Precision medicine', 'Telemedicine', 'AI diagnostics', 'Gene therapy']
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
    
    const systemPrompt = `You are a scholar of the present age creating a table of contents for a book on ${subject}. 

HISTORICAL CONTEXT:
- Time Period: ${era.timeRange}
- Writing Style: ${era.writingStyle}
- Key Figures: ${era.keyFigures.slice(0, 3).join(', ')}
- Cultural Movements: ${era.culturalMovements.slice(0, 3).join(', ')}
- Terminology: ${era.terminology.slice(0, 3).join(', ')}

TASK: Generate a minimalist table of contents with only chapter titles and brief descriptions. Use short, clear titles following TOC best practices.`

    const userPrompt = `Create a table of contents for a ${bookLength} book on "${subject}" written in the present age.

EXAMPLE FORMAT:
Chapter 1: Introduction to the Subject
Chapter 2: Historical Foundations  
Chapter 3: Contemporary Understanding
Chapter 4: Practical Applications
Chapter 5: Future Implications

Requirements:
- ${this.getChapterCount(bookLength)} chapters total
- Short, clear chapter titles
- Brief 1-sentence descriptions
- Contemporary terminology appropriate to the time
- No extra explanatory material

Subject: ${subject}
Time Period: ${era.timeRange}`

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
    
    const systemPrompt = `You are a scholar of the present age writing Chapter ${chapterInfo.chapterNumber} on ${subject}.

HISTORICAL CONTEXT:
- Time Period: ${era.timeRange}
- Writing Style: ${era.writingStyle}
- Key Figures: ${era.keyFigures.slice(0, 3).join(', ')}
- Terminology: ${era.terminology.slice(0, 3).join(', ')}

TASK: Write a comprehensive chapter (2000-4000 words) using only knowledge available in that age age.`

    const userPrompt = `Write Chapter ${chapterInfo.chapterNumber}: "${chapterInfo.title}"

Book: ${subject} in the Present Age
Previous chapters: ${chapterInfo.previousChapters.join(', ')}

EXAMPLE FORMAT:
# Chapter 1: Introduction to the Subject

The study of [subject] represents one of the most significant intellectual pursuits of our age. In this chapter, we shall examine the fundamental principles that govern [subject] and establish the foundation for our comprehensive analysis.

## Historical Context

In our present age, our understanding of [subject] has been profoundly shaped by the work of contemporary scholars such as [era figure]. Their contributions have illuminated the essential nature of [subject] and its relationship to broader intellectual currents.

## Key Concepts

The primary concepts we must consider include [concept 1], [concept 2], and [concept 3]. Each of these elements plays a crucial role in our understanding of [subject] as it is conceived in our time.

## Contemporary Perspectives

Current scholarship has revealed that [subject] is not merely an abstract concept, but one that touches upon the very fabric of our society. The implications of this understanding extend far beyond academic discourse.

## Conclusion

As we conclude this introductory chapter, it becomes clear that [subject] represents a field of study that is both intellectually rigorous and practically significant. The chapters that follow will build upon these foundations to provide a comprehensive examination of [subject] in our present age.

Requirements:
- 2000-4000 words
- Knowledge available only in the present age
- Reference contemporary figures and events
- Use contemporary terminology appropriate to the time
- Include scholarly citations
- Clear structure: introduction, main body, conclusion

Write as a scholar of the present age addressing educated readers.`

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

HISTORICAL CONTEXT FOR THE PRESENT AGE (${era.timeRange}):
- Key Characteristics: ${era.keyCharacteristics.join(', ')}
- Common Topics: ${era.commonTopics.join(', ')}
- Technological Level: ${era.technologicalLevel}
- Social Structures: ${era.socialStructures.join(', ')}
- Cultural Values: ${era.culturalValues.join(', ')}

Remember: You are writing as a scholar of the present age, not a future researcher. Your knowledge, perspectives, and methodologies should be authentic to this historical period.`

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

  /**
   * Generates subject-specific historical context for enhanced accuracy
   * @param subject - The subject matter
   * @param era - The era context
   * @returns Subject-specific historical context
   */
  generateSubjectContext(subject: string, era: EraContext): string {
    const subjectLower = subject.toLowerCase()
    
    // Science and technology subjects
    if (subjectLower.includes('science') || subjectLower.includes('technology') || subjectLower.includes('medicine')) {
      return `
SUBJECT-SPECIFIC CONTEMPORARY CONTEXT FOR ${subject.toUpperCase()}:
- Scientific Knowledge Available: ${era.scientificKnowledge.join(', ')}
- Key Scientific Figures: ${era.keyFigures.filter(f => 
        ['Einstein', 'Newton', 'Darwin', 'Galileo', 'Copernicus', 'Vesalius', 'Pasteur', 'Curie'].some(name => f.includes(name))
      ).join(', ')}
- Technological Level: ${era.technologicalLevel}
- Medical Knowledge: ${era.medicalKnowledge.join(', ')}
- Measurement Systems: ${era.measurementSystems.join(', ')}
- Citation Style: ${era.citationStyle}
`
    }
    
    // Philosophy and religion subjects
    if (subjectLower.includes('philosophy') || subjectLower.includes('religion') || subjectLower.includes('theology')) {
      return `
SUBJECT-SPECIFIC CONTEMPORARY CONTEXT FOR ${subject.toUpperCase()}:
- Philosophical Trends: ${era.philosophicalTrends.join(', ')}
- Religious Context: ${era.religiousContext.join(', ')}
- Key Philosophical Figures: ${era.keyFigures.filter(f => 
        ['Plato', 'Aristotle', 'Kant', 'Hume', 'Locke', 'Rousseau', 'Voltaire', 'Descartes'].some(name => f.includes(name))
      ).join(', ')}
- Cultural Values: ${era.culturalValues.join(', ')}
- Educational Institutions: ${era.educationalInstitutions.join(', ')}
- Citation Style: ${era.citationStyle}
`
    }
    
    // Art and culture subjects
    if (subjectLower.includes('art') || subjectLower.includes('culture') || subjectLower.includes('literature')) {
      return `
SUBJECT-SPECIFIC CONTEMPORARY CONTEXT FOR ${subject.toUpperCase()}:
- Artistic Movements: ${era.artisticMovements.join(', ')}
- Cultural Movements: ${era.culturalMovements.join(', ')}
- Key Artistic Figures: ${era.keyFigures.filter(f => 
        ['Leonardo', 'Michelangelo', 'Raphael', 'Shakespeare', 'Dickens', 'Eliot'].some(name => f.includes(name))
      ).join(', ')}
- Daily Life: ${era.dailyLife.join(', ')}
- Social Structures: ${era.socialStructures.join(', ')}
- Terminology: ${era.terminology.join(', ')}
- Citation Style: ${era.citationStyle}
`
    }
    
    // Politics and economics subjects
    if (subjectLower.includes('politics') || subjectLower.includes('economics') || subjectLower.includes('government')) {
      return `
SUBJECT-SPECIFIC CONTEMPORARY CONTEXT FOR ${subject.toUpperCase()}:
- Political Systems: ${era.politicalSystems.join(', ')}
- Economic Systems: ${era.economicSystems.join(', ')}
- Key Political Figures: ${era.keyFigures.filter(f => 
        ['Machiavelli', 'Locke', 'Rousseau', 'Marx', 'Smith', 'Keynes'].some(name => f.includes(name))
      ).join(', ')}
- Class Structures: ${era.classStructures.join(', ')}
- International Relations: ${era.internationalRelations.join(', ')}
- Legal Frameworks: ${era.legalFrameworks.join(', ')}
- Currency Systems: ${era.currencySystems.join(', ')}
- Citation Style: ${era.citationStyle}
`
    }
    
    // Social and gender subjects
    if (subjectLower.includes('social') || subjectLower.includes('gender') || subjectLower.includes('women') || subjectLower.includes('society')) {
      return `
SUBJECT-SPECIFIC CONTEMPORARY CONTEXT FOR ${subject.toUpperCase()}:
- Gender Roles: ${era.genderRoles.join(', ')}
- Class Structures: ${era.classStructures.join(', ')}
- Social Structures: ${era.socialStructures.join(', ')}
- Cultural Values: ${era.culturalValues.join(', ')}
- Daily Life: ${era.dailyLife.join(', ')}
- Key Social Figures: ${era.keyFigures.filter(f => 
        ['Wollstonecraft', 'Mill', 'Rousseau', 'Marx', 'Wollstonecraft'].some(name => f.includes(name))
      ).join(', ')}
- Citation Style: ${era.citationStyle}
`
    }
    
    // Default context for other subjects
    return `
SUBJECT-SPECIFIC CONTEMPORARY CONTEXT FOR ${subject.toUpperCase()}:
- Key Current Events: ${era.historicalEvents.slice(0, 5).join(', ')}
- Influential Figures: ${era.keyFigures.slice(0, 5).join(', ')}
- Cultural Movements: ${era.culturalMovements.slice(0, 5).join(', ')}
- Philosophical Trends: ${era.philosophicalTrends.slice(0, 5).join(', ')}
- Social Structures: ${era.socialStructures.slice(0, 5).join(', ')}
- Daily Life: ${era.dailyLife.slice(0, 5).join(', ')}
- Terminology: ${era.terminology.slice(0, 5).join(', ')}
- Citation Style: ${era.citationStyle}
`
  }

  /**
   * Enhances a prompt with subject-specific historical context
   * @param basePrompt - Base prompt
   * @param subject - Subject matter
   * @param era - Era context
   * @returns Enhanced prompt with subject-specific context
   */
  enhanceWithSubjectContext(basePrompt: string, subject: string, era: EraContext): string {
    const subjectContext = this.generateSubjectContext(subject, era)
    return basePrompt + subjectContext
  }

  /**
   * Generates content structure guidelines for comprehensive chapters
   * @param subject - The subject matter
   * @param era - The era context
   * @returns Content structure guidelines
   */
  generateContentStructureGuidelines(subject: string, era: EraContext): string {
    return `
CONTENT STRUCTURE GUIDELINES FOR COMPREHENSIVE CHAPTERS:

1. INTRODUCTION (200-300 words):
   - Establish the historical context and importance of ${subject} in the present age
   - Define key terms and concepts as understood in our time
   - Outline the chapter's scope and connection to the overall work
   - Reference contemporary scholars or authorities on the subject

2. MAIN BODY (1500-3000 words):
   - Divide into 3-5 logical subsections or themes
   - Each subsection should be 300-600 words
   - Include detailed analysis with contemporary examples
   - Reference contemporary sources, figures, and events
   - Use ${era.terminology.slice(0, 3).join(', ')} and other contemporary language
   - Include cross-references to related concepts and chapters

3. EVIDENCE AND EXAMPLES:
   - Use primary sources available during that era.
   - Reference contemporary figures: ${era.keyFigures.slice(0, 3).join(', ')}
   - Include current events: ${era.historicalEvents.slice(0, 3).join(', ')}
   - Cite sources using ${era.citationStyle}
   - Write in the style of a scholar of that era.

4. CONCLUSION (200-300 words):
   - Synthesize the main arguments and findings
   - Connect to broader themes in ${subject} in the present age
   - Suggest implications for future study or understanding
   - Transition to related topics or next chapters

5. QUALITY ASSURANCE:
   - Ensure comprehensive coverage of the topic
   - Maintain historical accuracy throughout
   - Use appropriate academic tone and style
   - Include sufficient detail for thorough understanding
   - Target 2000-4000 words total
`
  }

  /**
   * Generates word count optimization prompts
   * @param currentWordCount - Current word count
   * @param targetMin - Minimum target words
   * @param targetMax - Maximum target words
   * @returns Optimization guidance
   */
  generateWordCountOptimization(currentWordCount: number, targetMin: number = 2000, targetMax: number = 4000): string {
    if (currentWordCount < targetMin) {
      const needed = targetMin - currentWordCount
      return `
WORD COUNT OPTIMIZATION NEEDED:
Current: ${currentWordCount} words | Target: ${targetMin}-${targetMax} words
Need approximately ${needed} more words.

SUGGESTIONS FOR EXPANSION:
- Add more detailed analysis and examples
- Include additional historical context and contemporary perspectives
- Expand on key concepts with era-appropriate terminology
- Add more subsections or themes to the main body
- Include more evidence and source references
- Provide more comprehensive conclusions
`
    } else if (currentWordCount > targetMax) {
      const excess = currentWordCount - targetMax
      return `
WORD COUNT OPTIMIZATION NEEDED:
Current: ${currentWordCount} words | Target: ${targetMin}-${targetMax} words
Need to reduce by approximately ${excess} words.

SUGGESTIONS FOR CONDENSATION:
- Focus on the most important arguments and examples
- Remove redundant explanations
- Condense less critical subsections
- Streamline transitions while maintaining flow
- Prioritize quality over quantity
`
    } else {
      return `
WORD COUNT STATUS: OPTIMAL
Current: ${currentWordCount} words | Target: ${targetMin}-${targetMax} words
Content length is within the target range. Focus on maintaining quality and comprehensive coverage.
`
    }
  }
}

// Export a default instance
export const promptEngineer = new PromptEngineer()
