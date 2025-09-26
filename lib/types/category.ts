/**
 * Category model with Hebrew/English names for place classification
 * @fileoverview Core category types, validation, and utilities for the Rolly MVP
 *
 * Based on:
 * - Data Model: /specs/001-rolly-mvp-full/data-model.md
 * - API Schema: /specs/001-rolly-mvp-full/contracts/api-schema.yaml
 * - Constitutional Requirements: Hebrew/RTL support, validation, type safety
 */

import { z } from 'zod';

// ============================================================================
// Core Category Types
// ============================================================================

/**
 * Base Category interface from database schema
 */
export interface Category {
  /** Unique category identifier */
  id: string;
  /** Hebrew name for RTL interface (primary) */
  name_he: string;
  /** English name for reference */
  name_en: string;
  /** Icon identifier for map pins and UI */
  icon: string;
  /** Hex color code for categorization */
  color: string;
}

/**
 * Category creation payload (without generated ID)
 */
export interface CategoryCreate {
  name_he: string;
  name_en: string;
  icon: string;
  color: string;
}

/**
 * Category update payload (partial fields)
 */
export interface CategoryUpdate {
  name_he?: string;
  name_en?: string;
  icon?: string;
  color?: string;
}

/**
 * Category with additional metadata for API responses
 */
export interface CategoryWithMeta extends Category {
  /** Number of places in this category */
  place_count?: number;
  /** Whether this category is active/visible */
  is_active?: boolean;
  /** Sort order for display */
  sort_order?: number;
}

// ============================================================================
// Validation Schemas
// ============================================================================

/**
 * Hex color validation regex
 */
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

/**
 * Hebrew text validation (basic check for Hebrew characters)
 */
const HEBREW_TEXT_REGEX = /[\u0590-\u05FF]/;

/**
 * Zod schema for Category validation
 */
const CategorySchema = z.object({
  id: z.string().uuid('Category ID must be a valid UUID'),
  name_he: z
    .string()
    .min(1, 'Hebrew name is required')
    .max(100, 'Hebrew name must be 100 characters or less')
    .refine(
      (val) => HEBREW_TEXT_REGEX.test(val),
      'Hebrew name must contain Hebrew characters'
    ),
  name_en: z
    .string()
    .min(1, 'English name is required')
    .max(100, 'English name must be 100 characters or less'),
  icon: z
    .string()
    .min(1, 'Icon identifier is required')
    .max(50, 'Icon identifier must be 50 characters or less')
    .regex(/^[a-z-]+$/, 'Icon must be lowercase letters and hyphens only'),
  color: z
    .string()
    .regex(HEX_COLOR_REGEX, 'Color must be a valid hex color code (#RRGGBB)')
});

/**
 * Zod schema for Category creation
 */
const CategoryCreateSchema = CategorySchema.omit({ id: true });

/**
 * Zod schema for Category updates (partial)
 */
const CategoryUpdateSchema = CategoryCreateSchema.partial();

// ============================================================================
// Default Categories (from data-model.md)
// ============================================================================

/**
 * Default categories for initial database seeding
 */
const DEFAULT_CATEGORIES: CategoryCreate[] = [
  {
    name_he: 'בית קפה',
    name_en: 'Cafe',
    icon: 'coffee',
    color: '#8B4513'
  },
  {
    name_he: 'בית חולים',
    name_en: 'Hospital',
    icon: 'hospital',
    color: '#FF4444'
  },
  {
    name_he: 'ספרייה',
    name_en: 'Library',
    icon: 'book',
    color: '#4169E1'
  },
  {
    name_he: 'תחנת רכבת',
    name_en: 'Train Station',
    icon: 'train',
    color: '#228B22'
  },
  {
    name_he: 'מרכז קניות',
    name_en: 'Shopping Center',
    icon: 'shopping',
    color: '#FF69B4'
  },
  {
    name_he: 'פארק',
    name_en: 'Park',
    icon: 'tree',
    color: '#32CD32'
  },
  {
    name_he: 'מסעדה',
    name_en: 'Restaurant',
    icon: 'restaurant',
    color: '#FF6347'
  },
  {
    name_he: 'בנק',
    name_en: 'Bank',
    icon: 'bank',
    color: '#4682B4'
  },
  {
    name_he: 'דואר',
    name_en: 'Post Office',
    icon: 'mail',
    color: '#DAA520'
  },
  {
    name_he: 'בית מרקחת',
    name_en: 'Pharmacy',
    icon: 'pharmacy',
    color: '#00CED1'
  }
];

// ============================================================================
// Type Guards
// ============================================================================

/**
 * Type guard to check if an object is a valid Category
 */
export function isCategory(obj: unknown): obj is Category {
  try {
    CategorySchema.parse(obj);
    return true;
  } catch {
    return false;
  }
}

/**
 * Type guard to check if an object is a valid CategoryCreate
 */
export function isCategoryCreate(obj: unknown): obj is CategoryCreate {
  try {
    CategoryCreateSchema.parse(obj);
    return true;
  } catch {
    return false;
  }
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get category display name based on locale
 */
export function getCategoryDisplayName(
  category: Category,
  locale: 'he' | 'en' = 'he'
): string {
  return locale === 'he' ? category.name_he : category.name_en;
}

/**
 * Validate category data and return parsed result
 */
export function validateCategory(data: unknown): Category {
  return CategorySchema.parse(data);
}

/**
 * Validate category creation data
 */
export function validateCategoryCreate(data: unknown): CategoryCreate {
  return CategoryCreateSchema.parse(data);
}

/**
 * Validate category update data
 */
export function validateCategoryUpdate(data: unknown): CategoryUpdate {
  return CategoryUpdateSchema.parse(data);
}

/**
 * Check if a hex color is valid
 */
export function isValidHexColor(color: string): boolean {
  return HEX_COLOR_REGEX.test(color);
}

/**
 * Check if text contains Hebrew characters
 */
export function containsHebrew(text: string): boolean {
  return HEBREW_TEXT_REGEX.test(text);
}

/**
 * Sort categories by Hebrew name (for RTL interface)
 */
export function sortCategoriesByHebrewName(categories: Category[]): Category[] {
  return [...categories].sort((a, b) =>
    a.name_he.localeCompare(b.name_he, 'he-IL')
  );
}

/**
 * Sort categories by English name
 */
export function sortCategoriesByEnglishName(categories: Category[]): Category[] {
  return [...categories].sort((a, b) =>
    a.name_en.localeCompare(b.name_en, 'en-US')
  );
}

/**
 * Find category by name (Hebrew or English)
 */
export function findCategoryByName(
  categories: Category[],
  name: string
): Category | undefined {
  return categories.find(
    cat => cat.name_he === name || cat.name_en === name
  );
}

/**
 * Find category by icon identifier
 */
export function findCategoryByIcon(
  categories: Category[],
  icon: string
): Category | undefined {
  return categories.find(cat => cat.icon === icon);
}

/**
 * Get all unique colors from categories
 */
export function getCategoryColors(categories: Category[]): string[] {
  const colorSet = new Set(categories.map(cat => cat.color));
  return Array.from(colorSet);
}

/**
 * Convert category to display object for UI components
 */
export function categoryToDisplayObject(
  category: Category,
  locale: 'he' | 'en' = 'he'
) {
  return {
    id: category.id,
    name: getCategoryDisplayName(category, locale),
    icon: category.icon,
    color: category.color,
    label: getCategoryDisplayName(category, locale),
    value: category.id
  };
}

/**
 * Generate category options for select components
 */
export function generateCategoryOptions(
  categories: Category[],
  locale: 'he' | 'en' = 'he'
) {
  const sorted = locale === 'he'
    ? sortCategoriesByHebrewName(categories)
    : sortCategoriesByEnglishName(categories);

  return sorted.map(category => categoryToDisplayObject(category, locale));
}

// ============================================================================
// Error Types
// ============================================================================

/**
 * Category validation error
 */
export class CategoryValidationError extends Error {
  constructor(
    message: string,
    public field?: string,
    public code?: string
  ) {
    super(message);
    this.name = 'CategoryValidationError';
  }
}

/**
 * Category not found error
 */
export class CategoryNotFoundError extends Error {
  constructor(
    identifier: string,
    public identifierType: 'id' | 'name' | 'icon' = 'id'
  ) {
    super(`Category not found: ${identifier}`);
    this.name = 'CategoryNotFoundError';
  }
}

// ============================================================================
// Constants
// ============================================================================

/**
 * Available icons for categories
 */
const AVAILABLE_ICONS = [
  'coffee', 'hospital', 'book', 'train', 'shopping', 'tree',
  'restaurant', 'bank', 'mail', 'pharmacy', 'school', 'gas-station',
  'hotel', 'gym', 'theater', 'museum', 'church', 'mosque',
  'synagogue', 'beach', 'mountain', 'building', 'home', 'office'
] as const;

/**
 * Category icon type
 */
export type CategoryIcon = typeof AVAILABLE_ICONS[number];

/**
 * Accessibility-safe color palette for categories
 */
const CATEGORY_COLORS = {
  // Primary colors (high contrast)
  PRIMARY_BLUE: '#4169E1',
  PRIMARY_GREEN: '#228B22',
  PRIMARY_RED: '#FF4444',
  PRIMARY_ORANGE: '#FF6347',

  // Secondary colors
  SECONDARY_PURPLE: '#8A2BE2',
  SECONDARY_TEAL: '#00CED1',
  SECONDARY_PINK: '#FF69B4',
  SECONDARY_BROWN: '#8B4513',

  // Neutral colors
  NEUTRAL_GRAY: '#708090',
  NEUTRAL_SLATE: '#4682B4',
  NEUTRAL_GOLD: '#DAA520',
  NEUTRAL_OLIVE: '#556B2F'
} as const;

/**
 * Validation constraints
 */
const CATEGORY_CONSTRAINTS = {
  NAME_MIN_LENGTH: 1,
  NAME_MAX_LENGTH: 100,
  ICON_MAX_LENGTH: 50,
  MAX_CATEGORIES: 50, // Practical limit for UI usability
  COLOR_FORMAT: 'hex' // #RRGGBB format required
} as const;

// ============================================================================
// Exports
// ============================================================================

export {
  CategorySchema,
  CategoryCreateSchema,
  CategoryUpdateSchema,
  DEFAULT_CATEGORIES,
  AVAILABLE_ICONS,
  CATEGORY_COLORS,
  CATEGORY_CONSTRAINTS
};