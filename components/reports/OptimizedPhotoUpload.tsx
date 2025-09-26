/**
 * OptimizedPhotoUpload Component - Enhanced photo upload with image optimization
 *
 * Provides client-side image compression, validation, and optimized upload flow
 * with preview capabilities and Hebrew/RTL support.
 *
 * @fileoverview Optimized photo upload component for accessibility reports
 * @version 1.0.0
 */

'use client';

import React, { useState, useCallback, useRef } from 'react';
import { cn } from '@/lib/utils/cn';
import {
  validateImageFile,
  compressImage,
  getImageDimensions,
  type ImageValidationResult
} from '@/lib/utils/image-optimization';
import { OptimizedImage } from '@/components/images/OptimizedImage';

// =============================================================================
// Types & Interfaces
// =============================================================================

export interface OptimizedPhotoUploadProps {
  /** Current photo URL if editing */
  currentPhotoUrl?: string;
  /** Current alt text in Hebrew */
  currentAltTextHe?: string;
  /** Current alt text in English */
  currentAltTextEn?: string;
  /** Upload callback with compressed file */
  onPhotoUpload?: (file: File, altTextHe: string, altTextEn: string) => Promise<void>;
  /** Remove photo callback */
  onPhotoRemove?: () => void;
  /** Loading state */
  isUploading?: boolean;
  /** Error message */
  error?: string | null;
  /** RTL layout support */
  isRTL?: boolean;
  /** Required field */
  required?: boolean;
  /** Additional CSS classes */
  className?: string;
}

interface UploadState {
  preview: string | null;
  file: File | null;
  altTextHe: string;
  altTextEn: string;
  validationErrors: string[];
  isCompressing: boolean;
}

// =============================================================================
// Constants
// =============================================================================

const UPLOAD_CONFIG = {
  maxFileSize: 5 * 1024 * 1024, // 5MB
  maxDimensions: { width: 2048, height: 2048 },
  allowedFormats: ['image/jpeg', 'image/png', 'image/webp'],
  compressionQuality: 0.8,
  thumbnailSize: 300
};

// =============================================================================
// OptimizedPhotoUpload Component
// =============================================================================

/**
 * OptimizedPhotoUpload - Smart photo upload with client-side optimization
 *
 * Features:
 * - Client-side image validation and compression
 * - Real-time preview with optimized display
 * - Hebrew/RTL support with proper form layout
 * - Accessibility compliance with alt text validation
 * - Progressive enhancement with drag & drop
 * - Error handling with user-friendly messages
 */
export const OptimizedPhotoUpload: React.FC<OptimizedPhotoUploadProps> = ({
  currentPhotoUrl,
  currentAltTextHe = '',
  currentAltTextEn = '',
  onPhotoUpload,
  onPhotoRemove,
  isUploading = false,
  error = null,
  isRTL = true,
  required = false,
  className
}) => {
  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State
  const [uploadState, setUploadState] = useState<UploadState>({
    preview: currentPhotoUrl || null,
    file: null,
    altTextHe: currentAltTextHe,
    altTextEn: currentAltTextEn,
    validationErrors: [],
    isCompressing: false
  });

  // Handle file selection
  const handleFileSelect = useCallback(async (file: File) => {
    setUploadState(prev => ({
      ...prev,
      isCompressing: true,
      validationErrors: []
    }));

    try {
      // Validate file
      const validation = await validateImageFile(file, {
        maxSize: UPLOAD_CONFIG.maxFileSize,
        maxDimensions: UPLOAD_CONFIG.maxDimensions,
        allowedFormats: UPLOAD_CONFIG.allowedFormats
      });

      if (!validation.isValid) {
        setUploadState(prev => ({
          ...prev,
          validationErrors: validation.errors,
          isCompressing: false
        }));
        return;
      }

      // Compress image if needed
      let finalFile = file;
      if (file.size > 1024 * 1024) { // Compress files larger than 1MB
        const compressedBlob = await compressImage(file, {
          quality: UPLOAD_CONFIG.compressionQuality,
          format: 'webp',
          maxDimensions: UPLOAD_CONFIG.maxDimensions
        });

        finalFile = new File([compressedBlob], file.name.replace(/\.[^/.]+$/, '.webp'), {
          type: 'image/webp'
        });
      }

      // Create preview URL
      const previewUrl = URL.createObjectURL(finalFile);

      setUploadState(prev => ({
        ...prev,
        file: finalFile,
        preview: previewUrl,
        isCompressing: false,
        validationErrors: []
      }));

    } catch (error) {
      console.error('File processing error:', error);
      setUploadState(prev => ({
        ...prev,
        validationErrors: ['שגיאה בעיבוד הקובץ. אנא נסה שוב.'],
        isCompressing: false
      }));
    }
  }, []);

  // Handle file input change
  const handleFileInputChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  }, [handleFileSelect]);

  // Handle drag and drop
  const handleDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
    }
  }, [handleFileSelect]);

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  }, []);

  // Handle alt text changes
  const handleAltTextChange = useCallback((field: 'he' | 'en', value: string) => {
    setUploadState(prev => ({
      ...prev,
      [field === 'he' ? 'altTextHe' : 'altTextEn']: value
    }));
  }, []);

  // Handle upload submission
  const handleUpload = useCallback(async () => {
    if (!uploadState.file || !onPhotoUpload) return;

    // Validate alt text
    const errors: string[] = [];
    if (!uploadState.altTextHe.trim()) {
      errors.push('תיאור בעברית נדרש לנגישות');
    }
    if (!uploadState.altTextEn.trim()) {
      errors.push('תיאור באנגלית נדרש לנגישות');
    }

    if (errors.length > 0) {
      setUploadState(prev => ({
        ...prev,
        validationErrors: errors
      }));
      return;
    }

    try {
      await onPhotoUpload(uploadState.file, uploadState.altTextHe, uploadState.altTextEn);

      // Reset state after successful upload
      setUploadState(prev => ({
        ...prev,
        file: null,
        validationErrors: []
      }));

      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Upload error:', error);
      setUploadState(prev => ({
        ...prev,
        validationErrors: ['שגיאה בהעלאת התמונה. אנא נסה שוב.']
      }));
    }
  }, [uploadState, onPhotoUpload]);

  // Handle photo removal
  const handleRemove = useCallback(() => {
    setUploadState({
      preview: null,
      file: null,
      altTextHe: '',
      altTextEn: '',
      validationErrors: [],
      isCompressing: false
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    onPhotoRemove?.();
  }, [onPhotoRemove]);

  // Check if we have a photo to display
  const hasPhoto = uploadState.preview || currentPhotoUrl;
  const canUpload = uploadState.file && uploadState.altTextHe.trim() && uploadState.altTextEn.trim();

  return (
    <div className={cn('space-y-4', className)}>
      {/* Upload Area */}
      {!hasPhoto && (
        <div
          className={cn(
            'relative border-2 border-dashed border-gray-300 rounded-lg p-6',
            'hover:border-gray-400 transition-colors',
            'focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-opacity-20',
            uploadState.isCompressing && 'opacity-50 pointer-events-none'
          )}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
        >
          <div className="text-center">
            <svg
              className="mx-auto h-12 w-12 text-gray-400"
              stroke="currentColor"
              fill="none"
              viewBox="0 0 48 48"
              aria-hidden="true"
            >
              <path
                d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="mt-4">
              <label
                htmlFor="photo-upload"
                className={cn(
                  'cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500',
                  'focus-within:outline-none focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-offset-2'
                )}
              >
                <span className="hebrew-text">העלה תמונה</span>
                <input
                  ref={fileInputRef}
                  id="photo-upload"
                  name="photo-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={handleFileInputChange}
                  disabled={uploadState.isCompressing || isUploading}
                />
              </label>
              <p className="text-gray-500 hebrew-text text-sm mt-1">
                או גרור תמונה לכאן
              </p>
            </div>
            <p className="text-xs text-gray-500 mt-2 hebrew-text">
              PNG, JPG, WebP עד 5MB
            </p>
          </div>

          {/* Compression indicator */}
          {uploadState.isCompressing && (
            <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-75">
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-600 border-t-transparent" />
                <span className="text-sm text-gray-600 hebrew-text">מעבד תמונה...</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Photo Preview */}
      {hasPhoto && (
        <div className="space-y-4">
          <div className="relative">
            <OptimizedImage
              src={uploadState.preview || currentPhotoUrl!}
              altTextHe={uploadState.altTextHe || currentAltTextHe}
              altTextEn={uploadState.altTextEn || currentAltTextEn}
              width={400}
              height={300}
              className="w-full max-w-md mx-auto rounded-lg shadow-lg"
              objectFit="cover"
              priority
              isRTL={isRTL}
            />

            {/* Remove button */}
            <button
              type="button"
              onClick={handleRemove}
              className={cn(
                'absolute -top-2 -end-2 bg-red-500 text-white rounded-full w-8 h-8',
                'flex items-center justify-center text-sm font-bold',
                'hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2',
                'transition-colors'
              )}
              aria-label="הסר תמונה"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Alt Text Fields */}
      {(uploadState.file || hasPhoto) && (
        <div className="space-y-4">
          <div>
            <label
              htmlFor="alt-text-he"
              className="block text-sm font-medium text-gray-700 hebrew-text"
            >
              תיאור התמונה בעברית {required && <span className="text-red-500">*</span>}
            </label>
            <textarea
              id="alt-text-he"
              rows={2}
              className={cn(
                'mt-1 block w-full rounded-md border-gray-300 shadow-sm',
                'focus:border-blue-500 focus:ring-blue-500',
                'text-right hebrew-text',
                uploadState.validationErrors.some(e => e.includes('עברית')) && 'border-red-500'
              )}
              placeholder="תאר את מה שרואים בתמונה..."
              value={uploadState.altTextHe}
              onChange={(e) => handleAltTextChange('he', e.target.value)}
              maxLength={200}
              dir="rtl"
            />
            <p className="mt-1 text-sm text-gray-500 hebrew-text">
              {uploadState.altTextHe.length}/200 תווים
            </p>
          </div>

          <div>
            <label
              htmlFor="alt-text-en"
              className="block text-sm font-medium text-gray-700"
            >
              Image description in English {required && <span className="text-red-500">*</span>}
            </label>
            <textarea
              id="alt-text-en"
              rows={2}
              className={cn(
                'mt-1 block w-full rounded-md border-gray-300 shadow-sm',
                'focus:border-blue-500 focus:ring-blue-500',
                uploadState.validationErrors.some(e => e.includes('אנגלית')) && 'border-red-500'
              )}
              placeholder="Describe what you see in the image..."
              value={uploadState.altTextEn}
              onChange={(e) => handleAltTextChange('en', e.target.value)}
              maxLength={200}
              dir="ltr"
            />
            <p className="mt-1 text-sm text-gray-500">
              {uploadState.altTextEn.length}/200 characters
            </p>
          </div>
        </div>
      )}

      {/* Upload Button */}
      {uploadState.file && (
        <button
          type="button"
          onClick={handleUpload}
          disabled={!canUpload || isUploading}
          className={cn(
            'w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white',
            'bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            'hebrew-text'
          )}
        >
          {isUploading ? 'מעלה...' : 'העלה תמונה'}
        </button>
      )}

      {/* Validation Errors */}
      {uploadState.validationErrors.length > 0 && (
        <div className="rounded-md bg-red-50 p-4">
          <div className="flex">
            <svg
              className="h-5 w-5 text-red-400"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z"
                clipRule="evenodd"
              />
            </svg>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800 hebrew-text">
                יש לתקן את השגיאות הבאות:
              </h3>
              <ul className="mt-2 text-sm text-red-700 list-disc list-inside hebrew-text">
                {uploadState.validationErrors.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Global Error */}
      {error && (
        <div className="rounded-md bg-red-50 p-4">
          <div className="flex">
            <svg
              className="h-5 w-5 text-red-400"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z"
                clipRule="evenodd"
              />
            </svg>
            <div className="ml-3">
              <p className="text-sm text-red-700 hebrew-text">{error}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OptimizedPhotoUpload;