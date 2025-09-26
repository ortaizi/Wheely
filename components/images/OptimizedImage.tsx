/**
 * OptimizedImage Component - High-performance image loading with Next.js optimization
 *
 * Provides responsive, lazy-loaded images with WebP/AVIF support for accessibility photos.
 * Implements proper loading states, error handling, and Hebrew/RTL support.
 *
 * @fileoverview Optimized image component for Rolly MVP
 * @version 1.0.0
 */

'use client';

import React, { useState, useCallback } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils/cn';

// =============================================================================
// Types & Interfaces
// =============================================================================

export interface OptimizedImageProps {
  /** Image source URL (Supabase storage path) */
  src: string;
  /** Hebrew alt text for accessibility */
  altTextHe: string;
  /** English alt text for accessibility (fallback) */
  altTextEn: string;
  /** Image width for optimization */
  width?: number;
  /** Image height for optimization */
  height?: number;
  /** CSS classes for the image container */
  className?: string;
  /** Image priority loading (for above-the-fold images) */
  priority?: boolean;
  /** Image quality (1-100) */
  quality?: number;
  /** Placeholder type while loading */
  placeholder?: 'blur' | 'empty';
  /** Custom placeholder data URL for blur effect */
  blurDataURL?: string;
  /** Image sizes for responsive loading */
  sizes?: string;
  /** Image object fit */
  objectFit?: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down';
  /** RTL layout support */
  isRTL?: boolean;
  /** Loading callback */
  onLoad?: () => void;
  /** Error callback */
  onError?: (error: any) => void;
  /** Click handler */
  onClick?: () => void;
  /** Enable thumbnail mode with smaller size */
  thumbnail?: boolean;
  /** Show loading skeleton */
  showSkeleton?: boolean;
  /** Enable lazy loading (default: true) */
  lazy?: boolean;
}

// =============================================================================
// Constants
// =============================================================================

const DEFAULT_SIZES = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw';
const THUMBNAIL_SIZES = '(max-width: 768px) 150px, 200px';

// Default blur placeholder - a minimal 1x1 transparent image
const DEFAULT_BLUR_DATA_URL = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkrHB0f/EABQBAQAAAAAAAAAAAAAAAAAAAAD/xAAhEQACAQIEBwAAAAAAAAAAAAABAgMABAUGITFBkaGx0f/aAAwDAQACEQMRAD8A0jD/2Q==';

// =============================================================================
// Optimized Image Component
// =============================================================================

/**
 * OptimizedImage - Performance-optimized image component
 *
 * Features:
 * - Next.js Image optimization with WebP/AVIF support
 * - Responsive loading with custom breakpoints
 * - Loading states and error handling
 * - Hebrew/RTL support with proper alt text
 * - Lazy loading with intersection observer
 * - Thumbnail mode for small images
 * - Accessibility compliance (WCAG 2.1 AA)
 */
export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  altTextHe,
  altTextEn,
  width = 800,
  height = 600,
  className,
  priority = false,
  quality = 80,
  placeholder = 'blur',
  blurDataURL = DEFAULT_BLUR_DATA_URL,
  sizes,
  objectFit = 'cover',
  isRTL = true,
  onLoad,
  onError,
  onClick,
  thumbnail = false,
  showSkeleton = true,
  lazy = true
}) => {
  // State management
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  // Determine appropriate sizes based on thumbnail mode
  const imageSizes = sizes || (thumbnail ? THUMBNAIL_SIZES : DEFAULT_SIZES);

  // Determine alt text based on RTL preference
  const altText = isRTL ? altTextHe : altTextEn;

  // Handle image load completion
  const handleLoad = useCallback(() => {
    setIsLoading(false);
    onLoad?.();
  }, [onLoad]);

  // Handle image load errors
  const handleError = useCallback((error: any) => {
    setIsLoading(false);
    setHasError(true);
    onError?.(error);
  }, [onError]);

  // Determine dimensions based on thumbnail mode
  const imageWidth = thumbnail ? 200 : width;
  const imageHeight = thumbnail ? 150 : height;

  // Generate optimized quality based on context
  const imageQuality = thumbnail ? 60 : quality;

  // Container classes
  const containerClasses = cn(
    'relative overflow-hidden',
    // Basic styling
    'bg-gray-100 dark:bg-gray-800',
    // RTL support
    isRTL && 'rtl:transform rtl:scale-x-[-1]',
    // Clickable state
    onClick && 'cursor-pointer hover:opacity-90 transition-opacity',
    // Thumbnail specific styles
    thumbnail && 'rounded-lg',
    className
  );

  // Loading skeleton
  const renderSkeleton = () => (
    <div
      className={cn(
        'absolute inset-0 flex items-center justify-center',
        'bg-gray-100 dark:bg-gray-800',
        'animate-pulse'
      )}
      aria-hidden="true"
    >
      <div className="flex flex-col items-center space-y-2">
        <div className="w-8 h-8 bg-gray-300 dark:bg-gray-600 rounded-full animate-spin" />
        <span className="text-xs text-gray-500 dark:text-gray-400 hebrew-text">
          טוען תמונה...
        </span>
      </div>
    </div>
  );

  // Error state
  const renderError = () => (
    <div
      className={cn(
        'absolute inset-0 flex items-center justify-center',
        'bg-gray-50 dark:bg-gray-900',
        'border-2 border-dashed border-gray-300 dark:border-gray-600'
      )}
      role="img"
      aria-label={`${altText} - שגיאה בטעינת התמונה`}
    >
      <div className="flex flex-col items-center space-y-2 p-4 text-center">
        <svg
          className="w-8 h-8 text-gray-400 dark:text-gray-500"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
          />
        </svg>
        <span className="text-xs text-gray-500 dark:text-gray-400 hebrew-text">
          שגיאה בטעינת התמונה
        </span>
      </div>
    </div>
  );

  return (
    <div
      className={containerClasses}
      style={{ width: imageWidth, height: imageHeight }}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      } : undefined}
    >
      {/* Main optimized image */}
      {!hasError && (
        <Image
          src={src}
          alt={altText}
          width={imageWidth}
          height={imageHeight}
          className={cn(
            'transition-opacity duration-300',
            isLoading ? 'opacity-0' : 'opacity-100',
            objectFit === 'cover' && 'object-cover',
            objectFit === 'contain' && 'object-contain',
            objectFit === 'fill' && 'object-fill',
            objectFit === 'none' && 'object-none',
            objectFit === 'scale-down' && 'object-scale-down'
          )}
          sizes={imageSizes}
          quality={imageQuality}
          priority={priority}
          placeholder={placeholder}
          blurDataURL={blurDataURL}
          loading={lazy ? 'lazy' : 'eager'}
          onLoad={handleLoad}
          onError={handleError}
          // Accessibility attributes
          role="img"
          // Performance optimizations
          decoding="async"
          // Security
          referrerPolicy="no-referrer"
        />
      )}

      {/* Loading skeleton */}
      {isLoading && showSkeleton && !hasError && renderSkeleton()}

      {/* Error state */}
      {hasError && renderError()}

      {/* Screen reader description for complex images */}
      <span className="sr-only">
        {altText}
        {thumbnail && ' - תמונה ממוזערת'}
      </span>
    </div>
  );
};

// =============================================================================
// Photo Gallery Component
// =============================================================================

export interface PhotoGalleryProps {
  /** Array of photo data */
  photos: Array<{
    id: string;
    src: string;
    altTextHe: string;
    altTextEn: string;
    thumbnail?: string;
  }>;
  /** Number of columns for grid layout */
  columns?: 2 | 3 | 4;
  /** Enable lightbox mode */
  enableLightbox?: boolean;
  /** Photo click handler */
  onPhotoClick?: (photoId: string) => void;
  /** RTL layout support */
  isRTL?: boolean;
  /** Additional CSS classes */
  className?: string;
}

/**
 * PhotoGallery - Optimized photo gallery with responsive grid
 */
export const PhotoGallery: React.FC<PhotoGalleryProps> = ({
  photos,
  columns = 3,
  enableLightbox = true,
  onPhotoClick,
  isRTL = true,
  className
}) => {
  // Grid classes based on column count
  const gridClasses = {
    2: 'grid-cols-2',
    3: 'grid-cols-2 md:grid-cols-3',
    4: 'grid-cols-2 md:grid-cols-4'
  };

  return (
    <div
      className={cn(
        'grid gap-3',
        gridClasses[columns],
        isRTL && 'rtl:grid-flow-col-reverse',
        className
      )}
      role="grid"
      aria-label="גלריית תמונות נגישות"
    >
      {photos.map((photo, index) => (
        <div
          key={photo.id}
          className="aspect-square"
          role="gridcell"
        >
          <OptimizedImage
            src={photo.thumbnail || photo.src}
            altTextHe={photo.altTextHe}
            altTextEn={photo.altTextEn}
            width={300}
            height={300}
            thumbnail
            priority={index < 4} // Prioritize first 4 images
            onClick={() => onPhotoClick?.(photo.id)}
            isRTL={isRTL}
            className="w-full h-full"
            objectFit="cover"
            sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw"
          />
        </div>
      ))}
    </div>
  );
};

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Generate optimized image URL for Supabase storage
 */
export function generateOptimizedImageUrl(
  storageUrl: string,
  width: number,
  height: number,
  quality: number = 80
): string {
  if (!storageUrl.includes('supabase.co')) {
    return storageUrl; // Return original if not Supabase
  }

  const url = new URL(storageUrl);
  url.searchParams.set('width', width.toString());
  url.searchParams.set('height', height.toString());
  url.searchParams.set('resize', 'cover');
  url.searchParams.set('quality', quality.toString());
  url.searchParams.set('format', 'webp');

  return url.toString();
}

/**
 * Generate thumbnail URL for Supabase storage
 */
export function generateThumbnailUrl(storageUrl: string): string {
  return generateOptimizedImageUrl(storageUrl, 200, 150, 60);
}

/**
 * Create blur placeholder from image
 */
export function generateBlurPlaceholder(imageUrl: string): string {
  // For now, return default blur placeholder
  // In production, this could generate actual blur data URLs
  return DEFAULT_BLUR_DATA_URL;
}

// =============================================================================
// Exports
// =============================================================================

export default OptimizedImage;

export {
  PhotoGallery,
  generateOptimizedImageUrl,
  generateThumbnailUrl,
  generateBlurPlaceholder
};