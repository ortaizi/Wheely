import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-xl font-medium hebrew-text transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 min-h-touch min-w-touch",
  {
    variants: {
      variant: {
        // Primary button - Teal Modern (style guide)
        default: "bg-primary-500 text-white hover:bg-primary-600 active:bg-primary-700 shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95",

        // Success button - Emerald Green (accessible status)
        success: "bg-accessible-500 text-white hover:bg-accessible-600 active:bg-accessible-700 shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95",

        // Warning button - Coral Orange (partial status)
        warning: "bg-partial-500 text-white hover:bg-partial-600 active:bg-partial-700 shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95",

        // Destructive button - Crimson Red (not accessible status)
        destructive: "bg-not-accessible-500 text-white hover:bg-not-accessible-600 active:bg-not-accessible-700 shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95",

        // Secondary button - Golden Yellow accent
        secondary: "bg-secondary-500 text-neutral-text-primary hover:bg-secondary-600 active:bg-secondary-700 shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95",

        // Outline button - following style guide neutral colors
        outline: "border-2 border-neutral-borders bg-neutral-surface text-neutral-text-primary hover:bg-neutral-background hover:border-neutral-text-secondary",

        // Ghost button - minimal style
        ghost: "text-neutral-text-primary hover:bg-neutral-background hover:text-neutral-text-primary",

        // Link style button
        link: "text-primary-500 underline-offset-4 hover:underline font-normal",
      },
      size: {
        // Following 48px minimum touch target from style guide
        default: "h-12 px-6 py-3 text-base",
        sm: "h-10 px-4 py-2 text-sm min-h-touch min-w-touch",
        lg: "h-14 px-8 py-4 text-lg",
        xl: "h-16 px-10 py-5 text-xl",
        icon: "h-12 w-12",
        "icon-sm": "h-10 w-10 min-h-touch min-w-touch",
        "icon-lg": "h-14 w-14",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  },
)
Button.displayName = "Button"

export { Button, buttonVariants }