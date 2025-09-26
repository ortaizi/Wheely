'use client'

/**
 * 3-Step Report Submission Form
 *
 * Features:
 * - Step 1: Accessibility status selection
 * - Step 2: Photo capture/upload (optional)
 * - Step 3: Note addition (optional)
 * - Offline queuing with sync when online
 * - Hebrew/RTL interface
 * - Touch-accessible controls
 */

import React, { useState, useCallback, useRef } from 'react'
import { clsx } from 'clsx'
import { AccessibilityPin, AccessibilityStatus } from '../map/AccessibilityPin'
import { PrimaryButton, SecondaryButton } from '../ui/Button'
import { Container, Stack, Flex } from '../layout/Grid'

interface ReportFormData {
  placeId?: string
  placeName?: string
  category?: string
  status: AccessibilityStatus | null
  photos: File[]
  note: string
  location?: {
    lat: number
    lng: number
  }
}

interface ReportFormProps {
  placeId?: string
  placeName?: string
  category?: string
  initialLocation?: {
    lat: number
    lng: number
  }
  onSubmit?: (data: ReportFormData) => Promise<void>
  onCancel?: () => void
  className?: string
}

type FormStep = 1 | 2 | 3

const MAX_PHOTOS = 3
const MAX_PHOTO_SIZE = 5 * 1024 * 1024 // 5MB
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export function ReportForm({
  placeId,
  placeName,
  category,
  initialLocation,
  onSubmit,
  onCancel,
  className
}: ReportFormProps) {
  const [currentStep, setCurrentStep] = useState<FormStep>(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [formData, setFormData] = useState<ReportFormData>({
    placeId,
    placeName,
    category,
    status: null,
    photos: [],
    note: '',
    location: initialLocation
  })

  // ==========================================================================
  // Form Handlers
  // ==========================================================================

  const handleStatusSelect = useCallback((status: AccessibilityStatus) => {
    setFormData(prev => ({ ...prev, status }))
    setError(null)
  }, [])

  const handlePhotoAdd = useCallback((files: FileList | null) => {
    if (!files) return

    const validFiles: File[] = []
    const errors: string[] = []

    Array.from(files).forEach(file => {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        errors.push(`${file.name}: סוג קובץ לא נתמך`)
        return
      }

      if (file.size > MAX_PHOTO_SIZE) {
        errors.push(`${file.name}: הקובץ גדול מדי (מקסימום 5MB)`)
        return
      }

      if (formData.photos.length + validFiles.length < MAX_PHOTOS) {
        validFiles.push(file)
      } else {
        errors.push(`ניתן להעלות עד ${MAX_PHOTOS} תמונות`)
      }
    })

    if (errors.length > 0) {
      setError(errors.join('\n'))
    } else {
      setError(null)
    }

    if (validFiles.length > 0) {
      setFormData(prev => ({
        ...prev,
        photos: [...prev.photos, ...validFiles]
      }))
    }
  }, [formData.photos.length])

  const handlePhotoRemove = useCallback((index: number) => {
    setFormData(prev => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index)
    }))
  }, [])

  const handleNoteChange = useCallback((note: string) => {
    setFormData(prev => ({ ...prev, note }))
  }, [])

  const handleNext = useCallback(() => {
    if (currentStep === 1 && !formData.status) {
      setError('יש לבחור מצב נגישות')
      return
    }

    setError(null)
    setCurrentStep(prev => Math.min(3, prev + 1) as FormStep)
  }, [currentStep, formData.status])

  const handleBack = useCallback(() => {
    setCurrentStep(prev => Math.max(1, prev - 1) as FormStep)
    setError(null)
  }, [])

  const handleSubmit = useCallback(async () => {
    if (!formData.status) {
      setError('יש לבחור מצב נגישות')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      await onSubmit?.(formData)
    } catch (err) {
      setError('שגיאה בשליחת הדיווח. אנא נסו שוב.')
      console.error('Report submission error:', err)
    } finally {
      setIsSubmitting(false)
    }
  }, [formData, onSubmit])

  // ==========================================================================
  // Render Components
  // ==========================================================================

  const renderHeader = () => (
    <div className="text-center mb-8">
      <h1 className="text-2xl font-bold text-gray-900 hebrew-text mb-2">
        דיווח על נגישות
      </h1>
      {placeName && (
        <p className="text-gray-600 hebrew-text">
          {placeName}
        </p>
      )}
    </div>
  )

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {[1, 2, 3].map((step) => (
        <React.Fragment key={step}>
          <div
            className={clsx(
              'flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium',
              step === currentStep
                ? 'bg-accessible-500 text-white'
                : step < currentStep
                ? 'bg-accessible-200 text-accessible-800'
                : 'bg-gray-200 text-gray-600'
            )}
          >
            {step < currentStep ? '✓' : step}
          </div>
          {step < 3 && (
            <div
              className={clsx(
                'w-8 h-1 mx-2',
                step < currentStep ? 'bg-accessible-200' : 'bg-gray-200'
              )}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  )

  const renderStep1 = () => (
    <Stack gap={6}>
      <div className="text-center">
        <h2 className="text-xl font-semibold text-gray-900 hebrew-text mb-3">
          איך המקום נגיש?
        </h2>
        <p className="text-gray-600 hebrew-text">
          בחרו את רמת הנגישות הכי מדויקת
        </p>
      </div>

      <div className="grid gap-4">
        {[
          {
            status: 'accessible' as const,
            title: 'נגיש מלא',
            description: 'המקום נגיש לחלוטין לכיסאות גלגלים',
            color: 'border-accessible-200 hover:border-accessible-300'
          },
          {
            status: 'partial' as const,
            title: 'נגיש חלקית',
            description: 'יש מגבלות נגישות אבל עדיין ניתן להיכנס',
            color: 'border-partial-200 hover:border-partial-300'
          },
          {
            status: 'not-accessible' as const,
            title: 'לא נגיש',
            description: 'המקום לא נגיש לכיסאות גלגלים',
            color: 'border-not-accessible-200 hover:border-not-accessible-300'
          }
        ].map((option) => (
          <button
            key={option.status}
            onClick={() => handleStatusSelect(option.status)}
            className={clsx(
              'w-full p-6 rounded-lg border-2 transition-all duration-200',
              'text-start hover:shadow-md focus-ring',
              formData.status === option.status
                ? `${option.color} bg-opacity-50`
                : 'border-gray-200 hover:border-gray-300',
              option.color
            )}
          >
            <Flex align="center" gap={4}>
              <AccessibilityPin status={option.status} size="md" />
              <div>
                <h3 className="font-semibold text-gray-900 hebrew-text mb-1">
                  {option.title}
                </h3>
                <p className="text-sm text-gray-600 hebrew-text">
                  {option.description}
                </p>
              </div>
              {formData.status === option.status && (
                <div className="ms-auto text-accessible-600">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              )}
            </Flex>
          </button>
        ))}
      </div>
    </Stack>
  )

  const renderStep2 = () => (
    <Stack gap={6}>
      <div className="text-center">
        <h2 className="text-xl font-semibold text-gray-900 hebrew-text mb-3">
          הוספת תמונות (אופציונלי)
        </h2>
        <p className="text-gray-600 hebrew-text">
          תמונות עוזרות לאחרים להבין את מצב הנגישות
        </p>
      </div>

      {/* Photo Upload Area */}
      <div
        className={clsx(
          'border-2 border-dashed rounded-lg p-8 text-center transition-colors',
          'hover:border-accessible-300 cursor-pointer',
          formData.photos.length > 0 ? 'border-accessible-200' : 'border-gray-300'
        )}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={ACCEPTED_TYPES.join(',')}
          onChange={(e) => handlePhotoAdd(e.target.files)}
          className="hidden"
        />

        <div className="mb-4">
          <svg className="w-12 h-12 text-gray-400 mx-auto" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
          </svg>
        </div>

        <h3 className="text-lg font-medium text-gray-900 hebrew-text mb-2">
          הוספת תמונות
        </h3>
        <p className="text-gray-600 hebrew-text mb-4">
          לחצו כאן או גררו תמונות לכאן
        </p>
        <p className="text-sm text-gray-500 hebrew-text">
          עד {MAX_PHOTOS} תמונות, מקסימום 5MB כל אחת
        </p>
      </div>

      {/* Photo Preview */}
      {formData.photos.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-700 hebrew-text mb-3">
            תמונות שנבחרו ({formData.photos.length})
          </h3>
          <div className="grid grid-cols-3 gap-3">
            {formData.photos.map((file, index) => (
              <div key={index} className="relative group">
                <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                  <img
                    src={URL.createObjectURL(file)}
                    alt={`תמונה ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  onClick={() => handlePhotoRemove(index)}
                  className={`
                    absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full
                    flex items-center justify-center opacity-0 group-hover:opacity-100
                    transition-opacity duration-200 hover:bg-red-600
                  `}
                  aria-label="הסר תמונה"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </Stack>
  )

  const renderStep3 = () => (
    <Stack gap={6}>
      <div className="text-center">
        <h2 className="text-xl font-semibold text-gray-900 hebrew-text mb-3">
          הערות נוספות (אופציונלי)
        </h2>
        <p className="text-gray-600 hebrew-text">
          ספרו לנו עוד על הנגישות במקום
        </p>
      </div>

      <div>
        <label htmlFor="note" className="block text-sm font-medium text-gray-700 hebrew-text mb-2">
          הערות
        </label>
        <textarea
          id="note"
          value={formData.note}
          onChange={(e) => handleNoteChange(e.target.value)}
          placeholder="למשל: יש רמפה בכניסה אבל השירותים בקומה שנייה..."
          className={`
            w-full px-4 py-3 border border-gray-300 rounded-lg resize-none
            focus:ring-2 focus:ring-accessible-500 focus:border-accessible-500
            hebrew-text text-base
          `}
          dir="rtl"
          rows={4}
          maxLength={500}
        />
        <div className="flex justify-between items-center mt-2">
          <span className="text-xs text-gray-500 hebrew-text">
            {formData.note.length}/500 תווים
          </span>
        </div>
      </div>

      {/* Summary */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-700 hebrew-text mb-3">
          סיכום הדיווח
        </h3>
        <div className="space-y-2">
          <Flex align="center" gap={3}>
            <span className="text-sm text-gray-600 hebrew-text">מצב נגישות:</span>
            <AccessibilityPin status={formData.status!} size="sm" />
            <span className="text-sm font-medium text-gray-900 hebrew-text">
              {formData.status === 'accessible' && 'נגיש מלא'}
              {formData.status === 'partial' && 'נגיש חלקית'}
              {formData.status === 'not-accessible' && 'לא נגיש'}
            </span>
          </Flex>
          <div className="text-sm text-gray-600 hebrew-text">
            תמונות: {formData.photos.length}
          </div>
          <div className="text-sm text-gray-600 hebrew-text">
            הערות: {formData.note ? 'כן' : 'לא'}
          </div>
        </div>
      </div>
    </Stack>
  )

  const renderActions = () => (
    <div className="flex gap-3 pt-6 border-t border-gray-200">
      {currentStep > 1 && (
        <SecondaryButton
          onClick={handleBack}
          disabled={isSubmitting}
          leftIcon={
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
            </svg>
          }
        >
          חזור
        </SecondaryButton>
      )}

      <div className="flex-1" />

      {onCancel && (
        <SecondaryButton
          onClick={onCancel}
          disabled={isSubmitting}
        >
          ביטול
        </SecondaryButton>
      )}

      {currentStep < 3 ? (
        <PrimaryButton
          onClick={handleNext}
          disabled={currentStep === 1 && !formData.status}
          rightIcon={
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          }
        >
          הבא
        </PrimaryButton>
      ) : (
        <PrimaryButton
          onClick={handleSubmit}
          isLoading={isSubmitting}
          disabled={!formData.status}
        >
          שלח דיווח
        </PrimaryButton>
      )}
    </div>
  )

  // ==========================================================================
  // Main Render
  // ==========================================================================

  return (
    <Container maxWidth="md" centerContent padding={6} className={className}>
      <div className="bg-white rounded-lg shadow-lg p-8">
        {renderHeader()}
        {renderStepIndicator()}

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-start gap-3">
              <div className="text-red-500 text-xl">⚠️</div>
              <div>
                <h4 className="font-medium text-red-800 hebrew-text">שגיאה</h4>
                <p className="text-red-700 hebrew-text text-sm whitespace-pre-line">
                  {error}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="min-h-[400px]">
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}
        </div>

        {renderActions()}
      </div>
    </Container>
  )
}

export default ReportForm