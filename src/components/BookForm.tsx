'use client'

import { useState } from 'react'
import { BookFormData } from '@/types/book'

interface BookFormProps {
  onSubmit: (data: BookFormData) => void
  isLoading?: boolean
}

interface FormErrors {
  era?: string
  subject?: string
  length?: string
}

/**
 * BookForm Component
 * Input form for book specifications (era, subject, length)
 * @param onSubmit - Callback function when form is submitted
 * @param isLoading - Whether the form is in loading state
 */
export default function BookForm({ onSubmit, isLoading = false }: BookFormProps) {
  const [formData, setFormData] = useState<BookFormData>({
    era: 1850,
    subject: '',
    length: 'medium'
  })
  
  const [errors, setErrors] = useState<FormErrors>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  // Generate era options (1500-2200, 25-year increments)
  const eraOptions = Array.from({ length: 29 }, (_, i) => {
    const year = 1500 + (i * 25)
    return { value: year, label: `${year}s` }
  })

  // Length options with chapter counts
  const lengthOptions = [
    { value: 'short', label: 'Short (5-8 chapters)', description: 'Quick read, focused content' },
    { value: 'medium', label: 'Medium (10-15 chapters)', description: 'Comprehensive overview' },
    { value: 'long', label: 'Long (15-25 chapters)', description: 'In-depth exploration' }
  ]

  // Subject placeholder examples
  const subjectExamples = [
    'Victorian Architecture',
    'Renaissance Art',
    'Industrial Revolution',
    'Medieval Warfare',
    'Ancient Philosophy',
    'Space Exploration',
    'Digital Technology',
    'Environmental Science'
  ]

  /**
   * Validates form data and returns error messages
   */
  const validateForm = (data: BookFormData): FormErrors => {
    const newErrors: FormErrors = {}

    if (!data.era || data.era < 1500 || data.era > 2200) {
      newErrors.era = 'Please select a valid era between 1500-2200'
    }

    if (!data.subject || data.subject.trim().length < 3) {
      newErrors.subject = 'Subject must be at least 3 characters long'
    }

    if (!data.length || !['short', 'medium', 'long'].includes(data.length)) {
      newErrors.length = 'Please select a book length'
    }

    return newErrors
  }

  /**
   * Handles input changes and validates in real-time
   */
  const handleInputChange = (field: keyof BookFormData, value: string | number) => {
    const newData = { ...formData, [field]: value }
    setFormData(newData)

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }))
    }

    // Validate field if it's been touched
    if (touched[field]) {
      const fieldErrors = validateForm(newData)
      setErrors(prev => ({ ...prev, [field]: fieldErrors[field] }))
    }
  }

  /**
   * Handles field blur events for validation
   */
  const handleFieldBlur = (field: keyof BookFormData) => {
    setTouched(prev => ({ ...prev, [field]: true }))
    
    const fieldErrors = validateForm(formData)
    setErrors(prev => ({ ...prev, [field]: fieldErrors[field] }))
  }

  /**
   * Handles form submission
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    // Mark all fields as touched
    const allTouched = Object.keys(formData).reduce((acc, key) => {
      acc[key] = true
      return acc
    }, {} as Record<string, boolean>)
    setTouched(allTouched)

    // Validate form
    const validationErrors = validateForm(formData)
    setErrors(validationErrors)

    // Submit if no errors
    if (Object.keys(validationErrors).length === 0) {
      onSubmit(formData)
    }
  }

  /**
   * Resets form to initial state
   */
  const handleReset = () => {
    setFormData({
      era: 1850,
      subject: '',
      length: 'medium'
    })
    setErrors({})
    setTouched({})
  }

  /**
   * Gets a random subject example
   */
  const getRandomExample = () => {
    const randomExample = subjectExamples[Math.floor(Math.random() * subjectExamples.length)]
    setFormData(prev => ({ ...prev, subject: randomExample }))
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Generate Your Book</h2>
        <p className="text-gray-600 mt-2">
          Create a historically accurate non-fiction book outline based on your specifications.
        </p>
      </div>
      
      <form onSubmit={handleSubmit} className="card-content">
        {/* Era Selection */}
        <div className="form-group">
          <label htmlFor="era" className="form-label">
            Historical Era
          </label>
          <select
            id="era"
            value={formData.era}
            onChange={(e) => handleInputChange('era', parseInt(e.target.value))}
            onBlur={() => handleFieldBlur('era')}
            className={`form-select ${errors.era ? 'border-error' : ''}`}
            disabled={isLoading}
            aria-describedby={errors.era ? 'era-error' : 'era-help'}
          >
            {eraOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {errors.era ? (
            <div id="era-error" className="form-error" role="alert">
              {errors.era}
            </div>
          ) : (
            <div id="era-help" className="form-help">
              Choose the historical period for your book (1500-2200)
            </div>
          )}
        </div>

        {/* Subject Input */}
        <div className="form-group">
          <label htmlFor="subject" className="form-label">
            Subject Matter
          </label>
          <div className="flex gap-2">
            <input
              id="subject"
              type="text"
              value={formData.subject}
              onChange={(e) => handleInputChange('subject', e.target.value)}
              onBlur={() => handleFieldBlur('subject')}
              placeholder="e.g., Victorian Architecture, Renaissance Art..."
              className={`form-input flex-1 ${errors.subject ? 'border-error' : ''}`}
              disabled={isLoading}
              aria-describedby={errors.subject ? 'subject-error' : 'subject-help'}
            />
            <button
              type="button"
              onClick={getRandomExample}
              className="btn btn-secondary btn-small"
              disabled={isLoading}
              aria-label="Get random subject example"
            >
              Random
            </button>
          </div>
          {errors.subject ? (
            <div id="subject-error" className="form-error" role="alert">
              {errors.subject}
            </div>
          ) : (
            <div id="subject-help" className="form-help">
              What topic should your book explore? Be specific and descriptive.
            </div>
          )}
        </div>

        {/* Length Selection */}
        <div className="form-group">
          <label htmlFor="length" className="form-label">
            Book Length
          </label>
          <div className="space-y-2">
            {lengthOptions.map((option) => (
              <label
                key={option.value}
                className={`flex items-start gap-3 p-4 border-2 rounded-none cursor-pointer transition-all ${
                  formData.length === option.value
                    ? 'border-black bg-gray-100'
                    : 'border-gray-300 hover:border-gray-500'
                } ${errors.length ? 'border-error' : ''}`}
              >
                <input
                  type="radio"
                  name="length"
                  value={option.value}
                  checked={formData.length === option.value}
                  onChange={(e) => handleInputChange('length', e.target.value)}
                  onBlur={() => handleFieldBlur('length')}
                  className="mt-1"
                  disabled={isLoading}
                />
                <div className="flex-1">
                  <div className="font-semibold text-black">{option.label}</div>
                  <div className="text-sm text-gray-600">{option.description}</div>
                </div>
              </label>
            ))}
          </div>
          {errors.length ? (
            <div className="form-error" role="alert">
              {errors.length}
            </div>
          ) : (
            <div className="form-help">
              Choose the depth and scope of your book
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 pt-4">
          <button
            type="submit"
            className="btn btn-primary btn-large flex-1"
            disabled={isLoading}
          >
            {isLoading ? (
              <div className="loading">
                <div className="loading-spinner"></div>
                Generating Table of Contents...
              </div>
            ) : (
              'Generate Table of Contents'
            )}
          </button>
          
          <button
            type="button"
            onClick={handleReset}
            className="btn btn-secondary"
            disabled={isLoading}
          >
            Reset
          </button>
        </div>
      </form>
    </div>
  )
}
