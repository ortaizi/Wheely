import { NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import { SupabaseAdapter } from '@auth/supabase-adapter'
import { createClient } from '@supabase/supabase-js'
import type { JWT } from 'next-auth/jwt'
import type { Session, User } from 'next-auth'

// Create Supabase client for NextAuth adapter
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    db: {
      schema: 'next_auth',
    },
  }
)

// Extended User type to include our custom fields
interface ExtendedUser extends User {
  id: string
  email: string
  trustScore?: number
  reportCount?: number
  verified?: boolean
}

// Extended Session type
interface ExtendedSession extends Session {
  user: ExtendedUser
  accessToken?: string
}

// Extended JWT type
interface ExtendedJWT extends JWT {
  accessToken?: string
  trustScore?: number
  reportCount?: number
  verified?: boolean
}

export const authOptions: NextAuthOptions = {
  adapter: SupabaseAdapter({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL!,
    secret: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  }),

  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          prompt: 'consent',
          access_type: 'offline',
          response_type: 'code',
          scope: 'openid email profile',
        },
      },
    }),
  ],

  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },

  jwt: {
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },

  pages: {
    signIn: '/auth/signin',
    signOut: '/auth/signout',
    error: '/auth/error',
  },

  callbacks: {
    async signIn({ user, account, profile }) {
      // Allow sign in if user exists or this is a valid OAuth account
      if (account?.provider === 'google' && profile?.email) {
        return true
      }
      return false
    },

    async jwt({ token, user, account }: { token: ExtendedJWT; user?: ExtendedUser; account?: any }) {
      // Initial sign in
      if (account && user) {
        token.accessToken = account.access_token
        token.sub = user.id

        // Get user data from our users table
        try {
          const userClient = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
          )

          const { data: userData, error } = await userClient
            .from('users')
            .select('trust_score, report_count, verified')
            .eq('email', user.email)
            .single()

          if (!error && userData) {
            token.trustScore = userData.trust_score
            token.reportCount = userData.report_count
            token.verified = userData.verified
          } else {
            // Create user record if doesn't exist
            await userClient
              .from('users')
              .insert({
                email: user.email,
                trust_score: 1.0,
                report_count: 0,
                verified: false,
              })
              .select()
              .single()

            token.trustScore = 1.0
            token.reportCount = 0
            token.verified = false
          }
        } catch (error) {
          console.error('Error fetching/creating user data:', error)
          // Set defaults if database operation fails
          token.trustScore = 1.0
          token.reportCount = 0
          token.verified = false
        }
      }

      return token
    },

    async session({ session, token }: { session: ExtendedSession; token: ExtendedJWT }) {
      // Send properties to the client
      if (token.sub) {
        session.user.id = token.sub
        session.user.trustScore = token.trustScore
        session.user.reportCount = token.reportCount
        session.user.verified = token.verified
        session.accessToken = token.accessToken
      }

      return session
    },

    async redirect({ url, baseUrl }) {
      // Allows relative callback URLs
      if (url.startsWith('/')) return `${baseUrl}${url}`
      // Allows callback URLs on the same origin
      else if (new URL(url).origin === baseUrl) return url
      return baseUrl
    },
  },

  events: {
    async signIn({ user, isNewUser }) {
      if (isNewUser) {
        console.log(`New user signed in: ${user.email}`)
        // Could trigger welcome email or analytics event here
      }
    },

    async signOut({ token }) {
      console.log(`User signed out: ${token?.email}`)
    },
  },

  debug: process.env.NODE_ENV === 'development',
}

// Helper function to get server-side auth session
export async function getServerAuthSession() {
  const { getServerSession } = await import('next-auth')
  return getServerSession(authOptions)
}

// Helper function to validate if user is authenticated
export function requireAuth(session: ExtendedSession | null): session is ExtendedSession {
  return !!session?.user?.id
}

// Helper function to check if user has minimum trust score
export function hasMinimumTrust(session: ExtendedSession | null, minScore: number = 1.0): boolean {
  return requireAuth(session) && (session.user.trustScore ?? 0) >= minScore
}

// Helper function to check if user is verified
export function isVerifiedUser(session: ExtendedSession | null): boolean {
  return requireAuth(session) && !!session.user.verified
}