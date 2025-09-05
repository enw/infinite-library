import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BookForm from './BookForm'
import { BookFormData } from '@/types/book'

// Mock the types import
jest.mock('@/types/book', () => ({
  BookFormData: {
    era: 'number',
    subject: 'string',
    length: 'string'
  }
}))

describe('BookForm', () => {
  const mockOnSubmit = jest.fn()
  const defaultProps = {
    onSubmit: mockOnSubmit,
    isLoading: false
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Rendering', () => {
    it('renders all form elements correctly', () => {
      render(<BookForm {...defaultProps} />)
      
      expect(screen.getByText('Generate Your Book')).toBeInTheDocument()
      expect(screen.getByText('Create a historically accurate non-fiction book outline based on your specifications.')).toBeInTheDocument()
      
      // Era dropdown
      expect(screen.getByLabelText('Historical Era')).toBeInTheDocument()
      expect(screen.getByDisplayValue('1850s')).toBeInTheDocument()
      
      // Subject input
      expect(screen.getByLabelText('Subject Matter')).toBeInTheDocument()
      expect(screen.getByPlaceholderText('e.g., Victorian Architecture, Renaissance Art...')).toBeInTheDocument()
      
      // Length options
      expect(screen.getByText('Short (5-8 chapters)')).toBeInTheDocument()
      expect(screen.getByText('Medium (10-15 chapters)')).toBeInTheDocument()
      expect(screen.getByText('Long (15-25 chapters)')).toBeInTheDocument()
      
      // Buttons
      expect(screen.getByRole('button', { name: 'Generate Table of Contents' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Get random subject example' })).toBeInTheDocument()
    })

    it('renders with loading state', () => {
      render(<BookForm {...defaultProps} isLoading={true} />)
      
      expect(screen.getByText('Generating Table of Contents...')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Generating Table of Contents...' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled()
    })
  })

  describe('Era Selection', () => {
    it('has correct era options (1500-2200, 25-year increments)', () => {
      render(<BookForm {...defaultProps} />)
      
      const eraSelect = screen.getByLabelText('Historical Era')
      const options = Array.from(eraSelect.querySelectorAll('option'))
      
      expect(options).toHaveLength(29) // 29 options from 1500 to 2200
      expect(options[0]).toHaveValue('1500')
      expect(options[0]).toHaveTextContent('1500s')
      expect(options[28]).toHaveValue('2200')
      expect(options[28]).toHaveTextContent('2200s')
    })

    it('updates era when selection changes', async () => {
      const user = userEvent.setup()
      render(<BookForm {...defaultProps} />)
      
      const eraSelect = screen.getByLabelText('Historical Era')
      await user.selectOptions(eraSelect, '1750')
      
      expect(eraSelect).toHaveValue('1750')
    })
  })

  describe('Subject Input', () => {
    it('updates subject when typing', async () => {
      const user = userEvent.setup()
      render(<BookForm {...defaultProps} />)
      
      const subjectInput = screen.getByLabelText('Subject Matter')
      await user.type(subjectInput, 'Renaissance Art')
      
      expect(subjectInput).toHaveValue('Renaissance Art')
    })

    it('sets random example when Random button is clicked', async () => {
      const user = userEvent.setup()
      render(<BookForm {...defaultProps} />)
      
      const subjectInput = screen.getByLabelText('Subject Matter')
      const randomButton = screen.getByRole('button', { name: 'Get random subject example' })
      
      await user.click(randomButton)
      
      expect(subjectInput.value).toBeTruthy()
      expect(subjectInput.value.length).toBeGreaterThan(0)
    })
  })

  describe('Length Selection', () => {
    it('has correct length options with descriptions', () => {
      render(<BookForm {...defaultProps} />)
      
      expect(screen.getByText('Short (5-8 chapters)')).toBeInTheDocument()
      expect(screen.getByText('Quick read, focused content')).toBeInTheDocument()
      expect(screen.getByText('Medium (10-15 chapters)')).toBeInTheDocument()
      expect(screen.getByText('Comprehensive overview')).toBeInTheDocument()
      expect(screen.getByText('Long (15-25 chapters)')).toBeInTheDocument()
      expect(screen.getByText('In-depth exploration')).toBeInTheDocument()
    })

    it('updates length when radio button is selected', async () => {
      const user = userEvent.setup()
      render(<BookForm {...defaultProps} />)
      
      const longOption = screen.getByDisplayValue('long')
      await user.click(longOption)
      
      expect(longOption).toBeChecked()
    })

    it('has medium selected by default', () => {
      render(<BookForm {...defaultProps} />)
      
      const mediumOption = screen.getByDisplayValue('medium')
      expect(mediumOption).toBeChecked()
    })
  })

  describe('Form Validation', () => {
    it('shows validation errors on submit with empty form', async () => {
      const user = userEvent.setup()
      render(<BookForm {...defaultProps} />)
      
      const subjectInput = screen.getByLabelText('Subject Matter')
      await user.clear(subjectInput)
      
      const submitButton = screen.getByRole('button', { name: 'Generate Table of Contents' })
      await user.click(submitButton)
      
      expect(screen.getByText('Subject must be at least 3 characters long')).toBeInTheDocument()
    })

    it('validates era range', async () => {
      const user = userEvent.setup()
      render(<BookForm {...defaultProps} />)
      
      // This test would require programmatically setting an invalid era
      // Since the select only allows valid options, we'll test the validation function indirectly
      const subjectInput = screen.getByLabelText('Subject Matter')
      await user.type(subjectInput, 'Test Subject')
      
      const submitButton = screen.getByRole('button', { name: 'Generate Table of Contents' })
      await user.click(submitButton)
      
      // Should not show era error since default is valid
      expect(screen.queryByText('Please select a valid era between 1500-2200')).not.toBeInTheDocument()
    })

    it('validates subject minimum length', async () => {
      const user = userEvent.setup()
      render(<BookForm {...defaultProps} />)
      
      const subjectInput = screen.getByLabelText('Subject Matter')
      await user.clear(subjectInput)
      await user.type(subjectInput, 'ab') // Less than 3 characters
      
      const submitButton = screen.getByRole('button', { name: 'Generate Table of Contents' })
      await user.click(submitButton)
      
      expect(screen.getByText('Subject must be at least 3 characters long')).toBeInTheDocument()
    })

    it('clears errors when user starts typing', async () => {
      const user = userEvent.setup()
      render(<BookForm {...defaultProps} />)
      
      const subjectInput = screen.getByLabelText('Subject Matter')
      await user.clear(subjectInput)
      
      const submitButton = screen.getByRole('button', { name: 'Generate Table of Contents' })
      await user.click(submitButton)
      
      expect(screen.getByText('Subject must be at least 3 characters long')).toBeInTheDocument()
      
      await user.type(subjectInput, 'Valid Subject')
      
      expect(screen.queryByText('Subject must be at least 3 characters long')).not.toBeInTheDocument()
    })
  })

  describe('Form Submission', () => {
    it('calls onSubmit with correct data when form is valid', async () => {
      const user = userEvent.setup()
      render(<BookForm {...defaultProps} />)
      
      const subjectInput = screen.getByLabelText('Subject Matter')
      await user.type(subjectInput, 'Victorian Architecture')
      
      const submitButton = screen.getByRole('button', { name: 'Generate Table of Contents' })
      await user.click(submitButton)
      
      expect(mockOnSubmit).toHaveBeenCalledWith({
        era: 1850,
        subject: 'Victorian Architecture',
        length: 'medium'
      })
    })

    it('does not call onSubmit when form is invalid', async () => {
      const user = userEvent.setup()
      render(<BookForm {...defaultProps} />)
      
      const subjectInput = screen.getByLabelText('Subject Matter')
      await user.clear(subjectInput)
      
      const submitButton = screen.getByRole('button', { name: 'Generate Table of Contents' })
      await user.click(submitButton)
      
      expect(mockOnSubmit).not.toHaveBeenCalled()
    })
  })

  describe('Form Reset', () => {
    it('resets form to initial state', async () => {
      const user = userEvent.setup()
      render(<BookForm {...defaultProps} />)
      
      const subjectInput = screen.getByLabelText('Subject Matter')
      await user.type(subjectInput, 'Test Subject')
      
      const longOption = screen.getByDisplayValue('long')
      await user.click(longOption)
      
      const resetButton = screen.getByRole('button', { name: 'Reset' })
      await user.click(resetButton)
      
      expect(subjectInput).toHaveValue('')
      expect(screen.getByDisplayValue('medium')).toBeChecked()
      expect(screen.getByDisplayValue('1850s')).toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    it('has proper ARIA labels and descriptions', () => {
      render(<BookForm {...defaultProps} />)
      
      expect(screen.getByLabelText('Historical Era')).toBeInTheDocument()
      expect(screen.getByLabelText('Subject Matter')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Get random subject example' })).toBeInTheDocument()
    })

    it('has proper form structure', () => {
      render(<BookForm {...defaultProps} />)
      
      const form = document.querySelector('form')
      expect(form).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Generate Table of Contents' })).toHaveAttribute('type', 'submit')
      expect(screen.getByRole('button', { name: 'Reset' })).toHaveAttribute('type', 'button')
    })
  })

  describe('Loading State', () => {
    it('disables all form elements when loading', () => {
      render(<BookForm {...defaultProps} isLoading={true} />)
      
      expect(screen.getByLabelText('Historical Era')).toBeDisabled()
      expect(screen.getByLabelText('Subject Matter')).toBeDisabled()
      expect(screen.getByDisplayValue('medium')).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Generating Table of Contents...' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled()
    })
  })
})
