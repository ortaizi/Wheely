/**
 * Test Setup for Rolly MVP
 *
 * This file sets up the testing environment for contract tests.
 * These tests are designed to FAIL before implementation (TDD approach).
 */

import { beforeAll, afterAll } from 'vitest';
import { config } from 'dotenv';
import '@testing-library/jest-dom';

// Load environment variables for testing
config({ path: '.env.local' });

// Set default test environment variables if not provided
process.env.NEXT_PUBLIC_SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost:54321';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'test-key';
process.env.NEXT_PUBLIC_BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

// Global test setup
beforeAll(async () => {
  console.log('🧪 Setting up contract tests for Rolly MVP');
  console.log('⚠️  These tests are designed to FAIL before implementation (TDD approach)');
  console.log(`🔗 Testing against: ${process.env.NEXT_PUBLIC_BASE_URL}`);
  console.log(`🗄️  Database: ${process.env.NEXT_PUBLIC_SUPABASE_URL}`);
});

// Global test cleanup
afterAll(async () => {
  console.log('✅ Contract test suite completed');
});

// Global error handler for unhandled rejections in tests
process.on('unhandledRejection', (reason, promise) => {
  console.warn('Unhandled Rejection at:', promise, 'reason:', reason);
});