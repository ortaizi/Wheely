// Client-side Sentry initialization component
// Initializes error tracking for the wheelchair accessibility platform

'use client';

import { useEffect } from 'react';
import { initializeErrorTracking } from '@/lib/monitoring/error-tracking';

export function SentryInitializer() {
  useEffect(() => {
    // Initialize error tracking with accessibility context
    initializeErrorTracking();

    // Track application startup
    if (typeof window !== 'undefined' && process.env.NODE_ENV === 'production') {
      console.log('Sentry error tracking initialized for wheelchair accessibility platform');
    }
  }, []);

  // This component doesn't render anything
  return null;
}

export default SentryInitializer;