import { scaleFont, scaleWidth, scaleHeight } from './responsive';

// Institutional Color Palette - Light Mode
export const lightColors = {
  // Brand Colors (Trustworthy, Professional)
  primary: '#1E3A8A',       // Deep Navy Blue
  primaryLight: '#3B82F6',  // Bright Blue
  primaryDark: '#1E40AF',   // Darker Navy
  secondary: '#0F172A',     // Slate Dark
  accent: '#38BDF8',        // Light Blue for accents
  
  // Backgrounds & Surfaces
  background: '#F8FAFC',    // Very light slate (off-white)
  surface: '#FFFFFF',       // Pure white for cards/modals
  surfaceDark: '#F1F5F9',   // Light gray for secondary surfaces
  
  // States & Alerts
  success: '#10B981',       // Emerald Green
  successLight: '#D1FAE5',
  warning: '#F59E0B',       // Amber
  warningLight: '#FEF3C7',
  error: '#EF4444',         // Red
  errorLight: '#FEE2E2',
  info: '#3B82F6',          // Blue
  
  // BLE Specific States
  bleActive: '#06B6D4',     // Cyan for BLE scanning/broadcasting
  blePulse: 'rgba(6, 182, 212, 0.2)', // Semi-transparent cyan for pulse
  
  // Text Colors
  textPrimary: '#0F172A',   // Slate 900
  textSecondary: '#475569', // Slate 600
  textTertiary: '#94A3B8',  // Slate 400
  textInverse: '#FFFFFF',   // White text on dark backgrounds
  
  // Borders & Dividers
  border: '#E2E8F0',        // Slate 200
  borderDark: '#CBD5E1',    // Slate 300
  
  // Transparent overlays
  overlay: 'rgba(15, 23, 42, 0.5)', // Dark overlay for modals
};
export type Colors = typeof lightColors;

// Institutional Color Palette - Dark Mode
export const darkColors: Colors = {
  // Brand Colors
  primary: '#3B82F6',       // Bright Blue (better contrast on dark)
  primaryLight: '#60A5FA',  // Lighter Blue
  primaryDark: '#2563EB',   // Normal Blue
  secondary: '#F8FAFC',     // Slate Very Light
  accent: '#38BDF8',        // Light Blue for accents
  
  // Backgrounds & Surfaces
  background: '#0F172A',    // Very dark slate
  surface: '#1E293B',       // Dark slate for cards/modals
  surfaceDark: '#334155',   // Slightly lighter gray for secondary surfaces
  
  // States & Alerts
  success: '#10B981',       // Emerald Green
  successLight: '#064E3B',  // Dark emerald background
  warning: '#F59E0B',       // Amber
  warningLight: '#78350F',  // Dark amber background
  error: '#EF4444',         // Red
  errorLight: '#7F1D1D',    // Dark red background
  info: '#3B82F6',          // Blue
  
  // BLE Specific States
  bleActive: '#22D3EE',     // Brighter Cyan for dark mode
  blePulse: 'rgba(34, 211, 238, 0.2)', // Semi-transparent cyan for pulse
  
  // Text Colors
  textPrimary: '#F8FAFC',   // Slate 50
  textSecondary: '#CBD5E1', // Slate 300
  textTertiary: '#94A3B8',  // Slate 400
  textInverse: '#0F172A',   // Dark text on bright backgrounds
  
  // Borders & Dividers
  border: '#334155',        // Slate 700
  borderDark: '#475569',    // Slate 600
  
  // Transparent overlays
  overlay: 'rgba(0, 0, 0, 0.7)', // Darker overlay for modals
};

// Legacy fallback (Will be removed after refactor, keeping temporarily for build stability)
export const colors = lightColors;


export const spacing = {
  xs: scaleWidth(4),
  sm: scaleWidth(8),
  md: scaleWidth(12),
  lg: scaleWidth(16),
  xl: scaleWidth(20),
  '2xl': scaleWidth(24),
  '3xl': scaleWidth(32),
  '4xl': scaleWidth(40),
  '5xl': scaleWidth(48),
};

export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 24,
  full: 9999,
};

export const typography = {
  fontFamily: {
    // Relying on system fonts for now to avoid custom font linking complexities,
    // but structuring it so it's easy to swap later if needed.
    regular: 'System',
    medium: 'System',
    semiBold: 'System',
    bold: 'System',
  },
  sizes: {
    display: scaleFont(32),
    h1: scaleFont(28),
    h2: scaleFont(24),
    h3: scaleFont(20),
    bodyLarge: scaleFont(18),
    body: scaleFont(16),
    bodySmall: scaleFont(14),
    caption: scaleFont(12),
    label: scaleFont(10),
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semiBold: '600' as const,
    bold: '700' as const,
  },
};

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
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 12,
  },
};
