/**
 * CategoryService - Place Type Management and Classification
 *
 * This service handles all category-related operations including fetching place types,
 * managing category metadata, and providing localized category data for Hebrew/RTL interface.
 * Implements RLS security for administrative functions.
 *
 * @fileoverview Category service for Rolly MVP
 * @author Rolly Development Team
 * @version 1.0.0
 */

import { createAuthenticatedSupabaseClient, executeRLSSafeQuery } from '@/lib/supabase/rls';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Category,
  CategoryCreate,
  CategoryUpdate,
  CategoryWithMeta,
  CategoryValidationError,
  CategoryNotFoundError,
  CategoryIcon
} from '@/lib/types/category';
import {
  validateCategory,
  validateCategoryCreate,
  validateCategoryUpdate,
  DEFAULT_CATEGORIES,
  sortCategoriesByHebrewName,
  sortCategoriesByEnglishName,
  generateCategoryOptions,
  findCategoryByName,
  findCategoryByIcon,
  getCategoryDisplayName
} from '@/lib/types/category';

// ============================================================================
// Service Configuration
// ============================================================================

/**
 * Cache configuration for category data
 */
const CACHE_CONFIG = {
  /** Cache TTL for category list (5 minutes) */
  CATEGORY_LIST_TTL: 5 * 60 * 1000,
  /** Cache TTL for category metadata (1 minute) */
  CATEGORY_META_TTL: 1 * 60 * 1000,
  /** Cache key prefix */
  CACHE_PREFIX: 'rolly:categories:'
} as const;

/**
 * Query limits and pagination
 */
const QUERY_LIMITS = {
  /** Maximum categories per request */
  MAX_CATEGORIES_PER_REQUEST: 100,
  /** Default page size */
  DEFAULT_PAGE_SIZE: 20,
  /** Maximum page size */
  MAX_PAGE_SIZE: 50
} as const;

// ============================================================================
// Service Class
// ============================================================================

/**
 * CategoryService provides operations for managing place categories
 */
export class CategoryService {
  private supabase: SupabaseClient;
  private cache = new Map<string, { data: unknown; expires: number }>();

  constructor(supabaseClient?: SupabaseClient) {
    this.supabase = supabaseClient || createAuthenticatedSupabaseClient();
  }

  // ==========================================================================
  // Public Read Operations
  // ==========================================================================

  /**
   * Get all categories with caching support
   */
  async getAllCategories(options?: {
    includeMetadata?: boolean;
    locale?: 'he' | 'en';
    useCache?: boolean;
  }): Promise<CategoryWithMeta[]> {
    const cacheKey = `${CACHE_CONFIG.CACHE_PREFIX}all:${JSON.stringify(options)}`;

    // Check cache first
    if (options?.useCache !== false) {
      const cached = this.getCachedData<CategoryWithMeta[]>(cacheKey);
      if (cached) return cached;
    }

    try {
      let query = this.supabase
        .from('categories')
        .select('*');

      // Add place count if metadata is requested
      if (options?.includeMetadata) {
        query = this.supabase
          .from('categories')
          .select(`
            *,
            places!categories_places_fkey (count)
          `);
      }

      const { data, error } = await query
        .order(options?.locale === 'en' ? 'name_en' : 'name_he', { ascending: true })
        .limit(QUERY_LIMITS.MAX_CATEGORIES_PER_REQUEST);

      if (error) {
        throw new Error(`Failed to fetch categories: ${error.message}`);
      }

      if (!data) {
        return [];
      }

      // Process and validate data
      const categories = data.map(item => {
        const category = validateCategory(item);
        const withMeta: CategoryWithMeta = {
          ...category,
          place_count: item.places?.[0]?.count || 0,
          is_active: true // Categories are active by default
        };
        return withMeta;
      });

      // Cache the result
      this.setCachedData(cacheKey, categories, CACHE_CONFIG.CATEGORY_LIST_TTL);

      return categories;
    } catch (error) {
      console.error('CategoryService.getAllCategories error:', error);
      throw new CategoryValidationError(
        'Failed to retrieve categories',
        undefined,
        'FETCH_ERROR'
      );
    }
  }

  /**
   * Get category by ID
   */
  async getCategoryById(id: string): Promise<Category> {
    const cacheKey = `${CACHE_CONFIG.CACHE_PREFIX}id:${id}`;

    // Check cache first
    const cached = this.getCachedData<Category>(cacheKey);
    if (cached) return cached;

    try {
      const { data, error } = await this.supabase
        .from('categories')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          throw new CategoryNotFoundError(id, 'id');
        }
        throw new Error(`Failed to fetch category: ${error.message}`);
      }

      const category = validateCategory(data);

      // Cache the result
      this.setCachedData(cacheKey, category, CACHE_CONFIG.CATEGORY_META_TTL);

      return category;
    } catch (error) {
      if (error instanceof CategoryNotFoundError) {
        throw error;
      }
      console.error('CategoryService.getCategoryById error:', error);
      throw new CategoryValidationError(
        `Failed to retrieve category with ID: ${id}`,
        'id',
        'FETCH_ERROR'
      );
    }
  }

  /**
   * Search categories by name (Hebrew or English)
   */
  async searchCategories(
    searchTerm: string,
    options?: {
      locale?: 'he' | 'en';
      limit?: number;
    }
  ): Promise<Category[]> {
    const limit = Math.min(
      options?.limit || QUERY_LIMITS.DEFAULT_PAGE_SIZE,
      QUERY_LIMITS.MAX_PAGE_SIZE
    );

    try {
      const { data, error } = await this.supabase
        .from('categories')
        .select('*')
        .or(`name_he.ilike.%${searchTerm}%,name_en.ilike.%${searchTerm}%`)
        .order(options?.locale === 'en' ? 'name_en' : 'name_he')
        .limit(limit);

      if (error) {
        throw new Error(`Failed to search categories: ${error.message}`);
      }

      if (!data) {
        return [];
      }

      return data.map(validateCategory);
    } catch (error) {
      console.error('CategoryService.searchCategories error:', error);
      throw new CategoryValidationError(
        'Failed to search categories',
        undefined,
        'SEARCH_ERROR'
      );
    }
  }

  /**
   * Get categories with place counts for analytics
   */
  async getCategoriesWithStats(): Promise<CategoryWithMeta[]> {
    const cacheKey = `${CACHE_CONFIG.CACHE_PREFIX}stats`;

    // Check cache first
    const cached = this.getCachedData<CategoryWithMeta[]>(cacheKey);
    if (cached) return cached;

    try {
      const { data, error } = await this.supabase
        .from('categories')
        .select(`
          *,
          places!category_id (
            id,
            current_accessibility_status
          )
        `)
        .order('name_he');

      if (error) {
        throw new Error(`Failed to fetch category statistics: ${error.message}`);
      }

      if (!data) {
        return [];
      }

      const categoriesWithStats = data.map(item => {
        const category = validateCategory({
          id: item.id,
          name_he: item.name_he,
          name_en: item.name_en,
          icon: item.icon,
          color: item.color
        });

        const places = item.places || [];
        const withMeta: CategoryWithMeta = {
          ...category,
          place_count: places.length,
          is_active: places.length > 0
        };

        return withMeta;
      });

      // Cache the result
      this.setCachedData(cacheKey, categoriesWithStats, CACHE_CONFIG.CATEGORY_META_TTL);

      return categoriesWithStats;
    } catch (error) {
      console.error('CategoryService.getCategoriesWithStats error:', error);
      throw new CategoryValidationError(
        'Failed to retrieve category statistics',
        undefined,
        'STATS_ERROR'
      );
    }
  }

  // ==========================================================================
  // Administrative Operations (RLS Protected)
  // ==========================================================================

  /**
   * Create a new category (admin only)
   */
  async createCategory(categoryData: CategoryCreate): Promise<Category> {
    try {
      // Validate input data
      const validatedData = validateCategoryCreate(categoryData);

      // Check for duplicates
      const existingByName = await this.findByName(validatedData.name_he);
      if (existingByName) {
        throw new CategoryValidationError(
          `Category with Hebrew name "${validatedData.name_he}" already exists`,
          'name_he',
          'DUPLICATE_NAME'
        );
      }

      const existingByIcon = await this.findByIcon(validatedData.icon);
      if (existingByIcon) {
        throw new CategoryValidationError(
          `Category with icon "${validatedData.icon}" already exists`,
          'icon',
          'DUPLICATE_ICON'
        );
      }

      // Insert new category
      const { data, error } = await executeRLSSafeQuery(
        this.supabase,
        'categories',
        'insert',
        validatedData
      );

      if (error) {
        throw new Error(`Failed to create category: ${error.message}`);
      }

      if (!data || !data[0]) {
        throw new Error('No data returned from category creation');
      }

      const newCategory = validateCategory(data[0]);

      // Clear cache
      this.clearCategoryCache();

      return newCategory;
    } catch (error) {
      if (error instanceof CategoryValidationError) {
        throw error;
      }
      console.error('CategoryService.createCategory error:', error);
      throw new CategoryValidationError(
        'Failed to create category',
        undefined,
        'CREATE_ERROR'
      );
    }
  }

  /**
   * Update an existing category (admin only)
   */
  async updateCategory(id: string, updates: CategoryUpdate): Promise<Category> {
    try {
      // Validate input data
      const validatedUpdates = validateCategoryUpdate(updates);

      // Check if category exists
      const existingCategory = await this.getCategoryById(id);

      // Check for name conflicts (if name is being updated)
      if (validatedUpdates.name_he && validatedUpdates.name_he !== existingCategory.name_he) {
        const conflicting = await this.findByName(validatedUpdates.name_he);
        if (conflicting && conflicting.id !== id) {
          throw new CategoryValidationError(
            `Category with Hebrew name "${validatedUpdates.name_he}" already exists`,
            'name_he',
            'DUPLICATE_NAME'
          );
        }
      }

      // Check for icon conflicts (if icon is being updated)
      if (validatedUpdates.icon && validatedUpdates.icon !== existingCategory.icon) {
        const conflicting = await this.findByIcon(validatedUpdates.icon);
        if (conflicting && conflicting.id !== id) {
          throw new CategoryValidationError(
            `Category with icon "${validatedUpdates.icon}" already exists`,
            'icon',
            'DUPLICATE_ICON'
          );
        }
      }

      // Update category
      const { data, error } = await executeRLSSafeQuery(
        this.supabase,
        'categories',
        'update',
        validatedUpdates,
        { filter: { column: 'id', operator: 'eq', value: id } }
      );

      if (error) {
        throw new Error(`Failed to update category: ${error.message}`);
      }

      if (!data || !data[0]) {
        throw new CategoryNotFoundError(id, 'id');
      }

      const updatedCategory = validateCategory(data[0]);

      // Clear cache
      this.clearCategoryCache();

      return updatedCategory;
    } catch (error) {
      if (error instanceof CategoryValidationError || error instanceof CategoryNotFoundError) {
        throw error;
      }
      console.error('CategoryService.updateCategory error:', error);
      throw new CategoryValidationError(
        `Failed to update category with ID: ${id}`,
        undefined,
        'UPDATE_ERROR'
      );
    }
  }

  /**
   * Delete a category (admin only)
   * Note: This will fail if places are associated with this category
   */
  async deleteCategory(id: string): Promise<void> {
    try {
      // Check if category exists and has no associated places
      const category = await this.getCategoryById(id);

      const { count: placeCount, error: countError } = await this.supabase
        .from('places')
        .select('id', { count: 'exact', head: true })
        .eq('category_id', id);

      if (countError) {
        throw new Error(`Failed to check place associations: ${countError.message}`);
      }

      if (placeCount && placeCount > 0) {
        throw new CategoryValidationError(
          `Cannot delete category "${category.name_he}" - it has ${placeCount} associated places`,
          'id',
          'HAS_ASSOCIATIONS'
        );
      }

      // Delete category
      const { error } = await executeRLSSafeQuery(
        this.supabase,
        'categories',
        'delete',
        null,
        { filter: { column: 'id', operator: 'eq', value: id } }
      );

      if (error) {
        throw new Error(`Failed to delete category: ${error.message}`);
      }

      // Clear cache
      this.clearCategoryCache();
    } catch (error) {
      if (error instanceof CategoryValidationError || error instanceof CategoryNotFoundError) {
        throw error;
      }
      console.error('CategoryService.deleteCategory error:', error);
      throw new CategoryValidationError(
        `Failed to delete category with ID: ${id}`,
        undefined,
        'DELETE_ERROR'
      );
    }
  }

  // ==========================================================================
  // Utility Methods
  // ==========================================================================

  /**
   * Find category by name (Hebrew or English)
   */
  private async findByName(name: string): Promise<Category | null> {
    try {
      const { data, error } = await this.supabase
        .from('categories')
        .select('*')
        .or(`name_he.eq.${name},name_en.eq.${name}`)
        .maybeSingle();

      if (error) {
        return null;
      }

      return data ? validateCategory(data) : null;
    } catch {
      return null;
    }
  }

  /**
   * Find category by icon
   */
  private async findByIcon(icon: string): Promise<Category | null> {
    try {
      const { data, error } = await this.supabase
        .from('categories')
        .select('*')
        .eq('icon', icon)
        .maybeSingle();

      if (error) {
        return null;
      }

      return data ? validateCategory(data) : null;
    } catch {
      return null;
    }
  }

  /**
   * Generate category options for UI components
   */
  async getCategoryOptions(locale: 'he' | 'en' = 'he') {
    const categories = await this.getAllCategories({ locale, useCache: true });
    return generateCategoryOptions(categories, locale);
  }

  /**
   * Seed default categories (for development/setup)
   */
  async seedDefaultCategories(): Promise<void> {
    try {
      const existingCategories = await this.getAllCategories({ useCache: false });

      if (existingCategories.length > 0) {
        console.log('Categories already exist, skipping seed');
        return;
      }

      for (const categoryData of DEFAULT_CATEGORIES) {
        try {
          await this.createCategory(categoryData);
        } catch (error) {
          console.warn(`Failed to seed category ${categoryData.name_he}:`, error);
        }
      }

      console.log(`Seeded ${DEFAULT_CATEGORIES.length} default categories`);
    } catch (error) {
      console.error('CategoryService.seedDefaultCategories error:', error);
      throw new CategoryValidationError(
        'Failed to seed default categories',
        undefined,
        'SEED_ERROR'
      );
    }
  }

  // ==========================================================================
  // Cache Management
  // ==========================================================================

  /**
   * Get cached data if valid
   */
  private getCachedData<T>(key: string): T | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() < cached.expires) {
      return cached.data as T;
    }
    this.cache.delete(key);
    return null;
  }

  /**
   * Set cached data with expiration
   */
  private setCachedData(key: string, data: unknown, ttl: number): void {
    this.cache.set(key, {
      data,
      expires: Date.now() + ttl
    });
  }

  /**
   * Clear all category-related cache
   */
  private clearCategoryCache(): void {
    for (const key of this.cache.keys()) {
      if (key.startsWith(CACHE_CONFIG.CACHE_PREFIX)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Clear specific cache entry
   */
  clearCache(key?: string): void {
    if (key) {
      this.cache.delete(`${CACHE_CONFIG.CACHE_PREFIX}${key}`);
    } else {
      this.clearCategoryCache();
    }
  }
}

// ============================================================================
// Service Factory
// ============================================================================

/**
 * Create a new CategoryService instance
 */
export function createCategoryService(supabaseClient?: SupabaseClient): CategoryService {
  return new CategoryService(supabaseClient);
}

/**
 * Singleton instance for shared usage
 */
let categoryServiceInstance: CategoryService | null = null;

/**
 * Get shared CategoryService instance
 */
export function getCategoryService(): CategoryService {
  if (!categoryServiceInstance) {
    categoryServiceInstance = new CategoryService();
  }
  return categoryServiceInstance;
}

// ============================================================================
// Exports
// ============================================================================

// CategoryService already exported as class above
export type { CategoryWithMeta };

// Re-export types from category types
export type {
  Category,
  CategoryCreate,
  CategoryUpdate,
  CategoryIcon,
  CategoryValidationError,
  CategoryNotFoundError
} from '@/lib/types/category';