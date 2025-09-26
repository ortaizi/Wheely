"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Instagram, Linkedin, Moon, ArrowRight, Sun } from "lucide-react"

function Footerdemo() {
  const [isDarkMode, setIsDarkMode] = React.useState(false)
  const [isChatOpen, setIsChatOpen] = React.useState(false)

  React.useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
  }, [isDarkMode])

  return (
    <footer className="relative border-t bg-background text-foreground transition-colors duration-300" dir="rtl">
      <div className="container mx-auto px-4 py-3 md:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-3">
          <div className="relative space-y-3">
            <h2 className="text-base font-bold tracking-tight hebrew-text">הישארו מעודכנים</h2>
            <p className="text-xs text-muted-foreground hebrew-text leading-relaxed">
              הצטרפו לרשימת התפוצה שלנו לקבלת עדכונים על נגישות ומקומות חדשים.
            </p>
            <form className="relative">
              <Input
                type="email"
                placeholder="הכניסו את המייל שלכם"
                className="pl-8 pr-3 h-8 backdrop-blur-sm text-right hebrew-text text-sm"
                dir="rtl"
              />
              <button
                type="submit"
                className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-primary transition-colors cursor-pointer"
                aria-label="הירשמו"
              >
                <ArrowRight className="h-4 w-4 scale-x-[-1]" />
              </button>
            </form>
          </div>
          <div className="space-y-3 relative" style={{right: '4rem'}}>
            <h3 className="text-base font-semibold hebrew-text">צור קשר</h3>
            <address className="space-y-1 text-xs not-italic hebrew-text leading-relaxed">
              <p>תל אביב, ישראל</p>
              <p>דואר אלקטרוני: info@rolly.co.il</p>
              <p>צריכים עזרה? אנחנו כאן לכם</p>
              <p>קהילת הנגישות של ישראל</p>
            </address>
          </div>
          <div className="relative space-y-3">
            <h3 className="text-base font-semibold hebrew-text">עקבו אחרינו</h3>
            <div className="flex space-x-3 space-x-reverse">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="outline" size="icon" className="rounded-full h-8 w-8">
                      <Instagram className="h-4 w-4" />
                      <span className="sr-only">אינסטגרם</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="hebrew-text">עקבו אחרינו באינסטגרם</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="outline" size="icon" className="rounded-full h-8 w-8">
                      <Linkedin className="h-4 w-4" />
                      <span className="sr-only">לינקדאין</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="hebrew-text">התחברו איתנו בלינקדאין</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-col items-center justify-between gap-1 border-t pt-2 text-center md:flex-row">
          <p className="text-xs text-muted-foreground hebrew-text">
            © 2024 רולי - פלטפורמת הנגישות של ישראל. כל הזכויות שמורות.
          </p>
          <nav className="flex gap-3 text-xs hebrew-text">
            <a href="/privacy" className="transition-colors hover:text-primary">
              מדיניות פרטיות
            </a>
            <a href="/terms" className="transition-colors hover:text-primary">
              תנאי שימוש
            </a>
            <a href="/accessibility" className="transition-colors hover:text-primary">
              הצהרת נגישות
            </a>
          </nav>
        </div>
      </div>
    </footer>
  )
}

export { Footerdemo }