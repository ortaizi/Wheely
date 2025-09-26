// Simple test to verify auth configuration
import { authOptions } from './config'

// Test that configuration is valid
console.log('Auth configuration loaded successfully')
console.log('Providers configured:', authOptions.providers?.length)
console.log('Session strategy:', authOptions.session?.strategy)

export const authConfigTest = {
  hasProviders: (authOptions.providers?.length ?? 0) > 0,
  hasSessionStrategy: !!authOptions.session?.strategy,
  hasCallbacks: !!authOptions.callbacks,
  configured: true
}