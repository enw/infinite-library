'use client'

import { useState, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'

interface PromptDisplaySheetProps {
  isOpen: boolean
  onClose: () => void
  promptData?: {
    systemPrompt: string
    userPrompt: string
    context?: {
      era: string
      subject: string
      bookLength: string
      targetAudience: string
      academicLevel: string
    }
    chapterInfo?: {
      title: string
      chapterNumber: number
      totalChapters: number
      previousChapters: string[]
    }
  }
}

export default function PromptDisplaySheet({ isOpen, onClose, promptData }: PromptDisplaySheetProps) {
  const [isAnimating, setIsAnimating] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setIsAnimating(true)
    } else {
      setIsAnimating(false)
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity duration-300 ${
          isAnimating ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      />
      
      {/* Sheet */}
      <div 
        className={`fixed right-0 top-0 h-full w-full max-w-2xl bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out ${
          isAnimating ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b-2 border-black bg-gray-50">
            <h2 className="text-xl font-bold">Generation Prompt</h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-200 rounded-full transition-colors"
              aria-label="Close prompt display"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {promptData ? (
              <div className="space-y-6">
                {/* Context Information */}
                {promptData.context && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="font-semibold text-lg mb-3">Context</h3>
                    <div className="grid grid-cols-1 gap-2 text-sm">
                      <div><span className="font-medium">Era:</span> {promptData.context.era}</div>
                      <div><span className="font-medium">Subject:</span> {promptData.context.subject}</div>
                      <div><span className="font-medium">Book Length:</span> {promptData.context.bookLength}</div>
                      <div><span className="font-medium">Target Audience:</span> {promptData.context.targetAudience}</div>
                      <div><span className="font-medium">Academic Level:</span> {promptData.context.academicLevel}</div>
                    </div>
                  </div>
                )}

                {/* Chapter Information */}
                {promptData.chapterInfo && (
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <h3 className="font-semibold text-lg mb-3">Chapter Information</h3>
                    <div className="space-y-2 text-sm">
                      <div><span className="font-medium">Title:</span> {promptData.chapterInfo.title}</div>
                      <div><span className="font-medium">Chapter:</span> {promptData.chapterInfo.chapterNumber} of {promptData.chapterInfo.totalChapters}</div>
                      {promptData.chapterInfo.previousChapters.length > 0 && (
                        <div>
                          <span className="font-medium">Previous Chapters:</span>
                          <ul className="list-disc list-inside ml-2 mt-1">
                            {promptData.chapterInfo.previousChapters.map((title, index) => (
                              <li key={index} className="text-xs">{title}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* System Prompt */}
                <div>
                  <h3 className="font-semibold text-lg mb-3">System Prompt</h3>
                  <div className="bg-gray-100 p-4 rounded-lg">
                    <pre className="whitespace-pre-wrap text-sm font-mono leading-relaxed">
                      {promptData.systemPrompt}
                    </pre>
                  </div>
                </div>

                {/* User Prompt */}
                <div>
                  <h3 className="font-semibold text-lg mb-3">User Prompt</h3>
                  <div className="bg-gray-100 p-4 rounded-lg">
                    <pre className="whitespace-pre-wrap text-sm font-mono leading-relaxed">
                      {promptData.userPrompt}
                    </pre>
                  </div>
                </div>

                {/* Full Prompt (Combined) */}
                <div>
                  <h3 className="font-semibold text-lg mb-3">Full Prompt (Combined)</h3>
                  <div className="bg-gray-100 p-4 rounded-lg">
                    <div className="space-y-4">
                      <div>
                        <div className="font-medium text-sm mb-2">System:</div>
                        <pre className="whitespace-pre-wrap text-sm font-mono leading-relaxed bg-white p-3 rounded">
                          {promptData.systemPrompt}
                        </pre>
                      </div>
                      <div>
                        <div className="font-medium text-sm mb-2">User:</div>
                        <pre className="whitespace-pre-wrap text-sm font-mono leading-relaxed bg-white p-3 rounded">
                          {promptData.userPrompt}
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-64">
                <div className="text-center text-gray-500">
                  <svg className="w-12 h-12 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p>No prompt data available</p>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-gray-200 p-4 bg-gray-50">
            <div className="flex justify-end space-x-3">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
