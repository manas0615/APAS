// Institutional Color Palette - Light Mode
export const lightColors = {
  // Brand Colors (Trustworthy, Professional)
  primary: '#2563EB',       // Electric Blue
  primaryLight: '#60A5FA',  // Bright Blue
  primaryDark: '#1D4ED8',   // Darker Blue
  secondary: '#475569',     // Slate 600
  accent: '#06B6D4',        // Cyan
  
  // Backgrounds & Surfaces
  background: '#F8FAFC',    // Off-white
  surface: '#FFFFFF',       // Pure white
  surfaceDark: '#F1F5F9',   // Light gray
  
  // States & Alerts
  success: '#10B981',       // Emerald Green
  successLight: '#D1FAE5',
  warning: '#F59E0B',       // Amber
  warningLight: '#FEF3C7',
  error: '#E11D48',         // Rose
  errorLight: '#FFE4E6',
  info: '#3B82F6',          // Blue
  
  // BLE Specific States
  bleActive: '#06B6D4',     // Cyan for BLE
  blePulse: 'rgba(6, 182, 212, 0.2)', 
  
  // Text Colors
  textPrimary: '#0F172A',   // Slate 900
  textSecondary: '#64748B', // Slate 500
  textTertiary: '#94A3B8',  // Slate 400
  textInverse: '#FFFFFF',   // White
  
  // Borders & Dividers
  border: '#E2E8F0',        // Slate 200
  borderDark: '#CBD5E1',    // Slate 300
  
  // Transparent overlays
  overlay: 'rgba(15, 23, 42, 0.5)',
};
export type Colors = typeof lightColors;

// Dark Mode (Maintained for TS compatibility, but Pilot forces Light Mode)
export const darkColors: Colors = {
  primary: '#3B82F6',
  primaryLight: '#60A5FA',
  primaryDark: '#2563EB',
  secondary: '#CBD5E1',
  accent: '#22D3EE',
  
  background: '#0F172A',
  surface: '#1E293B',
  surfaceDark: '#334155',
  
  success: '#10B981',
  successLight: '#064E3B',
  warning: '#F59E0B',
  warningLight: '#78350F',
  error: '#E11D48',
  errorLight: '#881337',
  info: '#3B82F6',
  
  bleActive: '#22D3EE',
  blePulse: 'rgba(34, 211, 238, 0.2)',
  
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textTertiary: '#475569',
  textInverse: '#0F172A',
  
  border: '#334155',
  borderDark: '#475569',
  
  overlay: 'rgba(0, 0, 0, 0.7)',
};

// Legacy fallback (Kept for build stability during Stage 2)
export const colors = lightColors;

// Spacing (Strict 8pt Grid - Absolute values for responsive flex scaling)
export const spacing = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
  '3xl': 64,
  '4xl': 80,
  '5xl': 96,
};

// Border Radius
export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 24,
  full: 9999,
};

// Typography (Using absolute values to allow OS Dynamic Type scaling)
export const typography = {
  fontFamily: {
    regular: 'System',
    medium: 'System',
    semiBold: 'System',
    semibold: 'System',
    bold: 'System',
  },
  sizes: {
    display: 36,
    h1: 32,
    h2: 28,
    h3: 24,
    bodyLarge: 18,
    body: 16,
    bodySmall: 14,
    caption: 13,
    label: 12,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semiBold: '600' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
};

// Shadows & Elevation (Softened for modern SaaS look)
export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: '#0F172A', // colors.textPrimary
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 8,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 48,
    elevation: 12,
  },
};

// Animation Timings
export const animation = {
  fast: 150,
  standard: 300,
};

// Semantic Component Hierarchy
export const components = {
  card: {
    borderRadius: borderRadius['2xl'],
    elevation: 'md' as keyof typeof shadows,
    padding: spacing.md,
  },
  button: {
    borderRadius: 24, 
    height: 48,
  },
  badge: {
    borderRadius: borderRadius.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
};
