/**
 * Class Name Utility - Tailwind CSS Helper
 *
 * Combines clsx and tailwind-merge for optimal class handling.
 * Merges Tailwind classes intelligently and handles conditional classes.
 *
 * Based on shadcn/ui utility pattern.
 */

import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Combine and merge CSS class names
 *
 * @param inputs - Class names, conditionals, or arrays
 * @returns Merged and deduplicated class string
 *
 * @example
 * ```tsx
 * cn('px-4 py-2', isActive && 'bg-blue-500', 'text-white')
 * cn(['px-4', 'py-2'], { 'bg-blue-500': isActive })
 * ```
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export default cn;