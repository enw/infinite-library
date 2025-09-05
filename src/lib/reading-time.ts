/**
 * Reading Time Calculation
 * Utilities for calculating estimated reading time
 */

export function calculateReadingTime(wordCount: number): number {
  // TODO: Implement reading time calculation
  return Math.ceil(wordCount / 200) // Default 200 words per minute
}
