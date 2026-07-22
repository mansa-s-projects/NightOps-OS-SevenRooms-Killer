/**
 * Responsive Layout Utilities for NightOps OS
 * Ensures consistent responsive behavior across all screen sizes
 */

export const BREAKPOINTS = {
  xs: 360,
  sm: 390,
  md: 430,
  tablet: 768,
  lg: 1024,
  xl: 1440,
  '2xl': 1920,
} as const;

export type Breakpoint = keyof typeof BREAKPOINTS;

/**
 * Get appropriate column count for responsive grids
 */
export function getGridColumns(screenWidth: number): number {
  if (screenWidth < BREAKPOINTS.md) return 1;
  if (screenWidth < BREAKPOINTS.tablet) return 2;
  if (screenWidth < BREAKPOINTS.lg) return 3;
  if (screenWidth < BREAKPOINTS.xl) return 4;
  return 5;
}

/**
 * Get readable breakpoint name for current width
 */
export function getBreakpoint(screenWidth: number): Breakpoint {
  if (screenWidth < BREAKPOINTS.sm) return 'xs';
  if (screenWidth < BREAKPOINTS.md) return 'sm';
  if (screenWidth < BREAKPOINTS.tablet) return 'md';
  if (screenWidth < BREAKPOINTS.lg) return 'tablet';
  if (screenWidth < BREAKPOINTS.xl) return 'lg';
  if (screenWidth < BREAKPOINTS['2xl']) return 'xl';
  return '2xl';
}

/**
 * Check if currently in mobile view (< 768px)
 */
export function isMobileView(screenWidth: number): boolean {
  return screenWidth < BREAKPOINTS.tablet;
}

/**
 * Check if currently in tablet view (768px - 1024px)
 */
export function isTabletView(screenWidth: number): boolean {
  return screenWidth >= BREAKPOINTS.tablet && screenWidth < BREAKPOINTS.lg;
}

/**
 * Check if currently in desktop view (>= 1024px)
 */
export function isDesktopView(screenWidth: number): boolean {
  return screenWidth >= BREAKPOINTS.lg;
}

/**
 * Get appropriate font size for screen size
 */
export function getResponsiveFontSize(screenWidth: number, baseSize: number): number {
  if (screenWidth < BREAKPOINTS.md) return Math.max(baseSize * 0.85, 12);
  if (screenWidth < BREAKPOINTS.tablet) return baseSize * 0.9;
  return baseSize;
}

/**
 * Get appropriate padding for screen size
 */
export function getResponsivePadding(screenWidth: number): string {
  if (screenWidth < BREAKPOINTS.md) return '12px';
  if (screenWidth < BREAKPOINTS.tablet) return '16px';
  if (screenWidth < BREAKPOINTS.lg) return '20px';
  return '24px';
}

/**
 * Get appropriate gap for screen size
 */
export function getResponsiveGap(screenWidth: number): string {
  if (screenWidth < BREAKPOINTS.md) return '8px';
  if (screenWidth < BREAKPOINTS.tablet) return '12px';
  if (screenWidth < BREAKPOINTS.lg) return '16px';
  return '20px';
}

/**
 * Check if element would overflow on current screen size
 * Used to decide whether to stack items vertically
 */
export function shouldStack(screenWidth: number, elementCount: number, minWidthPerElement: number): boolean {
  return screenWidth < elementCount * minWidthPerElement + 50;
}
