/**
 * Analytics Consent Banner Wrapper
 *
 * Handles display of privacy consent banner with Hebrew/RTL support
 * Integrates with analytics provider and respects user preferences
 */

'use client';

import { useConsentBanner, ConsentBanner } from '@/lib/analytics';

export function ConsentBannerWrapper() {
  const { showBanner, handleAccept, handleDecline } = useConsentBanner();

  // Determine language from document or default to 'en'
  const language = (typeof document !== 'undefined' && document.documentElement.lang === 'he') ? 'he' : 'en';

  if (!showBanner) {
    return null;
  }

  return (
    <ConsentBanner
      onAccept={handleAccept}
      onDecline={handleDecline}
      language={language}
    />
  );
}