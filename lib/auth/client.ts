'use client'

import { useSession, signIn, signOut } from 'next-auth/react'
import type { Session } from 'next-auth'

// Extended Session type to match our server-side definition
interface ExtendedSession extends Session {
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

// Hook for client-side auth state
export function useAuth() {
  const { data: session, status } = useSession()

  return {
    session: session as ExtendedSession | null,
    status,
    isAuthenticated: !!session?.user,
    isLoading: status === 'loading',
    user: session?.user,
    signIn,
    signOut,
  }
}

// Helper function to check if user has minimum trust score
export function useHasMinimumTrust(minScore: number = 1.0): boolean {
  const { session } = useAuth()
  return !!(session?.user?.trustScore && session.user.trustScore >= minScore)
}

// Helper function to check if user is verified
export function useIsVerified(): boolean {
  const { session } = useAuth()
  return !!session?.user?.verified
}

// Sign in with Google
export async function signInWithGoogle() {
  return signIn('google', {
    callbackUrl: '/',
    redirect: true
  })
}

// Sign out and redirect to home
export async function signOutUser() {
  return signOut({
    callbackUrl: '/',
    redirect: true
  })
}