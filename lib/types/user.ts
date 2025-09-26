/**
 * User Model with Trust Scoring System
 *
 * Represents community members who view and contribute accessibility data.
 * Implements server-side trust scoring algorithm and validation rules.
 *
 * @fileoverview User types and interfaces for Rolly MVP
 * @author Rolly Development Team
 * @version 1.0.0
 */

/**
 * Core user entity from database
 */
export interface User {
  /** Unique user identifier */
  id: string;
  /** User email address for authentication */
  email: string;
  /** Account creation timestamp */
  created_at: string;
  /** Weighted trust score (server-side only, range: 0.1-3.0) */
  trust_score: number;
  /** Denormalized count of submitted reports */
  report_count: number;
  /** Official verification status (for audited organizations) */
  verified: boolean;
}

/**
 * User profile data exposed via API
 * Excludes sensitive server-side fields
 */
export interface UserProfile {
  /** Unique user identifier */
  id: string;
  /** User email address */
  email: string;
  /** Account creation timestamp */
  created_at: string;
  /** Trust score for display purposes only */
  trust_score: number;
  /** Total reports submitted by user */
  report_count: number;
  /** Official verification status */
  verified: boolean;
  /** Trust level badge for UI display */
  trust_badge: TrustBadge;
  /** Recent user activity */
  recent_activity?: RecentActivity[];
}

/**
 * Trust badge levels for UI display
 */
export type TrustBadge = 'new' | 'experienced' | 'verified';

/**
 * Recent activity item for user profile
 */
export interface RecentActivity {
  /** Report identifier */
  report_id: string;
  /** Place name that was reported */
  place_name: string;
  /** Accessibility status reported */
  status: AccessibilityStatus;
  /** Report creation timestamp */
  created_at: string;
}

/**
 * Accessibility status values
 */
export type AccessibilityStatus = 'accessible' | 'partial' | 'not_accessible';

/**
 * Trust score calculation components
 * Used server-side only for transparency
 */
export interface TrustScoreBreakdown {
  /** Account age component (20% weight) */
  account_age_factor: number;
  /** Report count component (30% weight) */
  report_count_factor: number;
  /** Verification status component (30% weight) */
  verification_factor: number;
  /** Community feedback component (20% weight) */
  community_feedback_factor: number;
  /** Final calculated trust score */
  final_score: number;
}

/**
 * User creation payload for registration
 */
export interface CreateUserRequest {
  /** User email address */
  email: string;
  /** Optional verification status (admin only) */
  verified?: boolean;
}

/**
 * User update payload for profile modifications
 */
export interface UpdateUserRequest {
  /** Updated email address */
  email?: string;
  /** Updated verification status (admin only) */
  verified?: boolean;
}

/**
 * Trust score validation constants
 */
export const TRUST_SCORE_CONSTRAINTS = {
  /** Minimum allowed trust score */
  MIN: 0.1,
  /** Maximum allowed trust score */
  MAX: 3.0,
  /** Default trust score for new users */
  DEFAULT: 1.0,
  /** Trust score for verified users baseline */
  VERIFIED_BASELINE: 2.0,
} as const;

/**
 * Trust badge thresholds
 */
export const TRUST_BADGE_THRESHOLDS = {
  /** Reports required for experienced badge */
  EXPERIENCED_REPORTS: 10,
  /** Verification required for verified badge */
  VERIFIED_STATUS: true,
} as const;

/**
 * Trust score weight distribution
 */
export const TRUST_SCORE_WEIGHTS = {
  /** Account age weight percentage */
  ACCOUNT_AGE: 0.20,
  /** Report count weight percentage */
  REPORT_COUNT: 0.30,
  /** Verification weight percentage */
  VERIFICATION: 0.30,
  /** Community feedback weight percentage */
  COMMUNITY_FEEDBACK: 0.20,
} as const;

/**
 * User state transitions for trust scoring
 */
export type UserState = 'new' | 'active' | 'experienced' | 'verified' | 'suspended';

/**
 * User role enumeration
 */
export type UserRole = 'user' | 'moderator' | 'admin';

/**
 * Extended user interface with role and state
 */
export interface ExtendedUser extends User {
  /** User role in the system */
  role: UserRole;
  /** Current user state */
  state: UserState;
  /** Last login timestamp */
  last_login_at?: string;
  /** Account suspension information */
  suspended_until?: string;
  /** Suspension reason */
  suspension_reason?: string;
}

/**
 * User validation rules
 */
export const USER_VALIDATION = {
  /** Email regex pattern */
  EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  /** Maximum email length */
  EMAIL_MAX_LENGTH: 255,
  /** Report count constraints */
  REPORT_COUNT: {
    MIN: 0,
    MAX: Number.MAX_SAFE_INTEGER,
  },
} as const;

/**
 * Trust score calculation helper functions
 */
export namespace TrustScoreCalculator {
  /**
   * Calculate account age factor (0-1)
   */
  export function calculateAccountAgeFactor(createdAt: Date): number {
    const ageInDays = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
    return Math.min(ageInDays / 365.0, 1.0); // Capped at 1 year
  }

  /**
   * Calculate report count factor (0-1)
   */
  export function calculateReportCountFactor(reportCount: number): number {
    return Math.min(reportCount / 50.0, 1.0); // Capped at 50 reports
  }

  /**
   * Calculate verification factor (0-1)
   */
  export function calculateVerificationFactor(verified: boolean): number {
    return verified ? 1.0 : 0.0;
  }

  /**
   * Calculate community feedback factor (0-1)
   * Placeholder for future implementation
   */
  export function calculateCommunityFeedbackFactor(): number {
    return 0.5; // Default neutral score
  }

  /**
   * Calculate final trust score using weighted formula
   */
  export function calculateTrustScore(components: {
    accountAgeFactor: number;
    reportCountFactor: number;
    verificationFactor: number;
    communityFeedbackFactor: number;
  }): number {
    const score =
      components.accountAgeFactor * TRUST_SCORE_WEIGHTS.ACCOUNT_AGE +
      components.reportCountFactor * TRUST_SCORE_WEIGHTS.REPORT_COUNT +
      components.verificationFactor * TRUST_SCORE_WEIGHTS.VERIFICATION +
      components.communityFeedbackFactor * TRUST_SCORE_WEIGHTS.COMMUNITY_FEEDBACK;

    // Ensure score is within valid range
    return Math.max(
      TRUST_SCORE_CONSTRAINTS.MIN,
      Math.min(score + TRUST_SCORE_CONSTRAINTS.DEFAULT, TRUST_SCORE_CONSTRAINTS.MAX)
    );
  }

  /**
   * Get trust badge based on user metrics
   */
  export function getTrustBadge(user: Pick<User, 'verified' | 'report_count'>): TrustBadge {
    if (user.verified) {
      return 'verified';
    }
    if (user.report_count >= TRUST_BADGE_THRESHOLDS.EXPERIENCED_REPORTS) {
      return 'experienced';
    }
    return 'new';
  }

  /**
   * Validate trust score value
   */
  export function isValidTrustScore(score: number): boolean {
    return score >= TRUST_SCORE_CONSTRAINTS.MIN && score <= TRUST_SCORE_CONSTRAINTS.MAX;
  }
}

/**
 * User validation helper functions
 */
export namespace UserValidator {
  /**
   * Validate email format
   */
  export function isValidEmail(email: string): boolean {
    return USER_VALIDATION.EMAIL_PATTERN.test(email) &&
           email.length <= USER_VALIDATION.EMAIL_MAX_LENGTH;
  }

  /**
   * Validate report count
   */
  export function isValidReportCount(count: number): boolean {
    return Number.isInteger(count) &&
           count >= USER_VALIDATION.REPORT_COUNT.MIN &&
           count <= USER_VALIDATION.REPORT_COUNT.MAX;
  }

  /**
   * Validate complete user object
   */
  export function validateUser(user: Partial<User>): string[] {
    const errors: string[] = [];

    if (user.email && !isValidEmail(user.email)) {
      errors.push('Invalid email format');
    }

    if (user.trust_score && !TrustScoreCalculator.isValidTrustScore(user.trust_score)) {
      errors.push(`Trust score must be between ${TRUST_SCORE_CONSTRAINTS.MIN} and ${TRUST_SCORE_CONSTRAINTS.MAX}`);
    }

    if (user.report_count !== undefined && !isValidReportCount(user.report_count)) {
      errors.push('Invalid report count');
    }

    return errors;
  }
}

/**
 * Type guards for user interfaces
 */
export namespace UserTypeGuards {
  /**
   * Check if object is a valid User
   */
  export function isUser(obj: any): obj is User {
    return (
      typeof obj === 'object' &&
      typeof obj.id === 'string' &&
      typeof obj.email === 'string' &&
      typeof obj.created_at === 'string' &&
      typeof obj.trust_score === 'number' &&
      typeof obj.report_count === 'number' &&
      typeof obj.verified === 'boolean'
    );
  }

  /**
   * Check if object is a valid UserProfile
   */
  export function isUserProfile(obj: any): obj is UserProfile {
    return (
      isUser(obj) &&
      typeof obj.trust_badge === 'string' &&
      ['new', 'experienced', 'verified'].includes(obj.trust_badge)
    );
  }

  /**
   * Check if string is valid TrustBadge
   */
  export function isTrustBadge(value: string): value is TrustBadge {
    return ['new', 'experienced', 'verified'].includes(value);
  }

  /**
   * Check if string is valid AccessibilityStatus
   */
  export function isAccessibilityStatus(value: string): value is AccessibilityStatus {
    return ['accessible', 'partial', 'not_accessible'].includes(value);
  }
}

/**
 * User utility functions
 */
export namespace UserUtils {
  /**
   * Convert User to UserProfile for API response
   */
  export function toUserProfile(user: User, recentActivity?: RecentActivity[]): UserProfile {
    return {
      id: user.id,
      email: user.email,
      created_at: user.created_at,
      trust_score: user.trust_score,
      report_count: user.report_count,
      verified: user.verified,
      trust_badge: TrustScoreCalculator.getTrustBadge(user),
      recent_activity: recentActivity,
    };
  }

  /**
   * Create new user with default values
   */
  export function createNewUser(email: string, verified = false): Omit<User, 'id' | 'created_at'> {
    return {
      email,
      trust_score: TRUST_SCORE_CONSTRAINTS.DEFAULT,
      report_count: 0,
      verified,
    };
  }

  /**
   * Calculate user's current trust score based on metrics
   */
  export function recalculateTrustScore(user: Pick<User, 'created_at' | 'report_count' | 'verified'>): number {
    const createdAt = new Date(user.created_at);

    const components = {
      accountAgeFactor: TrustScoreCalculator.calculateAccountAgeFactor(createdAt),
      reportCountFactor: TrustScoreCalculator.calculateReportCountFactor(user.report_count),
      verificationFactor: TrustScoreCalculator.calculateVerificationFactor(user.verified),
      communityFeedbackFactor: TrustScoreCalculator.calculateCommunityFeedbackFactor(),
    };

    return TrustScoreCalculator.calculateTrustScore(components);
  }

  /**
   * Format trust score for display (1 decimal place)
   */
  export function formatTrustScore(score: number): string {
    return score.toFixed(1);
  }

  /**
   * Get localized trust badge label (Hebrew/English)
   */
  export function getTrustBadgeLabel(badge: TrustBadge, locale: 'he' | 'en' = 'he'): string {
    const labels = {
      he: {
        new: 'משתמש חדש',
        experienced: 'משתמש מנוסה',
        verified: 'מאומת',
      },
      en: {
        new: 'New User',
        experienced: 'Experienced',
        verified: 'Verified',
      },
    };

    return labels[locale][badge];
  }
}

/**
 * Default export for primary User interface
 */
export default User;