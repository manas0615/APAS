import { Dimensions, PixelRatio, Platform } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Base dimensions from typical mobile design (iPhone 11/12/13/14 Pro)
const baseWidth = 390;
const baseHeight = 844;

/**
 * Scale sizes based on screen width.
 * Useful for horizontal dimensions like margins, paddings, width.
 */
export const scaleWidth = (size: number) => (SCREEN_WIDTH / baseWidth) * size;

/**
 * Scale sizes based on screen height.
 * Useful for vertical dimensions like heights, top/bottom margins.
 */
export const scaleHeight = (size: number) => (SCREEN_HEIGHT / baseHeight) * size;

/**
 * Scale font sizes based on screen width and PixelRatio.
 */
export const scaleFont = (size: number, maxScale = 1.2) => {
  const newSize = size * (SCREEN_WIDTH / baseWidth);
  if (Platform.OS === 'ios') {
    return Math.round(PixelRatio.roundToNearestPixel(newSize));
  } else {
    // Limit maximum font scaling on Android to prevent UI breakage on extreme settings
    return Math.round(PixelRatio.roundToNearestPixel(newSize)) > size * maxScale 
        ? size * maxScale 
        : Math.round(PixelRatio.roundToNearestPixel(newSize));
  }
};

/**
 * Common breakpoints
 */
export const isSmallDevice = SCREEN_WIDTH < 375;
export const isTablet = SCREEN_WIDTH >= 768;

/**
 * Get screen dimensions
 */
export const getScreenWidth = () => Dimensions.get('window').width;
export const getScreenHeight = () => Dimensions.get('window').height;
