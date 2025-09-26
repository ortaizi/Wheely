/**
 * Unit Tests for Trust Scoring Algorithm
 *
 * Tests the trust score calculation system that weights user contributions
 * based on account age, report count, verification status, and community feedback.
 * These calculations are critical for data accuracy and anti-gaming measures.
 */

import { describe, test, expect, beforeEach } from 'vitest'
import {
  TrustScoreCalculator,
  UserUtils,
  TRUST_SCORE_CONSTRAINTS,
  TRUST_SCORE_WEIGHTS,
  TRUST_BADGE_THRESHOLDS,
  type TrustScoreBreakdown,
  type TrustBadge,
  type User,
} from '../../lib/types/user'

describe('TrustScoreCalculator', () => {
  describe('calculateAccountAgeFactor', () => {
    test('should return 0 for brand new account', () => {
      const newAccount = new Date()
      const factor = TrustScoreCalculator.calculateAccountAgeFactor(newAccount)

      expect(factor).toBeCloseTo(0, 3)
    })

    test('should return proportional factor for 6-month-old account', () => {
      const sixMonthsAgo = new Date()
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)

      const factor = TrustScoreCalculator.calculateAccountAgeFactor(sixMonthsAgo)

      expect(factor).toBeCloseTo(0.5, 1) // 6 months = 0.5 years
    })

    test('should return 1.0 for 1-year-old account', () => {
      const oneYearAgo = new Date()
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1)

      const factor = TrustScoreCalculator.calculateAccountAgeFactor(oneYearAgo)

      expect(factor).toBeCloseTo(1.0, 1)
    })

    test('should cap at 1.0 for accounts older than 1 year', () => {
      const twoYearsAgo = new Date()
      twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2)

      const factor = TrustScoreCalculator.calculateAccountAgeFactor(twoYearsAgo)

      expect(factor).toBe(1.0)
    })

    test('should handle edge case of future date gracefully', () => {
      const futureDate = new Date()
      futureDate.setFullYear(futureDate.getFullYear() + 1)

      const factor = TrustScoreCalculator.calculateAccountAgeFactor(futureDate)

      // Future dates result in negative age, which should be handled in validation
      expect(factor).toBeLessThan(0)
    })
  })

  describe('calculateReportCountFactor', () => {
    test('should return 0 for no reports', () => {
      const factor = TrustScoreCalculator.calculateReportCountFactor(0)

      expect(factor).toBe(0)
    })

    test('should return proportional factor for 10 reports', () => {
      const factor = TrustScoreCalculator.calculateReportCountFactor(10)

      expect(factor).toBeCloseTo(0.2, 1) // 10/50 = 0.2
    })

    test('should return proportional factor for 25 reports', () => {
      const factor = TrustScoreCalculator.calculateReportCountFactor(25)

      expect(factor).toBeCloseTo(0.5, 1) // 25/50 = 0.5
    })

    test('should return 1.0 for 50 reports (cap threshold)', () => {
      const factor = TrustScoreCalculator.calculateReportCountFactor(50)

      expect(factor).toBe(1.0)
    })

    test('should cap at 1.0 for more than 50 reports', () => {
      const factor = TrustScoreCalculator.calculateReportCountFactor(100)

      expect(factor).toBe(1.0)
    })

    test('should handle negative values gracefully', () => {
      const factor = TrustScoreCalculator.calculateReportCountFactor(-5)

      expect(factor).toBeLessThanOrEqual(0)
    })
  })

  describe('calculateVerificationFactor', () => {
    test('should return 1.0 for verified users', () => {
      const factor = TrustScoreCalculator.calculateVerificationFactor(true)

      expect(factor).toBe(1.0)
    })

    test('should return 0.0 for non-verified users', () => {
      const factor = TrustScoreCalculator.calculateVerificationFactor(false)

      expect(factor).toBe(0.0)
    })
  })

  describe('calculateCommunityFeedbackFactor', () => {
    test('should return default neutral score', () => {
      const factor = TrustScoreCalculator.calculateCommunityFeedbackFactor()

      expect(factor).toBe(0.5) // Default neutral score
    })

    test('should be within valid range', () => {
      const factor = TrustScoreCalculator.calculateCommunityFeedbackFactor()

      expect(factor).toBeGreaterThanOrEqual(0)
      expect(factor).toBeLessThanOrEqual(1.0)
    })
  })

  describe('calculateTrustScore', () => {
    test('should calculate correct weighted score for new user', () => {
      const components = {
        accountAgeFactor: 0.0, // New account
        reportCountFactor: 0.0, // No reports
        verificationFactor: 0.0, // Not verified
        communityFeedbackFactor: 0.5, // Neutral
      }

      const score = TrustScoreCalculator.calculateTrustScore(components)

      // Expected: 0.0*0.2 + 0.0*0.3 + 0.0*0.3 + 0.5*0.2 + 1.0 (default) = 1.1
      expect(score).toBeCloseTo(1.1, 1)
    })

    test('should calculate correct weighted score for experienced user', () => {
      const components = {
        accountAgeFactor: 0.5, // 6 months old
        reportCountFactor: 0.4, // 20 reports
        verificationFactor: 0.0, // Not verified
        communityFeedbackFactor: 0.6, // Good feedback
      }

      const score = TrustScoreCalculator.calculateTrustScore(components)

      // Expected: 0.5*0.2 + 0.4*0.3 + 0.0*0.3 + 0.6*0.2 + 1.0 = 1.34
      expect(score).toBeCloseTo(1.34, 1)
    })

    test('should calculate correct weighted score for verified user', () => {
      const components = {
        accountAgeFactor: 1.0, // 1+ year old
        reportCountFactor: 1.0, // 50+ reports
        verificationFactor: 1.0, // Verified
        communityFeedbackFactor: 0.8, // High feedback
      }

      const score = TrustScoreCalculator.calculateTrustScore(components)

      // Expected: 1.0*0.2 + 1.0*0.3 + 1.0*0.3 + 0.8*0.2 + 1.0 = 1.96
      expect(score).toBeCloseTo(1.96, 1)
    })

    test('should enforce minimum constraint', () => {
      const components = {
        accountAgeFactor: 0.0,
        reportCountFactor: 0.0,
        verificationFactor: 0.0,
        communityFeedbackFactor: 0.0, // Lowest possible feedback
      }

      const score = TrustScoreCalculator.calculateTrustScore(components)

      expect(score).toBeGreaterThanOrEqual(TRUST_SCORE_CONSTRAINTS.MIN)
    })

    test('should enforce maximum constraint', () => {
      const components = {
        accountAgeFactor: 1.0,
        reportCountFactor: 1.0,
        verificationFactor: 1.0,
        communityFeedbackFactor: 1.0, // Perfect feedback
      }

      const score = TrustScoreCalculator.calculateTrustScore(components)

      expect(score).toBeLessThanOrEqual(TRUST_SCORE_CONSTRAINTS.MAX)
    })

    test('should verify weight distribution sums to 1.0', () => {
      const totalWeight =
        TRUST_SCORE_WEIGHTS.ACCOUNT_AGE +
        TRUST_SCORE_WEIGHTS.REPORT_COUNT +
        TRUST_SCORE_WEIGHTS.VERIFICATION +
        TRUST_SCORE_WEIGHTS.COMMUNITY_FEEDBACK

      expect(totalWeight).toBeCloseTo(1.0, 10)
    })
  })

  describe('getTrustBadge', () => {
    test('should return "verified" for verified users regardless of reports', () => {
      const badge = TrustScoreCalculator.getTrustBadge({
        verified: true,
        report_count: 5,
      })

      expect(badge).toBe('verified')
    })

    test('should return "experienced" for non-verified users with 10+ reports', () => {
      const badge = TrustScoreCalculator.getTrustBadge({
        verified: false,
        report_count: 15,
      })

      expect(badge).toBe('experienced')
    })

    test('should return "experienced" for users with exactly 10 reports', () => {
      const badge = TrustScoreCalculator.getTrustBadge({
        verified: false,
        report_count: TRUST_BADGE_THRESHOLDS.EXPERIENCED_REPORTS,
      })

      expect(badge).toBe('experienced')
    })

    test('should return "new" for non-verified users with less than 10 reports', () => {
      const badge = TrustScoreCalculator.getTrustBadge({
        verified: false,
        report_count: 9,
      })

      expect(badge).toBe('new')
    })

    test('should return "new" for brand new users', () => {
      const badge = TrustScoreCalculator.getTrustBadge({
        verified: false,
        report_count: 0,
      })

      expect(badge).toBe('new')
    })

    test('should prioritize verification over report count', () => {
      const badge = TrustScoreCalculator.getTrustBadge({
        verified: true,
        report_count: 0, // No reports but verified
      })

      expect(badge).toBe('verified')
    })
  })

  describe('isValidTrustScore', () => {
    test('should accept valid scores within range', () => {
      expect(TrustScoreCalculator.isValidTrustScore(0.1)).toBe(true)
      expect(TrustScoreCalculator.isValidTrustScore(1.0)).toBe(true)
      expect(TrustScoreCalculator.isValidTrustScore(2.5)).toBe(true)
      expect(TrustScoreCalculator.isValidTrustScore(3.0)).toBe(true)
    })

    test('should reject scores below minimum', () => {
      expect(TrustScoreCalculator.isValidTrustScore(0.05)).toBe(false)
      expect(TrustScoreCalculator.isValidTrustScore(0)).toBe(false)
      expect(TrustScoreCalculator.isValidTrustScore(-1)).toBe(false)
    })

    test('should reject scores above maximum', () => {
      expect(TrustScoreCalculator.isValidTrustScore(3.1)).toBe(false)
      expect(TrustScoreCalculator.isValidTrustScore(5.0)).toBe(false)
      expect(TrustScoreCalculator.isValidTrustScore(100)).toBe(false)
    })

    test('should handle edge cases', () => {
      expect(TrustScoreCalculator.isValidTrustScore(NaN)).toBe(false)
      expect(TrustScoreCalculator.isValidTrustScore(Infinity)).toBe(false)
      expect(TrustScoreCalculator.isValidTrustScore(-Infinity)).toBe(false)
    })
  })
})

describe('UserUtils Trust Score Integration', () => {
  describe('recalculateTrustScore', () => {
    test('should calculate trust score for new user', () => {
      const user = {
        created_at: new Date().toISOString(),
        report_count: 0,
        verified: false,
      }

      const score = UserUtils.recalculateTrustScore(user)

      expect(score).toBeGreaterThanOrEqual(TRUST_SCORE_CONSTRAINTS.MIN)
      expect(score).toBeLessThanOrEqual(TRUST_SCORE_CONSTRAINTS.MAX)
      expect(score).toBeCloseTo(1.1, 1) // Should be close to default + community factor
    })

    test('should calculate higher score for verified user', () => {
      const regularUser = {
        created_at: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year ago
        report_count: 25,
        verified: false,
      }

      const verifiedUser = {
        ...regularUser,
        verified: true,
      }

      const regularScore = UserUtils.recalculateTrustScore(regularUser)
      const verifiedScore = UserUtils.recalculateTrustScore(verifiedUser)

      expect(verifiedScore).toBeGreaterThan(regularScore)
    })

    test('should calculate higher score for experienced user', () => {
      const newUser = {
        created_at: new Date().toISOString(),
        report_count: 0,
        verified: false,
      }

      const experiencedUser = {
        created_at: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year ago
        report_count: 50,
        verified: false,
      }

      const newScore = UserUtils.recalculateTrustScore(newUser)
      const experiencedScore = UserUtils.recalculateTrustScore(experiencedUser)

      expect(experiencedScore).toBeGreaterThan(newScore)
    })

    test('should handle invalid date gracefully', () => {
      const user = {
        created_at: 'invalid-date',
        report_count: 10,
        verified: false,
      }

      // Should not throw error, should handle gracefully
      expect(() => UserUtils.recalculateTrustScore(user)).not.toThrow()
    })
  })

  describe('formatTrustScore', () => {
    test('should format score to 1 decimal place', () => {
      expect(UserUtils.formatTrustScore(1.234567)).toBe('1.2')
      expect(UserUtils.formatTrustScore(2.0)).toBe('2.0')
      expect(UserUtils.formatTrustScore(1.99)).toBe('2.0')
    })
  })

  describe('getTrustBadgeLabel', () => {
    test('should return Hebrew labels by default', () => {
      expect(UserUtils.getTrustBadgeLabel('new')).toBe('משתמש חדש')
      expect(UserUtils.getTrustBadgeLabel('experienced')).toBe('משתמש מנוסה')
      expect(UserUtils.getTrustBadgeLabel('verified')).toBe('מאומת')
    })

    test('should return English labels when specified', () => {
      expect(UserUtils.getTrustBadgeLabel('new', 'en')).toBe('New User')
      expect(UserUtils.getTrustBadgeLabel('experienced', 'en')).toBe('Experienced')
      expect(UserUtils.getTrustBadgeLabel('verified', 'en')).toBe('Verified')
    })
  })
})

describe('Trust Score Gaming Prevention', () => {
  test('should prevent gaming through massive report count', () => {
    const components = {
      accountAgeFactor: 0.0, // New account
      reportCountFactor: TrustScoreCalculator.calculateReportCountFactor(10000), // Excessive reports
      verificationFactor: 0.0,
      communityFeedbackFactor: 0.5,
    }

    const score = TrustScoreCalculator.calculateTrustScore(components)

    // Even with massive reports, should be limited by capping
    expect(score).toBeLessThanOrEqual(TRUST_SCORE_CONSTRAINTS.MAX)
    // Report factor should be capped at 1.0
    expect(components.reportCountFactor).toBe(1.0)
  })

  test('should ensure account age has meaningful impact', () => {
    const newAccountComponents = {
      accountAgeFactor: 0.0,
      reportCountFactor: 0.6,
      verificationFactor: 0.0,
      communityFeedbackFactor: 0.5,
    }

    const oldAccountComponents = {
      accountAgeFactor: 1.0,
      reportCountFactor: 0.6,
      verificationFactor: 0.0,
      communityFeedbackFactor: 0.5,
    }

    const newScore = TrustScoreCalculator.calculateTrustScore(newAccountComponents)
    const oldScore = TrustScoreCalculator.calculateTrustScore(oldAccountComponents)

    // Account age should contribute 20% difference
    const expectedDifference = 1.0 * TRUST_SCORE_WEIGHTS.ACCOUNT_AGE
    expect(oldScore - newScore).toBeCloseTo(expectedDifference, 2)
  })

  test('should ensure verification provides significant boost', () => {
    const unverifiedComponents = {
      accountAgeFactor: 0.5,
      reportCountFactor: 0.5,
      verificationFactor: 0.0,
      communityFeedbackFactor: 0.5,
    }

    const verifiedComponents = {
      accountAgeFactor: 0.5,
      reportCountFactor: 0.5,
      verificationFactor: 1.0,
      communityFeedbackFactor: 0.5,
    }

    const unverifiedScore = TrustScoreCalculator.calculateTrustScore(unverifiedComponents)
    const verifiedScore = TrustScoreCalculator.calculateTrustScore(verifiedComponents)

    // Verification should contribute 30% difference
    const expectedDifference = 1.0 * TRUST_SCORE_WEIGHTS.VERIFICATION
    expect(verifiedScore - unverifiedScore).toBeCloseTo(expectedDifference, 2)
  })
})

describe('Edge Cases and Error Handling', () => {
  test('should handle extreme values gracefully', () => {
    expect(() => {
      TrustScoreCalculator.calculateAccountAgeFactor(new Date('1900-01-01'))
    }).not.toThrow()

    expect(() => {
      TrustScoreCalculator.calculateReportCountFactor(Number.MAX_SAFE_INTEGER)
    }).not.toThrow()
  })

  test('should maintain score consistency across recalculations', () => {
    const user = {
      created_at: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString(), // 6 months ago
      report_count: 25,
      verified: false,
    }

    const score1 = UserUtils.recalculateTrustScore(user)
    const score2 = UserUtils.recalculateTrustScore(user)

    expect(score1).toBeCloseTo(score2, 5) // Should be identical
  })

  test('should validate trust score constraints are reasonable', () => {
    // Minimum should be positive
    expect(TRUST_SCORE_CONSTRAINTS.MIN).toBeGreaterThan(0)

    // Maximum should be achievable but not too high
    expect(TRUST_SCORE_CONSTRAINTS.MAX).toBeLessThanOrEqual(5.0)

    // Default should be in reasonable range
    expect(TRUST_SCORE_CONSTRAINTS.DEFAULT).toBeGreaterThanOrEqual(TRUST_SCORE_CONSTRAINTS.MIN)
    expect(TRUST_SCORE_CONSTRAINTS.DEFAULT).toBeLessThanOrEqual(TRUST_SCORE_CONSTRAINTS.MAX)
  })

  test('should ensure weight distribution is mathematically sound', () => {
    // All weights should be positive
    Object.values(TRUST_SCORE_WEIGHTS).forEach(weight => {
      expect(weight).toBeGreaterThan(0)
    })

    // No single weight should dominate (>50%)
    Object.values(TRUST_SCORE_WEIGHTS).forEach(weight => {
      expect(weight).toBeLessThanOrEqual(0.5)
    })

    // Verification and report count should have highest weights (data quality focus)
    expect(TRUST_SCORE_WEIGHTS.VERIFICATION).toBeGreaterThanOrEqual(0.25)
    expect(TRUST_SCORE_WEIGHTS.REPORT_COUNT).toBeGreaterThanOrEqual(0.25)
  })
})

describe('Real-world Scenarios', () => {
  test('should model realistic new user journey', () => {
    // New user: just signed up
    const newUser = {
      created_at: new Date().toISOString(),
      report_count: 0,
      verified: false,
    }

    // After 1 month, 3 reports
    const activeUser = {
      created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      report_count: 3,
      verified: false,
    }

    // After 6 months, 15 reports
    const experiencedUser = {
      created_at: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString(),
      report_count: 15,
      verified: false,
    }

    const newScore = UserUtils.recalculateTrustScore(newUser)
    const activeScore = UserUtils.recalculateTrustScore(activeUser)
    const experiencedScore = UserUtils.recalculateTrustScore(experiencedUser)

    // Should show clear progression
    expect(activeScore).toBeGreaterThan(newScore)
    expect(experiencedScore).toBeGreaterThan(activeScore)

    // Should maintain reasonable values
    expect(newScore).toBeCloseTo(1.1, 0.2) // Close to default
    expect(experiencedScore).toBeLessThan(2.0) // Still not verified
  })

  test('should handle verification impact correctly', () => {
    const regularUser = {
      created_at: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
      report_count: 30,
      verified: false,
    }

    const verifiedUser = {
      ...regularUser,
      verified: true,
    }

    const regularScore = UserUtils.recalculateTrustScore(regularUser)
    const verifiedScore = UserUtils.recalculateTrustScore(verifiedUser)

    // Verification should provide significant boost (30% weight)
    expect(verifiedScore - regularScore).toBeCloseTo(0.3, 0.1)

    // Verified user should get different badge
    expect(TrustScoreCalculator.getTrustBadge(regularUser)).toBe('experienced')
    expect(TrustScoreCalculator.getTrustBadge(verifiedUser)).toBe('verified')
  })
})