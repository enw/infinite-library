/**
 * Clear Session Dialog Component
 * Provides comprehensive options for clearing session data with safety measures
 */

'use client';

import { useState, useEffect } from 'react';
import { useBookContext } from '@/lib/book-context';

interface ClearSessionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (action: string) => void;
}

type ClearAction = 
  | 'clearCompleted'
  | 'clearOld24h'
  | 'clearOld7d'
  | 'clearBooks'
  | 'clearSession'
  | 'clearAll';

interface ClearOption {
  id: ClearAction;
  title: string;
  description: string;
  warning: string;
  estimatedSavings: number;
  color: string;
  requiresConfirmation: boolean;
}

export default function ClearSessionDialog({ 
  isOpen, 
  onClose, 
  onConfirm 
}: ClearSessionDialogProps) {
  const { getCleanupStats, exportSession } = useBookContext();
  const [stats, setStats] = useState<import('../lib/session-storage').CleanupStats | null>(null);
  const [selectedAction, setSelectedAction] = useState<ClearAction | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [exportBeforeClear, setExportBeforeClear] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setStats(getCleanupStats());
    }
  }, [isOpen, getCleanupStats]);

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatTime = (hours: number): string => {
    if (hours < 1) return `${Math.round(hours * 60)} minutes`;
    if (hours < 24) return `${Math.round(hours)} hours`;
    return `${Math.round(hours / 24)} days`;
  };

  const clearOptions: ClearOption[] = [
    {
      id: 'clearCompleted',
      title: 'Clear Completed Books',
      description: 'Remove books where all chapters have been read',
      warning: 'This will permanently delete completed books but keep books with unread chapters.',
      estimatedSavings: stats?.estimatedSavings.clearCompleted || 0,
      color: 'bg-green-600',
      requiresConfirmation: true,
    },
    {
      id: 'clearOld24h',
      title: 'Clear Books Older Than 24 Hours',
      description: 'Remove books created more than 24 hours ago',
      warning: 'This will permanently delete books older than 24 hours.',
      estimatedSavings: stats?.estimatedSavings.clearOld24h || 0,
      color: 'bg-yellow-600',
      requiresConfirmation: true,
    },
    {
      id: 'clearOld7d',
      title: 'Clear Books Older Than 7 Days',
      description: 'Remove books created more than 7 days ago',
      warning: 'This will permanently delete books older than 7 days.',
      estimatedSavings: stats?.estimatedSavings.clearOld7d || 0,
      color: 'bg-orange-600',
      requiresConfirmation: true,
    },
    {
      id: 'clearBooks',
      title: 'Clear All Books',
      description: 'Remove all books but keep settings and preferences',
      warning: 'This will permanently delete all books but preserve your settings.',
      estimatedSavings: stats?.totalContentSize || 0,
      color: 'bg-red-600',
      requiresConfirmation: true,
    },
    {
      id: 'clearSession',
      title: 'Clear Session Data',
      description: 'Remove all books and reset to initial state',
      warning: 'This will permanently delete all books and reset the application.',
      estimatedSavings: stats?.totalContentSize || 0,
      color: 'bg-red-700',
      requiresConfirmation: true,
    },
    {
      id: 'clearAll',
      title: 'Clear Everything',
      description: 'Remove all data including settings and preferences',
      warning: 'This will permanently delete ALL data and reset everything to defaults.',
      estimatedSavings: stats?.totalContentSize || 0,
      color: 'bg-red-800',
      requiresConfirmation: true,
    },
  ];

  const handleActionSelect = (action: ClearAction) => {
    setSelectedAction(action);
    const option = clearOptions.find(opt => opt.id === action);
    if (option?.requiresConfirmation) {
      setShowConfirmation(true);
    } else {
      handleConfirm();
    }
  };

  const handleConfirm = () => {
    if (exportBeforeClear) {
      // Export data before clearing
      const sessionData = exportSession();
      const blob = new Blob([sessionData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `infinite-library-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    onConfirm(selectedAction!);
    setSelectedAction(null);
    setShowConfirmation(false);
    onClose();
  };

  const handleCancel = () => {
    setSelectedAction(null);
    setShowConfirmation(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white border-4 border-black max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="border-b-4 border-black bg-gray-50 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-black">Clear Session Data</h2>
            <button
              onClick={onClose}
              className="bg-gray-600 text-white px-4 py-2 font-bold hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
              aria-label="Close dialog"
            >
              Close
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {!showConfirmation ? (
            <>
              {/* Current Statistics */}
              {stats && (
                <div className="bg-gray-50 border-2 border-gray-300 p-4 mb-6">
                  <h3 className="text-lg font-bold text-black mb-3">Current Session Statistics</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <dt className="font-bold text-gray-700">Total Books:</dt>
                      <dd className="text-gray-900">{stats.totalBooks}</dd>
                    </div>
                    <div>
                      <dt className="font-bold text-gray-700">Completed Books:</dt>
                      <dd className="text-gray-900">{stats.completedBooks}</dd>
                    </div>
                    <div>
                      <dt className="font-bold text-gray-700">Incomplete Books:</dt>
                      <dd className="text-gray-900">{stats.incompleteBooks}</dd>
                    </div>
                    <div>
                      <dt className="font-bold text-gray-700">Total Content:</dt>
                      <dd className="text-gray-900">{formatBytes(stats.totalContentSize)}</dd>
                    </div>
                  </div>
                </div>
              )}

              {/* Export Before Clear Option */}
              <div className="mb-6">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={exportBeforeClear}
                    onChange={(e) => setExportBeforeClear(e.target.checked)}
                    className="mr-3"
                  />
                  <span className="text-sm font-bold text-gray-700">
                    Export data before clearing (recommended)
                  </span>
                </label>
                <p className="text-xs text-gray-600 ml-6 mt-1">
                  This will automatically download a backup of your data before clearing.
                </p>
              </div>

              {/* Clear Options */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-black mb-3">Choose What to Clear</h3>
                {clearOptions.map((option) => (
                  <div
                    key={option.id}
                    className={`border-2 border-gray-300 p-4 cursor-pointer hover:border-black transition-colors ${
                      selectedAction === option.id ? 'border-black bg-gray-50' : ''
                    }`}
                    onClick={() => handleActionSelect(option.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-bold text-black mb-1">{option.title}</h4>
                        <p className="text-sm text-gray-600 mb-2">{option.description}</p>
                        <p className="text-xs text-red-600 font-bold">{option.warning}</p>
                      </div>
                      <div className="text-right ml-4">
                        <div className={`${option.color} text-white px-3 py-1 text-sm font-bold mb-2`}>
                          {formatBytes(option.estimatedSavings)} saved
                        </div>
                        <div className="text-xs text-gray-500">
                          {option.requiresConfirmation ? 'Requires confirmation' : 'Immediate'}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            /* Confirmation Screen */
            <div className="text-center">
              <div className="bg-red-50 border-2 border-red-300 p-6 mb-6">
                <h3 className="text-xl font-bold text-red-800 mb-3">⚠️ Confirm Action</h3>
                <p className="text-red-700 mb-4">
                  {clearOptions.find(opt => opt.id === selectedAction)?.warning}
                </p>
                <p className="text-sm text-red-600">
                  This action cannot be undone. Make sure you have exported your data if needed.
                </p>
              </div>

              <div className="flex justify-center space-x-4">
                <button
                  onClick={handleCancel}
                  className="bg-gray-600 text-white px-6 py-3 font-bold hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirm}
                  className={`${
                    clearOptions.find(opt => opt.id === selectedAction)?.color || 'bg-red-600'
                  } text-white px-6 py-3 font-bold hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors`}
                >
                  Confirm Clear
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
