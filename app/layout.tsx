import { Heebo, Noto_Sans_Hebrew } from 'next/font/google'
import './globals.css'
import { AuthProviders } from '@/lib/auth/providers'
import { AnalyticsProvider } from '@/lib/analytics'
import { AccessibilityErrorBoundary } from '@/components/error-boundary/AccessibilityErrorBoundary'
import { ConsentBannerWrapper } from '@/components/analytics/ConsentBannerWrapper'
import { AnalyticsSetup } from '@/components/analytics/AnalyticsIntegration'
import { RTLProvider } from '@/components/layout/RTLLayout'
import { OfflineIndicator, OfflineStatusBar } from '@/src/components/ui/OfflineIndicator'

const heebo = Heebo({
  subsets: ['latin', 'hebrew'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-heebo',
  fallback: ['system-ui', 'arial']
})

const notoSansHebrew = Noto_Sans_Hebrew({
  subsets: ['hebrew', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-noto-hebrew',
  fallback: ['system-ui', 'arial']
})

export const metadata = {
  title: 'Rolly - נגישות בכיסוי צפוי',
  description: 'פלטפורמת קהילה לדיווח ומעקב אחר נגישות למקומות ציבוריים במכרח כיסא גלגלים',
  manifest: '/manifest.json',
  icons: {
    icon: '/icons/icon-192x192.png',
    shortcut: '/favicon.ico',
    apple: '/icons/icon-192x192.png',
  },
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#008080',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="he" dir="rtl">
      <body className={`${heebo.className} ${heebo.variable} ${notoSansHebrew.variable}`}>
        <AccessibilityErrorBoundary
          context={{
            language: 'he',
            userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
          }}
          resetOnPropsChange={true}
        >
          <RTLProvider defaultDirection="rtl">
            <AnalyticsProvider requireConsent={true}>
              <AuthProviders>
                <AnalyticsSetup />
                <OfflineStatusBar />
                <div id="root">{children}</div>
                <OfflineIndicator />
                <ConsentBannerWrapper />
              </AuthProviders>
            </AnalyticsProvider>
          </RTLProvider>
        </AccessibilityErrorBoundary>
      </body>
    </html>
  )
}