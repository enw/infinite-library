/**
 * TypeScript types for the Table of Contents Generator
 * Defines the data structures for books, chapters, and metadata
 */

export type BookLength = 'short' | 'medium' | 'long';

export type BookMetadata = {
  era: number; // Year from 1500-2200
  subject: string;
  length: BookLength;
  generatedAt: string; // ISO timestamp
  id: string; // Unique identifier for the book
};

export type Chapter = {
  id: string;
  title: string;
  description?: string; // Chapter description/summary
  content?: string; // Optional - only present after generation
  wordCount?: number; // Calculated after content generation
  estimatedReadingTime?: number; // In minutes
  generatedAt?: string; // ISO timestamp when content was generated
};

export type Book = {
  id: string;
  metadata: BookMetadata;
  tableOfContents: Chapter[];
  currentChapterId?: string; // For tracking reading progress
  createdAt: string; // ISO timestamp
};

export type BookFormData = {
  era: number;
  subject: string;
  length: BookLength;
};

export type GenerationStatus = 'idle' | 'generating-toc' | 'generating-chapter' | 'error';

export type ErrorState = {
  hasError: boolean;
  message: string;
  type?: 'validation' | 'generation' | 'network';
};

// Chapter length mapping based on PRD requirements
export const CHAPTER_LENGTH_MAPPING: Record<BookLength, { min: number; max: number; count: { min: number; max: number } }> = {
  short: { min: 5, max: 8, count: { min: 2000, max: 4000 } },
  medium: { min: 10, max: 15, count: { min: 2000, max: 4000 } },
  long: { min: 15, max: 25, count: { min: 2000, max: 4000 } },
};

// Era options for dropdown (1500-2200, 25-year increments)
export const ERA_OPTIONS = Array.from(
  { length: 29 }, // (2200 - 1500) / 25 + 1
  (_, i) => 1500 + (i * 25)
);

// Length options for dropdown
export const LENGTH_OPTIONS: Array<{ value: BookLength; label: string; description: string }> = [
  { value: 'short', label: 'Short', description: '5-8 chapters' },
  { value: 'medium', label: 'Medium', description: '10-15 chapters' },
  { value: 'long', label: 'Long', description: '15-25 chapters' },
];
