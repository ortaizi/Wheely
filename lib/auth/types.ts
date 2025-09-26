import type { DefaultSession, DefaultUser, Session } from 'next-auth'
import type { JWT, DefaultJWT } from 'next-auth/jwt'

// Extend the built-in session types
declare module 'next-auth' {
  interface Session extends DefaultSession {
    user: {
      id: string
      email: string
      name?: string | null
      image?: string | null
      trustScore?: number
      reportCount?: number
      verified?: boolean
    }
    accessToken?: string
  }

  interface User extends DefaultUser {
    id: string
    email: string
    trustScore?: number
    reportCount?: number
    verified?: boolean
  }
}

// Extend the built-in JWT types
declare module 'next-auth/jwt' {
  interface JWT extends DefaultJWT {
    accessToken?: string
    trustScore?: number
    reportCount?: number
    verified?: boolean
  }
}

// User trust levels enum
export enum TrustLevel {
  NEWCOMER = 1.0,
  EXPERIENCED = 2.0,
  TRUSTED = 2.5,
  VERIFIED = 3.0,
}

// Authentication error types
export interface AuthError {
  message: string
  code: string
  details?: string
}

// User profile interface for our database
export interface UserProfile {
  id: string
  email: string
  created_at: string
  trust_score: number
  report_count: number
  verified: boolean
}

// Authentication state interface
export interface AuthState {
  isAuthenticated: boolean
  isLoading: boolean
  user: Session['user'] | null
  session: Session | null
  error: AuthError | null
}