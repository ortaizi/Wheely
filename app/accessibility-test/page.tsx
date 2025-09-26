'use client'

import React from 'react'
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardImage,
  CardBadge,
  AccessibilityIndicator
} from '@/components/ui/Card'
import { Button } from '@/components/ui/button'
import { AppLayout } from '@/src/components/layout/Navigation'

export default function AccessibilityTestPage() {
  return (
    <AppLayout
      title="בדיקת נגישות עיצוב"
      showLogo={true}
      showBottomNav={false}
    >
      <div className="min-h-screen bg-neutral-background p-6">
        <div className="max-w-6xl mx-auto space-y-8">

          {/* Color Palette Test */}
          <section>
            <h1 className="text-h1 hebrew-text text-neutral-text-primary mb-6">
              בדיקת פלטת צבעים חדשה
            </h1>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {/* Primary - Teal Modern */}
              <div className="text-center">
                <div className="w-20 h-20 bg-primary-500 rounded-xl mx-auto mb-2 flex items-center justify-center">
                  <span className="text-white font-medium">Aa</span>
                </div>
                <p className="text-sm hebrew-text text-neutral-text-secondary">תכלת מודרני</p>
                <p className="text-xs text-neutral-text-secondary">#008080</p>
              </div>

              {/* Secondary - Golden Yellow */}
              <div className="text-center">
                <div className="w-20 h-20 bg-secondary-500 rounded-xl mx-auto mb-2 flex items-center justify-center">
                  <span className="text-neutral-text-primary font-medium">Aa</span>
                </div>
                <p className="text-sm hebrew-text text-neutral-text-secondary">צהוב זהוב</p>
                <p className="text-xs text-neutral-text-secondary">#F1C40F</p>
              </div>

              {/* Accessible - Emerald Green */}
              <div className="text-center">
                <div className="w-20 h-20 bg-accessible-500 rounded-xl mx-auto mb-2 flex items-center justify-center">
                  <span className="text-white font-medium">Aa</span>
                </div>
                <p className="text-sm hebrew-text text-neutral-text-secondary">נגיש במלואו</p>
                <p className="text-xs text-neutral-text-secondary">#2ECC71</p>
              </div>

              {/* Partial - Coral Orange */}
              <div className="text-center">
                <div className="w-20 h-20 bg-partial-500 rounded-xl mx-auto mb-2 flex items-center justify-center">
                  <span className="text-white font-medium">Aa</span>
                </div>
                <p className="text-sm hebrew-text text-neutral-text-secondary">נגיש חלקית</p>
                <p className="text-xs text-neutral-text-secondary">#FF7F50</p>
              </div>
            </div>
          </section>

          {/* Button Variants Test */}
          <section>
            <h2 className="text-h2 hebrew-text text-neutral-text-primary mb-4">
              וריאציות כפתורים
            </h2>

            <div className="flex flex-wrap gap-4 mb-8">
              <Button variant="default" size="default">
                כפתור ראשי
              </Button>
              <Button variant="success" size="default">
                כפתור הצלחה
              </Button>
              <Button variant="warning" size="default">
                כפתור אזהרה
              </Button>
              <Button variant="destructive" size="default">
                כפתור מחיקה
              </Button>
              <Button variant="secondary" size="default">
                כפתור משני
              </Button>
              <Button variant="outline" size="default">
                כפתור מסגרת
              </Button>
              <Button variant="ghost" size="default">
                כפתור שקוף
              </Button>
            </div>
          </section>

          {/* Card Components Test */}
          <section>
            <h2 className="text-h2 hebrew-text text-neutral-text-primary mb-4">
              רכיבי כרטיסיות
            </h2>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {/* Default Card */}
              <Card variant="default" interactive>
                <CardHeader>
                  <CardTitle level={3}>כרטיסיה רגילה</CardTitle>
                  <CardBadge variant="community">דיווח קהילתי</CardBadge>
                </CardHeader>
                <CardContent>
                  <p className="text-neutral-text-secondary hebrew-text mb-4">
                    זוהי דוגמה לכרטיסיה רגילה עם תוכן טקסט וסימון נגישות.
                  </p>
                  <AccessibilityIndicator status="accessible" showLabel />
                </CardContent>
              </Card>

              {/* Elevated Card */}
              <Card variant="elevated" interactive>
                <CardHeader>
                  <CardTitle level={3}>כרטיסיה מוגבהת</CardTitle>
                  <CardBadge variant="verified">מאומת</CardBadge>
                </CardHeader>
                <CardContent>
                  <p className="text-neutral-text-secondary hebrew-text mb-4">
                    כרטיסיה מוגבהת עם צל יותר בולט, בדומה לעיצוב של Airbnb.
                  </p>
                  <AccessibilityIndicator status="partial" showLabel />
                </CardContent>
              </Card>

              {/* Accessibility Status Card */}
              <Card variant="not-accessible" interactive>
                <CardHeader>
                  <CardTitle level={3}>כרטיסיה סטטוס</CardTitle>
                  <CardBadge variant="official">ביקורת רשמית</CardBadge>
                </CardHeader>
                <CardContent>
                  <p className="text-neutral-text-secondary hebrew-text mb-4">
                    כרטיסיה עם סטטוס נגישות - קו צבעוני בצד שמאל.
                  </p>
                  <AccessibilityIndicator status="not-accessible" showLabel />
                </CardContent>
              </Card>
            </div>
          </section>

          {/* Accessibility Indicators Test */}
          <section>
            <h2 className="text-h2 hebrew-text text-neutral-text-primary mb-4">
              מחוונים לנגישות - קידוד משולש
            </h2>

            <div className="bg-neutral-surface rounded-xl p-6 space-y-4">
              <div className="grid md:grid-cols-3 gap-6">
                <div className="text-center">
                  <AccessibilityIndicator status="accessible" showLabel />
                  <p className="text-sm text-neutral-text-secondary hebrew-text mt-2">
                    עיגול + צבע ירוק + אייקון עין
                  </p>
                </div>
                <div className="text-center">
                  <AccessibilityIndicator status="partial" showLabel />
                  <p className="text-sm text-neutral-text-secondary hebrew-text mt-2">
                    משולש + צבע כתום + אייקון אזהרה
                  </p>
                </div>
                <div className="text-center">
                  <AccessibilityIndicator status="not-accessible" showLabel />
                  <p className="text-sm text-neutral-text-secondary hebrew-text mt-2">
                    ריבוע + צבע אדום + אייקון X
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Typography Test */}
          <section>
            <h2 className="text-h2 hebrew-text text-neutral-text-primary mb-4">
              בדיקת טיפוגרפיה
            </h2>

            <div className="bg-neutral-surface rounded-xl p-6 space-y-4">
              <h1 className="text-h1 hebrew-text text-neutral-text-primary">
                כותרת H1 - 32px Bold (Dark Charcoal)
              </h1>
              <h2 className="text-h2 hebrew-text text-neutral-text-primary">
                כותרת H2 - 24px Bold (Dark Charcoal)
              </h2>
              <h3 className="text-h3 hebrew-text text-neutral-text-primary">
                כותרת H3 - 20px Medium (Dark Charcoal)
              </h3>
              <p className="text-body hebrew-text text-neutral-text-primary">
                טקסט גוף - 16px Regular (Dark Charcoal) - זהו טקסט דוגמה לבדיקת קריאות וניגודיות בעברית.
              </p>
              <p className="text-sm hebrew-text text-neutral-text-secondary">
                טקסט משני - 14px Regular (Cool Gray) - זהו טקסט דוגמה לבדיקת קריאות וניגודיות בעברית.
              </p>
            </div>
          </section>

          {/* Color Contrast Tests */}
          <section>
            <h2 className="text-h2 hebrew-text text-neutral-text-primary mb-4">
              בדיקות ניגודיות צבע
            </h2>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Light backgrounds */}
              <div className="bg-neutral-surface rounded-xl p-6">
                <h3 className="text-h3 hebrew-text text-neutral-text-primary mb-4">
                  רקע בהיר
                </h3>
                <div className="space-y-2">
                  <p className="text-neutral-text-primary hebrew-text">
                    טקסט ראשי על רקע בהיר
                  </p>
                  <p className="text-neutral-text-secondary hebrew-text">
                    טקסט משני על רקע בהיר
                  </p>
                  <p className="text-primary-500 hebrew-text">
                    טקסט תכלת על רקע בהיר
                  </p>
                </div>
              </div>

              {/* Colored backgrounds */}
              <div className="bg-primary-500 rounded-xl p-6">
                <h3 className="text-h3 hebrew-text text-white mb-4">
                  רקע צבעוני
                </h3>
                <div className="space-y-2">
                  <p className="text-white hebrew-text">
                    טקסט לבן על רקע תכלת
                  </p>
                  <p className="text-primary-100 hebrew-text">
                    טקסט בהיר על רקע תכלת
                  </p>
                </div>
              </div>
            </div>
          </section>

        </div>
      </div>
    </AppLayout>
  )
}