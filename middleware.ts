import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { securityMiddleware } from './lib/security/middleware'

// Security headers for Zero Trust architecture
const securityHeaders = {
  // Prevent MIME type sniffing
  'X-Content-Type-Options': 'nosniff',
  // Prevent clickjacking
  'X-Frame-Options': 'DENY',
  // XSS protection
  'X-XSS-Protection': '1; mode=block',
  // Referrer policy for privacy
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // Permissions policy for security
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self), payment=()',
}

// Content Security Policy for the PWA
const cspHeader = `
  default-src 'self';
  script-src 'self' 'unsafe-eval' 'unsafe-inline' https://api.mapbox.com;
  style-src 'self' 'unsafe-inline' https://api.mapbox.com https://fonts.googleapis.com;
  img-src 'self' blob: data: https: https://api.mapbox.com *.googleapis.com *.gstatic.com;
  font-src 'self' https://fonts.gstatic.com;
  connect-src 'self' https://api.mapbox.com https://*.supabase.co wss://*.supabase.co;
  worker-src 'self' blob:;
  child-src 'self';
  object-src 'none';
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'none';
  upgrade-insecure-requests;
`.replace(/\s+/g, ' ').trim()

// Routes that require authentication
const protectedRoutes = [
  '/api/reports',
  '/api/reports/*',
  '/api/user/profile',
  '/api/places/*/reports',
  '/profile',
  '/reports/new',
]

// Public routes that don't require authentication
const publicRoutes = [
  '/',
  '/api/places',
  '/api/places/*',
  '/api/categories',
  '/api/auth/*',
  '/auth/*',
  '/manifest.json',
  '/sw.js',
  '/robots.txt',
  '/favicon.ico',
  '/_next/*',
  '/static/*',
]

// Function to check if a path matches any pattern in an array
function matchesPattern(path: string, patterns: string[]): boolean {
  return patterns.some(pattern => {
    if (pattern.endsWith('*')) {
      return path.startsWith(pattern.slice(0, -1))
    }
    return path === pattern
  })
}

// Main middleware function
export default withAuth(
  async function middleware(req: NextRequest) {
    const url = req.nextUrl.clone()
    const pathname = url.pathname

    // Apply advanced security middleware first
    const securityResponse = securityMiddleware(req)
    if (securityResponse) {
      return securityResponse
    }

    // Get the response
    const response = NextResponse.next()

    // Set security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value)
    })

    // Set CSP header
    response.headers.set('Content-Security-Policy', cspHeader)

    // Handle Hebrew/RTL locale detection and routing
    if (pathname === '/') {
      const acceptLanguage = req.headers.get('accept-language') || ''
      const isHebrewPreferred = acceptLanguage.includes('he') || acceptLanguage.includes('iw')

      // Set locale hint for the application
      if (isHebrewPreferred) {
        response.headers.set('X-Locale-Hint', 'he')
      }
    }

    // PWA-specific handling
    if (pathname === '/manifest.json') {
      response.headers.set('Content-Type', 'application/manifest+json')
      response.headers.set('Cache-Control', 'public, max-age=86400') // 24 hours
    }

    if (pathname === '/sw.js') {
      response.headers.set('Content-Type', 'application/javascript')
      response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate')
      response.headers.set('Service-Worker-Allowed', '/')
    }

    // API rate limiting headers (basic implementation)
    if (pathname.startsWith('/api/')) {
      const clientIp = req.ip || req.headers.get('x-forwarded-for') || 'unknown'
      response.headers.set('X-Client-IP', clientIp)

      // Set CORS headers for API endpoints
      response.headers.set('Access-Control-Allow-Origin', process.env.NEXTAUTH_URL || 'http://localhost:3000')
      response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
      response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With')
      response.headers.set('Access-Control-Allow-Credentials', 'true')
    }

    // Handle protected API routes
    if (pathname.startsWith('/api/') && matchesPattern(pathname, protectedRoutes)) {
      const token = req.headers.get('authorization')?.replace('Bearer ', '') ||
                   req.cookies.get('next-auth.session-token')?.value ||
                   req.cookies.get('__Secure-next-auth.session-token')?.value

      if (!token) {
        return new NextResponse(
          JSON.stringify({
            error: 'Authentication required',
            message: 'You must be signed in to access this resource',
            code: 'UNAUTHORIZED'
          }),
          {
            status: 401,
            headers: {
              'Content-Type': 'application/json',
              ...Object.fromEntries(Object.entries(securityHeaders))
            }
          }
        )
      }
    }

    // Redirect unauthenticated users from protected pages
    if (matchesPattern(pathname, protectedRoutes) && !pathname.startsWith('/api/')) {
      const signInUrl = new URL('/auth/signin', req.url)
      signInUrl.searchParams.set('callbackUrl', req.url)
      return NextResponse.redirect(signInUrl)
    }

    return response
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const pathname = req.nextUrl.pathname

        // Allow access to public routes
        if (matchesPattern(pathname, publicRoutes)) {
          return true
        }

        // Allow access to protected routes only if authenticated
        if (matchesPattern(pathname, protectedRoutes)) {
          return !!token
        }

        // Allow access to all other routes by default
        return true
      },
    },
    pages: {
      signIn: '/auth/signin',
      error: '/auth/error',
    },
  }
)

// Configure which routes the middleware should run on
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|static/).*)',
  ],
}