import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useTheme } from './ThemeProvider';
import { Colors } from './tokens';

/**
 * A hook that takes a style builder function and returns memoized styles
 * dependent on the current theme colors.
 */
export function useStyles<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(
  styleBuilder: (colors: Colors) => T
): T {
  const { colors } = useTheme();

  return useMemo(() => {
    return StyleSheet.create(styleBuilder(colors));
  }, [colors, styleBuilder]);
}
