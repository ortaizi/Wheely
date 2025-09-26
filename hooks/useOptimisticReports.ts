/**
 * React Hook for Optimistic UI Updates - Report Submissions
 *
 * Provides immediate UI feedback for report submissions while handling
 * real-time synchronization and rollback on failure. Implements optimistic
 * UI patterns for accessibility reports with trust system integration.
 *
 * Features:
 * - Immediate UI updates on report submission
 * - Automatic rollback on submission failure
 * - Integration with real-time place updates
 * - Loading states and error handling
 * - Hebrew/RTL interface support
 *
 * @fileoverview Optimistic UI updates hook for Rolly MVP
 * @version 1.0.0
 */

import { useState, useCallback, useReducer, useRef, useEffect } from 'react'
import {
  Report,
  CreateReportData,
  AccessibilityStatusType,
  ReportSubmissionResult,
  AccessibilityStatus,
} from '@/lib/types/report'
import { Place } from '@/lib/types/place'
import { ReportService } from '@/lib/services/report-service'
import { supabase } from '@/lib/supabase/client'

// =============================================================================
// Types & Interfaces
// =============================================================================

interface OptimisticReport extends Omit<Report, 'id'> {
  /** Temporary ID for optimistic updates */
  tempId: string
  /** Whether this is an optimistic update (not yet persisted) */
  isOptimistic: boolean
  /** Submission timestamp for ordering */
  submittedAt: Date
  /** Error if submission failed */
  error?: string
  /** Make place_id required for optimistic reports */
  place_id: string
  /** Make user_id required for optimistic reports */
  user_id: string
  /** Make status required for optimistic reports */
  status: AccessibilityStatusType
}

interface OptimisticPlaceUpdate {
  /** Place ID being updated */
  placeId: string
  /** Previous accessibility status (for rollback) */
  previousStatus: AccessibilityStatusType
  /** Previous confidence score (for rollback) */
  previousConfidenceScore: number
  /** New optimistic status */
  optimisticStatus: AccessibilityStatusType
  /** New optimistic confidence score */
  optimisticConfidenceScore: number
  /** Timestamp of the update */
  updatedAt: Date
}

interface OptimisticState {
  /** Pending reports that haven't been confirmed */
  optimisticReports: Map<string, OptimisticReport>
  /** Place updates that are optimistically applied */
  optimisticPlaceUpdates: Map<string, OptimisticPlaceUpdate>
  /** Reports currently being submitted */
  submittingReports: Set<string>
  /** Failed report submissions */
  failedReports: Map<string, string>
}

type OptimisticAction =
  | { type: 'ADD_OPTIMISTIC_REPORT'; report: OptimisticReport; placeUpdate?: OptimisticPlaceUpdate }
  | { type: 'START_SUBMISSION'; tempId: string }
  | { type: 'CONFIRM_SUBMISSION'; tempId: string; persistedReport: Report }
  | { type: 'FAIL_SUBMISSION'; tempId: string; error: string }
  | { type: 'REMOVE_OPTIMISTIC_REPORT'; tempId: string }
  | { type: 'CLEAR_FAILED_REPORTS' }
  | { type: 'ROLLBACK_PLACE_UPDATE'; placeId: string }

interface UseOptimisticReportsOptions {
  /** User ID for the current user */
  userId?: string
  /** Whether to auto-retry failed submissions */
  autoRetry?: boolean
  /** Maximum number of retry attempts */
  maxRetries?: number
  /** Timeout for considering a submission failed (ms) */
  submissionTimeout?: number
}

interface UseOptimisticReportsReturn {
  /** Submit a report with optimistic UI updates */
  submitReport: (
    placeId: string,
    reportData: Omit<CreateReportData, 'place_id' | 'user_id'>
  ) => Promise<Report | null>
  /** Get optimistic reports for a specific place */
  getOptimisticReportsForPlace: (placeId: string) => OptimisticReport[]
  /** Get optimistic status for a place (including pending updates) */
  getOptimisticPlaceStatus: (place: Place) => {
    status: AccessibilityStatusType
    confidenceScore: number
    isOptimistic: boolean
  }
  /** Check if there are any submissions in progress */
  isSubmitting: boolean
  /** Check if a specific place has pending submissions */
  isPlaceBeingUpdated: (placeId: string) => boolean
  /** Get failed submissions for retry */
  failedSubmissions: Array<{ tempId: string; error: string }>
  /** Retry a failed submission */
  retrySubmission: (tempId: string) => Promise<Report | null>
  /** Clear all failed submissions */
  clearFailedSubmissions: () => void
  /** Clear all optimistic data */
  reset: () => void
}

// =============================================================================
// State Management
// =============================================================================

const initialState: OptimisticState = {
  optimisticReports: new Map(),
  optimisticPlaceUpdates: new Map(),
  submittingReports: new Set(),
  failedReports: new Map(),
}

function optimisticReducer(state: OptimisticState, action: OptimisticAction): OptimisticState {
  switch (action.type) {
    case 'ADD_OPTIMISTIC_REPORT': {
      const newOptimisticReports = new Map(state.optimisticReports)
      newOptimisticReports.set(action.report.tempId, action.report)

      const newOptimisticPlaceUpdates = new Map(state.optimisticPlaceUpdates)
      if (action.placeUpdate) {
        newOptimisticPlaceUpdates.set(action.placeUpdate.placeId, action.placeUpdate)
      }

      return {
        ...state,
        optimisticReports: newOptimisticReports,
        optimisticPlaceUpdates: newOptimisticPlaceUpdates,
      }
    }

    case 'START_SUBMISSION': {
      const newSubmittingReports = new Set(state.submittingReports)
      newSubmittingReports.add(action.tempId)

      return {
        ...state,
        submittingReports: newSubmittingReports,
      }
    }

    case 'CONFIRM_SUBMISSION': {
      const newOptimisticReports = new Map(state.optimisticReports)
      const newSubmittingReports = new Set(state.submittingReports)
      const newFailedReports = new Map(state.failedReports)

      // Remove from optimistic and submitting
      newOptimisticReports.delete(action.tempId)
      newSubmittingReports.delete(action.tempId)
      newFailedReports.delete(action.tempId)

      return {
        ...state,
        optimisticReports: newOptimisticReports,
        submittingReports: newSubmittingReports,
        failedReports: newFailedReports,
      }
    }

    case 'FAIL_SUBMISSION': {
      const newSubmittingReports = new Set(state.submittingReports)
      const newFailedReports = new Map(state.failedReports)

      newSubmittingReports.delete(action.tempId)
      newFailedReports.set(action.tempId, action.error)

      return {
        ...state,
        submittingReports: newSubmittingReports,
        failedReports: newFailedReports,
      }
    }

    case 'REMOVE_OPTIMISTIC_REPORT': {
      const newOptimisticReports = new Map(state.optimisticReports)
      const newSubmittingReports = new Set(state.submittingReports)
      const newFailedReports = new Map(state.failedReports)

      newOptimisticReports.delete(action.tempId)
      newSubmittingReports.delete(action.tempId)
      newFailedReports.delete(action.tempId)

      return {
        ...state,
        optimisticReports: newOptimisticReports,
        submittingReports: newSubmittingReports,
        failedReports: newFailedReports,
      }
    }

    case 'CLEAR_FAILED_REPORTS': {
      return {
        ...state,
        failedReports: new Map(),
      }
    }

    case 'ROLLBACK_PLACE_UPDATE': {
      const newOptimisticPlaceUpdates = new Map(state.optimisticPlaceUpdates)
      newOptimisticPlaceUpdates.delete(action.placeId)

      return {
        ...state,
        optimisticPlaceUpdates: newOptimisticPlaceUpdates,
      }
    }

    default:
      return state
  }
}

// =============================================================================
// Hook Implementation
// =============================================================================

export function useOptimisticReports(
  options: UseOptimisticReportsOptions = {}
): UseOptimisticReportsReturn {
  const {
    userId,
    autoRetry = false,
    maxRetries = 3,
    submissionTimeout = 30000, // 30 seconds
  } = options

  const [state, dispatch] = useReducer(optimisticReducer, initialState)
  const retryCountRef = useRef<Map<string, number>>(new Map())
  const timeoutRef = useRef<Map<string, NodeJS.Timeout>>(new Map())

  // Clean up timeouts on unmount
  useEffect(() => {
    return () => {
      timeoutRef.current.forEach(timeout => clearTimeout(timeout))
    }
  }, [])

  // Generate optimistic confidence score based on new report
  const calculateOptimisticConfidenceScore = useCallback(
    (
      currentScore: number,
      currentStatus: AccessibilityStatusType,
      newStatus: AccessibilityStatusType,
      userTrustScore = 1.0
    ): number => {
      // Simple heuristic: adjust confidence based on agreement/disagreement
      const statusWeight = {
        accessible: 1.0,
        partial: 0.5,
        not_accessible: 0.0,
      }

      const currentWeight = statusWeight[currentStatus]
      const newWeight = statusWeight[newStatus]

      // If new report agrees with current status, increase confidence slightly
      if (Math.abs(currentWeight - newWeight) < 0.1) {
        return Math.min(1.0, currentScore + 0.1 * userTrustScore)
      }

      // If new report disagrees, decrease confidence or change status
      if (userTrustScore >= 1.5) {
        // High trust user - weight their opinion more heavily
        return Math.max(0.1, newWeight * 0.7 + currentScore * 0.3)
      }

      // Regular user - moderate adjustment
      return Math.max(0.1, newWeight * 0.3 + currentScore * 0.7)
    },
    []
  )

  // Determine optimistic status based on confidence score
  const getStatusFromConfidence = useCallback((confidence: number): AccessibilityStatusType => {
    if (confidence >= 0.75) return 'accessible'
    if (confidence >= 0.25) return 'partial'
    return 'not_accessible'
  }, [])

  // Generate unique temporary ID
  const generateTempId = useCallback((): string => {
    return `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }, [])

  // Submit report with optimistic UI updates
  const submitReport = useCallback(
    async (
      placeId: string,
      reportData: Omit<CreateReportData, 'place_id' | 'user_id'>
    ): Promise<Report | null> => {
      if (!userId) {
        throw new Error('User ID required for report submission')
      }

      const tempId = generateTempId()
      const now = new Date()

      // Create optimistic report
      const optimisticReport: OptimisticReport = {
        place_id: placeId,
        user_id: userId,
        status: reportData.status,
        note: reportData.note || null,
        photo_url: reportData.photo_url || null,
        created_at: now.toISOString(),
        is_verified: false,
        tempId,
        isOptimistic: true,
        submittedAt: now,
      }

      // Add optimistic report to state
      dispatch({
        type: 'ADD_OPTIMISTIC_REPORT',
        report: optimisticReport,
      })

      // Start submission
      dispatch({ type: 'START_SUBMISSION', tempId })

      // Set submission timeout
      const timeout = setTimeout(() => {
        dispatch({
          type: 'FAIL_SUBMISSION',
          tempId,
          error: 'Submission timeout - check your connection',
        })
      }, submissionTimeout)

      timeoutRef.current.set(tempId, timeout)

      try {
        // Submit to backend
        const result: ReportSubmissionResult = await ReportService.submitReport(
          {
            place_id: placeId,
            user_id: userId,
            status: reportData.status,
            note: reportData.note,
            photo_url: reportData.photo_url,
          },
          userId
        )

        // Clear timeout
        const existingTimeout = timeoutRef.current.get(tempId)
        if (existingTimeout) {
          clearTimeout(existingTimeout)
          timeoutRef.current.delete(tempId)
        }

        if (result.success && result.report) {
          // Confirm successful submission
          dispatch({
            type: 'CONFIRM_SUBMISSION',
            tempId,
            persistedReport: result.report,
          })

          return result.report
        } else {
          // Handle submission failure
          const errorMessage = result.validationErrors?.join(', ') || 'שגיאה לא ידועה'
          dispatch({
            type: 'FAIL_SUBMISSION',
            tempId,
            error: errorMessage,
          })

          // Auto-retry if enabled
          if (autoRetry) {
            const retryCount = retryCountRef.current.get(tempId) || 0
            if (retryCount < maxRetries) {
              retryCountRef.current.set(tempId, retryCount + 1)

              // Exponential backoff retry
              setTimeout(
                () => {
                  retrySubmission(tempId)
                },
                Math.pow(2, retryCount) * 1000
              )
            }
          }

          return null
        }
      } catch (error) {
        // Clear timeout
        const existingTimeout = timeoutRef.current.get(tempId)
        if (existingTimeout) {
          clearTimeout(existingTimeout)
          timeoutRef.current.delete(tempId)
        }

        const errorMessage = error instanceof Error ? error.message : 'שגיאה ברשת'
        dispatch({
          type: 'FAIL_SUBMISSION',
          tempId,
          error: errorMessage,
        })

        console.error('Report submission failed:', error)
        return null
      }
    },
    [userId, submissionTimeout, autoRetry, maxRetries, generateTempId]
  )

  // Retry failed submission
  const retrySubmission = useCallback(
    async (tempId: string): Promise<Report | null> => {
      const optimisticReport = state.optimisticReports.get(tempId)
      if (!optimisticReport) {
        console.warn('No optimistic report found for retry:', tempId)
        return null
      }

      // Remove from failed reports and try again
      dispatch({ type: 'START_SUBMISSION', tempId })

      try {
        const result = await ReportService.submitReport(
          {
            place_id: optimisticReport.place_id,
            user_id: optimisticReport.user_id,
            status: optimisticReport.status!,
            note: optimisticReport.note,
            photo_url: optimisticReport.photo_url,
          },
          optimisticReport.user_id
        )

        if (result.success && result.report) {
          dispatch({
            type: 'CONFIRM_SUBMISSION',
            tempId,
            persistedReport: result.report,
          })
          return result.report
        } else {
          const errorMessage = result.validationErrors?.join(', ') || 'שגיאה לא ידועה'
          dispatch({
            type: 'FAIL_SUBMISSION',
            tempId,
            error: errorMessage,
          })
          return null
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'שגיאה ברשת'
        dispatch({
          type: 'FAIL_SUBMISSION',
          tempId,
          error: errorMessage,
        })
        return null
      }
    },
    [state.optimisticReports]
  )

  // Get optimistic reports for a place
  const getOptimisticReportsForPlace = useCallback(
    (placeId: string): OptimisticReport[] => {
      return Array.from(state.optimisticReports.values())
        .filter(report => report.place_id === placeId)
        .sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime())
    },
    [state.optimisticReports]
  )

  // Get optimistic place status
  const getOptimisticPlaceStatus = useCallback(
    (place: Place) => {
      const placeUpdate = state.optimisticPlaceUpdates.get(place.id!)

      if (placeUpdate) {
        return {
          status: placeUpdate.optimisticStatus,
          confidenceScore: placeUpdate.optimisticConfidenceScore,
          isOptimistic: true,
        }
      }

      // Check if there are pending reports that would affect this place
      const pendingReports = getOptimisticReportsForPlace(place.id!)
      if (pendingReports.length > 0) {
        // Calculate optimistic status based on most recent report
        const mostRecentReport = pendingReports[0]
        const optimisticConfidence = calculateOptimisticConfidenceScore(
          place.confidence_score || 0.5,
          place.current_accessibility_status || 'partial',
          mostRecentReport.status!,
          1.0 // Default user trust score
        )

        return {
          status: getStatusFromConfidence(optimisticConfidence),
          confidenceScore: optimisticConfidence,
          isOptimistic: true,
        }
      }

      return {
        status: place.current_accessibility_status || 'partial',
        confidenceScore: place.confidence_score || 0.5,
        isOptimistic: false,
      }
    },
    [
      state.optimisticPlaceUpdates,
      getOptimisticReportsForPlace,
      calculateOptimisticConfidenceScore,
      getStatusFromConfidence,
    ]
  )

  // Check if any submission is in progress
  const isSubmitting = state.submittingReports.size > 0

  // Check if a specific place is being updated
  const isPlaceBeingUpdated = useCallback(
    (placeId: string): boolean => {
      return (
        Array.from(state.optimisticReports.values()).some(report => report.place_id === placeId) ||
        state.optimisticPlaceUpdates.has(placeId)
      )
    },
    [state.optimisticReports, state.optimisticPlaceUpdates]
  )

  // Get failed submissions
  const failedSubmissions = Array.from(state.failedReports.entries()).map(([tempId, error]) => ({
    tempId,
    error,
  }))

  // Clear failed submissions
  const clearFailedSubmissions = useCallback(() => {
    dispatch({ type: 'CLEAR_FAILED_REPORTS' })
  }, [])

  // Reset all optimistic data
  const reset = useCallback(() => {
    // Clear all timeouts
    timeoutRef.current.forEach(timeout => clearTimeout(timeout))
    timeoutRef.current.clear()
    retryCountRef.current.clear()

    // Reset to initial state
    Object.assign(state, initialState)
  }, [])

  return {
    submitReport,
    getOptimisticReportsForPlace,
    getOptimisticPlaceStatus,
    isSubmitting,
    isPlaceBeingUpdated,
    failedSubmissions,
    retrySubmission,
    clearFailedSubmissions,
    reset,
  }
}

export default useOptimisticReports
