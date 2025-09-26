"use client"

import { Preview as TypewriterPreview } from "@/components/ui/typewriter-demo"

export default function TypewriterTestPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-8">
        <h1 className="text-3xl font-bold mb-8 text-center">Typewriter Component Test</h1>
        <TypewriterPreview />
      </div>
    </div>
  )
}