'use client'

import { ReactNode, HTMLAttributes } from 'react'
import { clsx } from 'clsx'

// Breakpoint system following mobile-first approach
type Breakpoint = 'sm' | 'md' | 'lg' | 'xl'
type GridCols = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12
type Gap = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12

interface ResponsiveValue<T> {
  base?: T
  sm?: T
  md?: T
  lg?: T
  xl?: T
}

interface GridProps extends HTMLAttributes<HTMLDivElement> {
  cols?: GridCols | ResponsiveValue<GridCols>
  gap?: Gap | ResponsiveValue<Gap>
  children: ReactNode
}

interface GridItemProps extends HTMLAttributes<HTMLDivElement> {
  span?: GridCols | ResponsiveValue<GridCols>
  start?: GridCols | ResponsiveValue<GridCols>
  children: ReactNode
}

interface ContainerProps extends HTMLAttributes<HTMLDivElement> {
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'
  centerContent?: boolean
  padding?: Gap | ResponsiveValue<Gap>
  children: ReactNode
}

// Helper function to convert responsive values to Tailwind classes
function getResponsiveClasses<T>(
  value: T | ResponsiveValue<T>,
  prefix: string
): string[] {
  if (typeof value === 'object' && value !== null) {
    const responsive = value as ResponsiveValue<T>
    const classes: string[] = []

    if (responsive.base !== undefined) classes.push(`${prefix}-${responsive.base}`)
    if (responsive.sm !== undefined) classes.push(`sm:${prefix}-${responsive.sm}`)
    if (responsive.md !== undefined) classes.push(`md:${prefix}-${responsive.md}`)
    if (responsive.lg !== undefined) classes.push(`lg:${prefix}-${responsive.lg}`)
    if (responsive.xl !== undefined) classes.push(`xl:${prefix}-${responsive.xl}`)

    return classes
  }

  return [`${prefix}-${value}`]
}

// Container component for layout constraints
export function Container({
  maxWidth = 'xl',
  centerContent = true,
  padding = 4,
  className,
  children,
  ...props
}: ContainerProps) {
  const maxWidthClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    full: 'max-w-full'
  }

  const paddingClasses = getResponsiveClasses(padding, 'px')

  return (
    <div
      className={clsx(
        'w-full',
        maxWidthClasses[maxWidth],
        centerContent && 'mx-auto',
        paddingClasses,
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

// Main Grid component
export function Grid({
  cols = 1,
  gap = 4,
  className,
  children,
  ...props
}: GridProps) {
  const colClasses = getResponsiveClasses(cols, 'grid-cols')
  const gapClasses = getResponsiveClasses(gap, 'gap')

  return (
    <div
      className={clsx(
        'grid',
        colClasses,
        gapClasses,
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

// Grid item component
export function GridItem({
  span,
  start,
  className,
  children,
  ...props
}: GridItemProps) {
  const spanClasses = span ? getResponsiveClasses(span, 'col-span') : []
  const startClasses = start ? getResponsiveClasses(start, 'col-start') : []

  return (
    <div
      className={clsx(
        spanClasses,
        startClasses,
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

// Flex-based layout components for simpler layouts
interface FlexProps extends HTMLAttributes<HTMLDivElement> {
  direction?: 'row' | 'col' | ResponsiveValue<'row' | 'col'>
  align?: 'start' | 'center' | 'end' | 'stretch'
  justify?: 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly'
  wrap?: boolean
  gap?: Gap | ResponsiveValue<Gap>
  children: ReactNode
}

export function Flex({
  direction = 'row',
  align = 'start',
  justify = 'start',
  wrap = false,
  gap = 0,
  className,
  children,
  ...props
}: FlexProps) {
  const directionClasses = getResponsiveClasses(
    direction,
    'flex'
  ).map(cls => cls.replace('flex-row', 'flex-row').replace('flex-col', 'flex-col'))

  const gapClasses = getResponsiveClasses(gap, 'gap')

  const alignClasses = {
    start: 'items-start',
    center: 'items-center',
    end: 'items-end',
    stretch: 'items-stretch'
  }

  const justifyClasses = {
    start: 'justify-start',
    center: 'justify-center',
    end: 'justify-end',
    between: 'justify-between',
    around: 'justify-around',
    evenly: 'justify-evenly'
  }

  return (
    <div
      className={clsx(
        'flex',
        directionClasses,
        alignClasses[align],
        justifyClasses[justify],
        wrap && 'flex-wrap',
        gapClasses,
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

// Stack component for vertical layouts
interface StackProps extends HTMLAttributes<HTMLDivElement> {
  gap?: Gap | ResponsiveValue<Gap>
  align?: 'start' | 'center' | 'end' | 'stretch'
  children: ReactNode
}

export function Stack({
  gap = 4,
  align = 'stretch',
  className,
  children,
  ...props
}: StackProps) {
  return (
    <Flex
      direction="col"
      align={align}
      gap={gap}
      className={className}
      {...props}
    >
      {children}
    </Flex>
  )
}

// Cards grid for displaying items
interface CardsGridProps extends Omit<GridProps, 'cols'> {
  itemMinWidth?: string
  children: ReactNode
}

export function CardsGrid({
  itemMinWidth = '280px',
  gap = 4,
  className,
  children,
  ...props
}: CardsGridProps) {
  return (
    <div
      className={clsx(
        'grid gap-4',
        `grid-cols-[repeat(auto-fill,minmax(${itemMinWidth},1fr))]`,
        getResponsiveClasses(gap, 'gap'),
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

// RTL-aware spacing utilities
interface SpacerProps {
  size?: Gap
  direction?: 'horizontal' | 'vertical'
}

export function Spacer({ size = 4, direction = 'vertical' }: SpacerProps) {
  const sizeMap = {
    0: '0',
    1: '0.25rem',
    2: '0.5rem',
    3: '0.75rem',
    4: '1rem',
    5: '1.25rem',
    6: '1.5rem',
    8: '2rem',
    10: '2.5rem',
    12: '3rem'
  }

  const style = direction === 'vertical'
    ? { height: sizeMap[size] }
    : { width: sizeMap[size] }

  return <div style={style} aria-hidden="true" />
}

// Pre-configured layouts for common patterns
export function CategoryGrid({ children, ...props }: Omit<GridProps, 'cols' | 'gap'>) {
  return (
    <Grid
      cols={{
        base: 1,
        sm: 2,
        md: 3,
        lg: 4
      }}
      gap={4}
      {...props}
    >
      {children}
    </Grid>
  )
}

export function PlaceDetailsLayout({ children, ...props }: Omit<GridProps, 'cols' | 'gap'>) {
  return (
    <Grid
      cols={{
        base: 1,
        lg: 3
      }}
      gap={6}
      {...props}
    >
      {children}
    </Grid>
  )
}

export function ReportFormLayout({ children, ...props }: ContainerProps) {
  return (
    <Container
      maxWidth="md"
      centerContent
      padding={{
        base: 4,
        sm: 6,
        md: 8
      }}
      {...props}
    >
      {children}
    </Container>
  )
}