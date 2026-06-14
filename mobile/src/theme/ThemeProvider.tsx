import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme, ColorSchemeName } from 'react-native';
import { lightColors, darkColors, Colors } from './tokens';

interface ThemeContextData {
  isDark: boolean;
  colors: Colors;
  colorScheme: ColorSchemeName;
}

const ThemeContext = createContext<ThemeContextData>({
  isDark: false,
  colors: lightColors,
  colorScheme: 'light',
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const themeData = useMemo(
    () => ({
      isDark,
      colors: isDark ? darkColors : lightColors,
      colorScheme,
    }),
    [isDark, colorScheme]
  );

  return (
    <ThemeContext.Provider value={themeData}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
