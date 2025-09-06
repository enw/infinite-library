/**
 * Book Context Provider
 * Provides book state management throughout the app
 */

'use client';

import React, { createContext, useContext, ReactNode } from 'react';
import { useBookStateManager, BookStateManager } from './book-state-manager';

// Create the context
const BookContext = createContext<BookStateManager | null>(null);

// Provider component
interface BookProviderProps {
  children: ReactNode;
}

export function BookProvider({ children }: BookProviderProps) {
  const bookStateManager = useBookStateManager();

  return (
    <BookContext.Provider value={bookStateManager}>
      {children}
    </BookContext.Provider>
  );
}

// Custom hook to use the book context
export function useBookContext(): BookStateManager {
  const context = useContext(BookContext);
  
  if (!context) {
    throw new Error('useBookContext must be used within a BookProvider');
  }
  
  return context;
}

// Higher-order component for easier usage
export function withBookContext<P extends object>(
  Component: React.ComponentType<P>
): React.ComponentType<P> {
  return function WrappedComponent(props: P) {
    return (
      <BookProvider>
        <Component {...props} />
      </BookProvider>
    );
  };
}
