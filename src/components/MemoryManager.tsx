/**
 * Memory Manager Component
 * Displays memory usage statistics and cleanup controls
 */

'use client';

import { useState, useEffect } from 'react';
import { useBookContext } from '@/lib/book-context';
import { MemoryStats, CleanupPolicy } from '@/lib/session-storage';

interface MemoryManagerProps {
  onClose?: () => void;
  showCloseButton?: boolean;
}

export default function MemoryManager({ 
  onClose, 
  showCloseButton = true 
}: MemoryManagerProps) {
  const { 
    getMemoryStats, 
    getCleanupPolicy, 
    updateCleanupPolicy, 
    forceCleanup, 
    resetCleanupPolicy 
  } = useBookContext();

  const [memoryStats, setMemoryStats] = useState<MemoryStats | null>(null);
  const [cleanupPolicy, setCleanupPolicy] = useState<CleanupPolicy | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Load initial data
  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setMemoryStats(getMemoryStats());
    setCleanupPolicy(getCleanupPolicy());
  };

  const handleForceCleanup = async () => {
    setIsUpdating(true);
    try {
      forceCleanup();
      // Reload data after cleanup
      setTimeout(() => {
        loadData();
        setIsUpdating(false);
      }, 1000);
    } catch (error) {
      console.error('Error during cleanup:', error);
      setIsUpdating(false);
    }
  };

  const handlePolicyUpdate = (updates: Partial<CleanupPolicy>) => {
    setIsUpdating(true);
    try {
      updateCleanupPolicy(updates);
      setCleanupPolicy({ ...cleanupPolicy!, ...updates });
      setIsUpdating(false);
    } catch (error) {
      console.error('Error updating policy:', error);
      setIsUpdating(false);
    }
  };

  const handleResetPolicy = () => {
    if (window.confirm('Are you sure you want to reset the cleanup policy to defaults? This will restart the cleanup system.')) {
      setIsUpdating(true);
      try {
        resetCleanupPolicy();
        loadData();
        setIsUpdating(false);
      } catch (error) {
        console.error('Error resetting policy:', error);
        setIsUpdating(false);
      }
    }
  };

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

  if (!memoryStats || !cleanupPolicy) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
          <p className="text-gray-600">Loading memory statistics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b-4 border-black bg-gray-50 p-4" role="banner">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <h1 className="text-2xl sm:text-3xl font-bold text-black">Memory Manager</h1>
          {showCloseButton && (
            <button
              onClick={onClose}
              className="bg-gray-600 text-white px-4 py-2 font-bold hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
              aria-label="Close memory manager"
            >
              Close
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8" role="main">
        {/* Memory Statistics */}
        <div className="bg-gray-50 border-2 border-gray-300 p-6 mb-6">
          <h2 className="text-xl font-bold text-black mb-4">Memory Usage Statistics</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white p-4 border border-gray-300">
              <h3 className="font-bold text-gray-700 mb-2">Total Books</h3>
              <p className="text-2xl font-bold text-black">{memoryStats.totalBooks}</p>
            </div>
            <div className="bg-white p-4 border border-gray-300">
              <h3 className="font-bold text-gray-700 mb-2">Total Chapters</h3>
              <p className="text-2xl font-bold text-black">{memoryStats.totalChapters}</p>
            </div>
            <div className="bg-white p-4 border border-gray-300">
              <h3 className="font-bold text-gray-700 mb-2">Content Size</h3>
              <p className="text-2xl font-bold text-black">{formatBytes(memoryStats.totalContentSize)}</p>
            </div>
            <div className="bg-white p-4 border border-gray-300">
              <h3 className="font-bold text-gray-700 mb-2">Memory Usage</h3>
              <p className="text-2xl font-bold text-black">{memoryStats.estimatedMemoryUsage.toFixed(2)} MB</p>
            </div>
            <div className="bg-white p-4 border border-gray-300">
              <h3 className="font-bold text-gray-700 mb-2">Oldest Book</h3>
              <p className="text-2xl font-bold text-black">{formatTime(memoryStats.oldestBookAge)}</p>
            </div>
            <div className="bg-white p-4 border border-gray-300">
              <h3 className="font-bold text-gray-700 mb-2">Last Cleanup</h3>
              <p className="text-sm text-gray-600">
                {new Date(memoryStats.lastCleanup).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        {/* Cleanup Controls */}
        <div className="bg-gray-50 border-2 border-gray-300 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-black">Cleanup Controls</h2>
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="bg-blue-600 text-white px-4 py-2 font-bold hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
            >
              {showAdvanced ? 'Hide' : 'Show'} Advanced
            </button>
          </div>

          <div className="flex flex-wrap gap-4 mb-4">
            <button
              onClick={handleForceCleanup}
              disabled={isUpdating}
              className="bg-green-600 text-white px-4 py-2 font-bold hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isUpdating ? 'Cleaning...' : 'Force Cleanup Now'}
            </button>
            <button
              onClick={loadData}
              className="bg-blue-600 text-white px-4 py-2 font-bold hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
            >
              Refresh Stats
            </button>
            <button
              onClick={handleResetPolicy}
              disabled={isUpdating}
              className="bg-red-600 text-white px-4 py-2 font-bold hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Reset Policy
            </button>
          </div>

          {/* Advanced Settings */}
          {showAdvanced && (
            <div className="bg-white border border-gray-300 p-4 mt-4">
              <h3 className="text-lg font-bold text-black mb-4">Cleanup Policy Settings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    Max Books: {cleanupPolicy.maxBooks}
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="50"
                    value={cleanupPolicy.maxBooks}
                    onChange={(e) => handlePolicyUpdate({ maxBooks: parseInt(e.target.value) })}
                    className="w-full"
                    disabled={isUpdating}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    Max Chapters per Book: {cleanupPolicy.maxChaptersPerBook}
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={cleanupPolicy.maxChaptersPerBook}
                    onChange={(e) => handlePolicyUpdate({ maxChaptersPerBook: parseInt(e.target.value) })}
                    className="w-full"
                    disabled={isUpdating}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    Max Content per Chapter: {formatBytes(cleanupPolicy.maxContentSizePerChapter)}
                  </label>
                  <input
                    type="range"
                    min="1000"
                    max="200000"
                    step="1000"
                    value={cleanupPolicy.maxContentSizePerChapter}
                    onChange={(e) => handlePolicyUpdate({ maxContentSizePerChapter: parseInt(e.target.value) })}
                    className="w-full"
                    disabled={isUpdating}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    Max Total Content: {formatBytes(cleanupPolicy.maxTotalContentSize)}
                  </label>
                  <input
                    type="range"
                    min="100000"
                    max="50000000"
                    step="100000"
                    value={cleanupPolicy.maxTotalContentSize}
                    onChange={(e) => handlePolicyUpdate({ maxTotalContentSize: parseInt(e.target.value) })}
                    className="w-full"
                    disabled={isUpdating}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    Session Expiry: {cleanupPolicy.sessionExpiryHours} hours
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="168"
                    value={cleanupPolicy.sessionExpiryHours}
                    onChange={(e) => handlePolicyUpdate({ sessionExpiryHours: parseInt(e.target.value) })}
                    className="w-full"
                    disabled={isUpdating}
                  />
                </div>
                <div className="flex flex-col space-y-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={cleanupPolicy.autoCleanupEnabled}
                      onChange={(e) => handlePolicyUpdate({ autoCleanupEnabled: e.target.checked })}
                      className="mr-2"
                      disabled={isUpdating}
                    />
                    <span className="text-sm font-bold text-gray-700">Auto Cleanup Enabled</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={cleanupPolicy.compressionEnabled}
                      onChange={(e) => handlePolicyUpdate({ compressionEnabled: e.target.checked })}
                      className="mr-2"
                      disabled={isUpdating}
                    />
                    <span className="text-sm font-bold text-gray-700">Compression Enabled</span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Memory Usage Visualization */}
        <div className="bg-gray-50 border-2 border-gray-300 p-6">
          <h2 className="text-xl font-bold text-black mb-4">Memory Usage Breakdown</h2>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>Content Storage</span>
                <span>{formatBytes(memoryStats.totalContentSize)}</span>
              </div>
              <div className="w-full bg-gray-300 h-4 border border-gray-400">
                <div 
                  className="bg-blue-600 h-full transition-all duration-300"
                  style={{ 
                    width: `${Math.min((memoryStats.totalContentSize / cleanupPolicy.maxTotalContentSize) * 100, 100)}%` 
                  }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>Book Count</span>
                <span>{memoryStats.totalBooks} / {cleanupPolicy.maxBooks}</span>
              </div>
              <div className="w-full bg-gray-300 h-4 border border-gray-400">
                <div 
                  className="bg-green-600 h-full transition-all duration-300"
                  style={{ 
                    width: `${Math.min((memoryStats.totalBooks / cleanupPolicy.maxBooks) * 100, 100)}%` 
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
