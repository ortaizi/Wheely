'use client'

import { useEffect } from 'react'
import { signOutUser } from '@/lib/auth/client'

export default function SignOutPage() {
  useEffect(() => {
    signOutUser()
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50" dir="rtl">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            יוצא מהחשבון...
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            אנא המתן בזמן שאנחנו מנתקים את החיבור שלך
          </p>
        </div>
      </div>
    </div>
  )
}