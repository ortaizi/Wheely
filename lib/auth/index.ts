// Authentication configuration
export { authOptions, getServerAuthSession, requireAuth, hasMinimumTrust, isVerifiedUser } from './config'

// Client-side auth hooks and utilities
export { useAuth, useHasMinimumTrust, useIsVerified, signInWithGoogle, signOutUser } from './client'

// Type definitions
export type { AuthError, UserProfile, AuthState } from './types'
export { TrustLevel } from './types'

// Note: AuthProviders is imported directly from './providers' in components due to .tsx extension