/**
 * Image Optimization Utilities
 *
 * Provides utilities for image processing, optimization, and responsive loading
 * with support for Supabase storage and modern image formats.
 *
 * @fileoverview Image optimization utilities for Rolly MVP
 * @version 1.0.0
 */

// =============================================================================
// Types & Interfaces
// =============================================================================

export interface ImageDimensions {
  width: number;
  height: number;
}

export interface OptimizationOptions {
  /** Target quality (1-100) */
  quality?: number;
  /** Target format */
  format?: 'webp' | 'avif' | 'jpeg' | 'png';
  /** Progressive JPEG */
  progressive?: boolean;
  /** Strip metadata */
  strip?: boolean;
  /** Maximum dimensions */
  maxDimensions?: ImageDimensions;
}

export interface ResponsiveImageSet {
  /** Original image URL */
  original: string;
  /** Small size (320px) */
  small: string;
  /** Medium size (640px) */
  medium: string;
  /** Large size (1024px) */
  large: string;
  /** Extra large size (1920px) */
  xlarge: string;
  /** Thumbnail (200px) */
  thumbnail: string;
}

export interface BlurPlaceholder {
  /** Base64 encoded blur image */
  dataUrl: string;
  /** Average color hex */
  averageColor: string;
  /** Dominant colors palette */
  palette: string[];
}

// =============================================================================
// Constants
// =============================================================================

export const IMAGE_BREAKPOINTS = {
  thumbnail: 200,
  small: 320,
  medium: 640,
  large: 1024,
  xlarge: 1920,
  max: 3840
} as const;

export const SUPPORTED_FORMATS = ['webp', 'avif', 'jpeg', 'png'] as const;

export const QUALITY_PRESETS = {
  low: 40,
  medium: 60,
  high: 80,
  lossless: 100
} as const;

// =============================================================================
// Supabase Storage Image Optimization
// =============================================================================

/**
 * Generate optimized image URL for Supabase storage
 */
export function createSupabaseImageUrl(
  storageUrl: string,
  options: {
    width?: number;
    height?: number;
    quality?: number;
    format?: 'webp' | 'jpeg' | 'png';
    resize?: 'cover' | 'contain' | 'fill';
    gravity?: 'center' | 'north' | 'south' | 'east' | 'west';
  } = {}
): string {
  try {
    // Check if it's a Supabase storage URL
    if (!storageUrl.includes('supabase.co') && !storageUrl.includes('localhost')) {
      return storageUrl; // Return original if not Supabase
    }

    const url = new URL(storageUrl);

    // Add transformation parameters
    if (options.width) {
      url.searchParams.set('width', options.width.toString());
    }

    if (options.height) {
      url.searchParams.set('height', options.height.toString());
    }

    if (options.quality) {
      url.searchParams.set('quality', Math.min(100, Math.max(1, options.quality)).toString());
    }

    if (options.format) {
      url.searchParams.set('format', options.format);
    }

    if (options.resize) {
      url.searchParams.set('resize', options.resize);
    }

    if (options.gravity) {
      url.searchParams.set('gravity', options.gravity);
    }

    return url.toString();
  } catch (error) {
    console.warn('Failed to create optimized image URL:', error);
    return storageUrl; // Fallback to original URL
  }
}

/**
 * Generate responsive image set for different screen sizes
 */
export function createResponsiveImageSet(
  baseUrl: string,
  format: 'webp' | 'jpeg' = 'webp'
): ResponsiveImageSet {
  return {
    original: baseUrl,
    thumbnail: createSupabaseImageUrl(baseUrl, {
      width: IMAGE_BREAKPOINTS.thumbnail,
      height: IMAGE_BREAKPOINTS.thumbnail,
      quality: QUALITY_PRESETS.medium,
      format,
      resize: 'cover'
    }),
    small: createSupabaseImageUrl(baseUrl, {
      width: IMAGE_BREAKPOINTS.small,
      quality: QUALITY_PRESETS.medium,
      format,
      resize: 'contain'
    }),
    medium: createSupabaseImageUrl(baseUrl, {
      width: IMAGE_BREAKPOINTS.medium,
      quality: QUALITY_PRESETS.high,
      format,
      resize: 'contain'
    }),
    large: createSupabaseImageUrl(baseUrl, {
      width: IMAGE_BREAKPOINTS.large,
      quality: QUALITY_PRESETS.high,
      format,
      resize: 'contain'
    }),
    xlarge: createSupabaseImageUrl(baseUrl, {
      width: IMAGE_BREAKPOINTS.xlarge,
      quality: QUALITY_PRESETS.high,
      format,
      resize: 'contain'
    })
  };
}

// =============================================================================
// Image Analysis & Processing
// =============================================================================

/**
 * Extract image dimensions from file or URL
 */
export function getImageDimensions(
  source: File | string
): Promise<ImageDimensions> {
  return new Promise((resolve, reject) => {
    const img = new Image();

    img.onload = () => {
      resolve({
        width: img.naturalWidth,
        height: img.naturalHeight
      });
    };

    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };

    if (typeof source === 'string') {
      img.src = source;
    } else {
      img.src = URL.createObjectURL(source);
    }
  });
}

/**
 * Calculate optimal dimensions maintaining aspect ratio
 */
export function calculateOptimalDimensions(
  currentDimensions: ImageDimensions,
  maxDimensions: ImageDimensions
): ImageDimensions {
  const { width: currentWidth, height: currentHeight } = currentDimensions;
  const { width: maxWidth, height: maxHeight } = maxDimensions;

  // If image is already smaller, return current dimensions
  if (currentWidth <= maxWidth && currentHeight <= maxHeight) {
    return currentDimensions;
  }

  // Calculate scaling factor
  const widthRatio = maxWidth / currentWidth;
  const heightRatio = maxHeight / currentHeight;
  const scaleFactor = Math.min(widthRatio, heightRatio);

  return {
    width: Math.round(currentWidth * scaleFactor),
    height: Math.round(currentHeight * scaleFactor)
  };
}

/**
 * Generate blur placeholder for image
 */
export function generateBlurPlaceholder(
  canvas: HTMLCanvasElement,
  options: {
    width?: number;
    height?: number;
    quality?: number;
  } = {}
): BlurPlaceholder {
  const { width = 4, height = 4, quality = 0.1 } = options;

  // Create a small canvas for blur effect
  const smallCanvas = document.createElement('canvas');
  const smallCtx = smallCanvas.getContext('2d');

  if (!smallCtx) {
    throw new Error('Failed to get canvas context');
  }

  smallCanvas.width = width;
  smallCanvas.height = height;

  // Draw scaled down image
  smallCtx.drawImage(canvas, 0, 0, width, height);

  // Convert to base64 with low quality
  const dataUrl = smallCanvas.toDataURL('image/jpeg', quality);

  // Extract color information
  const imageData = smallCtx.getImageData(0, 0, width, height);
  const { data } = imageData;

  let r = 0, g = 0, b = 0;
  const pixelCount = data.length / 4;

  // Calculate average color
  for (let i = 0; i < data.length; i += 4) {
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
  }

  r = Math.round(r / pixelCount);
  g = Math.round(g / pixelCount);
  b = Math.round(b / pixelCount);

  const averageColor = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;

  return {
    dataUrl,
    averageColor,
    palette: [averageColor] // Simplified palette for now
  };
}

// =============================================================================
// File Validation & Processing
// =============================================================================

/**
 * Validate image file for upload
 */
export interface ImageValidationResult {
  isValid: boolean;
  errors: string[];
  metadata?: {
    size: number;
    dimensions: ImageDimensions;
    format: string;
  };
}

export async function validateImageFile(
  file: File,
  options: {
    maxSize?: number; // bytes
    maxDimensions?: ImageDimensions;
    allowedFormats?: string[];
  } = {}
): Promise<ImageValidationResult> {
  const {
    maxSize = 5 * 1024 * 1024, // 5MB default
    maxDimensions = { width: 4096, height: 4096 },
    allowedFormats = ['image/jpeg', 'image/png', 'image/webp']
  } = options;

  const errors: string[] = [];

  // Check file size
  if (file.size > maxSize) {
    errors.push(`File size (${Math.round(file.size / 1024 / 1024 * 100) / 100}MB) exceeds maximum allowed size (${Math.round(maxSize / 1024 / 1024)}MB)`);
  }

  // Check file format
  if (!allowedFormats.includes(file.type)) {
    errors.push(`File format ${file.type} is not allowed. Allowed formats: ${allowedFormats.join(', ')}`);
  }

  try {
    // Check image dimensions
    const dimensions = await getImageDimensions(file);

    if (dimensions.width > maxDimensions.width || dimensions.height > maxDimensions.height) {
      errors.push(`Image dimensions (${dimensions.width}×${dimensions.height}) exceed maximum allowed (${maxDimensions.width}×${maxDimensions.height})`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      metadata: {
        size: file.size,
        dimensions,
        format: file.type
      }
    };
  } catch (error) {
    errors.push('Failed to read image file');
    return {
      isValid: false,
      errors
    };
  }
}

/**
 * Compress image client-side before upload
 */
export function compressImage(
  file: File,
  options: OptimizationOptions = {}
): Promise<Blob> {
  const {
    quality = 0.8,
    format = 'webp',
    maxDimensions = { width: 1920, height: 1920 }
  } = options;

  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    if (!ctx) {
      reject(new Error('Failed to get canvas context'));
      return;
    }

    img.onload = () => {
      try {
        // Calculate optimal dimensions
        const originalDimensions = {
          width: img.naturalWidth,
          height: img.naturalHeight
        };

        const targetDimensions = calculateOptimalDimensions(
          originalDimensions,
          maxDimensions
        );

        // Set canvas dimensions
        canvas.width = targetDimensions.width;
        canvas.height = targetDimensions.height;

        // Draw and compress image
        ctx.drawImage(img, 0, 0, targetDimensions.width, targetDimensions.height);

        // Convert to blob
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Failed to compress image'));
            }
          },
          `image/${format}`,
          quality
        );
      } catch (error) {
        reject(error);
      }
    };

    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };

    img.src = URL.createObjectURL(file);
  });
}

// =============================================================================
// Performance Utilities
// =============================================================================

/**
 * Preload critical images for better performance
 */
export function preloadImage(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Failed to preload image: ${src}`));
    img.src = src;
  });
}

/**
 * Preload multiple images
 */
export async function preloadImages(urls: string[]): Promise<void> {
  try {
    await Promise.all(urls.map(url => preloadImage(url)));
  } catch (error) {
    console.warn('Some images failed to preload:', error);
  }
}

/**
 * Create optimized srcSet string for responsive images
 */
export function createSrcSet(imageSet: ResponsiveImageSet): string {
  return [
    `${imageSet.small} 320w`,
    `${imageSet.medium} 640w`,
    `${imageSet.large} 1024w`,
    `${imageSet.xlarge} 1920w`
  ].join(', ');
}

// =============================================================================
// Exports
// =============================================================================

// Constants already exported above as const exports

export type {
  ImageDimensions,
  OptimizationOptions,
  ResponsiveImageSet,
  BlurPlaceholder,
  ImageValidationResult
};