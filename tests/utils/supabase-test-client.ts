import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Creates a Supabase client configured for testing
 * Uses local Supabase instance when available, otherwise falls back to test environment
 */
export function createSupabaseTestClient(): SupabaseClient {
  const supabaseUrl = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Creates a Supabase client with service role key for admin operations in tests
 */
export function createSupabaseServiceClient(): SupabaseClient {
  const supabaseUrl = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Utility function to clean up test data
 */
export async function cleanupTestData(supabase: SupabaseClient, testUserId: string) {
  try {
    // Clean up in reverse dependency order
    await supabase.from('photos').delete().eq('place_id', `test-place-${testUserId}`);
    await supabase.from('reports').delete().eq('user_id', testUserId);
    await supabase.from('places').delete().eq('name', `Test Place ${testUserId}`);
    await supabase.from('users').delete().eq('id', testUserId);
  } catch (error) {
    console.warn('Cleanup error (expected in some cases):', error);
  }
}

/**
 * Creates test user data with specific trust score and report count
 */
export async function createTestUser(
  supabase: SupabaseClient,
  overrides: Partial<{
    email: string;
    trust_score: number;
    report_count: number;
    verified: boolean;
  }> = {}
) {
  const email = overrides.email || `test-${Date.now()}@example.com`;
  const password = 'test-password-123';

  // Create auth user
  const { data: { user }, error: authError } = await supabase.auth.signUp({
    email,
    password,
  });

  if (authError) throw authError;
  if (!user) throw new Error('User creation failed');

  // Insert into users table
  const userData = {
    id: user.id,
    email,
    trust_score: overrides.trust_score ?? 1.0,
    report_count: overrides.report_count ?? 0,
    verified: overrides.verified ?? false,
    created_at: new Date().toISOString(),
  };

  const { error: insertError } = await supabase.from('users').insert(userData);
  if (insertError) throw insertError;

  return { user, userData };
}

/**
 * Creates test place data
 */
export async function createTestPlace(
  supabase: SupabaseClient,
  overrides: Partial<{
    name: string;
    address: string;
    lat: number;
    lng: number;
    current_accessibility_status: string;
    confidence_score: number;
    category_id: string;
  }> = {}
) {
  const placeData = {
    name: overrides.name || `Test Place ${Date.now()}`,
    address: overrides.address || 'Test Address 123, Tel Aviv',
    location: `POINT(${overrides.lng || 34.7818} ${overrides.lat || 32.0853})`,
    current_accessibility_status: overrides.current_accessibility_status || 'accessible',
    confidence_score: overrides.confidence_score ?? 0.8,
    category_id: overrides.category_id,
  };

  const { data, error } = await supabase.from('places').insert(placeData).select().single();
  if (error) throw error;

  return data;
}

/**
 * Waits for a condition to be true (useful for async operations)
 */
export async function waitForCondition(
  condition: () => Promise<boolean> | boolean,
  timeoutMs: number = 5000,
  intervalMs: number = 100
): Promise<void> {
  const startTime = Date.now();

  while (Date.now() - startTime < timeoutMs) {
    if (await condition()) {
      return;
    }
    await new Promise(resolve => setTimeout(resolve, intervalMs));
  }

  throw new Error(`Condition not met within ${timeoutMs}ms`);
}