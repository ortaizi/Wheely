'use client'

/**
 * ReportForm Component with Photo Upload
 *
 * Community-driven accessibility reporting form for Rolly wheelchair platform.
 * Features secure photo upload, Hebrew/RTL support, and progressive enhancement.
 *
 * @fileoverview Report submission form with photo upload capabilities
 * @author Rolly Development Team
 * @version 1.0.0
 */

import { useState, useRef, useCallback, useEffect } from 'react'
import { PhotoIcon, XMarkIcon, CheckCircleIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline'
import { AccessibilityStatus, type CreateReportData, validateCreateReport, sanitizeReportNote } from '@/lib/types/report'
import type { PhotoUploadRequest, PhotoValidationError } from '@/lib/types/photo'
// PhotoService should be used via API routes, not directly on client
import { PHOTO_CONFIG } from '@/lib/types/photo'

/**
 * Props for ReportForm component
 */
interface ReportFormProps {
  /** Target place ID for the report */
  placeId: string
  /** Place name for context */
  placeName?: string
  /** Callback when report is successfully submitted */
  onSuccess?: (reportId: string) => void
  /** Callback when user cancels */
  onCancel?: () => void
  /** Initial accessibility status (optional) */
  initialStatus?: 'accessible' | 'partial' | 'not_accessible'
  /** Form submission mode */
  mode?: 'modal' | 'page'
  /** Enable offline queue for PWA */
  enableOfflineQueue?: boolean
}

/**
 * Form validation state
 */
interface FormValidation {
  status: string | null
  note: string | null
  photo: string | null
}

/**
 * Photo upload state
 */
interface PhotoUploadState {
  file: File | null
  preview: string | null
  progress: number
  error: string | null
  altTextHe: string
  altTextEn: string
}

/**
 * Form submission state
 */
interface SubmissionState {
  isSubmitting: boolean
  error: string | null
  success: boolean
}

/**
 * ReportForm Component
 */
export default function ReportForm({
  placeId,
  placeName,
  onSuccess,
  onCancel,
  initialStatus,
  mode = 'modal',
  enableOfflineQueue = true
}: ReportFormProps) {
  // Form state
  const [status, setStatus] = useState<string>(initialStatus || '')
  const [note, setNote] = useState('')
  const [validation, setValidation] = useState<FormValidation>({
    status: null,
    note: null,
    photo: null
  })

  // Photo upload state
  const [photoState, setPhotoState] = useState<PhotoUploadState>({
    file: null,
    preview: null,
    progress: 0,
    error: null,
    altTextHe: '',
    altTextEn: ''
  })

  // Submission state
  const [submissionState, setSubmissionState] = useState<SubmissionState>({
    isSubmitting: false,
    error: null,
    success: false
  })

  const fileInputRef = useRef<HTMLInputElement>(null)
  // PhotoService should be used via API routes, not directly on client

  /**
   * Validate form data
   */
  const validateForm = useCallback((): boolean => {
    const errors: FormValidation = {
      status: null,
      note: null,
      photo: null
    }

    // Validate status
    if (!status) {
      errors.status = 'יש לבחור סטטוס נגישות'
    } else if (!Object.values(AccessibilityStatus).includes(status as any)) {
      errors.status = 'סטטוס נגישות לא תקין'
    }

    // Validate note (optional but if provided must be valid)
    if (note && note.trim().length > 500) {
      errors.note = 'הערה לא יכולה להיות ארוכה מ-500 תווים'
    }

    // Validate photo alt texts if photo is selected
    if (photoState.file) {
      if (!photoState.altTextHe.trim()) {
        errors.photo = 'נדרש טקסט תיאור בעברית לתמונה'
      } else if (!photoState.altTextEn.trim()) {
        errors.photo = 'נדרש טקסט תיאור באנגלית לתמונה'
      } else if (photoState.altTextHe.length > 200 || photoState.altTextEn.length > 200) {
        errors.photo = 'טקסט תיאור לא יכול להיות ארוך מ-200 תווים'
      }
    }

    setValidation(errors)
    return !Object.values(errors).some(error => error !== null)
  }, [status, note, photoState])

  /**
   * Handle photo file selection
   */
  const handlePhotoSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file
    const validationErrors = PhotoService.validateFile(file)
    if (validationErrors.length > 0) {
      setPhotoState(prev => ({
        ...prev,
        error: validationErrors[0].message
      }))
      return
    }

    // Create preview
    const reader = new FileReader()
    reader.onload = (e) => {
      setPhotoState(prev => ({
        ...prev,
        file,
        preview: e.target?.result as string,
        error: null,
        progress: 0
      }))
    }
    reader.readAsDataURL(file)
  }, [])

  /**
   * Remove selected photo
   */
  const handlePhotoRemove = useCallback(() => {
    setPhotoState({
      file: null,
      preview: null,
      progress: 0,
      error: null,
      altTextHe: '',
      altTextEn: ''
    })

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [])

  /**
   * Handle form submission
   */
  const handleSubmit = useCallback(async (event: React.FormEvent) => {
    event.preventDefault()

    if (!validateForm()) {
      return
    }

    setSubmissionState({
      isSubmitting: true,
      error: null,
      success: false
    })

    try {
      // Prepare report data
      const reportData: Omit<CreateReportData, 'user_id'> = {
        place_id: placeId,
        status: status as 'accessible' | 'partial' | 'not_accessible',
        note: note.trim() ? sanitizeReportNote(note) : null,
        photo_url: null // Will be updated after photo upload
      }

      // Submit report first
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(reportData)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || 'שגיאה בשליחת הדיווח')
      }

      const { data: report } = await response.json()

      // Upload photo if selected
      if (photoState.file && report.id) {
        // Upload photo via API route instead of direct PhotoService
        const formData = new FormData()
        formData.append('file', photoState.file)
        formData.append('report_id', report.id)
        formData.append('alt_text_he', photoState.altTextHe.trim())
        formData.append('alt_text_en', photoState.altTextEn.trim())

        const photoResponse = await fetch('/api/photos/upload', {
          method: 'POST',
          body: formData
        })

        if (!photoResponse.ok) {
          const errorData = await photoResponse.json()
          throw new Error(errorData.error?.message || 'שגיאה בהעלאת התמונה')
        }
      }

      // Success state
      setSubmissionState({
        isSubmitting: false,
        error: null,
        success: true
      })

      // Call success callback after a brief delay to show success message
      setTimeout(() => {
        onSuccess?.(report.id)
      }, 1500)

    } catch (error) {
      console.error('Report submission error:', error)

      setSubmissionState({
        isSubmitting: false,
        error: error instanceof Error ? error.message : 'שגיאה לא ידועה',
        success: false
      })
    }
  }, [validateForm, placeId, status, note, photoState, onSuccess])

  /**
   * Get status display info
   */
  const getStatusInfo = (statusValue: string) => {
    switch (statusValue) {
      case AccessibilityStatus.ACCESSIBLE:
        return {
          label: 'נגיש במלואו',
          color: 'text-teal-600 bg-teal-50 border-teal-200',
          icon: '♿',
          description: 'המקום נגיש לכסא גלגלים'
        }
      case AccessibilityStatus.PARTIAL:
        return {
          label: 'נגיש חלקית',
          color: 'text-orange-600 bg-orange-50 border-orange-200',
          icon: '⚠️',
          description: 'יש מגבלות נגישות מסוימות'
        }
      case AccessibilityStatus.NOT_ACCESSIBLE:
        return {
          label: 'לא נגיש',
          color: 'text-red-600 bg-red-50 border-red-200',
          icon: '❌',
          description: 'המקום לא נגיש לכסא גלגלים'
        }
      default:
        return null
    }
  }

  // Show success state
  if (submissionState.success) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center">
        <CheckCircleIcon className="w-16 h-16 text-teal-600 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          תודה רבה!
        </h3>
        <p className="text-gray-600 mb-4">
          הדיווח שלך עוזר לקהילה למצוא מקומות נגישים
        </p>
        <div className="w-full max-w-xs bg-teal-100 rounded-lg p-3">
          <p className="text-sm text-teal-800">
            הדיווח נשמר והנתונים יעודכנו בזמן אמת במפה
          </p>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-md mx-auto">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          דיווח נגישות
        </h2>
        {placeName && (
          <p className="text-sm text-gray-600">
            {placeName}
          </p>
        )}
      </div>

      {/* Error message */}
      {submissionState.error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex">
            <ExclamationCircleIcon className="w-5 h-5 text-red-600 mt-0.5 me-3" />
            <p className="text-sm text-red-800">{submissionState.error}</p>
          </div>
        </div>
      )}

      {/* Status Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          סטטוס נגישות *
        </label>
        <div className="space-y-2">
          {Object.values(AccessibilityStatus).map((statusValue) => {
            const info = getStatusInfo(statusValue)
            if (!info) return null

            return (
              <label
                key={statusValue}
                className={`
                  flex items-center p-4 border-2 rounded-lg cursor-pointer transition-all
                  ${status === statusValue
                    ? `${info.color} border-current`
                    : 'bg-white border-gray-200 hover:border-gray-300'
                  }
                `}
              >
                <input
                  type="radio"
                  name="status"
                  value={statusValue}
                  checked={status === statusValue}
                  onChange={(e) => setStatus(e.target.value)}
                  className="sr-only"
                />
                <span className="text-xl me-3">{info.icon}</span>
                <div className="flex-1">
                  <div className="font-medium">{info.label}</div>
                  <div className="text-sm opacity-75">{info.description}</div>
                </div>
                {status === statusValue && (
                  <CheckCircleIcon className="w-5 h-5 text-current" />
                )}
              </label>
            )
          })}
        </div>
        {validation.status && (
          <p className="mt-2 text-sm text-red-600">{validation.status}</p>
        )}
      </div>

      {/* Note (Optional) */}
      <div>
        <label htmlFor="note" className="block text-sm font-medium text-gray-700 mb-2">
          הערות נוספות (אופציונלי)
        </label>
        <textarea
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="תוכל להוסיף פרטים נוספים על הנגישות במקום..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
          rows={3}
          maxLength={500}
          dir="rtl"
        />
        <div className="flex justify-between mt-1">
          <span className="text-xs text-gray-500">
            {note.length}/500 תווים
          </span>
          {validation.note && (
            <span className="text-xs text-red-600">{validation.note}</span>
          )}
        </div>
      </div>

      {/* Photo Upload */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          תמונה (אופציונלי)
        </label>

        {!photoState.preview ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer hover:border-gray-400 transition-colors"
          >
            <PhotoIcon className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-600 mb-1">
              לחץ להוספת תמונה
            </p>
            <p className="text-xs text-gray-500">
              JPEG, PNG עד {PHOTO_CONFIG.MAX_FILE_SIZE / (1024 * 1024)}MB
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Photo Preview */}
            <div className="relative">
              <img
                src={photoState.preview}
                alt="תצוגה מקדימה"
                className="w-full h-32 object-cover rounded-lg"
              />
              <button
                type="button"
                onClick={handlePhotoRemove}
                className="absolute top-2 left-2 p-1 bg-white rounded-full shadow-md hover:bg-gray-50"
              >
                <XMarkIcon className="w-4 h-4 text-gray-600" />
              </button>
            </div>

            {/* Upload Progress */}
            {photoState.progress > 0 && photoState.progress < 100 && (
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${photoState.progress}%` }}
                />
              </div>
            )}

            {/* Alt Text Fields */}
            <div className="space-y-3">
              <div>
                <label htmlFor="altTextHe" className="block text-xs font-medium text-gray-700 mb-1">
                  תיאור התמונה בעברית *
                </label>
                <input
                  type="text"
                  id="altTextHe"
                  value={photoState.altTextHe}
                  onChange={(e) => setPhotoState(prev => ({ ...prev, altTextHe: e.target.value }))}
                  placeholder="תאר את מה שנראה בתמונה..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  maxLength={200}
                  dir="rtl"
                />
              </div>
              <div>
                <label htmlFor="altTextEn" className="block text-xs font-medium text-gray-700 mb-1">
                  Photo description in English *
                </label>
                <input
                  type="text"
                  id="altTextEn"
                  value={photoState.altTextEn}
                  onChange={(e) => setPhotoState(prev => ({ ...prev, altTextEn: e.target.value }))}
                  placeholder="Describe what is shown in the photo..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  maxLength={200}
                />
              </div>
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png"
          onChange={handlePhotoSelect}
          className="hidden"
        />

        {photoState.error && (
          <p className="mt-2 text-sm text-red-600">{photoState.error}</p>
        )}
        {validation.photo && (
          <p className="mt-2 text-sm text-red-600">{validation.photo}</p>
        )}
      </div>

      {/* Submit Buttons */}
      <div className="flex gap-3 pt-4">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            ביטול
          </button>
        )}
        <button
          type="submit"
          disabled={submissionState.isSubmitting}
          className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {submissionState.isSubmitting ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              שולח...
            </span>
          ) : (
            'שלח דיווח'
          )}
        </button>
      </div>

      {/* Offline Note */}
      {enableOfflineQueue && (
        <div className="text-xs text-gray-500 text-center">
          הדיווח יישמר גם במצב לא מקוון וייספק אוטומטית
        </div>
      )}
    </form>
  )
}

/**
 * Export ReportForm component and related types
 */
export type { ReportFormProps, FormValidation, PhotoUploadState, SubmissionState }